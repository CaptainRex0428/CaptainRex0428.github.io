---
title: "重启 RestArtEngine DevLog 03｜渲染器抽象、硬件光追与实时全局光照（预览）"
description: "RestArtEngine 第 03 期预览：渲染帧从顺序调用改为声明式管线，同一套 RHI 接口覆盖 D3D11、混合 DXR 与原生 D3D12；实时 GI 扩到五种方法并完成一轮稳定性修复；另外补齐 FXAA/TAA、4096² 阴影与材质图。"
category: tools
tags: ['RestArtEngine', '引擎开发', '实时渲染', '硬件光追', 'GI', '预览']
date: 2026-11-30
readTime: 9
heroImage: /blog/series/restarengine-devlog/banner.webp
published: true
---

预览稿。正文和版式还没有定稿；截图来自 2026-11-30 的构建（HEAD `9aa4e87`），两条操作 GIF 录制于 2026-12-02，使用的是同一个可执行文件。GI 质量修复和材质图在这之后还有提交，定稿时会替换旧图并补上代码段。

Section 03｜2026-11-30

RestArtEngine v0.4.0

Commit：from 4193f55 to 21f06ed

https://github.com/CaptainRex0428/RestArtEngine

上一期完成的是可编辑工作区，渲染器沿用的还是单后端、顺序调用的写法。这一阶段的改动集中在渲染层：先建立一套与图形 API 解耦的渲染抽象，再让同一套描述分别跑在 D3D11、混合 DXR 和原生 D3D12 上；随后把实时全局光照从单一的路径追踪扩展到五种方法，并针对稳定性做了一轮修复；抗锯齿、阴影和材质图也在这个阶段补齐。

# 0. 阶段目标与协作方式

渲染层的改动很难一次给出完整目标，所以按后端和特性拆成了几个阶段：先做启动时的后端选择，再用 D3D11 实现 RHI 适配层，接着实现原生 D3D12，最后把 DXR 接入同一个设备和队列。每个阶段都单独构建、跑 GPU 自测、检查截图，确认通过之后再进入下一阶段。

迁移顺序是有意安排的。RHI 适配层接上之后，并没有立刻去写 D3D12，而是先比较迁移前后的画面：13 张非 UI 图逐字节一致，说明新的调用链确实执行到了同样的结果，然后才开始第二套后端。否则一旦画面出现差异，无法判断问题来自新 API 还是来自中间层本身。

这一过程中遇到几个典型问题，后面各节会展开：FXAA 在跨帧成员里保存了交换链目标，导致原生 D3D12 调整窗口大小时 `ResizeBuffers` 一直失败；DXR 输出合成时把目标位置写死为 `(0, 0)`，编辑器视口右侧因此出现一条未更新的竖带；DXR 间接光以采样纹理的方式导入，被 UI 的状态机改写成另一组资源状态，与 DXR 自身期望的起始状态冲突。

审计和实现是分开进行的。七份只读审计沿提交历史核对事实，按 A/B/C 标注证据等级；实现和验证在另一条线上跑，不依赖审计结论。正文只保留实际执行过并观察到的部分。

# 1. 渲染管线抽象与双后端

上一期的一帧渲染是一条几百行的顺序函数，阴影、G-buffer、光照、后处理按固定顺序写死，Pass 之间的读写关系只能靠阅读代码推断。这种结构在单后端、特性较少时还能维持，但每新增一个特性就要改动执行顺序，文档也很难和代码保持同步。

这一版把一帧拆成两部分：`RenderPipeline.h` 只描述这一帧有哪些 Pass、按什么顺序执行、每个 Pass 读写哪些资源；执行器按照声明执行。当前有 17 种 Pass 和 20 个资源位，`validatePipeline` 会检查每个读取是否能在更早的位置找到写入。特性状态在 `RenderFeatures.h` 里单独建模，分成请求、设备能力和实际有效状态三层，共六种状态（`Off`、`Active`、`Degraded`、`UnavailableInBuild`、`UnsupportedByDevice`、`BlockedByDependency`）。能力检查不会改写用户在项目里保存的请求，只报告实际状态和阻塞原因，这样“配置了但没有生效”和“根本没有实现”可以被区分开。

RHI 接口位于 `include/RestArtEngine/Renderer/Rhi.h`，约 140 行，不包含 D3D 类型，也没有 Compute 和资源屏障的概念。`D3D11Rhi.cpp` 六百多行、`D3D12Rhi.cpp` 一千二百多行，分别实现同一份接口。原生 D3D12 后端不创建 D3D11 设备，光栅和后面的硬件光追共用同一个 `ID3D12Device5` 与命令队列；启动成功时程序会断言这一点，因此“原生”是一个可以检查的条件，而不是界面上的说法。

后端选择放在项目设置的 Rendering 页，有四个选项：`D3D11 + D3D12 ray tracing`、`Auto`、`D3D11 (strict)`、`D3D12 (native DXR)`。回退逻辑只覆盖设备与窗口目标创建失败；Shader 编译、资产加载和普通渲染错误仍然直接报告，不会因为换一个 API 就被吞掉。

![图1：项目设置中的主后端选择。下拉框包含四个执行方式，回退选项只对原生 D3D12 可编辑，切换后需要保存并重启。](/blog/restarengine-devlog-03/13-backend-settings.png)

图1：`Current main backend: d3d11` 与 `This launch requested: d3d11Dxr` 不一致时，窗口底部会提示重启。

![图2：编辑器全貌。视口显示软件 DDGI 的结果，顶部状态栏标注 GI 方法、后端、显卡和帧率；左侧面板中的本机工程路径已做遮挡。](/blog/restarengine-devlog-03/18-editor-overview.png)

图2：默认六面板布局，窗口尺寸 2064×1191。视口和右侧 Viewport settings 是实际运行状态；Scene 面板中的本机工程路径做了高斯模糊处理。

D3D12 后端在提交侧也做了一轮调整。原先每帧在提交前等待上一次 GPU 完成，UI 和主场景共用一条提交路径，常量缓冲每次 Draw 都单独创建上传资源。现在主队列使用两个提交槽，每槽有独立的命令分配器、命令列表和 fence，`beginFrame` 只等待两帧之前的那个槽；所有 Draw 的常量写进 64 KiB 上传页，按 256 字节切片复用。分离 Pass 的附件和次级 UI 纹理 ID 也有明确的归属记录，避免异步提交后资源被提前释放。

这一项的累计读数来自 2026-11-29 的任务记录（基线 `0131419` 到 `0058576`）：VSync 关闭时从 76.73 FPS 提升到 467.66 FPS，帧时间中位数 12.93 ms 降到 1.89 ms；VSync 开启时稳定在桌面合成频率 32 Hz。这些是单场景、Debug 构建、RTX 5060 上的整帧读数，不能归到某一个提交，也不是 GPU 独立执行时间；本轮没有重新测量。

这个抽象的边界需要说明：它仍然是固定顺序执行，没有 Render Graph 的图编译、瞬态资源别名和多队列调度；RHI 接口目前只有 Vertex 和 Pixel 阶段，没有 Compute。硬件光追没有进入公共接口，而是通过 D3D12 后端派生出的原生互操作接入，`SceneRenderer` 中因此保留了 `if (native12)` 这类分支。

# 2. 硬件光追：从硬件预览到渐进路径追踪

硬件光追的接入分两种执行方式。混合模式以 D3D11 作为主光栅后端，另外创建一个 D3D12 Device5 专门执行 DXR，两边通过共享纹理和 fence 传图；原生 D3D12 则复用已有的光栅设备和队列，DXR 的输出是普通 D3D12 UAV，RHI 通过 `importTexture` 把它包装成可采样纹理或复制源，不再需要共享纹理和共享 fence。

DXR 的可用条件比“显卡支持光追”更细：需要 DXR tier 1.1、Shader Model 6.5、RGBA8 支持 UAV typed store、RGBA32F 和 RGBA16F 满足对应的 UAV 与格式要求，可执行文件旁边还要有版本匹配的 `dxcompiler.dll` 和 `dxil.dll`。任何一项不满足就保留光栅画面并报告原因，不会静默降级。

几何侧，所有可见网格都会转换成世界空间三角形并构建 GPU 加速结构：BLAS 按网格几何构建，TLAS 每帧按实例变换更新。几何内容变化时重建加速结构，材质和法线变化只更新对应数据；双面材质、镜像缩放、材质草稿等语义与场景保持一致。着色器入口在 `HardwareRayTracing.hlsl`，使用内联 `RayQuery`，没有走 `DispatchRays` 和 SBT；路径追踪的积分逻辑在 `PathTracing.hlsli`，支持 Lambert 漫反射、GGX 粗糙镜面和最多 12 次表面反弹。

根据用途不同，硬件通道有几种输出。GI 关闭时，它逐帧输出一次反射与阴影的硬件预览；Path tracing 的 Progressive 模式输出完整的路径追踪画面并累积历史；Realtime 模式只输出线性 HDR 的间接光照，交给 Forward 或 Deferred 在直接光之后合成。这三条路径的纹理格式、历史和解析方式不同，切换时会重置对应的历史。

Path tracing 的 Progressive 模式最能直接观察硬件通道本身的质量。下面三张来自同一个 Cornell Box、同一机位，`samplesPerFrame` 固定为 1，分别累积 1、16 和 1024 帧。1 帧时每个像素只有一条路径，画面里的噪点来自蒙特卡洛采样；1024 帧之后墙面、面积光源和金属球上的反射收敛到稳定值。三张图都是渲染器内部的帧捕获，不是屏幕截图。

![图3：Path tracing 累积 1 帧（1 spp）。](/blog/restarengine-devlog-03/21-pt-spp1.jpg)

图3：1 样本/像素。噪点来自单条路径的随机采样，面积光源和红绿墙的互染已经能看出来，但细节被噪声覆盖。

![图4：Path tracing 累积 16 帧（16 spp）。](/blog/restarengine-devlog-03/22-pt-spp16.jpg)

图4：16 样本/像素。噪点明显减少，球面的反射开始稳定，墙面还有可见的颗粒。

![图5：Path tracing 累积 1024 帧（1024 spp）。](/blog/restarengine-devlog-03/23-pt-spp1024.jpg)

图5：1024 样本/像素，达到配置的 target samples。墙面和阴影过渡接近收敛，球面反射能分辨出红绿墙和面积光源的轮廓；继续调高目标样本还可以继续累积。

![图6：原生 D3D12 后端上的 DXR 实时间接光照，1440×900。](/blog/restarengine-devlog-03/11-dxr-realtime.png)

图6：渲染过程不经过 D3D11，也没有共享纹理；DXR 与光栅在同一个 device/queue 上执行。本次原生 D3D12 DXR 自测 8 项 PASS，`validationErrors: 0`。

![图7：关闭 GI、只开反射和阴影时的 DXR 硬件预览。](/blog/restarengine-devlog-03/12-dxr-preview.png)

图7：同一条原生 DXR 通道的输出。铜球下半部分的倒影来自 DXR 对场景几何的求交结果，不是环境贴图或屏幕空间近似。

为了单独验证反射这一项，下面用同一机位分别捕获关闭和开启 DXR 反射的两帧；GI 关闭，其他设置不变。

![图8：关闭 DXR 反射时的硬件预览。](/blog/restarengine-devlog-03/19-dxr-reflections-off.png)

图8：Cornell Box，GI 关闭，硬件光追开启，只关闭反射开关。金属球只剩直接高光，球面没有房间的倒影；地面和墙面的阴影来自同一条硬件通道。

![图9：开启 DXR 反射后的同一机位。](/blog/restarengine-devlog-03/20-dxr-reflections-on.png)

图9：同一相机、同一帧数，只打开 DXR 反射。三颗金属球的球面能看到对面的红墙、绿墙和相邻的球，倒影随粗糙度变化；两张图都是 2064×1158 的窗口画面，已裁掉标题栏。

硬件图像的合成位置是一个容易被忽略的细节。编辑器里的 Scene Viewport 并不是整张 scene target，而是由面板布局计算出的子矩形；第一版原生合成把 DXR 输出统一复制到 `(0, 0)`，于是 DXR 图像始终贴在左上角，而编辑器按 `viewportX/Y` 去采样，右侧就留下一条没有更新的浅色竖带。修复方式是给复制接口增加目标偏移，让合成落在 `(viewportX, viewportY)`。回归测试在同一个 target 上分别按 `(0,0,200,140)` 和 `(64,48,200,140)` 渲染再比较平移后的像素：AA 关闭时要求 0 个像素差，FXAA 允许不超过 8 个。实测结果是 `{disabled: 0, fxaa: 2}`；把修复临时还原后，同一个测试报出 18007 个错位像素。

另一个问题出在资源状态上。RHI 用一个弱引用列表记录被采样过的纹理，每帧把这些纹理统一转换到 `PIXEL_SHADER_RESOURCE | NON_PIXEL_SHADER_RESOURCE`。DXR 间接光最初以 `sampled=true` 导入，下一帧 DXR 自己按 `PIXEL_SHADER_RESOURCE` 作为起始状态提交，两边记录的初始状态不一致，validation layer 直接报错。现在的做法是 DXR 资源只作为复制源导入，间接光每帧复制到 RHI 自己持有的 RGBA16F 纹理后再参与采样，两套资源状态机不再共享同一张图。

资源开销也需要交代。按当前实现，硬件通道按视口分配一张 RGBA8 显示图像、三张 RGBA32_FLOAT 内部图像和一张 RGBA16_FLOAT 间接光输出，合计约 60 字节/像素；3840×2160 时约 475 MiB，还不包含加速结构、上传缓冲和原有光栅目标。实时模式的历史用有界权重持续更新，Progressive 模式按目标样本数停止，目前没有渐进模式的降噪器。

这一节的实测来自三组自测：原生 D3D12 的硬件预览与实时间接光 8 项 PASS、`validationErrors: 0`；路径追踪套件 20 项 PASS、1117 次 DXR dispatch、图形错误 0；混合硬件光追套件 15 项 PASS、223 次 dispatch、图形错误 0。

边界方面，当前使用的是内联 `RayQuery`，没有实现 `DispatchRays`、SBT、透明和 alpha-test 几何、蒙皮加速结构以及多视图历史；DOF、选中描边和解析光追尚未迁移到原生 D3D12；DXR 不可用时保留光栅画面并报告原因，不会把未执行的硬件能力算作通过。

# 3. 实时全局光照：五种方法与回退

GI 的配置从原来的开/关，扩展成五种可选方法：

| 方法 | 依赖 | 实现方式 |
| --- | --- | --- |
| Path tracing | 硬件光追（原生 D3D12 或混合模式） | 逐样本路径积分；Progressive 累积完整画面，Realtime 只输出间接光 |
| Screen space (SSGI) | 不需要 DXR，只支持 Deferred | 屏幕空间 march，拆成 trace 和 composite 两个 Pass，再做时域混合 |
| Probe grid (DDGI) | 只支持 Deferred | probe atlas；有 DXR 时逐 probe 光线追踪，无 DXR 时用 8 方向、最多 8 步的软件 march |
| Software world GI | 只支持 Deferred | 场景网格体素化，用静态世界探针，屏幕外几何也能提供间接光 |
| Disabled | — | 只计算直接光 |

反射作为独立的一层处理：优先走 DXR，没有 DXR 时用屏幕空间 SSR 加不超过 12 个软件 primitive 求交，再退到世界体素。状态区会显示上一帧实际使用的是哪一层，方便判断当前画面来自哪条路径。

下面三张图是同一个 Cornell Box、同一机位、1281×721、FXAA、Debug 构建，唯一的变化是 GI 方法。

![图10：关闭 GI，仅保留直接光。](/blog/restarengine-devlog-03/01-gi-off.png)

图10：地板没有红绿墙的颜色渗透，金属球只有直接高光，球面之间没有互相反射。

![图11：软件 DDGI，第 64 帧。](/blog/restarengine-devlog-03/02-gi-ddgi.png)

图11：红绿墙的颜色落到地板和金属球上，球面能看到对面的墙和另一个球。probe 网格按场景包围盒自动拟合，medium 档为 12×6×12、每个 probe 16 条光线、SH-L1。

![图12：软件 SSGI，第 64 帧。](/blog/restarengine-devlog-03/03-gi-ssgi.png)

图12：同一机位下的 SSGI。它只在屏幕可见范围内追踪，屏幕外信息无法参与计算，因此墙角和球体边缘的互染比 DDGI 保守。

![图13：在 Cornell Box 中转动相机，观察 DDGI 的稳定性。](/blog/restarengine-devlog-03/16-orbit.gif)

图13：真实桌面连续录制，1000×422，5.4 秒。软件 DDGI 下转动相机时，红绿墙的互染和金属球的互相反射随视角变化，画面没有出现闪烁或黑屏；没有加速，也没有用离散截图拼接。

![图14：SSGI 的间接光通道，GI indirect 视图，+3 EV。](/blog/restarengine-devlog-03/04-gi-indirect-ssgi.png)

图14：关闭直接光后只看 GI 贡献。金属球是黑的，因为这个视图只显示间接漫反射；地板和天花板上的红绿渐变来自两侧墙面。

![图15：DDGI 的间接光通道，+3 EV。](/blog/restarengine-devlog-03/05-gi-indirect-ddgi.png)

图15：同一机位、同一视图下的 DDGI 间接光。probe 分布更均匀，墙角的过渡比 SSGI 更宽。

![图16：DDGI 模式下使用 SSR 加软件 primitive 的金属反射。](/blog/restarengine-devlog-03/06-gi-reflections.png)

图16：关闭 DXR 反射后，金属球仍然能照出对面的墙和球。这条路径先做屏幕空间 SSR，再对屏幕外部分补充软件 primitive 求交。

这一组调用的实测数据都用 D3D11、1281×721、Debug 构建测得。DDGI 的中位 GPU 帧时间为 2.339 ms，其中 DDGI composite 0.778 ms、probe SH 滤波 0.261 ms、屏幕空间 probe 射线 0.308 ms；SSGI 为 2.637 ms，其中 GI lighting 0.689 ms、SSGI composite 0.775 ms、SSGI trace 0.419 ms。质量档 low/medium/high 下，SSGI 分别为 1.326 / 1.757 / 3.698 ms，DDGI 为 0.583 / 0.591 / 0.867 ms。

![图17：项目设置中的软件世界 GI 状态。](/blog/restarengine-devlog-03/07-gi-settings-world.png)

图17：软件世界 GI 使用体素和世界探针，支持屏幕外几何供光。这一页同时显示实际生效的方法、反射来源、质量档和 probe 网格。

这些方法的适用范围并不相同。SSGI、DDGI 和软件世界 GI 都只在 Deferred 路径下启用，Forward 会报告不可用；DDGI 的首帧没有有效 atlas，贡献从第二帧开始；软件 DDGI 的回退仍然依赖屏幕可见表面，被遮挡或位于屏幕外的 probe 会保留旧值。`Indirect specular` 不参与 DDGI。

# 4. GI 稳定性的三类问题

GI 能够运行之后，主要问题变成了画面是否稳定。2026-11-22 到 11-29 的提交大部分都在处理这一类，大致可以分成三组。

时域上的问题最直接。SSGI 最初把追踪和合成放在同一个 Pass 里，采样场景颜色时会把自身输出算进去，形成能量反馈。后来拆成 trace 和 composite 两步：trace 采样当前帧 direct-lit 颜色的副本，composite 做 3×3 几何加权空间滤波，再用上一帧 indirect history 重投影、clamp 到当前邻域后混合。DDGI 则把 probe 对齐到世界格点，按接收表面做重投影，静止时逐步扩大历史窗口。

空间误差更容易被误判。天花板上出现过固定的弧带，曲面接收面上有暗斑，平面接收面有白斑和格纹。最初把它们当作噪声去调时域参数，时间极差压下去了，弧带和暗斑依然存在。后来通过分通道显示、逐个屏蔽供光体的方式定位，才确认问题出在空间采样和重建上。DDGI 之后改成了逐轴拟合、可见性加权二次 B 样条和非负 SH-L1 重建。

第三类是资源生命周期。probe 图集重建后，采样进度没有一起重置，旧的收敛计数被缓存下来，表现为固定形状的斑块；拖动一次迟滞滑块也会导致整卷历史重置。现在的规则是采样进度绑定图集生命周期，静态探针在复用前先校验图集，能量上限也不再通过简单乘以固定系数来处理。

下面这些数字来自 11-23 到 11-29 的任务记录，本轮没有重新运行，引用时按历史构建处理：SSGI 加 DXR 反射下，8×8 天花板色块的时间极差 P95 从 12.43 降到 0.77；DXR DDGI 从 9.27 降到 0.81；天花板弧带落差 P90 从 6.31 降到 1.73；世界 GI 的天花残差 RMS 从 7.02 降到 2.20（1 帧）、0.72（280 帧）。三后端专项的 validation 均为 0。

# 5. 抗锯齿与阴影的取舍

抗锯齿提供 Off、FXAA、TAA 三档，工程默认 FXAA，入口在 Project Settings → Rendering → Anti-aliasing，切换后下一帧生效。

TAA 只使用相机重投影：用当前深度反投影到世界空间，再乘上一帧的 VP 矩阵；轮廓和遮挡处用 3×3 最近表面深度膨胀处理；历史颜色限制在当前邻域的范围内。它没有逐物体运动矢量，物体、材质或灯光发生变化时，历史会直接重置。因此当前的 TAA 服务于静止场景和相机运动，还不能算完整的动态场景 TAA。

![图18：三种抗锯齿模式的边缘对比。](/blog/restarengine-devlog-03/08-aa-modes.png)

图18：Off / FXAA / TAA（48 帧）使用同一测试夹具，192×144，最近邻放大 3 倍以便观察边缘。左侧三角边缘呈阶梯状，中间 FXAA 将其平滑，右侧 TAA 在细条状高频上更稳定，但会略微变软。

![图19：1281×721 画面中的边缘裁剪，Off / FXAA / TAA。](/blog/restarengine-devlog-03/09-aa-crop.png)

图19：同一机位、只更换 AA 模式，2 倍放大。全尺寸下边缘差异比测试夹具更小，实际观感受场景对比度影响。

本次 AA 专项在 D3D11 上 8 项 PASS。边缘 ROI 的 RGB MAE（0..255，参考为 4 倍超采样）：Off 23.329、FXAA 15.782、TAA（48 帧）5.368；移动相机的一组 TAA 为 16.624，Off 为 23.266。TAA resolve 耗时 0.023 ms，present 0.009 ms。

回退规则集中在 `AntiAliasing.inl`：实时 DXR GI 或硬件全图 resolve 时，请求 TAA 会实际使用 FXAA，因为 DXR 的光照历史依赖稳定投影，无法接受光栅每帧的相机抖动；离屏预览请求 TAA 时同样使用 FXAA，不消费主场景历史；数据视图和渐进路径追踪则直接关闭 AA。

阴影默认方案换成了 4096² 深度图上的 4×4 PCF：16 次 `SampleCmpLevelZero`，固定偏移，静态画面不会抖动。代价是每个像素 16 次比较，4096²×2 的深度数组约占 128 MiB。这一项目前没有实测帧时间，正文不给出性能结论。

# 6. 材质图与其他改动

这个阶段的最后一天补上了材质图。独立材质窗口新增 Surface graph 页签，可以添加贴图节点（Image / Browse，工程外的图片会复制进 `Content/Textures`）、标量、颜色和乘法等节点，把任一节点接到 Base color、Roughness 或 Metallic；节点可以命名成材质参数；每个节点还可以写自定义 HLSL 函数体，只需要写函数本身，签名为 `float4 A, B, C -> float4`，点击 Compile & preview 后才生效，编译错误留在页内，并保留上一次成功的代码。

上限是 16 个节点、4 次贴图采样、16 KiB 代码和 3 个输出。没有自定义代码时走共享的 `MaterialGraph.hlsli` 解释器，不重新编译共享 Shader；有自定义代码时只为 Forward 和 GBuffer 两个 PS 候选编译，并按代码集合缓存。Forward、Deferred 和材质球共用同一份图结果。

图材质一旦出现在可见对象上，硬件 DXR/GI 和画面解析光追会让位给光栅（状态栏显示 "A visible material graph requires raster shading."），请求会保留，取消后自动恢复。严格 D3D11 和原生 D3D12 的读回图逐字节一致。

![图20：材质图编辑器，三个节点和一段自定义 HLSL。](/blog/restarengine-devlog-03/10-material-graph.png)

图20：贴图 → Multiply → Custom HLSL，输出接到 Base color，函数体为 `return float4(A.bgr, 1);`，编译成功。该截图来自 11-30 01:38 的构建，之后编辑器又增加了输入声明和 HLSL 提示，定稿时会重拍。

其余改动不单独展开：内容浏览器支持浏览、搜索、筛选、拖放、导入与重导入，并能安全删除；资产使用 GUID 和自包含的 `.rasset`；引擎内容以只读方式挂载，需要时 Copy to Project；选中对象有外轮廓和遮挡虚线；Details 与 Scene 的职责做了拆分；加载页显示真实的 Shader 编译进度和耗时。

![图21：拖动 Exposure 滑块时画面即时变化。](/blog/restarengine-devlog-03/17-exposure.gif)

图21：真实桌面连续录制，1000×372，5.6 秒。在右侧 Viewport settings 中把 Exposure 从 1.7 拖到 2.9，视口亮度随之变化，光照和材质没有重新编译。

![图22：加载页正在编译 Shader。](/blog/restarengine-devlog-03/14-loading-screen.png)

图22：右下角的 10% 是整份 Shader 编译的进度，这一帧正在编译 PSForward（3/24），已用 9.3 秒。进度来自实际编译列表，不是按时间估算。

![图23：启动阶段 Shader 编译进度的连续录制。](/blog/restarengine-devlog-03/15-shader-loading.gif)

图23：真实窗口录制，18 秒，716×402，2.18 MB。启动变慢主要因为编译的 Shader 变多：这一阶段有 6 个重 Shader，合计约 39 秒。

当前边界如下：没有 MSAA，没有渲染缩放和 HDR 时间重建；TAA 没有逐物体运动矢量；4×4 PCF 没有实测帧时间，10M 三角形基准使用的是 2×2 PCF 加 2048² 阴影的旧配置；GI 的时域修复还没有做动态角色验收；材质图不支持纹理压缩、父子层级和文件操作 Undo；构建助手仍处于本地实验阶段，尚未提交。
