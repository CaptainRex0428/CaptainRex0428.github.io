# DEV EXPERIENCE

本文件记录本项目的工程经验：修 bug、踩环境坑、遇到反直觉行为之后**当场追加**一条。
每条四段式：**现象 / 根因 / 修法 / 边界**。只记录会重复发生、且下次不看就会再踩一次的东西。

---

## EX-001｜`npm ci` 卡死在 puppeteer 下载 Chromium

- **现象**：全新克隆后跑 `npm ci`，前面几百个包都装完，最后在 `node_modules/puppeteer` 的 postinstall 报 `command failed: node install.mjs`，错误链是 `Failed to set up chrome v149.0.7827.22` → `DefaultProvider: read ECONNRESET`。整条 `npm ci` 以 exit 1 结束，`node_modules` 处于半装状态。
- **根因**：`puppeteer` 的 postinstall 会从 `storage.googleapis.com` 下载 Chromium 与 chrome-headless-shell。本机网络（国内）对这个 CDN 会 `ECONNRESET`，属于网络层问题，不是依赖树或 Node 版本问题；`Test-NetConnection storage.googleapis.com:443` 是通的，误导性很强。
- **修法**：`$env:PUPPETEER_SKIP_DOWNLOAD="true"` 后再跑 `npm ci`（PowerShell 里也可写成 `$env:PUPPETEER_SKIP_DOWNLOAD="true"; npm ci`），本机实测 447 包 / 23 s / exit 0。构建、`astro dev`、`astro preview` 都不需要 Chromium。
- **边界**：只有 `scripts/fetch-zhihu-column.mjs`、`scripts/fetch-known-zhihu-articles.mjs` 这两个知乎导入脚本需要真浏览器。要用它们时再单独装 Chromium，并且一样得挂代理；不要为此把 `PUPPETEER_SKIP_DOWNLOAD` 写进 `.npmrc` 一劳永逸——那会让后来人以为项目不需要浏览器。

## EX-002｜固定视口截图看着像移动端溢出，其实是截图裁剪

- **现象**：用 `msedge --headless --screenshot --window-size=390,1600` 抓移动端首页，作品卡片的描述文字明显被右边缘切断，像是横向溢出。
- **根因**：`--screenshot` 只截**指定尺寸的视口**，不是整页。页面在 390 宽下卡片确实会超出 1600 高的可视区，截图把超出部分硬裁了；用肉眼看截图无法区分「裁剪」和「真溢出」。
- **修法**：用项目已装的 `puppeteer` 驱动本机 Edge（`executablePath` 指向 `msedge.exe`，Chromium 没下载也能用），在页面里直接读 `documentElement.scrollWidth` 与 `clientWidth`，并遍历元素取 `getBoundingClientRect().right > innerWidth`。实测桌面 1440 / 移动 390 各 4 页，`scrollWidth == clientWidth`，溢出元素 0，确认是假象。整页截图用 `page.screenshot({ fullPage: true })`。
- **边界**：探针脚本放在同步盘和仓库之外（`D:\tmp\scratch\`），不进仓库、不进构建；它只是本地核对手段，不替代真机验收。

## EX-003｜`prebuild` 会往 `public/` 写图片，但不会弄脏工作树

- **现象**：`npm run build` 之前先跑 `scripts/copy-content-images.mjs`，把 `src/content/{blog,works}/*/` 下的图片复制到 `public/{blog,works}/`，看起来会修改仓库里已跟踪的文件。
- **根因**：这些副本本来就已提交进 `public/`，且复制是覆盖式同字节写入，`git` 比对后无差异。
- **修法**：无需处理。构建后 `git status --porcelain` 应为空；若非空，说明有人只改了 `src/content` 里的图而没同步提交 `public/`，那才是真问题。
- **边界**：只有新增或替换内容图片时会改变 `public/`，此时两个位置要一起提交，否则线上图与源图不一致。

## EX-004｜`en.json` 少一个字段，整站构建直接失败

- **现象**：往 `src/i18n/zh.json` 加了新字段（如 `contact`），本地 `npm run build` 报 `Cannot read properties of undefined (reading 'xxx')`，构建中断；若已推送，GitHub Pages 会停在上一版。
- **根因**：i18n 是 URL 前缀方案，构建时 `/en/` 页面也会渲染 `Footer.astro` 等组件并读 `t.contact.title`。`en.json` 缺该路径 → 取到 `undefined` → 抛错。这属于**构建期**失败，不是运行期兜底。
- **修法**：改 `zh.json` 必须同一次提交补齐 `en.json` 的对应字段；改完本地 `npm run build` 验证再推。
- **边界**：纯中文页面（未挂 i18n 的内容页，如文章正文）不受影响；但只要用了 `t.*` 的共享组件（Header/Footer/Base）就会踩到。

## EX-005｜GIF 走图片管线会变静态图

- **现象**：博客里的屏录 GIF 引用成 `./anim.gif` 后，线上变成一张静态图，动画没了。
- **根因**：Astro 图片管线会把它转成 WebP，只取首帧。
- **修法**：需要保动画的 GIF 改用 public 直出路径 `/blog/<slug>/anim.gif`（`prebuild` 已把内容目录图片复制过去）。
- **边界**：普通截图仍用 `./x.png`，能享受转码与尺寸优化；只有"必须动"的文件才走 public。

## EX-006｜知乎「编辑于」不是发布日，导入批次全写成抓取日

- **现象**：ProjectSH 七篇导入后 `date` 全是 `2026-05-28`，文章页显示同一天；知乎上每篇的发布时间其实分散在 2025-09 到 2026-05。
- **根因**：两层叠加。① 早期导入脚本没取日期字段，退回抓取当天；② 知乎文章页那行 `编辑于 2026-06-04` 是 `dateModified`（作者批量编辑后的时间），被误当成发布日。真正的发布日在 `<meta itemprop="datePublished">`，与专栏列 API 的 `items[].created` 一致。
- **修法**：逐篇读 `datePublished`（或列 API 的 `created`），转本地日期后写入 frontmatter；合集 `date` 取成员最早一篇。见 `docs/CONTENT_GUIDE.md`「日期口径」。
- **边界**：`updated` 只反映最后编辑，任何平台导出一律不用它当发布日期；取不到真实日期就停下来问负责人，不许用抓取日顶替。

## EX-007｜同页 SVG 图标和阅读路由共用 ID

- **现象**：资源库图标和内容面板都叫 `library`，按 ID 查询可能命中图标。只改图标定义后，入口只剩色块。
- **根因**：内联 SVG 和 HTML 共用文档 ID。模板里的静态引用、动态拼接的 `href` 和脚本创建的图标都必须指向同一组 `symbol`。
- **修法**：图标统一加 `ico-` 前缀，内容面板另用 `asset-list`。打开各视图，逐个检查 `use` 的目标是否存在，再用 `getBBox()` 确认可见图标有尺寸。
- **边界**：哈希路由仍保留 `#library` 等原地址。浏览器只检查当前 DOM，切换分类、打开详情后还要复核动态生成的图标。

## EX-008｜Astro 静态接口少了一层路径

- **现象**：构建成功，客户端请求 `/hub/index.json` 却找不到文件。构建目录里只有 `dist/hub.json`。
- **根因**：Astro 折叠了静态路由 `src/pages/hub/index.json.ts` 中的 `index`。
- **修法**：使用 `[name].json.ts`，在 `getStaticPaths` 里只生成 `name=index`。构建后检查 `dist/hub/index.json`，并用读端校验内容和条目数。
- **边界**：页面入口仍是 `/hub/`。索引只列已发布的文章、资源和获准公开的记录。要验证线上地址，等站点部署结束后再读取。

## EX-009｜目录和索引共用同一条内容

- **现象**　文章或工具写进公开索引后，直接拼接目录和索引会让同一条内容出现两次。
- **根因**　站点按文章或资源编号加载详情，索引按项目和知识编号记录版本。两者的展示编号不同。
- **修法**　仅在本站保留的项目内，用原始编号对应索引里的最新记录。目录和关联图复用原有卡片与节点。测试同一篇文章同时出现在资源库和文章列表时，搜索结果只显示一次。
- **边界**　其他项目的同名条目独立展示。索引暂时无法读取时仍展示站内资料，不将这些资料计为成功读取的索引条目。

## EX-010｜Astro 生成专页清单时报变量未定义

- **现象**　专页和 JSON 能生成，构建知识库入口时却报 `p is not defined`。
- **根因**　本项目的 Astro 编译器处理 `template` 中的动态列表时，在列表作用域外又生成了引用循环变量的节点。
- **修法**　改用带 `hidden` 的普通容器。由 Astro 转义输出记录，浏览器只按当前构建的内容指纹匹配专页，链接由静态路由生成。
- **边界**　针对当前编译器和模板写法。空集合和带样例的集合都应跑一次正式构建，查看入口、专页和公开索引，不能只检查其中一项。

## EX-011 | Hub offline snapshots

- Symptom: saving the Hub HTML and public index alone leaves the graph and most article bodies unavailable offline.
- Cause: the reader fetches non-embedded articles on demand and imports the graph as a separate module. Astro assigns asset names at build time.
- Fix: npm run build runs scripts/hub-offline.mjs against that build's dist. It follows Hub documents, reader content, images, styles, fonts and module imports. The schema 1 manifest at /hub/offline-manifest.json lists sorted URL paths, byte sizes and SHA-256 digests. Its version hashes JSON.stringify(files). The gzip stream at /hub/offline-bundle.bin contains file bytes in that order. Verify the bundle and every slice before activation.
- Scope: local public assets only. External links, unrelated pages and raw input records stay out. Check new runtime fetches and preload conventions against scripts/hub-offline.test.mjs whenever the reader changes. Run node --test scripts/hub-index.test.mjs scripts/hub-offline.test.mjs after a normal build.

## EX-012｜同步资料的分组和资源库入口

- **现象**　SDF Normal Baker 的七篇文章分组显示为项目编号。工作流和源码虽有公开记录，却没有资源库入口。
- **根因**　工作台以项目编号分组，资源库只枚举站内目录。一个同步项目可以包含多个工具。
- **修法**　按项目和知识编号选取七篇记录，为该集合指定显示名。构建时用已核验版本生成阅读页，工作流和工具各取一个入口。星图、搜索和收藏复用这些记录。
- **边界**　同项目的其他内容和其他项目的同名记录保持独立。原始标题、来源和指纹不变。更新源码版本时核对来源、文件清单和链接，再更新页面绑定。

## EX-013｜使用手册的截图与离线原图

- **现象**　美术手册只有文字。补图后，直接放在公开目录的图片无法通过离线打包，小于 4 KB 的全黑示例又会变成内联数据。
- **根因**　在线与离线共用资源白名单，离线阅读器只接受站点构建后的图片地址。内联数据缺少独立地址，读者无法打开原图。
- **修法**　使用站点资源管线，仅对 Baker 原图关闭内联。页面按步骤展示局部，点击打开完整截图。测试逐一核对原件、页面和离线清单的文件摘要。
- **边界**　截图只绑定已核验来源的 v2 使用手册。后续版本重新核对界面、图注和示例。知识库原文、编号和回执不随图解改变。

## EX-014｜临时清单与目录状态

- 在清单里搜索后，浏览器会话存储可能留下临时项目的名称。
- 目录会保存筛选条件，搜索词也在其中。清空项目数组后，这部分文字仍能恢复。
- 打开清单期间暂停目录状态写入。临时项目的收藏和阅读记录只留在内存。关闭清单后重置筛选。
- 复测时导入合成项目名，检查请求地址、请求头和两种浏览器存储，再确认原有公开收藏仍在。

## EX-015｜离线字体请求

- 断网运行离线包时，浏览器仍会尝试从外部读取字体样式。
- 全站样式中的外部字体导入语句随构建产物进入离线切片。
- 打包时仅从离线样式字节中移除该导入，再计算大小和摘要。在线样式保持不变。
- 校验 gzip 包和每个切片的摘要，断网后只允许清单内路径。脚本、文章正文和图片仍须能正常读取。

## EX-016｜工作流导入与节点编辑

- 试用时，把已改写的 Hub 文件再次导入，页面仍提示将丢弃 n8n 参数。较矮屏幕上点选步骤，也看不到下方的编辑表单。
- 流程 ID 会随 Hub 文件保留，无法说明本次文件的格式。编辑表单位于画布下方，滚轮事件被画布截获。
- 导入器仅在本次转换原始 n8n 结构时返回识别标记。显式选中步骤后按需让表单滚入视野，普通页面保留滚动。
- 回归时以同一个 ID 先后导入两种文件，只有第一次弹出参数提示。用 1272 × 716 和 390 × 844 检查表单可见性及页面宽度。

## EX-017｜Git SSH 的代理命令解释器

- 在 Windows 上用 SSH 只读查询分支时，PowerShell 报找不到 exec，连接随即关闭。
- Git 的 SSH 代理命令依赖 POSIX shell 语法，当前进程却用 PowerShell 解释。
- 仅在本次 Git 子进程环境指定 Git Bash 作为 SHELL，使用 Git 自带的 SSH。先用 ls-remote 对照目标分支与本地基线。
- 只适用于已配置该代理的环境。保留账号、主机密钥校验和全局设置。写操作如未得到明确回执，不要自动重发。

## EX-018｜工作流预演、旧稿与本机存储

- 分支和汇合混在同一层时，旧阅读器把互斥路径也标为可并行。切换本机端口后，浏览器找不到原先保存的草稿。
- 层级只能反映拓扑深度。旧格式没有记录条件，浏览器存储也按来源隔离。
- 第二版使用直接前置决策的条件，分别记录已走过、略过和待审批。独立工作台仅加载本站资源。跨端口用含历史的备份迁移，私有宿主可显式提供存储，冲突时保留当前编辑并提示导出。
- 验收覆盖两条路径、拒绝审批、备份损坏、旧布局恢复、新旧草稿互不覆盖，以及宿主写入失败时不回落到浏览器。预演不证明真实能力已经运行。

## EX-019｜复核与审批的预演结果

- 复核步骤在画布可直接继续，真实流程却需要通过或拒绝。
- 预演原来只把审批识别为必须明确答复的节点。
- 复核和审批都只接受明确的通过或拒绝，界面分别显示「通过」和「放行」。拒绝后不再推进后续步骤。
- 两条示例分支各自验证两处复核，覆盖暂停、继续、拒绝和全通过。状态只留在预演期间。

## EX-020｜切换模板后的原版与副本

- 从条目页连续打开不同模板时，还原或复制原版会取到最早打开的流程。
- 页面入口与当前模板共用了同一份原版引用，切换画布后只更新了步骤。
- 单独保留页面入口。每次选择模板时同时更新原版、分类和标签，复制时分配新 ID，并将状态设为 reference。
- 回归覆盖连续切换、复制 JSON、编辑副本、保存、还原、新建时复制原版和返回原条目。复制 JSON 保留原始结构与核验状态，副本不继承交接权限。

市场新增或更新公开工作流后，先按市场仓库 `docs/WORKFLOW_SOURCES.md` 生成并验证 Manager 与 Sync。两个仓库同级时，在本站根目录执行下面的 PowerShell 命令核对共用面板和样式。默认只读。需要更新本站时，先确认两份站点文件没有未保留的修改，并通过同步门，再将末行的 `node --input-type=module` 改成 `node --input-type=module - --write`。写入范围限于两个带标记的共用区块，站点导出和入口保持独立。

```powershell
@'
import {readFileSync,writeFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8').replaceAll('\r','')
const dir='../RestArtToolSet/plugins/'
for(const [file,src,tag] of [['src/scripts/hub-workflow.mjs','hub.js','// BEGIN HUB WORKFLOW PANEL'],['src/styles/hub-workflow.css','hub.css','/* BEGIN HUB WORKFLOW */']]){
 const section=f=>{
  const s=read(f),end=tag.replace('BEGIN','END')
  if(s.split(tag).length!==2||s.split(end).length!==2)throw Error(f)
  return s.slice(s.indexOf(tag),s.indexOf(end)+end.length)
 }
 const master=section(dir+'turing-manager/'+src),sync=section(dir+'turing-sync/template/index.html')
 if(master!==sync)throw Error('Manager and Sync differ: '+file)
 const current=section(file)
 if(current!==master&&process.argv.includes('--write'))writeFileSync(file,read(file).replace(current,()=>master))
 if(section(file)!==master)throw Error('Projection differs: '+file)
 console.log('OK',file)
}
'@|node --input-type=module
```

同级工作副本可在本站根目录运行以下只读校验，核对市场生成的模板、版本、来源摘要和站点内容。单仓测试另用已核验快照，构建不依赖其他仓库。 逐项核对通过后，再按实际变更更新 `scripts/hub-workflow-templates.test.mjs` 的数量、状态分布和 `JSON.stringify(workflowTemplates)` 的 SHA-256。运行 `node --test scripts/*.test.mjs` 与 `npm.cmd run build`，复核离线包和三端复制、编辑、粘贴。

```powershell
node --input-type=module -e "import {templateRows} from '../RestArtToolSet/build-workflow-index.mjs';import {workflowTemplates} from './src/scripts/hub-workflow.mjs';import assert from 'node:assert/strict';assert.deepEqual(workflowTemplates,templateRows())"
```
