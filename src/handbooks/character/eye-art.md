# 眼睛 · 美术手册

[角色画册](index.md) · [Role001 扫光](media/lookdev/Role001.mp4) · [Role002 扫光](media/lookdev/Role002.mp4) · [技术与管线](eye-tech.md)

## 当前角色配置

打开 `MI_Role002_eye01`，先定虹膜和眼白，再调手绘亮点、倒影和表面弧光。亮点贴图按 `Hightlight` 搜索。

母材质为 `M_Player_Eye_BSDF`，`SurfaceHighlightMaskTex` 绑定角色的 `eye01_Ref01`。

记下原值，搜索参数名并勾选覆盖。取消勾选会恢复父级设置。点两档示例看局部，点「整体」看搭配。色值为线性 RGBA。

[角色配置](overall.md#双角色灰棚) · [Role001 近景](media/lookdev/Role001-eye.webp) · [Role002 近景](media/lookdev/Role002-eye.webp)

## 虹膜与视差

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **虹膜底色与纹理**<br>`Basecolor` | 换图后看瞳孔轮廓、虹膜的放射纹和眼白底色。 | [雾蓝](media/lookdev/cards/e01/near-0.webp) → [冰蓝](media/lookdev/cards/e01/near-1.webp)<br>T_Role002_eye01_BaseColor<br>T_ToonEye_Basecolor<br>[整体一](media/lookdev/cards/e01/look-0.webp) · [整体二](media/lookdev/cards/e01/look-1.webp)<br>[动图](media/lookdev/cards/e01/move.gif) · [视频](media/lookdev/cards/e01/move.mp4) | 转头时白点钉在虹膜上，擦掉底图里的白点，改画到手绘高光层。 |
| **虹膜分区贴图**<br>`Attr` | 换图后斜看瞳孔深浅和亮纹分布。红通道管深度，蓝通道引导内光。 | [放射纹](media/lookdev/cards/e02/near-0.webp) → [环状亮纹](media/lookdev/cards/e02/near-1.webp)<br>T_Role002_eye01_Attr<br>T_ToonEye_Attr<br>[整体一](media/lookdev/cards/e02/look-0.webp) · [整体二](media/lookdev/cards/e02/look-1.webp)<br>[动图](media/lookdev/cards/e02/move.gif) · [视频](media/lookdev/cards/e02/move.mp4) | 远看虹膜突然变暗，检查透明通道，把想保留内光的区域画亮。 |
| **虹膜折射率**<br>`IrisIOR` | 调高或调低折射率时，从侧面看瞳孔相对虹膜外圈的位置和形状。 | [1.2](media/lookdev/cards/e03/near-0.webp) → [1.78](media/lookdev/cards/e03/near-1.webp)<br>[整体一](media/lookdev/cards/e03/look-0.webp) · [整体二](media/lookdev/cards/e03/look-1.webp)<br>[动图](media/lookdev/cards/e03/move.gif) · [视频](media/lookdev/cards/e03/move.mp4) | 侧视瞳孔变形，先恢复原折射率，再小幅减小虹膜深度。 |
| **虹膜深度曲线**<br>`IrisDepthCurveExponent` | 调大后，虹膜中段的花纹随视角移动得更多，位移到外圈才迅速减弱。 | [0.52](media/lookdev/cards/e04/near-0.webp) → [2.2](media/lookdev/cards/e04/near-1.webp)<br>[整体一](media/lookdev/cards/e04/look-0.webp) · [整体二](media/lookdev/cards/e04/look-1.webp)<br>[动图](media/lookdev/cards/e04/move.gif) · [视频](media/lookdev/cards/e04/move.mp4) | 放射纹挤在外圈，调低曲线指数，让纹路逐渐过渡。 |
| **虹膜视差幅度**<br>`IrisDepthScale` | 调大后斜看，瞳孔与外圈的相对位移更明显。设为零会消除这层视差。 | [0.15](media/lookdev/cards/e05/near-0.webp) → [0.7](media/lookdev/cards/e05/near-1.webp)<br>[整体一](media/lookdev/cards/e05/look-0.webp) · [整体二](media/lookdev/cards/e05/look-1.webp)<br>[动图](media/lookdev/cards/e05/move.gif) · [视频](media/lookdev/cards/e05/move.mp4) | 转头后瞳孔快贴到外圈，降低幅度，留出完整的一圈虹膜。 |

## 内光与光晕

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **虹膜内光亮度**<br>`IrisLightIntensity` | 调大后，虹膜亮带中由属性图蓝通道标出的细纹更亮。 | [1](media/lookdev/cards/e06/near-0.webp) → [7.4](media/lookdev/cards/e06/near-1.webp)<br>[整体一](media/lookdev/cards/e06/look-0.webp) · [整体二](media/lookdev/cards/e06/look-1.webp)<br>[动图](media/lookdev/cards/e06/move.gif) · [视频](media/lookdev/cards/e06/move.mp4) | 亮带断成几段，先看亮带是否对准蓝通道的亮纹，再补齐缺失的纹路。 |
| **内光环绕位置**<br>`IrisLightAngleMid` | 调整后，亮带和光晕一起绕瞳孔转。看最亮处落在哪一段虹膜上。 | [0.34](media/lookdev/cards/e07/near-0.webp) → [0.64](media/lookdev/cards/e07/near-1.webp)<br>[整体一](media/lookdev/cards/e07/look-0.webp) · [整体二](media/lookdev/cards/e07/look-1.webp)<br>[动图](media/lookdev/cards/e07/move.gif) · [视频](media/lookdev/cards/e07/move.mp4) | 亮段总被上眼睑挡住，旋到露出的虹膜区域，避开手绘白点。 |
| **内光带厚度**<br>`IrisLightDistanceLength` | 调大后，亮带沿瞳孔到外圈的方向加厚。设为零会连同光晕一起消失。 | [0.17](media/lookdev/cards/e08/near-0.webp) → [0.53](media/lookdev/cards/e08/near-1.webp)<br>[整体一](media/lookdev/cards/e08/look-0.webp) · [整体二](media/lookdev/cards/e08/look-1.webp)<br>[动图](media/lookdev/cards/e08/move.gif) · [视频](media/lookdev/cards/e08/move.mp4) | 亮带铺满虹膜，调小厚度，保留瞳孔边和外圈的暗色。 |
| **内光弧长**<br>`IrisLightAngleDistance` | 调大后，亮带沿虹膜圆周延长，最大可连成整圈。 | [0.19](media/lookdev/cards/e09/near-0.webp) → [0.79](media/lookdev/cards/e09/near-1.webp)<br>[整体一](media/lookdev/cards/e09/look-0.webp) · [整体二](media/lookdev/cards/e09/look-1.webp)<br>[动图](media/lookdev/cards/e09/move.gif) · [视频](media/lookdev/cards/e09/move.mp4) | 亮带像一圈发光描边，缩短弧长，留一段暗面衬出亮部。 |
| **虹膜光晕亮度**<br>`IrisGlowIntensity` | 调大后，亮带周围泛起的柔光更亮。设为零仍保留内光细纹。 | [0.34](media/lookdev/cards/e10/near-0.webp) → [2.15](media/lookdev/cards/e10/near-1.webp)<br>[整体一](media/lookdev/cards/e10/look-0.webp) · [整体二](media/lookdev/cards/e10/look-1.webp)<br>[动图](media/lookdev/cards/e10/move.gif) · [视频](media/lookdev/cards/e10/move.mp4) | 放射纹像蒙了一层白雾，减弱光晕，留住纹路之间的暗色。 |
| **虹膜光晕范围**<br>`IrisGlowScale` | 调大后，光晕沿圆周和半径同时铺开，亮带本身的宽度不变。 | [0.26](media/lookdev/cards/e11/near-0.webp) → [0.81](media/lookdev/cards/e11/near-1.webp)<br>[整体一](media/lookdev/cards/e11/look-0.webp) · [整体二](media/lookdev/cards/e11/look-1.webp)<br>[动图](media/lookdev/cards/e11/move.gif) · [视频](media/lookdev/cards/e11/move.mp4) | 光晕盖到瞳孔边，缩小范围，让柔光贴着亮带。 |
| **光晕边缘衰减**<br>`IrisGlowFalloff` | 调大后，离亮带中心越远暗得越快，光晕会收紧。 | [0.75](media/lookdev/cards/e12/near-0.webp) → [2.6](media/lookdev/cards/e12/near-1.webp)<br>[整体一](media/lookdev/cards/e12/look-0.webp) · [整体二](media/lookdev/cards/e12/look-1.webp)<br>[动图](media/lookdev/cards/e12/move.gif) · [视频](media/lookdev/cards/e12/move.mp4) | 柔光缩成孤立的亮斑，降低衰减，让亮斑边缘融入虹膜底色。 |
| **内光径向位置**<br>`IrisLightDistanceMid` | 调大后，亮带和光晕沿虹膜半径向外圈移动。 | [0.44](media/lookdev/cards/e13/near-0.webp) → [0.8](media/lookdev/cards/e13/near-1.webp)<br>[整体一](media/lookdev/cards/e13/look-0.webp) · [整体二](media/lookdev/cards/e13/look-1.webp)<br>[动图](media/lookdev/cards/e13/move.gif) · [视频](media/lookdev/cards/e13/move.mp4) | 亮带挤到虹膜外圈只剩一条细线，把中心往瞳孔方向收。 |
| **内光随视角转动**<br>`IrisLightViewRotation` | 数值离零越远，斜看时亮带绕瞳孔转得越多。正负号控制转向。 | [-0.55](media/lookdev/cards/e14/near-0.webp) → [0.55](media/lookdev/cards/e14/near-1.webp)<br>[整体一](media/lookdev/cards/e14/look-0.webp) · [整体二](media/lookdev/cards/e14/look-1.webp)<br>[动图](media/lookdev/cards/e14/move.gif) · [视频](media/lookdev/cards/e14/move.mp4) | 转头时亮带偏离原来那簇纹路，把数值往零调，减小转幅。 |
| **内光渐变中心**<br>`IrisDistanceMid` | 启用距离渐变后，调大可把内光渐暗的过渡中心推向远处。 | [0.21](media/lookdev/cards/e15/near-0.webp) → [0.85](media/lookdev/cards/e15/near-1.webp)<br>[整体一](media/lookdev/cards/e15/look-0.webp) · [整体二](media/lookdev/cards/e15/look-1.webp)<br>[动图](media/lookdev/cards/e15/move.gif) · [视频](media/lookdev/cards/e15/move.mp4) | 拉远一点内光就淡了，把过渡中心推远，让近景多保留些亮纹。 |
| **内光远近过渡**<br>`IrisDistanceRange` | 调大后，拉远时内光变化更缓。设为零则忽略属性图透明通道的距离遮罩。 | [0.12](media/lookdev/cards/e16/near-0.webp) → [0.84](media/lookdev/cards/e16/near-1.webp)<br>[整体一](media/lookdev/cards/e16/look-0.webp) · [整体二](media/lookdev/cards/e16/look-1.webp)<br>[动图](media/lookdev/cards/e16/move.gif) · [视频](media/lookdev/cards/e16/move.mp4) | 远近切换时虹膜忽明忽暗，增大过渡宽度，让内光逐渐淡出。 |

## 虹膜明暗

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **虹膜暗部深浅**<br>`IrisShadowIntensity` | 调大后，虹膜底色的暗部加深，留意放射纹和外圈的层次。 | [0.25](media/lookdev/cards/e17/near-0.webp) → [1](media/lookdev/cards/e17/near-1.webp)<br>[整体一](media/lookdev/cards/e17/look-0.webp) · [整体二](media/lookdev/cards/e17/look-1.webp)<br>[动图](media/lookdev/cards/e17/move.gif) · [视频](media/lookdev/cards/e17/move.mp4) | 外圈与瞳孔糊成一片，减弱暗部，让两者之间重新露出虹膜颜色。 |
| **虹膜明暗横移**<br>`IrisShadowOffsetX` | 横向移动虹膜内阴影的中心。靠近中心的一侧能保留更多底色。 | [-0.14](media/lookdev/cards/e18/near-0.webp) → [0.14](media/lookdev/cards/e18/near-1.webp)<br>[整体一](media/lookdev/cards/e18/look-0.webp) · [整体二](media/lookdev/cards/e18/look-1.webp)<br>[动图](media/lookdev/cards/e18/move.gif) · [视频](media/lookdev/cards/e18/move.mp4) | 一侧放射纹全被压暗，把中心往暗侧移，找回那一侧的纹理。 |
| **虹膜明暗纵移**<br>`IrisShadowOffsetY` | 纵向移动虹膜内阴影的中心，看瞳孔上下的放射纹哪一边更清晰。 | [-0.12](media/lookdev/cards/e19/near-0.webp) → [0.2](media/lookdev/cards/e19/near-1.webp)<br>[整体一](media/lookdev/cards/e19/look-0.webp) · [整体二](media/lookdev/cards/e19/look-1.webp)<br>[动图](media/lookdev/cards/e19/move.gif) · [视频](media/lookdev/cards/e19/move.mp4) | 虹膜露出的部分过暗，把中心移向露出的纹路，避开眼睑遮住的区域。 |
| **虹膜暗部曲线**<br>`IrisShadowContrastExponent` | 调大指数后，中心附近保留更多底色，暗部更集中在外缘。 | [1.05](media/lookdev/cards/e20/near-0.webp) → [3.6](media/lookdev/cards/e20/near-1.webp)<br>[整体一](media/lookdev/cards/e20/look-0.webp) · [整体二](media/lookdev/cards/e20/look-1.webp)<br>[动图](media/lookdev/cards/e20/move.gif) · [视频](media/lookdev/cards/e20/move.mp4) | 外圈暗边过于突兀，降低指数，让中间色逐渐过渡到暗边。 |
| **虹膜暗化倍率**<br>`IrisShadowContrastMultiplier` | 调大后，偏离中心的区域更快变暗，外圈最容易失去细节。 | [0.16](media/lookdev/cards/e21/near-0.webp) → [0.68](media/lookdev/cards/e21/near-1.webp)<br>[整体一](media/lookdev/cards/e21/look-0.webp) · [整体二](media/lookdev/cards/e21/look-1.webp)<br>[动图](media/lookdev/cards/e21/move.gif) · [视频](media/lookdev/cards/e21/move.mp4) | 外圈黑成一整块，降低倍率，直到能分清边缘花纹。 |

## 眼睑阴影

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **眼球阴影浓度**<br>`EyeShadowIntensity` | 调大后，阴影色对眼白、虹膜和亮片的影响都更强，留意眼睑下方。 | [0.38](media/lookdev/cards/e22/near-0.webp) → [0.99](media/lookdev/cards/e22/near-1.webp)<br>[整体一](media/lookdev/cards/e22/look-0.webp) · [整体二](media/lookdev/cards/e22/look-1.webp)<br>[动图](media/lookdev/cards/e22/move.gif) · [视频](media/lookdev/cards/e22/move.mp4) | 眼睑下的亮点被压没，降低浓度，保留暗部里的微弱反光。 |
| **眼球亮区横移**<br>`EyeShadowOffsetX` | 横向移动椭圆亮区，观察内外眼角的阴影覆盖是否均衡。 | [-0.2](media/lookdev/cards/e23/near-0.webp) → [0.2](media/lookdev/cards/e23/near-1.webp)<br>[整体一](media/lookdev/cards/e23/look-0.webp) · [整体二](media/lookdev/cards/e23/look-1.webp)<br>[动图](media/lookdev/cards/e23/move.gif) · [视频](media/lookdev/cards/e23/move.mp4) | 一个眼角有突兀的黑块，把亮区中心稍微移向这个眼角。 |
| **眼球亮区纵移**<br>`EyeShadowOffsetY` | 纵向移动椭圆亮区，观察亮暗分界与眼睑之间的距离。 | [0.21](media/lookdev/cards/e24/near-0.webp) → [0.62](media/lookdev/cards/e24/near-1.webp)<br>[整体一](media/lookdev/cards/e24/look-0.webp) · [整体二](media/lookdev/cards/e24/look-1.webp)<br>[动图](media/lookdev/cards/e24/move.gif) · [视频](media/lookdev/cards/e24/move.mp4) | 阴影压到瞳孔中间，把亮区移向被遮住的部分，让暗边贴近眼睑。 |
| **眼球亮区宽度**<br>`EyeShadowSquish` | 调大后，椭圆亮区横向展开，眼角的阴影变窄。 | [0.86](media/lookdev/cards/e25/near-0.webp) → [1.38](media/lookdev/cards/e25/near-1.webp)<br>[整体一](media/lookdev/cards/e25/look-0.webp) · [整体二](media/lookdev/cards/e25/look-1.webp)<br>[动图](media/lookdev/cards/e25/move.gif) · [视频](media/lookdev/cards/e25/move.mp4) | 两侧眼白亮得像平面，把宽度收窄一些，恢复眼角的暗部。 |
| **眼球亮区大小**<br>`EyeShadowSize` | 调大后，椭圆亮区向四周扩大，暗部退向眼球边缘。 | [0.74](media/lookdev/cards/e26/near-0.webp) → [1.04](media/lookdev/cards/e26/near-1.webp)<br>[整体一](media/lookdev/cards/e26/look-0.webp) · [整体二](media/lookdev/cards/e26/look-1.webp)<br>[动图](media/lookdev/cards/e26/move.gif) · [视频](media/lookdev/cards/e26/move.mp4) | 整只眼睛都染上阴影色，逐渐放大亮区，同时确认宽度大于零。 |
| **眼球阴影软边**<br>`EyeShadowBlend` | 调大后，阴影从亮区边缘向内渐变，完全明亮的部分随之缩小。 | [0.1](media/lookdev/cards/e27/near-0.webp) → [0.37](media/lookdev/cards/e27/near-1.webp)<br>[整体一](media/lookdev/cards/e27/look-0.webp) · [整体二](media/lookdev/cards/e27/look-1.webp)<br>[动图](media/lookdev/cards/e27/move.gif) · [视频](media/lookdev/cards/e27/move.mp4) | 暗色漫进瞳孔，调低软边宽度，让亮区中心重新清晰。 |
| **眼球阴影颜色**<br>`EyeShadowColor` | 换色后看眼白、虹膜和亮片暗侧的色调。白色会去掉这层染色。 | [暖棕](media/lookdev/cards/e28/near-0.webp) → [蓝灰](media/lookdev/cards/e28/near-1.webp)<br>0.56 · 0.3 · 0.31 · 1<br>0.28 · 0.32 · 0.56 · 1<br>[整体一](media/lookdev/cards/e28/look-0.webp) · [整体二](media/lookdev/cards/e28/look-1.webp)<br>[动图](media/lookdev/cards/e28/move.gif) · [视频](media/lookdev/cards/e28/move.mp4) | 阴影把眼白染得过红，给阴影色补些绿和蓝，逐渐调回中性。 |

## 眼白与受光

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **眼白边缘颜色**<br>`ScleraColor` | 换色后看内外眼角，比较眼白边缘和中间的色差。 | [暖粉](media/lookdev/cards/e29/near-0.webp) → [冷紫](media/lookdev/cards/e29/near-1.webp)<br>0.98 · 0.41 · 0.4 · 0<br>0.48 · 0.47 · 0.86 · 0<br>[整体一](media/lookdev/cards/e29/look-0.webp) · [整体二](media/lookdev/cards/e29/look-1.webp)<br>[动图](media/lookdev/cards/e29/move.gif) · [视频](media/lookdev/cards/e29/move.mp4) | 眼角出现厚重的红边，把边缘色往眼白原色调，降低饱和度。 |
| **眼白染色范围**<br>`ScleraPos` | 调大后，眼白边缘的颜色向眼球正面延伸。 | [0.33](media/lookdev/cards/e30/near-0.webp) → [0.525](media/lookdev/cards/e30/near-1.webp)<br>[整体一](media/lookdev/cards/e30/look-0.webp) · [整体二](media/lookdev/cards/e30/look-1.webp)<br>[动图](media/lookdev/cards/e30/move.gif) · [视频](media/lookdev/cards/e30/move.mp4) | 边缘色盖到虹膜，减小范围，让颜色只留在靠近眼角的地方。 |
| **眼白染色过渡**<br>`ScleraFalloff` | 调大后，眼白边缘的颜色过渡更柔，靠近中心的染色会变淡。 | [0.095](media/lookdev/cards/e31/near-0.webp) → [0.58](media/lookdev/cards/e31/near-1.webp)<br>[整体一](media/lookdev/cards/e31/look-0.webp) · [整体二](media/lookdev/cards/e31/look-1.webp)<br>[动图](media/lookdev/cards/e31/move.gif) · [视频](media/lookdev/cards/e31/move.mp4) | 眼角颜色淡得看不见，缩窄过渡，找回边缘的色差。 |
| **眼白横向染色**<br>`ScleraSquish` | 调大后，朝向正面的眼球两侧染色变淡。斜看时留意眼角的颜色。 | [0.72](media/lookdev/cards/e32/near-0.webp) → [1.42](media/lookdev/cards/e32/near-1.webp)<br>[整体一](media/lookdev/cards/e32/look-0.webp) · [整体二](media/lookdev/cards/e32/look-1.webp)<br>[动图](media/lookdev/cards/e32/move.gif) · [视频](media/lookdev/cards/e32/move.mp4) | 眼角和正面几乎同色，适当调小，让两侧恢复柔和的颜色过渡。 |
| **眼球受光法线**<br>`CustomNormal(Tangent)` | 换法线图后转动主光，看眼球弧面上的明暗和反光是否连贯。 | [平滑](media/lookdev/cards/e33/near-0.webp) → [眼球弧面](media/lookdev/cards/e33/near-1.webp)<br>T_FlatNormal<br>T_Role002_eye01_Normal<br>[整体一](media/lookdev/cards/e33/look-0.webp) · [整体二](media/lookdev/cards/e33/look-1.webp)<br>[动图](media/lookdev/cards/e33/move.gif) · [视频](media/lookdev/cards/e33/move.mp4) | 两眼受光方向对不上，换回匹配眼球切线方向的法线图，核对镜像一侧。 |

## 手绘亮点

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **手绘亮点图案**<br>`Hightlight` | 换图后看瞳孔上下两枚亮点的形状、颜色和间距。 | [圆点](media/lookdev/cards/e34/near-0.webp) → [小亮片](media/lookdev/cards/e34/near-1.webp)<br>T_Role002_eye01_Highlight<br>T_ToonEye_Highlight<br>[整体一](media/lookdev/cards/e34/look-0.webp) · [整体二](media/lookdev/cards/e34/look-1.webp)<br>[动图](media/lookdev/cards/e34/move.gif) · [视频](media/lookdev/cards/e34/move.mp4) | 亮点周围有发白的方框，把贴图中图案以外的底色涂黑。 |
| **亮点随视角移动**<br>`HighlightTrack` | 数值离零越远，转动镜头时两枚亮点滑得越远。改变正负号可反向。 | [-0.36](media/lookdev/cards/e35/near-0.webp) → [0.38](media/lookdev/cards/e35/near-1.webp)<br>[整体一](media/lookdev/cards/e35/look-0.webp) · [整体二](media/lookdev/cards/e35/look-1.webp)<br>[动图](media/lookdev/cards/e35/move.gif) · [视频](media/lookdev/cards/e35/move.mp4) | 侧看亮点跑出虹膜，把跟随量往零收，留意两眼是否都能看到亮点。 |
| **手绘亮点大小**<br>`HighlightScale` | 调大后，两枚手绘亮点一起变大，间距也会拉开。 | [0.47](media/lookdev/cards/e36/near-0.webp) → [0.85](media/lookdev/cards/e36/near-1.webp)<br>[整体一](media/lookdev/cards/e36/look-0.webp) · [整体二](media/lookdev/cards/e36/look-1.webp)<br>[动图](media/lookdev/cards/e36/move.gif) · [视频](media/lookdev/cards/e36/move.mp4) | 亮点被眼睑截掉，缩小图案，让两枚亮点都落回可见区域。 |
| **手绘亮点亮度**<br>`HighlightIntensity` | 调大能提亮两枚手绘亮点。调到零仍会看到倒影和弧形反光。 | [0.41](media/lookdev/cards/e37/near-0.webp) → [1.5](media/lookdev/cards/e37/near-1.webp)<br>[整体一](media/lookdev/cards/e37/look-0.webp) · [整体二](media/lookdev/cards/e37/look-1.webp)<br>[动图](media/lookdev/cards/e37/move.gif) · [视频](media/lookdev/cards/e37/move.mp4) | 两枚亮点白得看不清彩边，降低亮度，让白色中心与彩边重新分开。 |
| **侧视亮点偏移**<br>`HighlightViewRefractionStrength` | 保留亮点跟随，调大后斜看时两枚亮点的位移会增加，正面变化较小。<br>HighlightTrack 需要非零。 | [0.1](media/lookdev/cards/e38/near-0.webp) → [1.37](media/lookdev/cards/e38/near-1.webp)<br>[整体一](media/lookdev/cards/e38/look-0.webp) · [整体二](media/lookdev/cards/e38/look-1.webp)<br>[动图](media/lookdev/cards/e38/move.gif) · [视频](media/lookdev/cards/e38/move.mp4) | 正面合适、侧面亮点却突然消失，先减小这项，保留原来的跟随方向。 |
| **亮点移动转角**<br>`HighlightDirectionBendDegrees` | 保留亮点跟随，调整角度可让亮点在斜看时沿不同方向移动。<br>HighlightTrack 需要非零。 | [-48](media/lookdev/cards/e39/near-0.webp) → [48](media/lookdev/cards/e39/near-1.webp)<br>[整体一](media/lookdev/cards/e39/look-0.webp) · [整体二](media/lookdev/cards/e39/look-1.webp)<br>[动图](media/lookdev/cards/e39/move.gif) · [视频](media/lookdev/cards/e39/move.mp4) | 转头时亮点拐向眼睑，先把角度归零，再小幅转向虹膜内部。 |

## 环境倒影

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **贴图倒影图案**<br>`ReflectionTex` | 换图后看虹膜上倒影的轮廓和颜色，透明通道控制哪些部分能透出底色。 | [窗格](media/lookdev/cards/e40/near-0.webp) → [天光](media/lookdev/cards/e40/near-1.webp)<br>T_Role002_eye01_Ref02<br>T_ToonEye_ReflectionPBR<br>[整体一](media/lookdev/cards/e40/look-0.webp) · [整体二](media/lookdev/cards/e40/look-1.webp)<br>[动图](media/lookdev/cards/e40/move.gif) · [视频](media/lookdev/cards/e40/move.mp4) | 倒影变成一整块亮斑，补回透明通道，把图案以外的区域涂黑。 |
| **倒影横向位置**<br>`ReflectionOffsetX` | 横向移动倒影，看图案与瞳孔两侧的间距。 | [-0.094](media/lookdev/cards/e41/near-0.webp) → [0.048](media/lookdev/cards/e41/near-1.webp)<br>[整体一](media/lookdev/cards/e41/look-0.webp) · [整体二](media/lookdev/cards/e41/look-1.webp)<br>[动图](media/lookdev/cards/e41/move.gif) · [视频](media/lookdev/cards/e41/move.mp4) | 倒影一侧被眼角截断，把图案移回虹膜，给侧视留出余量。 |
| **倒影纵向位置**<br>`ReflectionOffsetY` | 纵向移动倒影，看它与上眼睑、瞳孔中心的距离。 | [-0.068](media/lookdev/cards/e42/near-0.webp) → [0.083](media/lookdev/cards/e42/near-1.webp)<br>[整体一](media/lookdev/cards/e42/look-0.webp) · [整体二](media/lookdev/cards/e42/look-1.webp)<br>[动图](media/lookdev/cards/e42/move.gif) · [视频](media/lookdev/cards/e42/move.mp4) | 倒影被睫毛挡住，沿纵向移向露出的虹膜，避开手绘亮点。 |
| **倒影图案大小**<br>`ReflectionScale` | 调大后图案放大，边缘的反光也会离图案中心更远。 | [0.44](media/lookdev/cards/e43/near-0.webp) → [0.71](media/lookdev/cards/e43/near-1.webp)<br>[整体一](media/lookdev/cards/e43/look-0.webp) · [整体二](media/lookdev/cards/e43/look-1.webp)<br>[动图](media/lookdev/cards/e43/move.gif) · [视频](media/lookdev/cards/e43/move.mp4) | 放大后倒影反而消失，先缩回图案，让边缘亮块重新落进眼球。 |
| **倒影倾斜角度**<br>`ReflectionRotationDegrees` | 调整角度会旋转整张倒影图，看亮块边缘与眼睑弧线的夹角。 | [-23](media/lookdev/cards/e44/near-0.webp) → [34](media/lookdev/cards/e44/near-1.webp)<br>[整体一](media/lookdev/cards/e44/look-0.webp) · [整体二](media/lookdev/cards/e44/look-1.webp)<br>[动图](media/lookdev/cards/e44/move.gif) · [视频](media/lookdev/cards/e44/move.mp4) | 倒影斜切瞳孔像一道划痕，把图案转回一些，让长边顺着眼睑展开。 |
| **倒影随视角移动**<br>`ReflectionTrack` | 数值离零越远，转动镜头时倒影移动越多。正负号控制移动方向。 | [-0.25](media/lookdev/cards/e45/near-0.webp) → [0.35](media/lookdev/cards/e45/near-1.webp)<br>[整体一](media/lookdev/cards/e45/look-0.webp) · [整体二](media/lookdev/cards/e45/look-1.webp)<br>[动图](media/lookdev/cards/e45/move.gif) · [视频](media/lookdev/cards/e45/move.mp4) | 转头时倒影和亮点越分越远，把跟随量往零收，再看是否需要反向。 |
| **倒影颜色**<br>`ReflectionTint` | 调整虹膜上彩色倒影的冷暖。调成白色可保留倒影原图的颜色。 | [冰蓝](media/lookdev/cards/e46/near-0.webp) → [珊瑚](media/lookdev/cards/e46/near-1.webp)<br>0.24 · 0.53 · 1.12 · 1<br>1 · 0.54 · 0.58 · 1<br>[整体一](media/lookdev/cards/e46/look-0.webp) · [整体二](media/lookdev/cards/e46/look-1.webp)<br>[动图](media/lookdev/cards/e46/move.gif) · [视频](media/lookdev/cards/e46/move.mp4) | 倒影把眼睛染成另一种颜色，往白色调，逐步减轻偏色。 |
| **倒影亮度**<br>`ReflectionBrightness` | 调大后，倒影比眼睛底色更亮的部分会更明显，先看虹膜暗处。 | [0.78](media/lookdev/cards/e47/near-0.webp) → [2.04](media/lookdev/cards/e47/near-1.webp)<br>[整体一](media/lookdev/cards/e47/look-0.webp) · [整体二](media/lookdev/cards/e47/look-1.webp)<br>[动图](media/lookdev/cards/e47/move.gif) · [视频](media/lookdev/cards/e47/move.mp4) | 彩色亮块变成一片白，降低亮度，直到能分清图案内部的明暗。 |
| **倒影不透明度**<br>`ReflectionOpacity` | 调大后，贴图透明通道较亮的部分更显眼。设为零可隐藏整层倒影。 | [0.18](media/lookdev/cards/e48/near-0.webp) → [0.73](media/lookdev/cards/e48/near-1.webp)<br>[整体一](media/lookdev/cards/e48/look-0.webp) · [整体二](media/lookdev/cards/e48/look-1.webp)<br>[动图](media/lookdev/cards/e48/move.gif) · [视频](media/lookdev/cards/e48/move.mp4) | 倒影压住瞳孔轮廓，降低不透明度，让深色底纹重新露出来。 |

## 表面反光

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **表面反光形状**<br>`SurfaceHighlightMaskTex` | 换遮罩后看虹膜上沿的反光弧片。红通道越亮，弧片越明显。 | [细弧](media/lookdev/cards/e49/near-0.webp) → [宽弧](media/lookdev/cards/e49/near-1.webp)<br>T_Role002_eye01_Ref01<br>T_ToonEye_Reflection2<br>[整体一](media/lookdev/cards/e49/look-0.webp) · [整体二](media/lookdev/cards/e49/look-1.webp)<br>[动图](media/lookdev/cards/e49/move.gif) · [视频](media/lookdev/cards/e49/move.mp4) | 反光铺满眼球，把弧形画进遮罩的红通道，弧形外的区域涂黑。 |
| **反光弧片横移**<br>`SurfaceHighlightOffsetX` | 横向移动弧片，观察弧片两端和虹膜两侧的距离。 | [-0.091](media/lookdev/cards/e50/near-0.webp) → [0.088](media/lookdev/cards/e50/near-1.webp)<br>[整体一](media/lookdev/cards/e50/look-0.webp) · [整体二](media/lookdev/cards/e50/look-1.webp)<br>[动图](media/lookdev/cards/e50/move.gif) · [视频](media/lookdev/cards/e50/move.mp4) | 弧片只剩一端露在虹膜里，把中心横向移回，给两端留出空间。 |
| **反光弧片纵移**<br>`SurfaceHighlightOffsetY` | 纵向移动弧片，看弧片与上眼睑之间留了多少空隙。 | [-0.086](media/lookdev/cards/e51/near-0.webp) → [0.073](media/lookdev/cards/e51/near-1.webp)<br>[整体一](media/lookdev/cards/e51/look-0.webp) · [整体二](media/lookdev/cards/e51/look-1.webp)<br>[动图](media/lookdev/cards/e51/move.gif) · [视频](media/lookdev/cards/e51/move.mp4) | 弧片压住瞳孔，往虹膜上沿移，直到瞳孔边缘清晰。 |
| **反光弧片宽度**<br>`SurfaceHighlightScaleX` | 调大后弧片沿图案自身的横轴拉宽，观察两端是否顺着眼球展开。 | [0.7](media/lookdev/cards/e52/near-0.webp) → [1.36](media/lookdev/cards/e52/near-1.webp)<br>[整体一](media/lookdev/cards/e52/look-0.webp) · [整体二](media/lookdev/cards/e52/look-1.webp)<br>[动图](media/lookdev/cards/e52/move.gif) · [视频](media/lookdev/cards/e52/move.mp4) | 弧片伸进两侧眼白，减小宽度，保留虹膜上沿的反光。 |
| **反光弧片高度**<br>`SurfaceHighlightScaleY` | 调大后弧片沿图案自身的纵轴拉高，看弧片覆盖了多少放射纹。 | [0.65](media/lookdev/cards/e53/near-0.webp) → [1.38](media/lookdev/cards/e53/near-1.webp)<br>[整体一](media/lookdev/cards/e53/look-0.webp) · [整体二](media/lookdev/cards/e53/look-1.webp)<br>[动图](media/lookdev/cards/e53/move.gif) · [视频](media/lookdev/cards/e53/move.mp4) | 弧片厚得像一道色带，减小高度，露出被盖住的纹路。 |
| **反光弧片倾角**<br>`SurfaceHighlightRotationDegrees` | 调整角度会旋转弧片，看弧片两端是否顺着眼球弧面。 | [-19](media/lookdev/cards/e54/near-0.webp) → [23](media/lookdev/cards/e54/near-1.webp)<br>[整体一](media/lookdev/cards/e54/look-0.webp) · [整体二](media/lookdev/cards/e54/look-1.webp)<br>[动图](media/lookdev/cards/e54/move.gif) · [视频](media/lookdev/cards/e54/move.mp4) | 一端贴住睫毛，另一端压住瞳孔，转动弧片，让两端沿虹膜外圈排列。 |
| **弧片随视角移动**<br>`SurfaceHighlightViewStrength` | 数值离零越远，转动镜头时弧片在眼球表面滑动得越远。 | [-0.18](media/lookdev/cards/e55/near-0.webp) → [0.5](media/lookdev/cards/e55/near-1.webp)<br>[整体一](media/lookdev/cards/e55/look-0.webp) · [整体二](media/lookdev/cards/e55/look-1.webp)<br>[动图](media/lookdev/cards/e55/move.gif) · [视频](media/lookdev/cards/e55/move.mp4) | 侧面看弧片滑到眼白上，把跟随量往零收，再核对正面的落点。 |
| **反光弧片颜色**<br>`SurfaceHighlightColor` | 换色后看虹膜上沿弧片的冷暖，和旁边的倒影、手绘亮点分开看。 | [湖蓝](media/lookdev/cards/e56/near-0.webp) → [橙金](media/lookdev/cards/e56/near-1.webp)<br>0.27 · 0.57 · 1 · 1<br>0.99 · 0.48 · 0.31 · 1<br>[整体一](media/lookdev/cards/e56/look-0.webp) · [整体二](media/lookdev/cards/e56/look-1.webp)<br>[动图](media/lookdev/cards/e56/move.gif) · [视频](media/lookdev/cards/e56/move.mp4) | 弧片像一道彩色眼线，降低颜色饱和度，让它融入周围的反光。 |
| **反光弧片亮度**<br>`SurfaceHighlightIntensity` | 调大后弧片更亮，调到零会连同这层遮罩一起关闭。 | [0.46](media/lookdev/cards/e57/near-0.webp) → [2.42](media/lookdev/cards/e57/near-1.webp)<br>[整体一](media/lookdev/cards/e57/look-0.webp) · [整体二](media/lookdev/cards/e57/look-1.webp)<br>[动图](media/lookdev/cards/e57/move.gif) · [视频](media/lookdev/cards/e57/move.mp4) | 弧片亮得和手绘白点连在一起，降低亮度，保留两层之间的明暗差。 |
| **弧片不透明度**<br>`SurfaceHighlightOpacity` | 调大后弧片覆盖得更实，透出的虹膜纹路更少。设为零可隐藏弧片。 | [0.15](media/lookdev/cards/e58/near-0.webp) → [0.72](media/lookdev/cards/e58/near-1.webp)<br>[整体一](media/lookdev/cards/e58/look-0.webp) · [整体二](media/lookdev/cards/e58/look-1.webp)<br>[动图](media/lookdev/cards/e58/move.gif) · [视频](media/lookdev/cards/e58/move.mp4) | 反光像一张不透光的贴纸，降低不透明度，让放射纹透过弧片。 |

## 角膜光泽

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **眼球基底反射**<br>`ExteriorF0` | 调大后，正面映出的环境反光增强，瞳孔和虹膜暗处最容易看出变化。 | [0.035](media/lookdev/cards/e59/near-0.webp) → [0.31](media/lookdev/cards/e59/near-1.webp)<br>[整体一](media/lookdev/cards/e59/look-0.webp) · [整体二](media/lookdev/cards/e59/look-1.webp)<br>[动图](media/lookdev/cards/e59/move.gif) · [视频](media/lookdev/cards/e59/move.mp4) | 瞳孔被反光冲成灰色，减弱基底反射，找回瞳孔和虹膜的明暗差。 |
| **基底反光柔化**<br>`ExteriorBaseRoughness` | 调大后，角膜下方的环境反光变得柔散。斜看时留意反光边界。<br>先给 ExteriorF0 一点亮度。 | [0.18](media/lookdev/cards/e60/near-0.webp) → [0.85](media/lookdev/cards/e60/near-1.webp)<br>[整体一](media/lookdev/cards/e60/look-0.webp) · [整体二](media/lookdev/cards/e60/look-1.webp)<br>[动图](media/lookdev/cards/e60/move.gif) · [视频](media/lookdev/cards/e60/move.mp4) | 眼球深处的反光像蒙了雾，调低粗糙度，再看基底反射是否足够。 |
| **角膜反光覆盖**<br>`ExteriorClearCoat` | 调大后外层角膜的反光覆盖更多。斜看眼球边缘，留意表面的湿润感。<br>放大看虹膜边缘的一层薄光。 | [0](media/lookdev/cards/e61/near-0.webp) → [1](media/lookdev/cards/e61/near-1.webp)<br>[整体一](media/lookdev/cards/e61/look-0.webp) · [整体二](media/lookdev/cards/e61/look-1.webp)<br>[动图](media/lookdev/cards/e61/move.gif) · [视频](media/lookdev/cards/e61/move.mp4) | 整只眼睛像罩了层玻璃，降低角膜覆盖度，露出更多虹膜底色。 |
| **角膜反光柔化**<br>`ExteriorClearcoatRoughness` | 保留角膜覆盖，调大后表面环境反光更散，调小后边缘更清晰。<br>先开启 ExteriorClearCoat。变化很细，放大看眼球侧缘。 | [0.06](media/lookdev/cards/e62/near-0.webp) → [0.53](media/lookdev/cards/e62/near-1.webp)<br>[整体一](media/lookdev/cards/e62/look-0.webp) · [整体二](media/lookdev/cards/e62/look-1.webp)<br>[动图](media/lookdev/cards/e62/move.gif) · [视频](media/lookdev/cards/e62/move.mp4) | 侧面反光太硬，盖过手绘亮点，稍微提高角膜粗糙度，柔化亮边。 |

## 常用设置

### 虹膜和眼白

[查看角色](media/lookdev/Role002-eye.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| Basecolor、Attr | 让两张图与眼球 UV0 对齐。保留属性图透明通道，遮罩按线性数据读取。 | 侧看瞳孔反向时先还原眼睛方向，减小 IrisDepthScale。 |
| IrisLightIntensity、IrisGlowIntensity | 先在虹膜上调出一段亮纹，再加柔光。 | 虹膜一片白雾时先收柔光，再降低内光。 |
| EyeShadowIntensity、ScleraColor | 分别调上眼睑的暗部和眼白边缘的颜色。 | 眼角发脏时先减弱阴影，再降低眼白染色的饱和度。 |

### 三层高光

[查看角色](media/lookdev/Role002-back.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| Hightlight、HighlightIntensity | 定亮点的形状和亮度。面板里的图名拼作 Hightlight。 | 侧看亮点跑出眼球时，把 HighlightTrack 往零调。 |
| ReflectionTex、ReflectionOpacity | 定倒影形状和透出虹膜的比例。 | 倒影遮住瞳孔时先降不透明度。 |
| SurfaceHighlightMaskTex、SurfaceHighlightOpacity | 最后加表面弧光，让它顺着虹膜上沿。 | 与亮点黏在一起时，先缩窄弧片，再降低覆盖。 |

### 侧视与远景

[查看角色](media/lookdev/Role002-head.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| IrisDepthScale、IrisIOR | 从正面转到侧面，保持瞳孔落在虹膜圈内。 | 转头时瞳孔贴到外圈，先降低深度。 |
| IrisDistanceMid、IrisDistanceRange | 在头像和胸像之间看亮纹淡出的距离与速度。 | 刚拉远就变暗，向远处移动中心，放宽过渡区。 |
| ExteriorClearCoat、ExteriorClearcoatRoughness | 在侧光下调整角膜反射。保持外层覆盖，再调反光的软硬。 | 高光太多先分开看亮点、倒影和表面弧光，避免同时提亮。 |

保存时只保留需要的覆盖。重新打开角色，确认近景和远景仍使用正确的实例。

[返回角色画册](index.md) · [头发手册](hair-art.md) · [皮肤手册](skin-art.md)
