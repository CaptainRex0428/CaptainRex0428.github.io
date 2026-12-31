# 皮肤 · 技术与管线

[开发者索引](index.md#开发者索引) · [美术操作](skin-art.md) · [影棚设置](overall.md#影棚与实拍条件)

## 当前角色配置

**双角色画册 · 2026-12-22**　[同机位看逆光](overall.md#同机位看逆光)

**参数对照 · Role002 · 2026-12-22**　[查看当前参数实拍](skin-art.md) · [各档输入、固定项与主光角度](media/lookdev/parameters.json)。同一组画面使用同一台相机和曝光。每个参数各拍两个档位，分别记录局部与整体。局部图为 1600 × 1200，整体图为 1280 × 1600。视频和 GIF 每秒切换一次档位。 身体示例取腿部。除分区切换本身外，保留实例的黑色 IsFace，身体笔触组用于查看 GGX 分区是否受影响。

Role001 的脸和身体皮肤分别在槽 3、7；Role002 分别在槽 4、2。脸用各自的 `face01` 实例、IsFace 和 Highlight 贴图，身体的 `skin01` 使用黑色 IsFace。两张脸都排除自阴影。脸部 Toon 投射角色均为 `None`，刘海均为 `Caster`。

| Role001 | Role002 |
|---|---|
| ![Role001 · 面部皮肤](media/lookdev/Role001-face.webp) | ![Role002 · 面部皮肤](media/lookdev/Role002-face.webp) |

[双角色灰棚与配置](overall.md#双角色灰棚) · [逐实例参数读回](media/lookdev/configuration.json)

## 母材质接线与算法

## 皮肤着色管线

```mermaid
flowchart TD
  A["UV0 方向 BC5 与 IsFace.G"] --> B["方向解码与局部轴转世界"]
  B --> C["Base Custom Normal"]
  B --> D["Face Main Light Mask"]
  H["UV1 Highlight.R 与强度"] --> E["Specular Region：脸 0..1，身体 -1"]
  I["BaseColor、属性贴图、细节法线、SSS"] --> F["ToonSkin Substrate BSDF"]
  C --> F
  D --> F
  E --> F
  G["12/11 等效方向、HDR RGB、共享 diffuse side"] -.-> F
  F --> P["Base Pass 闭包导出与像素打包"]
  P --> Q["Deferred 解包，逐灯评估"]
  J["Renderer：逐灯遮挡、角色 Section 影"] --> Q
  Q --> R["直接漫反射、镜面、背光透射"]
  F --> S["间接光和 SSS 消费"]
  R --> T["曝光与 GT7 输出"]
  S --> T
```

## 01｜贴图、空间与太阳扫光

在 `M_Player_Skin_BSDF` 的 Custom **Safe ToonSkin World Normal Blend** 对方向图使用 UV0。用 texel center 定位四邻点，先逐点 BC5 解码，再双线性插值、归一。存储的 Right、Up、Front 对应项目局部轴 −X、+Z、+Y；用 world-to-local 的转置构造 normal-to-world，避免把非均匀缩放当普通方向变换。方向场和 VertexNormalWS 按 `IsFace(T).G` 混合；近反向时绕过易落到零向量的路径。细节 `Normal` 保持独立，给镜面微结构。

插件虚拟路径 `/GameShaders/Materials/ToonSkinShadow.ush` 中的 `ToonSkinFaceMainLightMask` 取 AtmosphereLightDirection[0]，先移除沿头部 Up 的分量，退化时取 Front，再将归一的水平分量和 Up 相加归一。像素方向与之点积，正侧输出 +coverage，另一侧 −coverage。阴影设计图在此实现中表现为连续的法线方向场和符号判别。UV0 图的约定、头部轴和太阳槽位应成套验证。两侧采样来自各自 UV。

## 02｜手绘镜面、能量和贴图低响应

固定 UV1 采样 Highlight.R。视角偏移由 `SubstrateToonSkinViewOffset.ush` 计算，母材质把偏移上限钳到 0.01 UV，再加到原 UV 并钳制。材质图在 `IsFace(T).G > 0.5` 输出 `saturate(Highlight.R × FaceSpecularIntensity)`，其余写 −1。0 是脸上的零手绘权重。角色 Role001 曾出现脸 Section 的 UV1 退化，参考头模 face1 用同母材质仍能响应。应对真实 LOD 测 UV 三角面积、套图和实际格式，再检查 Highlight.R、强度和 F0。UV0 试验只用于定位。

`SubstrateToonSkinBSDF.ush` 内令 f 为限制到 [0,1] 的逐通道 F0，写成 R = W × f / (f + 0.04 × (1 − f))。W 取手绘权重，兼容存量打包 coverage。R 给手绘瓣，乘投影余弦、几何可见性和灯衰减；暗侧最低响应受实际遮挡限制。直接漫反射保留 Toon 形状并受剩余 (1−R) 权重约束。

## 03｜身体 GGX、脸与身体的分流

`SpecularRegion < 0` 进入 GGX，其 D、Smith 可见性、Schlick Fresnel 与 GGX 能量修正继续工作；身体粗糙度由基本属性路径传入。美术混贴时，掩码决定选用哪条瓣，Highlight.R 只在脸分支定义手绘形状。负值传输、默认零、可能的 legacy blend 编码需要覆盖编译与 shader 测试。黏连在肚皮上的手绘亮斑先看 IsFace 岛是否覆盖身体。

## 04｜区分几何阴影、法线、SSS 与曝光

逐灯几何 `SurfaceShadow` 由 Renderer 提供。自投排除、Toon 投射、Toon 接收在 Skeletal Mesh Editor 按 LOD Section 交接；区分普通原生几何和 Toon 轮廓优先模式。Toon 优先也支持点光与聚光。当前选项是 Cast Shadows / Cast Toon Shadows、Receive Shadows、Geometry Only / Toon Preferred、Exclude Self。切换角色 Section 接收后测外物 → 角色、刘海 → 脸、脸 → 脸、角色 → 地面。

皮肤的 SSS Mean Free Path 来自项目曲率、厚度与 SubsurfaceColor 的母材质链；`SkinScatterDistanceScale` 一次缩放输入，另有现有 MFP Scale 连线。分别观察屏幕空间 SSS、直接背光透射和环境项。固定相机、工作色域和曝光，保留场景线性的对照读回；远近景动态曝光变化单独走实际 GT7 曝光链，记录 Pixel EV、最终输出与固定曝光对照。

## 05｜等效光调试、闭包 ABI 与逐灯合成

项目插件 `BasePassForwardLightGrid.ush` 从桌面 Base Pass 可见灯数据取贡献。像素 cell 的灯按通道、颜色和衰减累计 RGB；共享物体灯位以物体中心遍历紧凑视图灯表后求和。对每灯方向 Lᵢ、衰减后亮度 wᵢ，A=ΣwᵢLᵢ，B=Σ局部灯 wᵢ/rᵢ，限距版本令 B′=min(B, |A|/(5×物体半径))，像素 P 取 normalize(A+(C−P)B′)。等强反向时方向可能趋零，当前零值保护。这个试验的 5R 保证等效灯的距离下限。还需核对组件包围球、透视裁剪、通道、灯表 Mode=1、近抵消和 GPU 成本。

闭包的 `Face Main Light Mask` 仍用真实主光方向；`Equivalent Light Direction WS` 和 `Equivalent Light RGB` 承载调试/后续输入；`Face Diffuse Light Side` 用等效方向再次判别并按原脸部 coverage 写入。Deferred 每盏灯可读共同的 diffuse side，但每灯的颜色、可见性和镜面仍分别计算。某灯遮挡时其他灯照明不能抹掉它的逐灯阴影。

| 数据合同 | 写入与读回 |
|---|---|
| 普通 Profile | 原 float 位模式；旧有遮罩用高位标记 0x9，符号、11 bit coverage，低 16 bit profile |
| 等效光扩展 | 标记 0xA，后跟方向和 RGB 两个 word，然后才到已有 ToonPayload。方向 Oct24+1，低 25 bit；RGB 按 RGB998E6 打包 |
| Diffuse side 标志 | 方向 word 的 bit 25/26 表示 lit/shadow，借原主光 mask 的绝对值作为覆盖；无标志回到仅主灯的旧条件 |
| 迁移闭环 | 节点与 HLSLMaterialTranslator / MIR → SubstrateTranslatorCommon 预算 → SubstrateExport 写 → Substrate.ush 读 → SubstrateEvaluation / DeferredLighting 消费 |

## 06｜直接漫反射对齐

`1caec7e6d600` 让主光脸区的 diffuse 以 SDF 亮/暗侧为准。主光亮侧取 `Lambert(BaseColor) × saturate(SurfaceShadow)`，暗侧为零，两者按绝对 coverage 和原皮肤漫反射插值。原方向场点积承担分界，在亮区不重复作为皮肤照度。手绘镜面与身体 GGX 仍有各自的角度响应和能量计算。

## 交接验收矩阵

| 检查 | 操作和通过条件 |
|---|---|
| 连线与编译 | 核对母材质的 Custom 输入、虚拟路径、子实例 override。重启同版 Editor 后读回，分别编译目标平台、质量等级和需要的 Legacy/MIR 路径 |
| 边界与旧数据 | 验证 untagged、0x9、0xA 三类布局，方向空、颜色空、两者非零、只有 side 标志等输入。核对后续 ToonPayload、层预算及调试解包 |
| 多角度与多灯 | 固定相机扫左右太阳、俯仰、背光。重复固定太阳旋转相机，再分别测试方向、点、聚光与双灯，记录脸分界是否跟随预期灯和实际逐灯投影 |
| 脸 / 身体 | 同角色验证手绘黑白控制、F0 为零、实际 UV1、身体低高 Roughness，使用场景线性抓帧与重复基线 |
| 对比质量 | 同曝光同姿态同 LOD，先做 A/B/A，等待渲染稳定，记录材质编译、场景灯状态与每张原图。另做动曝光、近远景、屏边、帧时间与平台覆盖 |

源码索引：`MaterialExpressionSubstrate.h` 和 `MaterialExpressionSubstrate.cpp` 定义节点契约；`Substrate.ush` 与 `SubstrateExport.ush` 保存闭包；`SubstrateToonSkinBSDF.ush` 求直接反射；`SubstrateDeferredLighting.ush` 和 `SubstrateEvaluation.ush` 绑定消费条件；`ShadowSetup.cpp`、`ToonShadowRendering.cpp` 独立追阴影。换分支后若旧 Renderer 注册已经改名的 shader，先检查 Editor 二进制和 Shader 根路径，再从新版本构建。

## 07｜UV1 失效定位

在网格编辑器查看脸部的 UV1 展开，确认鼻尖、脸颊和额头有独立取样区域。UV1 缺失或退化时先修网格，再核对 Highlight 的红通道和脸区遮罩。

## 源码合同与各渲染路径

### 材质到 HLSL

节点 `UMaterialExpressionSubstrateToonSkinBSDF` 继承通用 Substrate 拓扑。Legacy `Compile` 经 `FMaterialCompiler` 和 translator 生成 shader；MIR `Build` 以 `FExternSimpleHLSL`，完成同样的 factory 调用与 parameter blend promote。共用的 final normal 数学：连接 WS Base 时，把原切线投影到新 Base 法线平面，保留原 TBN handedness，然后围绕新基底叠加 TS Normal。Base 未连接时回到普通空间解释。两路径都注册一份 shared local basis，传 basis index；Base 正反方向、零长度、镜像 UV、负缩放和阈值附近需双编译器测。

节点 pin 无连接初值为 BaseColor 0.18、Roughness 0.5、Specular 0.5、Metallic 0、MFP 0、MFP Scale 1、Emissive 0、Region −1、Face Mask 0。额外联调的等效方向、RGB、diffuse side 默认零。母材质实例表内的初值来自图覆写，和上述节点空 pin 有不同用途。Profile 是 UObject 属性，编译时关联资产 GUID。新增 pin 应完整检查反射布局、节点引脚、compiler/proxy 签名、MIR/Legacy 实参、拓扑 feature & budget、factory 写读、材质预览与运行态。

### Slab、Profile 与 ToonPayload

编译期选择 `Skin | Toon` feature，运行期仍为 Slab closure，设 `ISTOONSKIN`，进入 SlabToon complex 编码；消费侧独立映射 Skin kind。Region 是单独的 float word，ProfileId 与扩展 Mask 共用 word，ToonPayload 另占一个 uint，取决于 GBuffer format。12/11 任一等效引脚连接时所需额外预算是两个 word。逐闭包预算还包括通用 Slab、权重、header、basis、MFP，审查实际 export 条件。Topological simplify、传统 blendable GBuffer 和 fully-simplified RT 是独立版图；普通 Horizontal/Add/Vertical parameter blending 可重建普通 Slab，Weight/Select 会保留来源闭包更多数据，叠层需实际 round-trip。

`UToonProfile` 的 GUID 映射到 Texture2DArray slice。运行按 slot 0 基础值与资产的 `Override GI Composite` 决定 GI 参数，当前 normal mode 和强度属于全局。独立 Toon Lumen Normal Custom Output 在 BasePass 编码 WS oct normal、weight、region weight，各占两字节或一字节，合成一字。BaseCustomNormal 不写这份 authored output。Mode 0 用原法线，1 尝试 camera-facing，2 尝试 authored，3 authored 优先、camera-facing 备用。权重由总强度、kind 强度和应用权重相乘；camera-facing 可依材料 AO，authored 使用作者 weight。核验 `ToonProfile.cpp`、`ToonProfileDefinitions.h`、`ToonProfileCommon.ush` 与 `BasePassPixelShader.usf`。固定 profile、default slot 与更换 profile 各测一次，再同时看 env 和 GI。

| 路径 | 读取及作用 | 验收证据 |
|---|---|---|
| Deferred 逐灯直接光 | 共享法线、光衰减、逐灯 ShadowTerms、Region 和脸光照遮罩。BSDF 求 diffuse、specular 与透射 | 本文多组真实截图、隔离镜面/几何阴影、12/11 另有 GPU 契约 |
| Backlit / SSS | `SubstrateToonSkinEvaluateBacklitTransmission` 使用 MFP 和 transmission shadow；factory 用 `max(MFP,0)×saturate(Scale)`。原始 MFP 判定 presence；opaque bottom diffusion 和非底层 SimpleVolume 分开 | 本文有 SSS 消融；每色通道与独立透射状态未单独抓图 |
| Env / IBL / AmbientCubemap | `SubstrateEvaluateForEnvLight` 读取 Slab diffuse/F0/roughness 和能量项；Profile 可改变 diffuse normal。反射用摘要而非直接手绘形状 | 按环境光和直接光分别核对 |
| Lumen Card Capture | `LumenCardBasePass.ush` 累积各闭包按权重的 diffuse/backface 摘要 | 需单独抓 Card Capture 与最终 GI |
| Lumen indirect | `LumenMaterial.ush`、`ToonLumenComposite.ush` 读取 Profile、kind 与可用 payload。Medium 降采样时按 GI pixel 映射；ScreenProbeGather 和 IrradianceFieldGather 均需覆盖 | 共享路径已核对。RadianceCache、ReSTIR、Reflections、AO 等组合要在实际配置验证 |
| Importance Sampling / RT material hit | Slab proposal 沿 diffuse/GGX 与 F0；fully-simplified hit 的 payload 写零，作者直接镜面无专用 Sample/PDF | 未验收 RT 像素与直接光逐项等价 |
| Path Tracing | `PathTracingSubstrate.ush` Slab 映射传统物理材质，读 B/F0/roughness/MFP；不执行桌面 raster 的脸分界和手绘高光 | 物理回退用于项目取舍；本次无 PT 独立截图 |
| GT7 | 在渲染输出端处理工作色域、高光压缩和曝光，近远景构图会改曝光测光 | 12/02 标定对照。先看线性，再看色调映射，不把同一画面差值当定量能量 |
