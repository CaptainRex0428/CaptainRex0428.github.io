---
title: "重启 RestArtEngine DevLog 03｜RHI、硬件光追与实时 GI（预览）"
description: "RestArtEngine 第 03 期预览：一帧变成声明 + RHI 契约，同一份契约跑 D3D11、混合 DXR 和原生 D3D12；GI 从只有路径追踪扩到五种方法；FXAA/TAA、4096² 阴影和材质图。"
category: tools
tags: ['RestArtEngine', '引擎开发', '实时渲染', '硬件光追', 'GI', '预览']
date: 2026-11-30
readTime: 8
heroImage: /blog/series/restarengine-devlog/banner.webp
published: true
---

预览稿。正文和版式还没定；截图来自 2026-11-30 的构建（HEAD `9aa4e87`），两张操作 GIF 录制于 2026-12-02，同一个可执行文件。GI 质量轮和材质图之后还有提交，定稿时会换掉旧图和补代码段。

Section 03｜2026-11-30

RestArtEngine v0.4.0

Commit：from 4193f55 to 21f06ed

https://github.com/CaptainRex0428/RestArtEngine

上期把编辑器做成了工作区。这一期往渲染层走：一帧从顺序代码变成声明和 RHI 契约，同一份契约跑 D3D11、混合 DXR 和原生 D3D12；GI 从只有路径追踪扩到五种方法，并做了一轮质量修复；抗锯齿、阴影和材质图也在这一阶段补上。

# 0. 这期是怎么和 AI 一起做的

渲染这块没法一次给一个大目标。任务拆成 M1–M5：先选后端，再用 D3D11 证明一条真实调用链，然后实现原生 D3D12，最后把 DXR 搬进同一个 device/queue。每个阶段单独构建、跑 GPU 自测、看截图，通过后再进下一步。

「先证明一条链」不是口号。D3D11 适配器接进 RHI 之后，迁移前后 13 张非 UI 图逐字节一致，才继续写 D3D12；否则画面对不上时，分不清是新 API 的问题还是调用链本身就没接通。

这一步里踩的坑都很具体：FXAA 把交换链目标存进了跨帧成员，原生 D3D12 resize 时 backbuffer 一直被借用，`ResizeBuffers` 直接拒绝；DXR 输出合成写死 `(0, 0)`，编辑器视口多了右侧一条浅色竖带；DXR 间接光以 `sampled=true` 导入，被 UI 的状态机改成 `0x80|0xC0`，和 DXR 自己按 `0x80` 起跳冲突。每一个都是先有失败截图或 validation 报错，再定位。

审计是分开做的：七份只读审计按提交历史核对事实，实现和验证在另一边跑；审计不构建、不截图，结论标 A/B/C，正文只写跑过的部分。

# 1. RHI：一帧先写成声明

上一期渲染还是一条几百行的顺序函数：阴影、G-buffer、光照、后处理按顺序写死，Pass 之间的读写关系只能靠读代码。

现在先声明这一帧要跑哪些 Pass、每个 Pass 读写哪些资源，再让执行器按声明跑。HEAD 上有 17 种 Pass、20 个资源位；特性状态单独一层，分请求、能力、有效六个状态（`Off`、`Active`、`Degraded`、`UnavailableInBuild`、`UnsupportedByDevice`、`BlockedByDependency`）。能力检查不改写用户请求，只报告实际状态和原因。

RHI 契约是 `include/RestArtEngine/Renderer/Rhi.h`，约 140 行，没有 D3D 类型，也没有 Compute 和 barrier 概念。`D3D11Rhi.cpp` 六百多行，`D3D12Rhi.cpp` 一千二百多行，各自实现同一份接口。

后端选择在项目设置里，四个选项：`D3D11 + D3D12 ray tracing`、`Auto`、`D3D11 (strict)`、`D3D12 (native DXR)`。回退只包设备与窗口目标创建失败；Shader 编译、资产和普通渲染错误不允许用换 API 藏掉。原生 D3D12 启动成功时会断言没有创建 D3D11 device，「原生」是可验证的条件。

![图1：项目设置里的主后端选择。下拉是四个执行方式，回退只对原生 D3D12 可编辑，切换要保存并重启。](/blog/restarengine-devlog-03/13-backend-settings.png)

图1：`Current main backend: d3d11`、`This launch requested: d3d11Dxr`，两者不同时会提示重启。本次原生 D3D12 自测 8 项 PASS、validation 0，启动日志为 `D3D11 device created: no`。

![图2：编辑器全貌。视口里是软件 DDGI，顶部状态栏显示 GI: DDGI、D3D11 和帧率；左侧工程路径已遮挡。](/blog/restarengine-devlog-03/18-editor-overview.png)

图2：默认六面板布局。这一帧是 2064×1191 的窗口截图，视口和右侧 Viewport settings 是实际运行状态；Scene 面板里的本机工程路径做了遮挡。

# 2. 原生 D3D12 与原生 DXR

混合模式是 D3D11 光栅加一个独立的 D3D12 Device5 做 DXR，两边用共享纹理和 fence 传图。原生 D3D12 不再建第二套设备：DXR 直接复用光栅的 `ID3D12Device5` 和队列，输出是普通 D3D12 UAV，RHI 用 `importTexture` 采样或复制。

DXR 门槛比「设备支持光追」多几项：tier ≥ 1.1、SM ≥ 6.5、RGBA8 支持 UAV typed store、RGBA32F/RGBA16F 满足 UAV 与格式要求，exe 旁边还要有匹配的 `dxcompiler.dll` 和 `dxil.dll`。少一项就保留光栅画面并报原因。

![图3：原生 D3D12 + 原生 DXR 的实时 GI，1440×900。](/blog/restarengine-devlog-03/11-dxr-realtime.png)

图3：不经过 D3D11、不建共享纹理；DXR 与光栅在同一个 device/queue 上。本次原生 D3D12 DXR 自测 8 项 PASS，`validationErrors: 0`。

![图4：DXR 硬件预览（关闭 GI，只开反射和阴影）。](/blog/restarengine-devlog-03/12-dxr-preview.png)

图4：同一条原生 DXR 通道，GI 关闭时的硬件预览。铜球下半部分的倒影是 DXR 命中场景几何的结果，不是环境贴图。

视口偏移那个 bug 值得单独说。编辑器里的 Scene Viewport 只是整张 scene target 的子矩形，位置由面板布局算出来；第一版原生合成却把 DXR 输出复制到 `(0, 0)`。于是 DXR 图像永远贴在左上角，而编辑器按 `viewportX/Y` 去采，右边就留下一条没更新的浅色竖带。修复是把目标偏移传进去，回归测试在同一个 target 上分别按 `(0,0,200,140)` 和 `(64,48,200,140)` 渲染再比较：AA 关闭要求 0 个像素差，FXAA 允许 ≤8。实测 `{disabled: 0, fxaa: 2}`；把修复临时还原，同一个测试报 18007 个错位像素。

# 3. 五种 GI

GI 的配置从「开/关」变成五个选项：

| 方法 | 需要什么 | 算法 |
| --- | --- | --- |
| Path tracing | 硬件光追（原生 D3D12 或混合） | 逐样本路径积分，Progressive 累积完整画面，Realtime 只输出间接光 |
| Screen space (SSGI) | 不需 DXR，只限 Deferred | 屏幕空间 march，trace/composite 两个 Pass，时域混合 |
| Probe grid (DDGI) | 只限 Deferred | probe atlas；DXR 时逐 probe 光线追踪，无 DXR 时 8 方向×≤8 步软件 march |
| Software world GI | 只限 Deferred | 场景网格体素化，静态世界探针，屏外几何也能供光 |
| Disabled | — | 只有直接光 |

反射单独一层：DXR 优先，没有 DXR 就用屏幕空间 SSR 加不超过 12 个软件 primitive，再不行退到世界体素。状态区显示上一帧实际用的哪一层。

下面三张是同一个 Cornell Box、同一机位、1281×721、FXAA、Debug 构建，只换 GI 方法。

![图5：GI 关闭，只有直接光。](/blog/restarengine-devlog-03/01-gi-off.png)

图5：地板没有红绿墙的颜色，金属球只有直接高光，没有互相反射。

![图6：软件 DDGI，第 64 帧。](/blog/restarengine-devlog-03/02-gi-ddgi.png)

图6：红绿墙的颜色落到地板和金属球上，球面能看到对面的墙和另一个球。probe 网格按场景包围盒自动拟合，medium 档 12×6×12、每 probe 16 rays、SH-L1。

![图7：软件 SSGI，第 64 帧。](/blog/restarengine-devlog-03/03-gi-ssgi.png)

图7：同样的机位。SSGI 只在屏幕可见范围内追踪，屏幕外信息拿不到；墙角和球体边缘的互染比 DDGI 保守。

![图8：绕 Cornell Box 转相机。](/blog/restarengine-devlog-03/16-orbit.gif)

图8：真实桌面连续录制，1000×422，5.4 秒。软件 DDGI 下转动相机，红绿墙的互染和金属球的互相反射跟着视角变化；没有加速，也没有剪成离散帧。

![图9：SSGI 的间接光通道（GI indirect 视图，+3 EV）。](/blog/restarengine-devlog-03/04-gi-indirect-ssgi.png)

图9：关掉直接光，只看 GI 贡献。金属球是黑的，因为这里只显示间接漫反射；地板和天花板上的红绿渐变来自两侧墙。

![图10：DDGI 的间接光通道（+3 EV）。](/blog/restarengine-devlog-03/05-gi-indirect-ddgi.png)

图10：同一机位、同一视图的 DDGI 间接光。probe 分布更均匀，墙角的过渡比 SSGI 宽。

![图11：DDGI 模式下，SSR 加软件 primitive 的金属反射。](/blog/restarengine-devlog-03/06-gi-reflections.png)

图11：关闭 DXR 反射后，金属球仍然能照出对面的墙和球。这条路径先用屏幕空间 SSR，再对屏外部分补软件 primitive 求交。

实测（D3D11，1281×721，Debug）：DDGI 中位 GPU 帧 2.339 ms（DDGI composite 0.778、probe SH 滤波 0.261、屏幕空间 probe 射线 0.308），SSGI 2.637 ms（GI lighting 0.689、SSGI composite 0.775、SSGI trace 0.419）。质量档 low/medium/high：SSGI 1.326 / 1.757 / 3.698 ms，DDGI 0.583 / 0.591 / 0.867 ms。

![图12：项目设置里的软件世界 GI 状态。](/blog/restarengine-devlog-03/07-gi-settings-world.png)

图12：软件世界 GI 用体素和世界探针，支持屏外供光；这一页同时显示实际生效的方法、反射来源、质量档和 probe 网格。

# 4. GI 质量轮

GI 能跑起来之后，问题变成了「画面稳不稳」。2026-11-22～11-29 的提交几乎都在修这个，分三类。

时域：SSGI 拆成 trace/composite，trace 采样当前帧的 direct-lit 副本，避免自己给自己供能；composite 做 3×3 几何加权空域滤波、重投影上一帧 indirect history、clamp 到当前邻域再混合。DDGI 把 probe 平铺到世界格点，逐表面重投影，静止时逐步扩大历史窗口。

空间误差：天花板的固定弧带、曲面接收面的暗斑、平面白斑和格纹，一开始被当成噪声去调时域参数，压完时间极差仍然看得见。后来靠分通道和逐个屏蔽供光体定位，才确认是空间采样和重建的问题。DDGI 后来换成逐轴拟合、可见性加权二次 B 样条和非负 SH-L1 重建。

资源生命周期：probe 图集重建后，采样进度没有一起重置，旧收敛计数被缓存成斑块；迟滞滑块拖一次整卷历史重置。现在的规则是采样进度绑定图集生命周期，静态探针复用前先校验。

任务记录里的数字（11-23～11-29 的构建，本次没有重跑）：SSGI + DXR 反射下，8×8 天花板色块的时间极差 P95 从 12.43 降到 0.77；DXR DDGI 从 9.27 降到 0.81；天花板弧带落差 P90 从 6.31 降到 1.73；世界 GI 的天花残差 RMS 从 7.02 降到 2.20（1 帧）、0.72（280 帧）。三后端专项 validation 0。

# 5. 抗锯齿与阴影

抗锯齿有三档：Off、FXAA、TAA。工程默认 FXAA，切换在 Project Settings → Rendering → Anti-aliasing，下一帧生效。

TAA 只依赖相机重投影：用当前深度反投影到世界，再乘上一帧 VP；3×3 最近表面深度膨胀处理轮廓和遮挡；3×3 邻域颜色 clamp 拒绝失效历史。它没有逐物体运动矢量，物体、材质或灯光一改，历史直接重置。所以现在的 TAA 服务的是静止场景和相机运动，不是完整的动态场景 TAA。

![图13：AA 三种模式的边缘对比。](/blog/restarengine-devlog-03/08-aa-modes.png)

图13：Off / FXAA / TAA（48 帧）同一测试夹具，192×144，最近邻放大 3× 便于看边缘。左图三角边缘是阶梯状的，中间 FXAA 平滑，右边 TAA 在细条状高频上更稳，但会软一点。

![图14：1281×721 画面里的边缘裁剪（Off / FXAA / TAA）。](/blog/restarengine-devlog-03/09-aa-crop.png)

图14：同一机位、只换 AA 模式，2× 放大。全尺寸下边缘差异比夹具小，实际观感受场景对比度影响。

本次 AA 专项（D3D11）8 项 PASS。边缘 ROI 的 RGB MAE（0..255，参考为 4× 超采样）：Off 23.329、FXAA 15.782、TAA（48 帧）5.368；移动相机一组 TAA 16.624，Off 23.266。TAA resolve 0.023 ms、present 0.009 ms。

回退规则写在 `AntiAliasing.inl` 里：实时 DXR GI 或硬件全图 resolve 时，请求 TAA 会实际使用 FXAA——DXR 的光照历史依赖稳定投影，不能接受光栅每帧的相机抖动；离屏预览请求 TAA 也用 FXAA，不消费主场景历史；数据视图和渐进路径追踪则直接关掉 AA。

阴影默认换成 4096² 深度图上的 4×4 PCF：16 次 `SampleCmpLevelZero`，固定偏移，静态画面不抖。代价是每像素 16 次比较，4096²×2 的深度数组约 128 MiB。

# 6. 材质图与其他

这期最后一天补上了材质图。独立材质窗口多了一个 Surface graph 页签：可以加贴图节点（Image / Browse，工程外的图复制进 `Content/Textures`）、标量/颜色/乘法等节点，把任一节点接到 Base color、Roughness 或 Metallic；节点可以命名成材质参数；每节点可以写自定义 HLSL 函数体，只写函数，签名是 `float4 A, B, C -> float4`，点 Compile & preview 才生效，报错留在页内并保留上一次成功的代码。

上限是 16 个节点、4 次贴图采样、16 KiB 代码、3 个输出。没有自定义代码时走共享的 `MaterialGraph.hlsli` 解释器，不重编共享 shader；有代码时只为 Forward 和 GBuffer 两个 PS 候选编译，并按代码集合缓存。Forward、Deferred 和材质球共用同一份图结果。

图材质一旦可见，硬件 DXR/GI 和画面解析光追会让位给光栅（状态里写 "A visible material graph requires raster shading."），请求保留，取消后自动恢复。严格 D3D11 和原生 D3D12 的读回图逐字节一致。

![图15：材质图编辑器，3 个节点和一段自定义 HLSL。](/blog/restarengine-devlog-03/10-material-graph.png)

图15：贴图 → Multiply → Custom HLSL，输出接到 Base color，函数体是 `return float4(A.bgr, 1);`，Compilation succeeded。这张截图来自 11-30 01:38 的构建，之后编辑器又加了输入声明和 HLSL 提示，定稿时重拍。

其余变化一句话：内容浏览器能浏览/搜索/筛选/拖放/导入/重导入并安全删除，资产有 GUID 和自包含 `.rasset`，引擎内容只读挂载、需要时 Copy to Project；选中描边有外轮廓和遮挡虚线；Details 和 Scene 的职责分开；加载页显示真实 Shader 编译进度和耗时。

![图16：拖动 Exposure 滑块，画面即时变化。](/blog/restarengine-devlog-03/17-exposure.gif)

图16：真实桌面连续录制，1000×372，5.6 秒。右侧 Viewport settings 里把 Exposure 从 1.7 拖到 2.9，视口亮度跟着变，光照和材质没有重新编译。

![图17：加载页在编译 Shader。](/blog/restarengine-devlog-03/14-loading-screen.png)

图17：右下角 10% 是整份 Shader 编译的进度，这一帧正在进行 PSForward（3/24），已用 9.3 秒。进度来自实际编译列表，不是按时间估的。

![图18：启动编译进度的连续录制。](/blog/restarengine-devlog-03/15-shader-loading.gif)

图18：真实窗口录制，18 秒，716×402，2.18 MB。启动变慢主要因为编译的 Shader 变多：这一阶段有 6 个重 Shader 加起来约 39 秒。

边界：没有 MSAA，没有渲染缩放和 HDR 时间重建；TAA 没有逐物体运动矢量；阴影的 4×4 PCF 没有实测帧时间，10M 三角形基准是 2×2 PCF + 2048² 阴影的旧配置；GI 的时域修复还没有做动态角色验收；材质图不支持纹理压缩、父子层级和文件操作 Undo；构建助手还在本地实验，没有提交。
