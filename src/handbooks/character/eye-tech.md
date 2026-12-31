# 眼睛 · 技术与管线

[开发者索引](index.md#开发者索引) · [美术操作](eye-art.md) · [影棚设置](overall.md#影棚与实拍条件)

## 当前角色配置

**双角色画册 · 2026-12-22**　[同机位看逆光](overall.md#同机位看逆光)

**参数对照 · Role002 · 2026-12-22**　[查看当前参数实拍](eye-art.md) · [各档输入、固定项与主光角度](media/lookdev/parameters.json)。同一组画面使用同一台相机和曝光。每个参数各拍两个档位，分别记录局部与整体。局部图为 1600 × 1200，整体图为 1280 × 1600。视频和 GIF 每秒切换一次档位。

Role001 的 `MI_Role001_eye01` 在槽 4，Role002 的 `MI_Role002_eye01` 在槽 5。两者共用 `M_Player_Eye_BSDF`，各自的 `SurfaceHighlightMaskTex` 绑定对应角色的 `eye01_Ref01`。

| Role001 | Role002 |
|---|---|
| ![Role001 · 眼睛](media/lookdev/Role001-eye.webp) | ![Role002 · 眼睛](media/lookdev/Role002-eye.webp) |

[双角色灰棚与配置](overall.md#双角色灰棚) · [逐实例参数读回](media/lookdev/configuration.json)

## 母材质接线与算法

## 1. 输入、资产与创建顺序

- 本次实拍中，Role001 的眼睛材质在槽 4，使用 `/Game/Players/Role001/Materials/MI_Role001_eye01`，基础材质为 `/GameMaterials/Material/Character/M_Player_Eye_BSDF`。先读组件真实绑定，再查实例父链和活动 shader。PBR 是 ClearCoat 对照母材质，旧 Painting 是开发阶段名称。
- UE 插件内容使用 `/GameMaterials`，运行时模块注册 `/GameShaders`。作者入口 `/GameShaders/Materials/EyeNPR.ush` 对应项目插件 `Shaders/Materials/EyeNPR.ush`，依赖 CustomCommonFunctions 等共享方法。
- 材质图读回 UV0、主 Custom 的返回色与 RGB Additional Output 名为 Specular，ToonEye BSDF 连接 Front Material。母材质 T3D 复核 Diffuse Albedo 取 Custom 默认输出，Specular 明确取 OutputIndex=1，AdditionalOutputs(0) 名为 Specular、类型 Float3。基础粗糙度、F0、coat coverage、coat roughness 来自四个 Exterior 参数。Normal、Bottom Normal、Emissive 留空。Base Custom Normal 取眼球方向贴图，经 Tangent → World、安全归一及顶点法线同半球校正。
- 插件 API、材质图和资产实例独立管理。移植时按“注册 shader mount → 安装 shader helper → 迁移引擎节点与编译器 → 创建/读回材质图 → 补网格与贴图 → 逐消费者验收”的顺序落地。

## 眼睛着色管线

```mermaid
flowchart TD
  A["UV0、Attr.R、视角与 IOR"] --> B["折射 UV 与虹膜深度"]
  B --> C["底色、虹膜内阴影、核心与辉光"]
  D["手绘亮点、贴图倒影、表层弧片"] --> E["叠加作者色、眼白与眼球阴影"]
  C --> E
  E --> F["DiffuseRGB · 默认输出"]
  E --> G["SpecularRGB · Additional Output 1"]
  F --> H["Substrate ToonEye BSDF"]
  G --> H
  I["世界空间基底法线、Exterior 参数"] --> H
  H --> J["Legacy / MIR 与 Substrate 数据读写"]
  J --> K["逐灯直接光与 SurfaceShadow"]
  J --> L["环境与间接光路径"]
  K --> M["场景颜色、曝光和 GT7"]
  L --> M
```

## 2. 作者层算法

| 处理 | 使用的空间与输入 | 输出与保护 |
|---|---|---|
| 折射 UV | UV0 转中心坐标并旋转 90°，由原始 UV 的 Attr.R 与 IOR、深度曲线/幅度计算视差，再反旋转回纹理空间 | 以折射 UV 采样底色和 Attr。根据 UV 轴、切线朝向、网格正面核对两眼移动方向 |
| 虹膜内光与辉光 | 折射 UV 极角和 Attr.R 径向量，核心亮度乘折射 Attr.B guide；辉光从扩宽的角/径范围计算 | 视深以厘米换算到米，根据 Mid/Range 混合从 1 到 Attr.A 的门控；Range=0 关闭距离介入 |
| 虹膜内阴影 | 折射 UV、Attr.R 与偏心距离；经过指数、倍率、强度钳制 | IrisShadowVisibility 仅乘基础虹膜/眼球颜色路径的区域，作者核心与辉光另行合成 |
| 眼球大阴影 | 原始 UV 中带 Offset、Squish、Size、Blend 的软边椭圆 | RGB 直乘；适用于最终作者色和作者高光，各乘一次。与真实灯 SurfaceShadow 和 ScleraColor 独立 |
| 眼白外缘 | 切线基竖直列转角色轴，横向按 Squish 缩放，以前向因子做范围过渡 | 与 ScleraColor 插值。轴为角色局部 X 右、Y 前、Z 上；角色镜像、旋转或换标准轴时复验 |
| 手绘外面高光 | 原始 UV、手绘 RGB 贴图、角度弯折、视差强度与缩放 | 与 Attr.R 的近边门控配合，减少亮片拉丝到眼球边缘 |
| 贴图倒影 | 原始 UV 变换、RGBA 贴图、视角跟随、Tint/brightness/opacity | 基础颜色读取 RGB 和 A，若要复制效果，先保留 straight alpha |
| 表面形状反光 | 原始 UV，独立线性 R 遮罩、变换、颜色、强度与透明度 | 与贴图倒影保持独立，可单独开关和验证 |

用以下变量检查合成，取 max 和乘阴影均按 RGB 通道。令 A 为带眼白处理的 Albedo，J 为虹膜内阴影，S 为眼球 RGB 阴影乘子，H 为外手绘高光，I 为核心内光与辉光，G 为折射 Attr.B，D 为眼白颜料混合之前取得的灰度亮度。表面弧片颜色/遮罩为 T/α，贴图倒影带透明度结果为 R。

```text
Base = A × J
Add = G × D + H + I
Eye = lerp(Base, T, α) + Add
SpecularRGB = (Add + T×α + max(R − Eye, 0)) × S
DiffuseRGB = lerp(Base, max(R, Eye), 0.2) × S
```

0.2 为作者亮部在 Diffuse 中的保留比例。SpecularRGB 在每灯路径累加，曝光、环境与色调映射还在后面。不能用 Emissive 补出同样的受光行为，或把整体称为严格能量守恒。

## 3. 编译、法线与存储

| 层级 | 定位入口 | 交付检查 |
|---|---|---|
| 节点、字节预算、着色特性 | `MaterialExpressionSubstrate.h/.cpp` 的 `UMaterialExpressionSubstrateToonEyeBSDF` | ToonEye 实例化为 Slab-compatible closure，维护独立 ToonEye second-roughness 模式/feature。避免用普通 ClearCoat 接相同贴图后以为取得同样的 direct |
| Legacy | `MaterialExpressionSubstrate.cpp` Compile、`HLSLMaterialTranslator.cpp::SubstrateToonEyeBSDF` | 验证生成 `SetSubstrateToonEyeSpecular`，RGB、Profile ID 和 promotion 保持同一签名；检查 Custom 实参和 Additional Output |
| MIR | `MaterialExpressionsToMIR.cpp::UMaterialExpressionSubstrateToonEyeBSDF::Build`，同名 final-normal helper | 深颜色、RGB 输出和两层法线分别验证。开启/关闭两个编译路径时分别查实际编译消息，默认桌面捕获不能证明两个编译器均经过 |
| 法线合成 | `CompileToonFinalNormalWS` | Base Custom Normal 是世界方向。接入 base 时 Normal 解读为该基底上的切线空间细节；未接 base 时遵守旧 normal-space 合同。Bottom Normal 是 coat 下层，需配套编译选项；项目当前镜头留空 |
| 写入读回 | `Substrate.ush::SetSubstrateToonEyeSpecular`、`SubstrateExport.ush`、`Substrate.ush` Unpack | complex tree 保存 authored RGB 为 R11G11B10F，一个独立 uint 保存 Profile ID。写读顺序及 closure 预算要配套变更。optimized mode 可表示身份，legacy/blendable/fully-simplified 路径需查降级 |
| 图混合 | Slab 的 Horizontal/Add、Vertical、Weight/Select | Horizontal/Add 同族保 Eye，混合不同材质族回通用 coated Slab；Vertical 以 Top 的 Eye 身份为准。独立检查各路径的 RGB、Profile slot 和预算触发的自动 blending |
| Profile 和 GI 数据 | `ToonProfile.h/.cpp`、`ToonProfileDefinitions.h`、`ToonProfileCommon.ush`、`ToonPayload` | Profile ID 消费图集项目默认和资产值；ToonPayload 表示 GI normal/weight/region，旧 SmoothNormal sidecar 已退役。角色本轮 Profile 无显式资产绑定，仍要核对 slot 0 |

## 4. 光照消费者与阴影

| 消费者 | 当前源码路径与含义  |
|---|--- |
| Raster Direct | `SubstrateEvaluation.ush` 调 `SubstrateToonEyeBSDF.ush::ToonEyeEvaluateDirectSpecular`。作者 RGB 乘实际 SurfaceShadow、灯色、衰减、强度和入射项。矩形灯重算 Lambert 辐照，其他路径可做 sphere-horizon wrap，NoL 下限和 scale 从当前 Profile 读  |
| 漫反射与 coat | 沿用 Slab reflective coupling，并用 ToonEye 专有折射角近似、Beer-Lambert 色透射、外层覆盖；作者高光替换 direct specular 项  |
| Env/IBL | 以 coated-Slab 的环境积分、roughness 与 BRDF 近似消费；不能据 direct 替换推断环境也会画相同反光  |
| Lumen | 屏幕完整 closure 读 Eye kind/Profile/Payload；聚合和随机抽样会减少信息；HWRT hit 走材质摘要  |
| RT/PT | 存储摘要、coat 和底部法线需单查。PT 有独立 `PATH_TRACING_SHADINGMODELID_TOONEYE`、`PathTracingSubstrateToonEye.ush` Prepare/Eval/Sample  |
| 实际阴影 | 跟随逐灯 ShadowMap；当前骨骼 Section 的投射/接收/自投排除独立配置。眼身份本身不会跳过动态影  |
| 支持与降级 | Forward、Mobile、legacy GBuffer、fully-simplified、Nanite 或不同平台需核对视图支持、分支和缓冲格式  |
