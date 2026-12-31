# 头发 · 美术手册

[角色画册](index.md) · [Role001 扫光](media/lookdev/Role001.mp4) · [Role002 扫光](media/lookdev/Role002.mp4) · [技术与管线](hair-tech.md)

## 当前角色配置

打开 `MI_Role002_hair01`，先定根梢颜色和亮带，再看逆光下的两鬓。降低 Scatter 会压暗正面发色，调完转回正光确认。

画册设置为 `Scatter = 0.90`、`ShadowIntensity = 0.70`、`Backlit = 1.00`。刘海随发片投射 Toon 阴影，排除自阴影。

记下原值，搜索参数名并勾选覆盖。取消勾选会恢复父级设置。点两档示例看局部，点「整体」看搭配。色值为线性 RGBA。

[角色配置](overall.md#双角色灰棚) · [Role001 近景](media/lookdev/Role001-hair.webp) · [Role002 近景](media/lookdev/Role002-hair.webp)

## 发色与渐变

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **发根底色**<br>`RootColor` | 保留梢色，换发根颜色，看帽檐下方和两侧长发上段。<br>先定根色，再调发梢。 | [雾紫](media/lookdev/cards/h01/near-0.webp) → [蔷薇](media/lookdev/cards/h01/near-1.webp)<br>0.52 · 0.28 · 0.92 · 1<br>1.25 · 0.282 · 0.398 · 1<br>[整体一](media/lookdev/cards/h01/look-0.webp) · [整体二](media/lookdev/cards/h01/look-1.webp)<br>[动图](media/lookdev/cards/h01/move.gif) · [视频](media/lookdev/cards/h01/move.mp4) | 帽下发根和黑色帽带连成一片时，稍微提亮根色。 |
| **发梢染色**<br>`TipColor` | 固定根色，换发梢颜色，看眼前的刘海尖和耳侧翘发。<br>发梢与发根先拉开一点色差。 | [冰蓝](media/lookdev/cards/h02/near-0.webp) → [蜜桃](media/lookdev/cards/h02/near-1.webp)<br>0.495 · 0.66 · 1.45 · 1<br>1.32 · 0.62 · 0.44 · 1<br>[整体一](media/lookdev/cards/h02/look-0.webp) · [整体二](media/lookdev/cards/h02/look-1.webp)<br>[动图](media/lookdev/cards/h02/move.gif) · [视频](media/lookdev/cards/h02/move.mp4) | 发尖颜色太跳时，先把梢色向根色靠近，再看整张脸。 |
| **渐变位置**<br>`RootTipGradientPosition` | 数值越大，发根色占得越多，梢色向发尾收拢。<br>根色与梢色不同才看得出分界。 | [0.22](media/lookdev/cards/h03/near-0.webp) → [0.69](media/lookdev/cards/h03/near-1.webp)<br>[整体一](media/lookdev/cards/h03/look-0.webp) · [整体二](media/lookdev/cards/h03/look-1.webp)<br>[动图](media/lookdev/cards/h03/move.gif) · [视频](media/lookdev/cards/h03/move.mp4) | 梢色只剩一线时，减小位置值，让它向上延伸。 |
| **渐变宽度**<br>`RootTipGradientWidth` | 调大后两色过渡更长，调小后分界更清楚。看耳侧弯曲的发束。<br>先用渐变位置定分界。 | [0.13](media/lookdev/cards/h04/near-0.webp) → [0.88](media/lookdev/cards/h04/near-1.webp)<br>[整体一](media/lookdev/cards/h04/look-0.webp) · [整体二](media/lookdev/cards/h04/look-1.webp)<br>[动图](media/lookdev/cards/h04/move.gif) · [视频](media/lookdev/cards/h04/move.mp4) | 刘海像被横切出一道色带时，逐渐加宽过渡，保留两端原色。 |
| **发束明暗差**<br>`Variation` | 调大后相邻发丝的深浅差更明显，看帽下刘海和两侧垂发。 | [0.01](media/lookdev/cards/h05/near-0.webp) → [0.72](media/lookdev/cards/h05/near-1.webp)<br>[整体一](media/lookdev/cards/h05/look-0.webp) · [整体二](media/lookdev/cards/h05/look-1.webp)<br>[动图](media/lookdev/cards/h05/move.gif) · [视频](media/lookdev/cards/h05/move.mp4) | 远看长发满是黑白竖纹时，调小到大束轮廓重新清楚。 |
| **发丝色差**<br>`VariationRandom` | 调大后相邻发丝的色相差异更大，看头顶和刘海的细纹。 | [0.012](media/lookdev/cards/h06/near-0.webp) → [0.185](media/lookdev/cards/h06/near-1.webp)<br>[整体一](media/lookdev/cards/h06/look-0.webp) · [整体二](media/lookdev/cards/h06/look-1.webp)<br>[动图](media/lookdev/cards/h06/move.gif) · [视频](media/lookdev/cards/h06/move.mp4) | 发丝出现红绿相间的彩条时，调小到整体发色重新统一。 |
| **发色亮度**<br>`Brightness` | 固定灯光和曝光，调大提亮发色，调小压暗。对照刘海和长发。 | [0.86](media/lookdev/cards/h07/near-0.webp) → [1.5](media/lookdev/cards/h07/near-1.webp)<br>[整体一](media/lookdev/cards/h07/look-0.webp) · [整体二](media/lookdev/cards/h07/look-1.webp)<br>[动图](media/lookdev/cards/h07/move.gif) · [视频](media/lookdev/cards/h07/move.mp4) | 浅色发束亮成一片时，调低到亮面还能分出发丝。 |

## 发丝走向

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **绿通道暗区发丝方向**<br>`TangentA` | 微调方向，在侧光下看 Attr 绿通道较暗的发丝上，亮纹往哪边移。<br>保留侧光和一条可见的高光带。 | [顺梳](media/lookdev/cards/h08/near-0.webp) → [向侧](media/lookdev/cards/h08/near-1.webp)<br>0.2 · -2.12 · -0.26 · 0<br>1.7 · -1.53 · 0.51 · 0<br>[整体一](media/lookdev/cards/h08/look-0.webp) · [整体二](media/lookdev/cards/h08/look-1.webp)<br>[动图](media/lookdev/cards/h08/move.gif) · [视频](media/lookdev/cards/h08/move.mp4) | 亮纹斜穿刘海时，先恢复原方向，再每次只微调一个分量。 |
| **绿通道亮区发丝方向**<br>`TangentB` | 微调方向，再转动侧光，看 Attr 绿通道较亮的发丝在哪里先亮起。<br>保留侧光和一条可见的高光带。 | [顺梳](media/lookdev/cards/h09/near-0.webp) → [内弯](media/lookdev/cards/h09/near-1.webp)<br>-1.19 · -10.68 · 0.53 · 0<br>-2.1 · -2.36 · -2.15 · 0<br>[整体一](media/lookdev/cards/h09/look-0.webp) · [整体二](media/lookdev/cards/h09/look-1.webp)<br>[动图](media/lookdev/cards/h09/move.gif) · [视频](media/lookdev/cards/h09/move.mp4) | 相邻发丝的反光错开太远时，把这个方向稍微调向 TangentA。 |
| **整体发丝方向**<br>`Tangent` | 小幅改变方向，转动侧光，看刘海和垂发上的亮纹如何一起移动。<br>保留侧光和一条可见的高光带。 | [垂直](media/lookdev/cards/h10/near-0.webp) → [斜梳](media/lookdev/cards/h10/near-1.webp)<br>0 · -1 · 0 · 0<br>1.56 · -0.68 · 1 · 0<br>[整体一](media/lookdev/cards/h10/look-0.webp) · [整体二](media/lookdev/cards/h10/look-1.webp)<br>[动图](media/lookdev/cards/h10/move.gif) · [视频](media/lookdev/cards/h10/move.mp4) | 整片高光歪向一侧时，先恢复原方向，再顺着发束走向微调。 |

## 发片轮廓

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **发片属性图**<br>`Attr` | 看刘海的疏密和暗纹。压暗蓝通道会加深发丝间的遮蔽。 | [自然纹理](media/lookdev/cards/h11/near-0.webp) → [加强暗纹](media/lookdev/cards/h11/near-1.webp)<br>T_Role002_hair01_Attr<br>T_Role002_hair01_Attr · B × 0.62<br>[整体一](media/lookdev/cards/h11/look-0.webp) · [整体二](media/lookdev/cards/h11/look-1.webp)<br>[动图](media/lookdev/cards/h11/move.gif) · [视频](media/lookdev/cards/h11/move.mp4) | 出现破洞时，先换回配套的属性图，再检查透明通道。 |
| **局部遮蔽图**<br>`Feature` | 压暗交叠处的遮蔽图，让发根和耳侧的层次更清楚。 | [自然遮蔽](media/lookdev/cards/h12/near-0.webp) → [加深遮蔽](media/lookdev/cards/h12/near-1.webp)<br>T_Role002_hair01_Ao<br>T_Role002_hair01_Ao · RGB × 0.74<br>[整体一](media/lookdev/cards/h12/look-0.webp) · [整体二](media/lookdev/cards/h12/look-1.webp)<br>[动图](media/lookdev/cards/h12/move.gif) · [视频](media/lookdev/cards/h12/move.mp4) | 暗纹压在凸起的发束上时，换回与第二套 UV 对齐的遮蔽图。 |
| **侧边淡出**<br>`EdgeMaskDecrease` | 从侧面看眉梢旁的碎发。调大后，斜对视线的发片边缘更容易淡出。 | [0.05](media/lookdev/cards/h13/near-0.webp) → [0.92](media/lookdev/cards/h13/near-1.webp)<br>[整体一](media/lookdev/cards/h13/look-0.webp) · [整体二](media/lookdev/cards/h13/look-1.webp)<br>[动图](media/lookdev/cards/h13/move.gif) · [视频](media/lookdev/cards/h13/move.mp4) | 转头时发梢突然缺一截，先调小，再从正面转到侧面看轮廓。 |
| **发片深度偏移**<br>`PixelDepthOffset` | 贴近眉尾看刘海与额头的交界，调大后贴得很近的发丝可能被遮住。 | [0.015](media/lookdev/cards/h14/near-0.webp) → [0.27](media/lookdev/cards/h14/near-1.webp)<br>[整体一](media/lookdev/cards/h14/look-0.webp) · [整体二](media/lookdev/cards/h14/look-1.webp)<br>[动图](media/lookdev/cards/h14/move.gif) · [视频](media/lookdev/cards/h14/move.mp4) | 额头从刘海中间露出来时，调小偏移，转头确认发丝仍然连贯。 |

## 光泽与透光

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **高光宽度**<br>`Roughness` | 先用 Specular 调出侧光亮带。增大粗糙度让亮带变宽，减小让亮带集中。<br>先把 Specular 调到可见。 | [0.16](media/lookdev/cards/h15/near-0.webp) → [0.54](media/lookdev/cards/h15/near-1.webp)<br>[整体一](media/lookdev/cards/h15/look-0.webp) · [整体二](media/lookdev/cards/h15/look-1.webp)<br>[动图](media/lookdev/cards/h15/move.gif) · [视频](media/lookdev/cards/h15/move.mp4) | 亮带糊成一大片时，适当调小，若缩成刺眼的细线就略微调回。 |
| **高光强度**<br>`Specular` | 调大后发丝的反光更亮，调小后更柔和。看侧光下的刘海和鬓发。 | [0.07](media/lookdev/cards/h16/near-0.webp) → [0.61](media/lookdev/cards/h16/near-1.webp)<br>[整体一](media/lookdev/cards/h16/look-0.webp) · [整体二](media/lookdev/cards/h16/look-1.webp)<br>[动图](media/lookdev/cards/h16/move.gif) · [视频](media/lookdev/cards/h16/move.mp4) | 亮带白到盖住发色时，先减弱高光，保留暗侧原有的层次。 |
| **散射亮度**<br>`Scatter` | 逆光下看帽檐和两鬓。数值越大，前侧补光越容易提亮发丝。<br>看帽檐下和耳侧。 | [0.68](media/lookdev/cards/h17/near-0.webp) → [1.07](media/lookdev/cards/h17/near-1.webp)<br>[整体一](media/lookdev/cards/h17/look-0.webp) · [整体二](media/lookdev/cards/h17/look-1.webp)<br>[动图](media/lookdev/cards/h17/move.gif) · [视频](media/lookdev/cards/h17/move.mp4) | 发束泛白时先降低散射。正面发灰时小幅调回。 |
| **逆光透亮感**<br>`Backlit` | 从 0.60 起调。让灯从侧后方照来，观察发梢的透亮感。<br>看朝向光源的发尖。 | [0.22](media/lookdev/cards/h18/near-0.webp) → [0.97](media/lookdev/cards/h18/near-1.webp)<br>[整体一](media/lookdev/cards/h18/look-0.webp) · [整体二](media/lookdev/cards/h18/look-1.webp)<br>[动图](media/lookdev/cards/h18/move.gif) · [视频](media/lookdev/cards/h18/move.mp4) | 若整片刘海都亮，先看 Scatter 和补灯。只在边缘发白时降低 Backlit。 |

## 发束层次

| 参数 | 效果 | 调整示例 | 风险与回调 |
|---|---|---|---|
| **发丝细纹遮蔽**<br>`AOIntensity(UV0)` | 调大后，发片属性图里的细暗纹会加深。看顶光下的发根和长发。 | [0.05](media/lookdev/cards/h19/near-0.webp) → [0.9](media/lookdev/cards/h19/near-1.webp)<br>[整体一](media/lookdev/cards/h19/look-0.webp) · [整体二](media/lookdev/cards/h19/look-1.webp)<br>[动图](media/lookdev/cards/h19/move.gif) · [视频](media/lookdev/cards/h19/move.mp4) | 亮面出现过重的深色细线时，调小这项，保留发束之间的暗部。 |
| **发束交叠遮蔽**<br>`AOIntensity(UV1)` | 调大后，遮蔽图标出的发束缝隙更暗。看头顶和刘海交叠处。 | [0.085](media/lookdev/cards/h20/near-0.webp) → [0.81](media/lookdev/cards/h20/near-1.webp)<br>[整体一](media/lookdev/cards/h20/look-0.webp) · [整体二](media/lookdev/cards/h20/look-1.webp)<br>[动图](media/lookdev/cards/h20/move.gif) · [视频](media/lookdev/cards/h20/move.mp4) | 交叠处黑成一块时，先减弱这层遮蔽，再看发根细纹是否过深。 |
| **发片明暗对比**<br>`ShadowIntensity` | 从 0.55 起调。调大会加强背向当前灯的发片明暗变化。<br>在侧光下看鬓发。 | [0.04](media/lookdev/cards/h21/near-0.webp) → [0.87](media/lookdev/cards/h21/near-1.webp)<br>[整体一](media/lookdev/cards/h21/look-0.webp) · [整体二](media/lookdev/cards/h21/look-1.webp)<br>[动图](media/lookdev/cards/h21/move.gif) · [视频](media/lookdev/cards/h21/move.mp4) | 转折生硬时减小。脸上的刘海影请到网格的投射和接收设置中调。 |

## 常用设置

[逆光下的刘海和发梢](overall.md#同机位看逆光) · [刘海与脸部的投影设置](overall.md#角色配置)

### 发色和亮带

[查看角色](media/lookdev/Role002-hair.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| RootColor、TipColor | 先定根色，再定梢色。根梢有色差，过渡位置才看得清。 | 发尖抢眼时把梢色向根色靠拢。 |
| Specular、Roughness | 在侧光下先调亮带强度，再调宽度。 | 高光盖住发色时先降强度。 |
| TangentA、TangentB | 亮纹走向随发束变化。沿发束微调方向。 | 亮带断开时先恢复方向，再分开调整两组发丝。 |
| Scatter · 0.50 | 先压住逆光时帽檐下的亮度，再检查正面发色。 | 正面发灰时小幅回升，注意前侧补光。 |
| ShadowIntensity · 0.55 | 让背向灯的发片暗下来。 | 两侧转折生硬时减小。 |
| Backlit · 0.60 | 保留侧后光照出的发梢亮边。 | 外缘连成亮片时先减小，再看 BacklitRange。 |

### 刘海投影

[查看角色](media/lookdev/Role002-back.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| Toon Character | 把角色拖进场景后，选中骨骼网格组件，勾选 Toon Character。角色来源选 Asset。 | 换过角色或复制组件后，检查组件覆盖。 |
| 刘海 · Cast Shadows、Cast Toon Shadows | 找到头发面集，两项都开。刘海和其余发片一起投出造型影。 | 远景发影消失时，检查每个使用中的 LOD。 |
| 头发 · Receive Shadows、Geometry Only | 接收开启，选 Geometry Only，勾 Exclude Self。发片仍向脸投影。 | 发束发脏时先看接收类型，保留 Cast Toon Shadows。 |
| 脸部 · Toon Preferred | 开启 Cast Shadows 和 Receive Shadows，关闭 Cast Toon Shadows，选 Toon Preferred 并勾 Exclude Self。 | 刘海影消失时，先检查脸部接收，再检查发片投射。 |

### 可选描边

[查看角色](media/lookdev/Role002-hair.webp)

| 参数 | 操作与效果 | 风险与回调 |
|---|---|---|
| HairAttr、HairOutlineField | 仅在头发材质槽添加专用 Overlay，配同一发型的数据图。 | 身体也出现描线时，检查是否把 Overlay 加到了整个组件。 |
| InnerEnable、OuterEnable | 分别打开内线与外线。内线用 LineWidthPx、LineOpacity 和 LineColor。 | 两层叠黑时降低内线不透明度，线色取发色暗部。 |
| OuterWidthPx、OuterOpacity、EdgeSoftnessPx | 调轮廓的宽、浓淡和软边。 | 发尾有毛刺时先收窄，再稍加软边。 |
| ThinStrandSuppression、Simplify、MaxWidthTexels | 压细丝杂线，限制线条覆盖。 | 发尖被吞掉时，减弱简化和细丝抑制。 |
| RootFadeAmount、RootWidthScale | 在帽檐下调发根描线的浓淡与宽度。 | 根部连成黑块时，先收窄，再加淡出。 |
| FarFadeStartCm、FarFadeEndCm | 用厘米设定远处线条开始变淡和完全消失的位置。 | 转远时轮廓突然消失，拉开起止距离。 |
| DepthBiasCm | 只在描线与发片重叠闪烁时小幅调整。 | 线条浮在发片外时，恢复原偏移。 |

保存时只保留需要的覆盖。重新打开角色，确认近景和远景仍使用正确的实例。

[返回角色画册](index.md) · [皮肤手册](skin-art.md) · [眼睛手册](eye-art.md)
