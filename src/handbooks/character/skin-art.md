# 皮肤 · 美术手册

[角色画册](index.md) · [Role001 扫光](media/lookdev/Role001.mp4) · [Role002 扫光](media/lookdev/Role002.mp4) · [技术与管线](skin-tech.md)

## 当前角色配置

脸部打开 `MI_Role002_face01`，手绘高光使用展开的 UV1 和 Highlight 贴图。身体打开 `MI_Role002_skin01`，IsFace(T) 的身体区域绿通道保持黑色，腹部使用 GGX 高光。

记下原值，搜索参数名并勾选覆盖。取消勾选会恢复父级设置。点两档示例看局部，点「整体」看搭配。色值为线性 RGBA。

[角色配置](overall.md#双角色灰棚) · [Role001 近景](media/lookdev/Role001-face.webp) · [Role002 近景](media/lookdev/Role002-face.webp)

## 脸部 · 肤色与纹理

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **面部底色明度**<br>`BaseColorScale` | 调低会压暗脸颊和鼻侧，留意下巴与脖子的明度差。 | [0.82](media/lookdev/cards/s01/near-0.webp) → [1.06](media/lookdev/cards/s01/near-1.webp)<br>[整体一](media/lookdev/cards/s01/look-0.webp) · [整体二](media/lookdev/cards/s01/look-1.webp)<br>[动图](media/lookdev/cards/s01/move.gif) · [视频](media/lookdev/cards/s01/move.mp4) | 脸比脖子明显发白时，小幅调低倍率，保留鼻翼的明暗层次。 |
| **脸部肤色与妆容**<br>`BaseColor` | 把底色调暖，观察眼下腮红、鼻翼与唇色。 | [柔粉](media/lookdev/cards/s02/near-0.webp) → [暖桃](media/lookdev/cards/s02/near-1.webp)<br>T_Role002_face01_BaseColor<br>T_Role002_face01_BaseColor · R × 1.04  G × 0.955  B × 0.947<br>[整体一](media/lookdev/cards/s02/look-0.webp) · [整体二](media/lookdev/cards/s02/look-1.webp)<br>[动图](media/lookdev/cards/s02/move.gif) · [视频](media/lookdev/cards/s02/move.mp4) | 唇色爬到嘴角外时，按脸部 UV0 对齐唇线再修底色。 |
| **局部粗糙度分布**<br>`Attr` | 换属性图后看鼻翼反光，红通道只调粗糙度，不改变手绘笔形。<br>适用于自然反射区。 | [细雾](media/lookdev/cards/s03/near-0.webp) → [亮泽](media/lookdev/cards/s03/near-1.webp)<br>T_Default_RMOH<br>T_Default_RMOH · R × 0.57<br>[整体一](media/lookdev/cards/s03/look-0.webp) · [整体二](media/lookdev/cards/s03/look-1.webp)<br>[动图](media/lookdev/cards/s03/move.gif) · [视频](media/lookdev/cards/s03/move.mp4) | 使用 GGX 的鼻侧反光过尖时，适当提亮属性图对应区域的红通道。 |
| **面部细节法线**<br>`Normal` | 换平法线后，在斜光下看鼻翼和唇纹的细小起伏。<br>唇鼻细节使用 Normal。 | [平滑](media/lookdev/cards/s04/near-0.webp) → [唇纹](media/lookdev/cards/s04/near-1.webp)<br>T_FlatNormal<br>T_Role002_face01_Normal<br>[整体一](media/lookdev/cards/s04/look-0.webp) · [整体二](media/lookdev/cards/s04/look-1.webp)<br>[动图](media/lookdev/cards/s04/move.gif) · [视频](media/lookdev/cards/s04/move.mp4) | 嘴唇凹凸反向时，检查法线导入方式和绿通道方向。 |
| **唇鼻纹理深浅**<br>`NormalIntansity` | 调低可减弱细节法线，近看鼻翼和唇纹是否变平。<br>先给 Normal 指定细节法线。 | [0.15](media/lookdev/cards/s05/near-0.webp) → [1.92](media/lookdev/cards/s05/near-1.webp)<br>[整体一](media/lookdev/cards/s05/look-0.webp) · [整体二](media/lookdev/cards/s05/look-1.webp)<br>[动图](media/lookdev/cards/s05/move.gif) · [视频](media/lookdev/cards/s05/move.mp4) | 唇纹显得像刻痕时，逐步调低，留住唇峰的起伏。 |
| **脸颊明暗分界**<br>`CustomNormal(Tangent)` | 换方向图后转动主光，看暗面怎样从眼下移到脸颊。<br>先用 IsFace(T) 划出脸部。 | [自然朝向](media/lookdev/cards/s06/near-0.webp) → [绘制朝向](media/lookdev/cards/s06/near-1.webp)<br>T_FlatNormal<br>T_Role002_face01_Normal<br>[整体一](media/lookdev/cards/s06/look-0.webp) · [整体二](media/lookdev/cards/s06/look-1.webp)<br>[动图](media/lookdev/cards/s06/move.gif) · [视频](media/lookdev/cards/s06/move.mp4) | 侧脸明暗整片消失时，恢复匹配脸部 UV0 的方向图。 |

## 脸部 · 高光

手绘示例使用展开过 UV1 的脸部副本。鼻尖和嘴唇没有亮点时，先确认 UV1 展开正确。

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **脸部受光分区**<br>`IsFace(T)` | 换图后看下颌分界和鼻尖笔触，绿通道高于 0.5 处使用手绘高光。<br>手绘区域需要展开 UV1。 | [自然反射](media/lookdev/cards/s07/near-0.webp) → [手绘分区](media/lookdev/cards/s07/near-1.webp)<br>T_Role002_face01_is · G × 0.48<br>T_Role002_face01_Is<br>[整体一](media/lookdev/cards/s07/look-0.webp) · [整体二](media/lookdev/cards/s07/look-1.webp)<br>[动图](media/lookdev/cards/s07/move.gif) · [视频](media/lookdev/cards/s07/move.mp4) | 下巴出现突兀的圆亮斑时，检查脸部遮罩的绿通道，补齐漏涂处。 |
| **鼻唇高光笔触**<br>`Highlight` | 提亮高光图红通道，鼻尖和下唇的笔触会更明显。<br>脸部需展开 UV1，分区图绿通道大于 0.5。 | [薄光](media/lookdev/cards/s08/near-0.webp) → [原笔触](media/lookdev/cards/s08/near-1.webp)<br>T_Role002_face01_highlight · R × 0.25<br>T_Role002_face01_Highlight<br>[整体一](media/lookdev/cards/s08/look-0.webp) · [整体二](media/lookdev/cards/s08/look-1.webp)<br>[动图](media/lookdev/cards/s08/move.gif) · [视频](media/lookdev/cards/s08/move.mp4) | 笔触跑到鼻翼时，按 UV1 移动红通道亮区，保留底色。 |
| **手绘高光强度**<br>`FaceSpecularIntensity` | 调高可加强鼻尖和唇边的手绘反光。 | [0.09](media/lookdev/cards/s09/near-0.webp) → [0.94](media/lookdev/cards/s09/near-1.webp)<br>[整体一](media/lookdev/cards/s09/look-0.webp) · [整体二](media/lookdev/cards/s09/look-1.webp)<br>[动图](media/lookdev/cards/s09/move.gif) · [视频](media/lookdev/cards/s09/move.mp4) | 整片过亮就减小强度。只有一笔太亮，就压暗那笔的红通道。 |
| **笔触移动方向**<br>`FaceSpecularViewStrength` | 绕到侧脸看鼻尖笔触，改变正负可反转移动方向，归零可固定。<br>使用已展开的 UV1，先让笔触可见。 | [-0.49](media/lookdev/cards/s10/near-0.webp) → [0.49](media/lookdev/cards/s10/near-1.webp)<br>[整体一](media/lookdev/cards/s10/look-0.webp) · [整体二](media/lookdev/cards/s10/look-1.webp)<br>[动图](media/lookdev/cards/s10/move.gif) · [视频](media/lookdev/cards/s10/move.mp4) | 笔触随镜头滑出鼻尖时，先归零，再向合适的方向小幅调整。 |
| **笔触移动上限**<br>`FaceSpecularMaxUVOffset` | 开启视角偏移后，调小上限，从侧面看唇边亮点的移动距离。<br>UV1 要展开，视角偏移需大于零或小于零。 | [0.001](media/lookdev/cards/s11/near-0.webp) → [0.01](media/lookdev/cards/s11/near-1.webp)<br>[整体一](media/lookdev/cards/s11/look-0.webp) · [整体二](media/lookdev/cards/s11/look-1.webp)<br>[动图](media/lookdev/cards/s11/move.gif) · [视频](media/lookdev/cards/s11/move.mp4) | 亮点滑出唇线时，把上限降到 0.01 以下，再逐步收紧。 |
| **面部反射强度**<br>`Specular` | 保留手绘笔触，调低后看鼻尖与唇边的反光是否减弱。<br>这里看 UV1 上的手绘高光。 | [0.15](media/lookdev/cards/s12/near-0.webp) → [0.81](media/lookdev/cards/s12/near-1.webp)<br>[整体一](media/lookdev/cards/s12/look-0.webp) · [整体二](media/lookdev/cards/s12/look-1.webp)<br>[动图](media/lookdev/cards/s12/move.gif) · [视频](media/lookdev/cards/s12/move.mp4) | 整脸反光合适但鼻尖太亮时，保留此值，只调低手绘高光强度。 |
| **脸部反光宽度**<br>`Roughness` | 在使用 GGX 的皮肤上调高可展宽反光，鼻尖手绘笔形不随它改变。<br>适用于自然反射区。 | [0.37](media/lookdev/cards/s13/near-0.webp) → [0.68](media/lookdev/cards/s13/near-1.webp)<br>[整体一](media/lookdev/cards/s13/look-0.webp) · [整体二](media/lookdev/cards/s13/look-1.webp)<br>[动图](media/lookdev/cards/s13/move.gif) · [视频](media/lookdev/cards/s13/move.mp4) | 若只想缩窄下唇亮线，恢复粗糙度，再收窄高光图里的红色笔触。 |

## 脸部 · 透光

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **暗侧散射颜色**<br>`SubsurfaceColor` | 把散射色调冷或调暖，侧光下看眼窝和暗侧脸颊的色偏。 | [冷紫](media/lookdev/cards/s14/near-0.webp) → [暖杏](media/lookdev/cards/s14/near-1.webp)<br>0.39 · 0.405 · 0.93 · 1<br>1 · 0.244 · 0.193 · 1<br>[整体一](media/lookdev/cards/s14/look-0.webp) · [整体二](media/lookdev/cards/s14/look-1.webp)<br>[动图](media/lookdev/cards/s14/move.gif) · [视频](media/lookdev/cards/s14/move.mp4) | 下颌阴影发紫时，减少散射色中的蓝色，保留原有腮红。 |
| **面部深层散射**<br>`DeepScatter` | 厚度图绿通道有值时，调低后看眼下和脸侧的暗边是否变硬。 | [1](media/lookdev/cards/s15/near-0.webp) → [13](media/lookdev/cards/s15/near-1.webp)<br>[整体一](media/lookdev/cards/s15/look-0.webp) · [整体二](media/lookdev/cards/s15/look-1.webp)<br>[动图](media/lookdev/cards/s15/move.gif) · [视频](media/lookdev/cards/s15/move.mp4) | 脸缘出现生硬黑边时，逐步恢复散射强度，再检查厚度图的暗区。 |
| **面部散射分布**<br>`Curvature` | 换图后看鼻翼和嘴角的柔和程度，红通道管曲率，绿通道管厚度。 | [轻散射](media/lookdev/cards/s16/near-0.webp) → [原图散射](media/lookdev/cards/s16/near-1.webp)<br>T_Role002_face01_3S · R × 0.31  G × 0.42<br>T_Role002_face01_3S<br>[整体一](media/lookdev/cards/s16/look-0.webp) · [整体二](media/lookdev/cards/s16/look-1.webp)<br>[动图](media/lookdev/cards/s16/move.gif) · [视频](media/lookdev/cards/s16/move.mp4) | 鼻翼的柔和过渡偏到脸颊时，检查曲率图是否对齐脸部 UV。 |
| **曲面散射强度**<br>`CurvatureDecrease` | 曲率图红通道较亮处，调高可增加散射距离，留意鼻侧过渡。 | [2](media/lookdev/cards/s17/near-0.webp) → [14](media/lookdev/cards/s17/near-1.webp)<br>[整体一](media/lookdev/cards/s17/look-0.webp) · [整体二](media/lookdev/cards/s17/look-1.webp)<br>[动图](media/lookdev/cards/s17/move.gif) · [视频](media/lookdev/cards/s17/move.mp4) | 嘴角边界发糊时，小幅调低曲率系数，保留唇线层次。 |
| **面部散射距离**<br>`SkinScatterDistanceScale` | 调低可缩短散射距离，看鼻翼、唇边与脸颊的过渡。 | [0.3](media/lookdev/cards/s18/near-0.webp) → [1.36](media/lookdev/cards/s18/near-1.webp)<br>[整体一](media/lookdev/cards/s18/look-0.webp) · [整体二](media/lookdev/cards/s18/look-1.webp)<br>[动图](media/lookdev/cards/s18/move.gif) · [视频](media/lookdev/cards/s18/move.mp4) | 脸颊像蜡、唇边发糊时，逐步缩短距离，直到轮廓清楚。 |

## 身体 · 肤色与纹理

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **身体底色明度**<br>`BaseColorScale` | 调高会提亮腿部底色。对照裙摆下的暗部和膝盖正面。 | [0.78](media/lookdev/cards/s19/near-0.webp) → [1.09](media/lookdev/cards/s19/near-1.webp)<br>[整体一](media/lookdev/cards/s19/look-0.webp) · [整体二](media/lookdev/cards/s19/look-1.webp)<br>[动图](media/lookdev/cards/s19/move.gif) · [视频](media/lookdev/cards/s19/move.mp4) | 腿部比脸亮得突兀时，先降低倍率，再看全身。 |
| **腿部肤色细节**<br>`BaseColor` | 切换底色，比较膝盖、腿环和裙摆下的肤色过渡。 | [柔粉](media/lookdev/cards/s20/near-0.webp) → [浅蜜](media/lookdev/cards/s20/near-1.webp)<br>T_Role002_skin01_BaseColor<br>T_Role002_skin01_BaseColor · R × 0.966  G × 0.918  B × 0.881<br>[整体一](media/lookdev/cards/s20/look-0.webp) · [整体二](media/lookdev/cards/s20/look-1.webp)<br>[动图](media/lookdev/cards/s20/move.gif) · [视频](media/lookdev/cards/s20/move.mp4) | 出现贴图接缝时，先检查身体底色与 UV0 的对应位置。 |
| **腿部粗糙度分布**<br>`Attr` | 属性图红通道变暗时，注意膝盖上方反光的宽度和亮度。 | [柔雾](media/lookdev/cards/s21/near-0.webp) → [亮泽](media/lookdev/cards/s21/near-1.webp)<br>T_Role002_skin01_Attr<br>T_Role002_skin01_Attr · R × 0.47<br>[整体一](media/lookdev/cards/s21/look-0.webp) · [整体二](media/lookdev/cards/s21/look-1.webp)<br>[动图](media/lookdev/cards/s21/move.gif) · [视频](media/lookdev/cards/s21/move.mp4) | 局部反光过亮时，提亮属性图对应的红通道。 |
| **腿部细节法线**<br>`Normal` | 切换法线贴图，看膝盖附近的细微起伏。 | [平滑](media/lookdev/cards/s22/near-0.webp) → [细节](media/lookdev/cards/s22/near-1.webp)<br>T_FlatNormal<br>T_Role002_skin01_Normal<br>[整体一](media/lookdev/cards/s22/look-0.webp) · [整体二](media/lookdev/cards/s22/look-1.webp)<br>[动图](media/lookdev/cards/s22/move.gif) · [视频](media/lookdev/cards/s22/move.mp4) | 凹凸方向相反时，检查绿通道与贴图压缩设置。 |
| **腿部纹理深浅**<br>`NormalIntansity` | 调低可减弱法线细节。近看腿环下方的反光。 | [0.22](media/lookdev/cards/s23/near-0.webp) → [1.55](media/lookdev/cards/s23/near-1.webp)<br>[整体一](media/lookdev/cards/s23/look-0.webp) · [整体二](media/lookdev/cards/s23/look-1.webp)<br>[动图](media/lookdev/cards/s23/move.gif) · [视频](media/lookdev/cards/s23/move.mp4) | 出现密集暗点时，先降低强度。 |
| **身体受光方向**<br>`CustomNormal(Tangent)` | 方向图影响由分区控制。当前腿部采用黑色分区，变化可能很小。<br> | [平滑](media/lookdev/cards/s24/near-0.webp) → [随腹线起伏](media/lookdev/cards/s24/near-1.webp)<br>T_FlatNormal<br>T_Role002_skin01_Normal<br>[整体一](media/lookdev/cards/s24/look-0.webp) · [整体二](media/lookdev/cards/s24/look-1.webp)<br>[动图](media/lookdev/cards/s24/move.gif) · [视频](media/lookdev/cards/s24/move.mp4) | 身体出现脸部式的明暗分界时，先检查分区图绿通道。 |

## 身体 · 高光

手绘的四项仅适用于专门画了笔触的区域。日常调腰腹，先看 IsFace(T)、Roughness 和 Specular。

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **身体高光分区**<br>`IsFace(T)` | 切换分区图，比较大腿正面的反光。黑色分区保留 GGX。<br> | [手绘分区](media/lookdev/cards/s25/near-0.webp) → [自然反射](media/lookdev/cards/s25/near-1.webp)<br>T_CommonRamp<br>CommonTex_Black<br>[整体一](media/lookdev/cards/s25/look-0.webp) · [整体二](media/lookdev/cards/s25/look-1.webp)<br>[动图](media/lookdev/cards/s25/move.gif) · [视频](media/lookdev/cards/s25/move.mp4) | 腿部出现固定笔触时，清掉分区图对应区域的绿色。 |
| **身体手绘高光图**<br>`Highlight` | 手绘区域读取 UV1 的红通道。本例保留黑色分区，观察腿部是否仍有固定亮斑。 | [弱笔触](media/lookdev/cards/s26/near-0.webp) → [原图](media/lookdev/cards/s26/near-1.webp)<br>Highlight · R × 0.25<br>T_Face_Hightlight<br>[整体一](media/lookdev/cards/s26/look-0.webp) · [整体二](media/lookdev/cards/s26/look-1.webp)<br>[动图](media/lookdev/cards/s26/move.gif) · [视频](media/lookdev/cards/s26/move.mp4) | 需要自然反光时，保持身体分区为黑。 |
| **身体笔触强度**<br>`FaceSpecularIntensity` | 此项仅影响手绘区域。腿部的常规反光可用 Specular 调整。 | [0.12](media/lookdev/cards/s27/near-0.webp) → [0.95](media/lookdev/cards/s27/near-1.webp)<br>[整体一](media/lookdev/cards/s27/look-0.webp) · [整体二](media/lookdev/cards/s27/look-1.webp)<br>[动图](media/lookdev/cards/s27/move.gif) · [视频](media/lookdev/cards/s27/move.mp4) | 笔触过亮时，先核对分区，再降低强度。 |
| **身体笔触移动**<br>`FaceSpecularViewStrength` | 启用手绘区域后，这项控制笔触随视角移动的幅度。 | [-0.84](media/lookdev/cards/s28/near-0.webp) → [0.84](media/lookdev/cards/s28/near-1.webp)<br>[整体一](media/lookdev/cards/s28/look-0.webp) · [整体二](media/lookdev/cards/s28/look-1.webp)<br>[动图](media/lookdev/cards/s28/move.gif) · [视频](media/lookdev/cards/s28/move.mp4) | 笔触滑出目标区域时，减小偏移幅度。 |
| **身体笔触移动上限**<br>`FaceSpecularMaxUVOffset` | 限制手绘高光的 UV 偏移距离。 | [0](media/lookdev/cards/s29/near-0.webp) → [0.01](media/lookdev/cards/s29/near-1.webp)<br>[整体一](media/lookdev/cards/s29/look-0.webp) · [整体二](media/lookdev/cards/s29/look-1.webp)<br>[动图](media/lookdev/cards/s29/move.gif) · [视频](media/lookdev/cards/s29/move.mp4) | 转头或移动相机时笔触跳动，先降低上限。 |
| **身体反射强度**<br>`Specular` | 调高会增强自然反光，近看膝盖上方。<br> | [0](media/lookdev/cards/s30/near-0.webp) → [1](media/lookdev/cards/s30/near-1.webp)<br>[整体一](media/lookdev/cards/s30/look-0.webp) · [整体二](media/lookdev/cards/s30/look-1.webp)<br>[动图](media/lookdev/cards/s30/move.gif) · [视频](media/lookdev/cards/s30/move.mp4) | 反光泛白时先降低强度。 |
| **身体高光宽度**<br>`Roughness` | 降低粗糙度让反光更集中，调高让它展宽。<br> | [0.32](media/lookdev/cards/s31/near-0.webp) → [0.63](media/lookdev/cards/s31/near-1.webp)<br>[整体一](media/lookdev/cards/s31/look-0.webp) · [整体二](media/lookdev/cards/s31/look-1.webp)<br>[动图](media/lookdev/cards/s31/move.gif) · [视频](media/lookdev/cards/s31/move.mp4) | 出现针尖状白点时，适当提高粗糙度。 |

## 身体 · 透光

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **腿部散射颜色**<br>`SubsurfaceColor` | 比较腿环阴影与大腿侧缘的冷暖。 | [冷紫](media/lookdev/cards/s32/near-0.webp) → [暖杏](media/lookdev/cards/s32/near-1.webp)<br>0.39 · 0.405 · 0.93 · 1<br>1 · 0.244 · 0.193 · 1<br>[整体一](media/lookdev/cards/s32/look-0.webp) · [整体二](media/lookdev/cards/s32/look-1.webp)<br>[动图](media/lookdev/cards/s32/move.gif) · [视频](media/lookdev/cards/s32/move.mp4) | 暗部过红时降低散射色饱和度。 |
| **身体深层散射**<br>`DeepScatter` | 厚度图绿通道有值时，观察裙摆下的明暗过渡。 | [1](media/lookdev/cards/s33/near-0.webp) → [13](media/lookdev/cards/s33/near-1.webp)<br>[整体一](media/lookdev/cards/s33/look-0.webp) · [整体二](media/lookdev/cards/s33/look-1.webp)<br>[动图](media/lookdev/cards/s33/move.gif) · [视频](media/lookdev/cards/s33/move.mp4) | 暗部失去层次时，调低深层散射。 |
| **身体散射分布**<br>`Curvature` | 对照膝盖附近的散射范围，红通道控制曲率，绿通道控制厚度。 | [轻散射](media/lookdev/cards/s34/near-0.webp) → [原图散射](media/lookdev/cards/s34/near-1.webp)<br>T_Role002_skin01_3S · R × 0.31  G × 0.42<br>T_Role002_skin01_3S<br>[整体一](media/lookdev/cards/s34/look-0.webp) · [整体二](media/lookdev/cards/s34/look-1.webp)<br>[动图](media/lookdev/cards/s34/move.gif) · [视频](media/lookdev/cards/s34/move.mp4) | 局部散射异常时先核对贴图通道。 |
| **腿部曲面散射**<br>`CurvatureDecrease` | 提高曲率图红通道亮处的散射距离，观察膝盖边缘。 | [2](media/lookdev/cards/s35/near-0.webp) → [14](media/lookdev/cards/s35/near-1.webp)<br>[整体一](media/lookdev/cards/s35/look-0.webp) · [整体二](media/lookdev/cards/s35/look-1.webp)<br>[动图](media/lookdev/cards/s35/move.gif) · [视频](media/lookdev/cards/s35/move.mp4) | 膝盖缺少立体感时，减弱曲率影响。 |
| **身体散射距离**<br>`SkinScatterDistanceScale` | 降低散射距离，观察裙摆和腿环下的明暗交界。 | [0.3](media/lookdev/cards/s36/near-0.webp) → [1.36](media/lookdev/cards/s36/near-1.webp)<br>[整体一](media/lookdev/cards/s36/look-0.webp) · [整体二](media/lookdev/cards/s36/look-1.webp)<br>[动图](media/lookdev/cards/s36/move.gif) · [视频](media/lookdev/cards/s36/move.mp4) | 边缘像蜡时缩短距离，过硬时小幅调回。 |

## 常用设置

### 脸部高光与阴影

[查看角色](media/lookdev/Role002-face.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| IsFace(T)、Highlight | 绿色分区大于 0.5 时，用高光图红通道画鼻尖和唇边笔触。 | 图案不动时确认 UV1 展开。这里的手绘示例使用已展开 UV1 的副本。 |
| Normal、CustomNormal(Tangent) | 前者给唇鼻加细节，后者引导脸颊的明暗分界。 | 唇纹太硬只减小 NormalIntansity，别动脸颊方向图。 |
| Toon Preferred、Exclude Self | 角色开启 Toon Character。脸部开启接收，选 Toon Preferred 并勾 Exclude Self。刘海开启 Cast Toon Shadows。 | 脸部保留 Cast Shadows，关闭 Cast Toon Shadows。远景丢影时逐个检查 LOD。 |

### 脸和身体分开调

[查看角色](media/lookdev/Role002-leg.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| IsFace(T) | 身体常用黑色分区，保留自然 GGX。脸部和身体分别打开自己的实例。 | 腹部出现鼻尖一样的笔触，先清掉身体图上误涂的绿色。 |
| Roughness、Specular | 先用粗糙度定腰腹反光宽窄，再调强度。 | 反光过白时稍降强度。手绘笔形用 Highlight 调。 |
| SubsurfaceColor、SkinScatterDistanceScale | 先定暗面色彩，再让明暗边缘适度变柔。 | 肤色像蜡，逐步缩短散射距离。 |

### 共享光照设置

[查看角色](media/lookdev/Role002-bust.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| Toon Profile、Override GI Composite | 仅在需要统一改动角色间接光时确认共享范围。打开覆盖后才使用这份配置。 | 其他材质也跟着变化时，恢复共享配置，单独调整目标实例。 |
| Diffuse Indirect Scale、Contrast | 分别调间接光的强度和反差。 | 暗部失去层次时先恢复反差，再小幅调亮。 |
| GI Blur Strength、Detail / Mid Frequency Preserve | 柔化间接光，保留皮肤细节和中等尺度的转折。 | 鼻翼和唇峰糊在一起时，减少模糊，增加细节保留。 |
| Occlusion Relax、Rough Specular Indirect Scale | 分别减弱遮蔽和调整粗糙表面的间接反光。 | 眼窝浮白时先收回遮蔽放松量，宽反光过亮时再降反射。 |

保存时只保留需要的覆盖。重新打开角色，确认近景和远景仍使用正确的实例。

[返回角色画册](index.md) · [头发手册](hair-art.md) · [眼睛手册](eye-art.md)
