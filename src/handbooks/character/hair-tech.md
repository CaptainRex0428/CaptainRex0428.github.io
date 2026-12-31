# 头发 · 技术与管线

[开发者索引](index.md#开发者索引) · [美术操作](hair-art.md) · [影棚设置](overall.md#影棚与实拍条件)

## 当前角色配置

**双角色画册 · 2026-12-22**　[同机位看逆光](overall.md#同机位看逆光)

**参数对照 · Role002 · 2026-12-22**　[查看当前参数实拍](hair-art.md) · [各档输入、固定项与主光角度](media/lookdev/parameters.json)。同一组画面使用同一台相机和曝光。每个参数各拍两个档位，分别记录局部与整体。局部图为 1600 × 1200，整体图为 1280 × 1600。视频和 GIF 每秒切换一次档位。 Scatter、Backlit 和 ShadowIntensity 三组采用主光 Yaw 158°，其余采用 58°。

打开各自的 `MI_Role001_hair01`（槽 0）或 `MI_Role002_hair01`（槽 6）。按 Scatter、ShadowIntensity、Backlit 的顺序，Role001 的实拍值为 0.60、0、0.30，Role002 为 0.90、0.70、1.00。刘海随发片投射 Toon 阴影，并启用排除自阴影。

| Role001 | Role002 |
|---|---|
| ![Role001 · 头发](media/lookdev/Role001-hair.webp) | ![Role002 · 头发](media/lookdev/Role002-hair.webp) |

[双角色灰棚与配置](overall.md#双角色灰棚) · [逐实例参数读回](media/lookdev/configuration.json)

## 母材质接线与算法

## 1. 资产输入和灯光路径

从场景组件读实际 LOD、Section 和材质槽，沿实例的 Parent 找到 Front Material。确认发片走 `SubstrateToonHairCardBSDF`，再核对材质输入与受光函数。

```mermaid
flowchart LR
    A["发片网格、UV0/UV1、贴图与实例"] --> B["HairPBR.ush 和材质图"]
    B --> C["Tangent、Base Color、AO 和 HairCard BSDF"]
    B --> M["Opacity Mask、PDO 和可见几何"]
    C --> D["Legacy / MIR、Substrate 分类与打包"]
    D --> E["逐灯 HairShadingWithComponents"]
    D --> F["环境摘要 / Lumen 等消费者"]
    M --> G["逐灯几何与屏幕轮廓阴影"]
    G --> E
    E --> H["线性场景颜色、曝光和 GT7"]
    F --> H
```

`GameMaterials/Shaders/Materials/HairPBR.ush` 解出 Attr 的 R 深度、G 发束 ID、B UV0 AO、A 不透明度。根尖权重为 UV.y 上以 Position 为中心、Width 为宽度的 smoothstep。根尖色插值后乘 Brightness、按 ID 变化的明度和色偏、以及 `lerp(1, Attr.B, saturate(AOIntensityUV0))`。因此 UV0 AO 会改变 Base Color，随后影响所有消费该颜色的路径。Tangent 是 `normalize(lerp(TangentA,TangentB,ID)+TangentOffset)`，作为沿发丝方向进入 Hair shared basis。OpacityMask 来自 Attr.A 和视角/深度权重，PDO 为独立深度输出，桌面和移动在项目 shader 中走不同分支。要分别检查可见轮廓、深度与材质受光，避免靠抬高 Specular 去补破边。

## 2. 独立卡片法线、发丝方向和直接光

`MaterialExpressionSubstrate.cpp` 的 `UMaterialExpressionSubstrateToonHairCardBSDF::Compile` 与 `MaterialExpressionsToMIR.cpp` 的 MIR 入口独立传递 Tangent 与 WorldNormal。前者放入 Hair shared basis，后者是控制卡片受光的世界方向。迁移时用已知轴的资产检查空间和镜像，给两者误接同一输入会在侧光、双面片和发束交叠时暴露错误。组件启用普通阴影后，WorldNormal 仍只影响 BSDF，深度图遵循实际几何与 mask。

`SubstrateToonHairCardBSDF.ush` 计算 `N·L` 后产生两个可见性。普通分量使用 ±0.2 的平滑阈值，散射用 −0.6 到 +0.2 的较宽窗口，两者均按 `saturate(ShadowIntensity)` 从 1 插值：

- R、TT 等常规部分用 `min(NormalVisibility, AO)`。
- TRT 保留到 AO 上限。Scatter 保留到 `min(ScatterNormalVisibility, AO)`。实现先乘整体遮蔽，再用单独计算的 TRT 和散射补回差值，避免重复加瓣。
- TT 另乘视角边缘与逆光权重。WorldNormal 与 V 的点积取绝对值处理双面；BacklitRange 影响边缘范围，0 让此边缘权重归零。Backlit 还参与 R/TT/TRT 的原生相关背光调制。
- `SubstrateEvaluation.ush` 的 HairCard 分支传递本灯 `ShadowTerms`，包含 transmission shadow；旧的动态影清除 helper 在此次源码复核时只有定义。是否接收指定几何投影按第 5 步查看。

## 3. 环境散射和直接高光的职责

`SubstrateToonHairCardEvaluateEnv` 把 OutL 设为 WorldNormal，低频近似为 `saturate(BaseColor) × saturate(Scatter) × saturate(AO)`。通用 FGBuffer 临时把 Scatter 存在 `Metallic` 字段，此处含义仍是散射权重。环境低频沿用基础色，直接光中的发丝高光由 `HairShadingWithComponents` 求值。

## 4. AO 输入、量化与排查

`GetSubstrateToonHairCardBSDF` 以 `lerp(1, lerp(AOFloor, 1, AmbientOcclusion), AOStrength)` 生成 AO。默认 AmbientOcclusion=1、AOStrength=1、AOFloor=0.25。输入钳制后才合成。原生 Hair 两个 data word 保持原合同，HairCard 增加卡片法线 word 和 controls word；非 blendable 路径另有 ToonPayload。当前 AO 存控件字的高 7 bit，写入的是 (1-AO) 的 UNORM7，读回恢复可见性；全零旧高位自然解为无遮挡。在改位段或字数前核对 `Substrate.ush` 的 pack/unpack、`SubstrateExport.ush` 常规导出和 WriteHair、预算与 feature/kind 分类。Material Debug 看到 kind Hair 之后还要读 HairCard 标记；RT/PT、Forward、Lumen 或 Mobile 按各自消费者验证。

## 5. 发影、逐灯配对和 LOD

投射与接收分开设置。Skeletal Mesh Editor 的 LOD Section 上先开 **Cast Shadows** 才能开 **Cast Toon Shadows**。接收方勾 **Receive Shadows** 后选择 **Geometry Only**（保留合格 caster 的几何影）或 **Toon Preferred**（本组配对 caster 用 Toon 轮廓替换几何影），**Exclude Self** 独立控制同 Section 自投。配置路径为 PersonaMeshDetails、ToonShadowAssetUserData/SkeletalMesh 序列化、SkeletalMeshLODRenderData、SkeletalMeshSceneProxy、MeshBatch。确认发片与脸进同一 Toon 角色组，灯通道和照射范围匹配。两个独立 Actor 可保留普通互投，Toon 屏幕轮廓仍需实际同组。

`ShadowSetup.cpp` 按灯收集过滤 Section 几何影，方向光满足条件可复用 Dynamic Inset 公共深度并分区排除。Toon Preferred 的 caster 几何替换覆盖方向光、点光、聚光，Rect 不在替换条件。该阶段要核对局部光的屏幕方向、预算退化、独立角色与地面等外部几何是否仍保留。接收开关由 Section 经过 BasePass/GBuffer 与光源入口消费。

`ToonShadowRendering.cpp` 的 `PrepareToonShadowSectionDraws` 和 `CompositeToonShadowMasks` 为每灯划分接收区和 stencil 页。新版在 `ToonShadowProjection.usf::ProjectVS` 直接偏移 caster clip-space 顶点，按接收区参考尺寸、投影、视深和屏幕光向计算位移。ProjectPS 复用深度材质来保留 WPO、Masked、PDO 相关语义，比较源与接收视深和局部深度梯度，窄深度过渡写单 bit stencil 时加确定性抖动。合成 `ToonShadowComposite.usf` 只在同接收 tag 范围过滤；写本灯 B 可见性，局部光 Hair 透射另使用 A。旧的从偏移点倒查可见 caster 模式已经替换。现行仍限制桌面支持的延迟透视、非 Nanite 和相关视图路径。未用旧的普通灯或离屏样例推断所有新版路径。

## 6. 可选发束描边 Overlay 的作者管线

发束内线与外轮廓由 Unlit、Translucent、Two Sided 的 Overlay 材质承担，支持 Skeletal Mesh，并在组件的 `material_slots_overlay_material` 里绑到实际头发槽。它与基础 HairCard BSDF、Section 几何/Toon 投影各自独立。原型使用发片 Attr 与作者制作的 HairOutlineField 两条纹理输入。WPO 负责受控深度处理，黑线颜色走 Emissive 并处理预曝光，Opacity 分别计算内线、外线，再按开关合成成一个 Overlay mask。试验调整过纹理的 mip 选择、mask 的导数抗锯齿、远处淡出、层间简化、线宽限制、头顶的根部淡出和深度偏置。透明 overlay 的排序、叠层与性能需和生产镜头一起检查。

## 各阶段的输入、输出和检查点

| 阶段 | 精确契约与常见踩坑 | 源码入口 |
|---|---|---|
| 项目着色材质 | 插件 GameMaterials 注册 `/GameShaders`。HairPBR Custom 使用 AdditionalOutputs，主 return 为零。桌面 Masked/OpacityMask 与 PDO 属覆盖/深度语义，DitherOpacityMask 是材质选项，和作者函数里的 AnimatedDither 开关独立 | GameMaterials.cpp、HairPBR.ush、材质图的 Front Material |
| 普通 Hair | Hair BSDF type、原生 Hair 8B 数据、Tangent shared basis、R/TT/TRT/散射。普通 Hair 不读取 HairCard extra words。用于回退与对照 | `GetSubstrateHairBSDF` / `HairBsdf.ush` / `EvaluateEnvHair` |
| Slab ToonHair | 独立 Slab flag、色阶/高光和透射/SSS、实际 ToonProfile 绑定。与 HairCard 可同属 Hair kind，但没有共用 ABI。对照 Slab specular/normal 作者层，不把发片 TT/AO 节点直接套过去 | `SubstrateToonHairBSDF.ush`、`GetSubstrateToonHairBSDF`、ToonProfile 资产 |
| HairCard Legacy | 节点 13 口，译码按 FExpressionInput 成员核对。Compile 生成 Tangent、WorldNormal、scalar，再由 FMaterialCompiler 到 HLSL translator，基础/提升两路同步到同一工厂。断接 BaseColor 默认黑，MIR 为 .18。生产应显式接基础色 | MaterialExpressionSubstrate.cpp → MaterialCompiler.h → HLSLMaterialTranslator.cpp |
| HairCard MIR | MIR `FExternSimpleHLSL` 生成同一个 factory，最后 promotion；检查 fully-simplified graph。两套方向转换与共享基向不同于 UI 顺序。WorldNormal 断开时用顶点世界法线，切线仍进入 shared basis | MaterialExpressionsToMIR.cpp、MaterialIRModuleBuilder.cpp |
| 类型与预算 | 现行 Hair 类型 + Hair + Toon 组合特征；Select 仍按实参验证，Weight、一般 Horizontal/Vertical/Add、Decal 不对 HairCard 放开。持久 Hair header 标记 bit16，额外 data 由编译预算同步。非 blendable closure 20B，格式0的 HairCard 写分支16B，另有4B header，TopLayer不包含在这20B。标准 legacy MRT 可降为普通 Hair 表示 | SubstrateTranslatorCommon.cpp、SubstrateExport.ush、Substrate.ush |
| 写入/解码 | Data1 BaseColor gamma2 RGB +线性 Roughness，Data2 Scatter/Specular/Backlit/complex 标志，Data3 oct 表面法线，Data4 Intensity[0..7]、Range FP16[8..23]、presence[24]、反向 AO[25..31]，Data5 为非 blendable ToonPayload。缺 presence 用 Range=.5。检查普通 writer 与 WriteHair 双入口、decoder 与 Debug GPU/CPU 一起映射 | PackSubstrateOut、WriteHair、UnpackSubstrateBSDF、SubstrateVisualizeDefinitions.h |
| Direct | Deferred 保留完整 HairCard controls，逐灯遮挡和灯衰减有效。Inline Forward 有条件共用求值，Mobile 还受平台、FASTPATH、permutation 挡位影响。普通 Hair 保持原逻辑 | SubstrateDeferredLighting.ush、SubstrateEvaluation.ush、SubstrateForwardLighting.ush、SubstrateMobileForwardLighting.ush |
| Env / 反射环境 / 烘焙前置 | HairCard 环境主要低频 BaseColor × Scatter × AO，OutL=表面法线。ReflectionEnvironment/预计算经 Env 查看完整哪一层读了 AO；根 AO、bent normal 和 Header AO 可另乘。GPU Lightmass 有专用材质导出，走摘要 | SubstrateToonHairCardBSDF.ush、ReflectionEnvironmentPixelShader.usf、SubstrateExport.ush、PathTracingGPULightmassMaterialHitShader.usf |
| Lumen | ToonPayload 编码 oct 世界法线、权重、区域，未合法连接保持 0。HairCard 专用 Data3 不会自动生成 ToonPayload。共享 Profile 法线 resolver 使用 kind 与 payload；HairCard 无逐材质 Profile 输入，消费者可能读默认 slot。Surface Cache 主要是 Env/fully-rough 摘要，probe、Screen Space 与 composite 使用不同方向/权重；用调试图逐阶段核对 | BasePassPixelShader.usf、ToonLumenCommon.ush、LumenMaterial.ush、LumenCardBasePass.ush、DiffuseIndirectComposite.usf |
| HWRT | Closest hit 的 PackSubstrateOut 可打包 Ns/I/Range/A，但调用显式传 ToonPayload=0，不能带出 BasePass 自定义 GI 法线。标准 RT Direct 可解头后调共同直接光；Lumen HWRT 常用 fully-rough 摘要。保证精简 container、CPU 挂载 payload 字节数以及绑定一致 | RayTracingMaterialHitShaders.usf、RayTracingLightingMS.usf、RayTracingSkyLightRGS.usf、LumenHardwareRayTracingCommon.ush |
| PT | 独立 HairCard ID=11，透射归 Hair。PT 翻译只带颜色/纵横粗糙或散射、Specular 和 primitive UV 等原生近似数据，sample/eval 调原生 Hair；不承诺 Ns、shadow intensity、TT range、AO、ToonPayload 迁移为 PT 风格 | PathTracingCommon.ush、PathTracingMaterialHitShader.usf、PathTracingMaterialSampling.ush、PathTracingToonHairCard.ush |
| 渲染摘要 | TopLayer 对 Hair 多为纤维轴，SSR、采样材质、MegaLights 按实际是否携 closure index 重读完整 BSDF 来判定能力。当前只用摘要不能恢复完整 controls。专项 04 章记录 sample summary type 写/读可能不对称，未做运行归因 | SubstrateMaterialSampling.ush、MegaLightsMaterial.ush、LumenMaterial.ush |

画册覆盖文中列出的桌面实时路径，RT、PT、Mobile、MegaLights、全部构建与 cook 由迁移团队逐一补验。

## 移植和回归交接

| 检查 | 验收输出 |
|---|---|
| 母材质、实例、测试关卡绑定 | 记录 Object Path、材质槽与 LOD Section，导出实际节点 Pin/参数/UV 读回，检查重开后仍一致 |
| Front Material 生产与编译 | 匹配 C++ HLSL translator 与 MIR，目标平台构建，保存后新进程编译；检查普通 Hair 和其他 closure 兼容 |
| Direct 与 Env | 固定曝光做太阳四向、点光及环境单独测试。再用 TT、TRT、Scatter 和 AO 的单变量档位区分复合差异 |
| 阴影身份 | 脸自身、发投脸、外物投脸、地面既有阴影各设观察区域；测试两角度、跨角色、同槽多 Section、LOD、保存与 cook |
| 性能/路径 | 确认 Shader Platform、deferred/forward、非 Nanite 或实际支持范围。记录 pass、显存、GPU 计时与多角色预算 |
| 交付证据 | 实机保存 A/B/A 原帧、灯、曝光、参数与进程退出结果；早期记录仅用于复现。当前实拍覆盖范围见本页逐项对照，目标平台仍需独立验收 |
