# 内容维护指南

新增/修改博客与作品的实操说明。取代早期 `.claude/how-to-add-blog.md`（其中"图片放 public"的说法已过时，见下文）。

## 目录约定

一篇内容一个文件夹，正文文件名为 `index.md` 或 `index.mdx`，配图与正文同目录：

```
src/content/blog/<slug>/index.md
src/content/blog/<slug>/01-xxx.png
src/content/blog/works/<slug>/index.mdx
```

`<slug>` 即 URL 段（`/blog/<slug>/`），**只用小写英文与连字符**。中文目录名会让 URL 变成百分号编码，改名前先确认没有外链。

## 博客 frontmatter

```yaml
---
title: "标题"
description: "一句话摘要，会进列表卡与 meta description"
category: graphics        # frontend | graphics | tools | essay
tags: ['次表面散射（SSS）', 'UE']
date: 2026-05-28          # 用于排序
readTime: 15              # 分钟
heroImage: "./01-cover.png"
published: true           # false 为草稿，不显示
seriesSlug: xxx           # 谨慎：填了会从博客总列表里消失，见"合集"
---
```

## 作品 frontmatter

```yaml
---
title: "标题"
description: "简介"
category: frontend        # frontend | 3d | design-tools | other
tags: ['Three.js']
heroImage: "./cover.png"
date: 2026-05-28
featured: false
order: 0                  # 越大越靠前
---
```

排序：作品先按 `order` 降序、再按 `date` 降序；博客按 `date` 降序。

## 图片：两条路径别搞混

| 写法 | 走向 | 适合 |
|---|---|---|
| `![](./01-shot.png)` | Astro 图片管线，构建时转 WebP、加哈希名 | 常规配图（推荐） |
| `![](/blog/<slug>/anim.gif)` | `public` 原样直出 | 需要保留动画的 GIF、需要固定 URL 的文件 |

`prebuild` 脚本（`scripts/copy-content-images.mjs`）会把 `src/content/blog/<slug>/*.png|jpg|gif` 复制到 `public/blog/<slug>/`，按仓库约定这些副本**也入库**。所以同一个文件会出现两份，这是既有的、故意的冗余。

GIF 若写成 `./anim.gif`，会被转成静态 WebP 丢动画 —— 这就是上表第二行的存在理由。

## 合集（blogSeries）

成员靠 `items`（slug 数组）关联，不是靠文章里的字段：

```yaml
---
title: "重启RestArt ProjectSH"
description: "一句话说明这个合集在讲什么"
coverImage: "/blog/series/<slug>/cover.webp"
items: ['slug-a', 'slug-b']
tags: ['实时渲染', 'UE']
order: 3
---
```

关键坑：文章 frontmatter 里**不要**填 `seriesSlug`。模板的 `getStandalonePosts()` 会把带该字段的文章从博客总列表剔除 —— 想要"既在博客列表、又在合集里"，就不填。

合集头图 `coverImage` 走 public 直达路径（不经图片管线），入库前自己转 WebP 控体积。

## 日期显示

frontmatter 的 `2026-05-28` 会被解析成 UTC 零点，直接格式化会显示成 `2026-05-28 08:00`。列表与文章页统一用 `formatDateShort`（只到日）。

## 发布

推 `master` 即触发 GitHub Actions 构建并部署 Pages，约 1 分钟。推送前跑完整性闸门（见 `AGENTS.md`）。

## 日期口径（导入内容必须遵守）

`date` 只有一个合法来源：**内容的首次发布时间**，不是抓取日、不是最后编辑时间。

### 常见错误

- ❌ **用抓取当天**：知乎导入脚本没取到日期时图省事写当天，结果整批文章挤在同一天（本仓库真踩过：ProjectSH 七篇全被写成 `2026-05-28`）。
- ❌ **用「编辑于」**：知乎文章页那行 `编辑于 2026-06-04` 是 `dateModified`（最后编辑），作者批量改一次就会被全部刷成同一天。界面上看到的往往就是它。

### 正确取法（知乎）

| 来源 | 字段 | 含义 |
|---|---|---|
| 文章页 | `<meta itemprop="datePublished">` | ✅ 首次发布（首选） |
| 文章页 | `<meta itemprop="dateModified">` | 最后编辑（不要用） |
| 专栏列表 API | `items[].created` | ✅ 与 `datePublished` 一致 |
| 专栏列表 API | `items[].updated` | 最后编辑 |

取到的是 UTC ISO 时间，转成本地日期再写进 frontmatter：

```python
datetime.datetime.fromtimestamp(ts).strftime('%Y-%m-%d')          # created 是秒级时间戳
new Date(pub).toLocaleDateString('sv-SE')                          # datePublished 是 ISO 串
```

### 硬性要求

1. 导入任何平台内容前，先确认该平台的「发布时间」字段在哪，**写成脚本的一部分**，不要事后补。
2. 取不到真实发布日就**停下来问负责人**，不许拿抓取日或编辑日顶替。
3. 合集（`blogSeries`）的 `date` 取成员里最早的一篇，保证合集在列表里的位置合理。
4. 站点只展示发布日；「最后更新」暂不展示，也不必入库。
5. 批量导入后必须抽查：打开几篇原文页，把 `datePublished` 与 frontmatter 逐一对上。

## 改完自检

```bash
npm run build        # 必须 exit 0
npm run preview      # 抽查新页面 200、图片可加载
```

移动端 390px 要确认 `document.documentElement.scrollWidth === clientWidth`（长 URL、宽表格、长代码行是最常见的撑破来源）。

## 只在知识库展示，或另外推荐到首页

### 录入一篇完整内容

在 `src/hub/documents/<slug>/` 放两份文件。可以参考 `src/hub/examples/` 下的四组样例。正式资料用自己的编号、首次发布时间、正文和审核结果。样例时间只为测试，不能沿用。目录名用小写英文开头，限小写字母、数字和连字符，最长 60 个字符。保留 `sync-` 前缀给同步记录。

- `meta.json` 记录标题、摘要、形式、分类和发布状态。只有 `published: true` 且 `visibility: "public"` 才会进入构建，验证状态还须为 `verified` 或 `adopted`。两个公开字段缺一即跳过该目录。新资料先保持草稿，逐条确认正文、展示权、来源和关联。
- `body.md` 存放全文，UTF-8，单文件最多 2 MiB。正文支持二级与三级标题、短横线列表、代码围栏和段落。HTML 按文字显示，不加载外部脚本或插件。
- `kind` 可选 `prompt`（整段复制）、`article`（文章）、`solution`（完整解决方案）或 `render`（交互演示）。交互演示需额外指定 `renderer: "eye"`，使用站内审核过的眼球高光对照组件。新增组件须由开发者在构建代码中明确注册，不能把脚本或网址写进 renderer。
- `createdAt` 使用首次公开时间的 UTC ISO 字符串。`section`、`scenario` 和 `assetType` 的可选值在 `src/data/hub-categories.mjs`。知识编号为 `hub-<slug>`。`related` 可填同项目的知识编号，`capabilities` 可填能力编号。只有找到对应专页时，页尾才提供跳转。
- 首页推荐用 `home: true` 单独开启，省略或设为 `false` 都不展示。首页卡片直接链接专页，正文无需复制到博客。同步条目不能直接开启首页推荐。
- **静态网站上不推荐到首页的公开专页，知道网址的人仍能阅读。** 这个仓库也是公开的，私有文档、受限源码、客户素材和密钥都应保留在获准使用的私有存储中，不要提交到本站。

构建后，在 `/hub/` 的「内容形式」里选一种形式。输入标题、编号或正文中的词，再点卡片。全文链接固定为 `/hub/pages/<slug>/`。网站原生内容以当前快照加入 `/hub/index.json`。超出索引的 6000 字符限制或包含无法按交换格式表示的代码时，保留原文和永久链接，索引只写摘要、内容指纹和能容纳的目录。交换文件不能代替完整建站目录。

### 已有同步记录如何展示

同步知识正文第一行只写一个标志，下一行开始写内容。使用 `[hub:prompt]`、`[hub:article]`、`[hub:solution]` 或 `[hub:render:eye]`。现有公开范围、正文校验和版本规则不变。未标注、标志未知或没有正文时沿用原记录详情。每次构建为最新获准版本生成 `/hub/pages/sync-<内容指纹>/`，换版后从索引重新进入。需要稳定的对外长文链接时用上面的站内专页。

### 维护知识库目录

打开 `/hub/`，默认按方向查看。切到「项目」或「类型」，能从不同角度找到同一条记录。标签按组筛选，同组可任选，跨组需同时匹配。比如先选工具环境里的 Blender 和 Unreal Engine，再选主题里的法线烘焙，就会看到匹配这一主题且使用其中任一工具的条目。

构建时，已发布的文章、站内资源和阅读页与 `public/hub/entries.json` 合并。增补源和输出 `/hub/index.json` 均使用 `schema: 2`，包含 `items` 与 `catalog`。条目 ID 及已有链接独立于目录。索引摘要按 `SHA-256(JSON.stringify({schema:1,items}))` 计算，以便在分类变化时核对内容。没有独立的目录文件。每个项目下的同一知识编号只在目录显示最新版，已有版本链仍保留在条目数据中。

- 在 `src/data/hub-categories.mjs` 维护方向、板块和资产类型。在 `src/data/hub-taxonomy.mjs` 维护主题、格式、同义词和分组标签。按项目及知识编号指定的规则优先。新内容未匹配主题时列入「待归类」。
- `catalog.entries` 以条目 ID 关联目录。手动核定的作者、项目、专题、内容形式与标签写在对应增补条目的目录行里。标签同时登记在 `catalog.tags`，每个标签只归一组。增补源有改动时，保持记录与目录一致，构建会校验摘要、版本、分类和标签引用。
- 浏览器保存的引用和收藏可以导出。导入的项目清单、清单内项目的收藏与阅读历史只在当前页面可用。关闭清单、离开页面或刷新后需重新导入。添加引用时，点「从公开仓库补全空白字段」会向 GitHub 查询公开仓库资料，已填写的内容会保留。离线时可以直接填写并保存。
- 在仓库根目录运行 `npm run build`，再运行 `node --test scripts/hub-index.test.mjs scripts/hub-taxonomy.test.mjs scripts/hub-offline.test.mjs`。离线包与网页使用同一份索引，打包时只移除外部字体请求，使用系统字体。

### 本机演示和验收

在 PowerShell 的仓库根目录执行，示例只生成到独立的缓存目录。

```powershell
$env:HUB_DEMO='1'
try { npm run build -- --outDir .cache/hub-demo } finally { Remove-Item Env:HUB_DEMO }
npm run preview -- --outDir .cache/hub-demo --host 127.0.0.1 --port 45287
```

打开 `http://127.0.0.1:45287/hub/pages/demo-eye/`，拖动光源、调整粗糙度并重置。页尾能打开文章、方案和提示词。回到工作台，按展示形式筛选，在搜索栏输入方案编号复查。执行 `npm run build` 和 `node --test scripts/hub-index.test.mjs` 核验正式输出。持续集成禁用样例，发布目录只用 `dist`。
