# 角色整体效果与编辑器

[开发者索引](index.md#开发者索引) · [头发](hair-art.md) · [皮肤](skin-art.md) · [眼睛](eye-art.md)

## 双角色灰棚

2026-12-22 · GT7 关卡 `L_GT7_LookDev_Gray_ArtisticV2` · [Role001 扫光](media/lookdev/Role001.mp4) · [Role002 扫光](media/lookdev/Role002.mp4) · [四个光位](#同机位看逆光) · [影棚设置](#影棚与实拍条件)

### 角色配置

两个角色的组件都启用 Toon Character 与 Cast Shadow，Toon Shadow Role Source 都为 Asset。下表按各自网格的 LOD0 Section 列出。编辑时核对槽名和角色的材质实例，尤其要区分普通投影、Toon 投射角色和排除自阴影这三个设置。

**Role002**　[跳至 Role001](#role001-配置)

| Section / 槽 | 材质实例 | 普通投影 | Toon 投射角色 | 排除自阴影 |
|---|---|---|---|---|
| 0 / 0 | `MI_Role002_body03` | 开 | `None` | 关 |
| 1 / 1 | `MI_Role002_body01` | 开 | `None` | 关 |
| 2 / 2 | `MI_Role002_skin01` | 开 | `None` | 关 |
| 3 / 3 | `MI_Role002_body02` | 开 | `None` | 关 |
| 4 / 4 | `MI_Role002_face01` | 开 | `None` | 开 |
| 5 / 5 | `MI_Role002_eye01` | 开 | `None` | 关 |
| 6 / 6 | `MI_Role002_hair01` | 开 | `Caster` | 开 |
| 7 / 7 | `MI_Role002_prop01` | 开 | `None` | 关 |

[角色材质参数、父级、灯光与逐景别相机读回](media/lookdev/configuration.json)

### Role001 配置

服装使用原装备母材质。若衣服发黑，先查 `body01`、`body03` 的 Texture Set 绑定。本次实拍的底色、法线和遮罩都是 2048 × 2048。`body01` 使用 Masked，裁切阈值 0.5。若继承母材质的半透明模式，袖口和长袜会出现三角形穿插。

| Section / 槽 | 材质实例 | 普通投影 | Toon 投射角色 | 排除自阴影 |
|---|---|---|---|---|
| 0 / 0 | `MI_Role001_hair01` | 开 | `Caster` | 开 |
| 1 / 1 | `MI_Role001_prop01` | 开 | `None` | 关 |
| 2 / 2 | `MI_Role001_prop02` | 开 | `None` | 关 |
| 3 / 3 | `MI_Role001_face01` | 开 | `None` | 开 |
| 4 / 4 | `MI_Role001_eye01` | 开 | `None` | 关 |
| 5 / 5 | `MI_Role001_body01` | 开 | `None` | 关 |
| 6 / 6 | `MI_Role001_body03` | 开 | `None` | 关 |
| 7 / 7 | `MI_Role001_skin01` | 开 | `None` | 关 |

### 双角色景别对照

两位角色使用同一机位和曝光。点击图片查看原图。

| 景别 | Role001 | Role002 |
|---|---|---|
| 头像 | ![Role001 · 头像](media/lookdev/Role001-head.webp) | ![Role002 · 头像](media/lookdev/Role002-head.webp) |
| 胸像 | ![Role001 · 胸像](media/lookdev/Role001-bust.webp) | ![Role002 · 胸像](media/lookdev/Role002-bust.webp) |
| 腰像 | ![Role001 · 腰像](media/lookdev/Role001-waist.webp) | ![Role002 · 腰像](media/lookdev/Role002-waist.webp) |
| 全身 | ![Role001 · 全身](media/lookdev/Role001-full.webp) | ![Role002 · 全身](media/lookdev/Role002-full.webp) |
| 腿部 | ![Role001 · 腿部](media/lookdev/Role001-leg.webp) | ![Role002 · 腿部](media/lookdev/Role002-leg.webp) |
| 头发 | ![Role001 · 头发](media/lookdev/Role001-hair.webp) | ![Role002 · 头发](media/lookdev/Role002-hair.webp) |
| 面部皮肤 | ![Role001 · 面部皮肤](media/lookdev/Role001-face.webp) | ![Role002 · 面部皮肤](media/lookdev/Role002-face.webp) |
| 眼睛 | ![Role001 · 眼睛](media/lookdev/Role001-eye.webp) | ![Role002 · 眼睛](media/lookdev/Role002-eye.webp) |

| 胸像主光扫过 360° | 视频 | 动图 |
|---|---|---|
| Role001 | [播放 MP4](media/lookdev/Role001.mp4) | [打开 GIF](media/lookdev/Role001.gif) |
| Role002 | [播放 MP4](media/lookdev/Role002.mp4) | [打开 GIF](media/lookdev/Role002.gif) |

### 影棚与实拍条件

地面与背板使用受光的哑光材质。Base Color 三个通道均为线性 0.18，Roughness 为 1，Metallic 和 Specular 为 0。GT7 色调映射和布光会改变背景的画面灰度。复拍时先设材质，再锁曝光。

主光 2500 lx，初始 Yaw 58°、Pitch −9°。保留关卡背光，在展示棚启用 RectLight2 作柔和补光，强度 2200，宽高各 100 cm，关闭该灯投影。两个角色的曝光上下限均为 EV100 10.3。胸像扫光的视场角为 18.5°，主光每 2° 实拍一帧。原片为 2880 × 3600，缩采样到 1920 × 2400。0° 与 360° 用于核对首尾，视频以 30 fps 播放 180 帧，每圈 6 秒。GIF 使用 960 × 1200、25 fps。查看发丝与帽沿时优先打开 MP4 或静态原图。

灰棚背板关闭 Cast Shadow，地面与角色按原配置投影。背板若参与投影，主光转到角色背后时会被墙挡住。拍摄时固定时间采样序列，使用 100% 内部渲染比例和 TAA，关闭运动模糊。

### 同机位看逆光

下图仅旋转主光，矩形补光与背光固定。看帽檐下的明暗过渡、两鬓的亮度和眼睛里的高光。角度为方向光在关卡中的 Yaw。

| 主光 | Role001 | Role002 |
|---|---|---|
| 正光 0° | ![Role001 · 正光 0°](media/lookdev/Role001-front.webp) | ![Role002 · 正光 0°](media/lookdev/Role002-front.webp) |
| 侧光 90° | ![Role001 · 侧光 90°](media/lookdev/Role001-side.webp) | ![Role002 · 侧光 90°](media/lookdev/Role002-side.webp) |
| 逆光 171° | ![Role001 · 逆光 171°](media/lookdev/Role001-back.webp) | ![Role002 · 逆光 171°](media/lookdev/Role002-back.webp) |
| 侧逆光 −128° | ![Role001 · 侧逆光 −128°](media/lookdev/Role001-rim.webp) | ![Role002 · 侧逆光 −128°](media/lookdev/Role002-rim.webp) |

[Role001 完整扫光](media/lookdev/Role001.mp4) · [Role002 完整扫光](media/lookdev/Role002.mp4) · [参数档位与固定条件](media/lookdev/parameters.json)

双角色画册与扫光使用 12 月 22 日已保存的角色材质。复现时请核对[角色配置](media/lookdev/configuration.json)中的引擎提交、着色器摘要和展示棚灯光。119 组调参对照使用同一灰棚中的 Role002。每次只在临时动态实例上设置两个档位，拍完恢复材质。
