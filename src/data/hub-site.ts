import type { HubItem } from './hub';

// Every code reference points to the same published revision. The fragment
// distinguishes tools that share a manifest without changing existing favorites.
const repository = 'https://github.com/CaptainRex0428/CaptainRex0428.github.io';
const revision = '594a2f8c5729ba3dc4192e9ad7487d7fb09add7b';
const deploy = '.github/workflows/deploy.yml';
const game = 'https://captainrex0428.github.io/games/orbital-post/';
const source = (path:string) => path.startsWith('https://') ? path : repository+'/blob/'+revision+'/'+path;
type Entry = [id:string, title:string, path:string, description:string, tags:string, type?:HubItem['type']];
function group(scope: 'site'|'maintenance'|'published', type:HubItem['type'], rows:Entry[]):HubItem[] {
  return rows.map(([id,title,path,description,labels,override])=>{
    const url=source(path);
    return {
      id:'site-'+id, title, url, description, type:override||type, scope,
      tags:labels.split(' '), author:'CaptainRex',
      prompt:'请只读查看《'+title+'》的公开来源：\n'+url+'\n说明它在本站的用途、依赖和可借鉴之处。区分源码证据与推测，不运行脚本、不安装、不写入、不发布。'
    };
  });
}

export const siteItems:HubItem[] = [
  ...group('site','project',[
    ['portfolio','CaptainRex 个人站',repository,'从首页进入博客、作品和游戏。仓库里可以对照页面、组件和部署配置。','Astro Git'],
  ]),
  ...group('site','workflow',[
    ['pages','构建与发布',deploy,'推送到 master 或手动触发后，GitHub Actions 构建静态页面，把 dist 发布到 GitHub Pages。','GitHub Pages'],
    ['prebuild','文章配图同步','scripts/copy-content-images.mjs','构建前把博客和作品的图片复制到 public，保留文章目录，供页面按路径读取。','prebuild Node.js'],
    ['routes','旧文章地址迁移','astro.config.mjs#L25-L35','中文地址改名或合并旧文章时，给原地址留一条到新页面的跳转。','重定向 Astro'],
    ['content','内容维护指南','docs/CONTENT_GUIDE.md','写文章或发作品前，查目录、文件名、封面和合集字段的写法。','Markdown MDX'],
  ]),
  ...group('site','knowledge',[
    ['design','暗夜流光设计规范','docs/DESIGN_SYSTEM.md','查看个人站使用的颜色、字体、卡片布局和移动端断点。','界面设计 响应式'],
    ['notes','站点开发记录','docs/DEV_EXPERIENCE.md','构建卡住、移动端截图裁切或动图变静态时，按现象找原因和处理办法。','构建 调试'],
    ['readme','个人站开发说明','README.md','从仓库目录、依赖安装和预览命令开始了解站点。','项目说明 Astro'],
  ]),
  ...group('published','project',[
    ['game','引力邮局 · 星港远征',game,'在浏览器里选飞船、穿过星门、送达信件。游戏从个人站的作品区独立打开。','WebGL 游戏'],
  ]),
  ...group('site','tool',[
    ['astro','Astro','package.json#L14','个人站用 Astro 生成静态页面。文章、合集和作品都有各自的路由。','构建 4.16.19'],
    ['mdx','@astrojs/mdx','astro.config.mjs#L9-L11','在 Astro 配置中接入 MDX，让站点能读取 .mdx 文章。','内容 3.1.9','plugin'],
    ['remark','remark-math','astro.config.mjs#L14','在 Markdown 解析阶段识别行内公式和独立公式。','数学 6.0.0','plugin'],
    ['rehype','rehype-katex','astro.config.mjs#L15','把解析后的公式转成可在页面显示的数学排版。','数学 7.0.1','plugin'],
    ['katex','KaTeX','src/layouts/Base.astro#L5','站点布局载入 KaTeX 样式，给分式、上下标和矩阵排版。','数学 0.19.1'],
    ['node','Node.js',deploy+'#L26-L30','发布工作流选用 Node.js 20。构建前的配图脚本也由 Node.js 执行。','构建 运行时'],
    ['git','Git','.gitignore#L1-L8','仓库忽略依赖目录、构建产物和本地环境文件。','版本管理 Git'],
    ['lock','依赖版本记录','package-lock.json','查找本站实际锁定的依赖版本。工具卡上的版本号以这份文件为准。','npm 版本','knowledge'],
    ['npm','npm',deploy+'#L32-L36','发布时先按锁文件安装依赖，再执行站点构建。','依赖管理 CI'],
    ['fonts','Google Fonts','src/styles/global.css#L5-L6','站点样式表引入 Inter、Noto Sans SC 和 JetBrains Mono，分别用于英文、中文和代码。','排版 CSS'],
    ['checkout','actions/checkout',deploy+'#L23-L24','构建任务先取出待发布版本的仓库内容。','Actions v4'],
    ['setup','actions/setup-node',deploy+'#L27','为构建环境配置 Node.js 和 npm 缓存。','Actions v4'],
    ['artifact','actions/upload-pages-artifact',deploy+'#L38-L41','把构建结果 dist 交给后续的 Pages 部署任务。','Actions v3'],
    ['deploy','actions/deploy-pages',deploy+'#L50-L52','构建成功后，部署任务从上传的产物发布站点。','Actions v4'],
  ]),
  ...group('site','component',[
    ['schema','文章与作品字段','src/content.config.ts','定义文章、作品及两类合集的字段、类型、默认值和可选项。','内容模型 Astro'],
    ['layout','页面骨架','src/layouts/Base.astro','复用页头、正文插槽和页脚，并设置标题、描述与页面语言。','布局 Astro'],
    ['styles','全站样式','src/styles/global.css','查找字号、间距、暗色背景和代码块样式的实际定义。','CSS 样式'],
    ['locale','中英文页面切换','src/i18n/index.ts','按网址判断语言，在中英文页面之间转换链接。','i18n TypeScript'],
    ['reveal','滚动显现','src/scripts/scroll-reveal.ts','元素进入视口后显示，随后停止观察该元素。','动效 IntersectionObserver'],
    ['slug','文章短地址','src/utils/contentSlug.ts','优先取已有 slug，缺少时从文件路径去掉扩展名和末尾的 index。','路由 TypeScript'],
    ['date','日期格式','src/utils/formatDate.ts','分别输出带时分的日期和列表使用的短日期。','日期 TypeScript'],
    ['cover','封面查找','src/utils/heroImage.ts','按封面字段和默认文件名查找图片，兼容绝对路径和文章目录内的图片。','封面 TypeScript'],
    ['tags','标签与合集','src/utils/tagHelpers.ts','统计标签、汇总合集标签，区分独立文章与合集成员。','标签 TypeScript'],
    ['header','导航与语言入口','src/components/Header.astro','桌面导航、移动菜单和语言切换共用一套链接。','导航 Astro'],
    ['footer','站点页脚','src/components/Footer.astro','从通用布局引入页脚，让不同页面共用底部信息。','布局 Astro'],
    ['collection','内容列表','src/components/ContentCollection.astro','文章和作品共用列表容器，组合筛选、排序和视图切换。','列表 Astro'],
    ['card','封面卡片','src/components/Card.astro','在网格里展示标题、简介、封面与标签。','卡片 Astro'],
    ['row','文章列表行','src/components/PostListItem.astro','切到列表时，以标题和摘要为主，按需显示配图。','列表 Astro'],
    ['series','合集卡片','src/components/SeriesCard.astro','从合集封面和标题进入一组相关文章。','合集 Astro'],
    ['filter','标签筛选','src/components/DynamicTagFilter.astro','在列表里按标签缩小浏览范围。','筛选 Astro'],
    ['sort','排序菜单','src/components/SortDropdown.astro','通过下拉菜单改变列表的排列顺序。','排序 Astro'],
    ['toggle','列表与网格切换','src/components/ViewToggle.astro','在浏览器中记住上次选择的列表或网格视图。','视图 localStorage'],
    ['shelf','游戏陈列区','src/components/GameShelf.astro','把游戏作品排成一组，复用游戏卡片。','作品 Astro'],
    ['game-card','游戏启动卡','src/components/GameCard.astro','根据语言显示游戏简介，点击后离开站内转场，单独载入 WebGL 游戏。','游戏 WebGL'],
  ]),
  ...group('maintenance','tool',[
    ['glob','glob','package.json#L15','旧文整理脚本用它匹配一批 Markdown 和 MDX 文件。','文件检索 13.0.6'],
    ['puppeteer','Puppeteer','package.json#L16','专栏整理脚本引用了 Puppeteer。它也用于本地检查知识库在不同窗口宽度下的显示。','浏览器 25.1.0'],
    ['extra','puppeteer-extra','package.json#L17','早期文章导入脚本引用的浏览器扩展框架，常规页面构建不调用。','历史依赖 3.3.6'],
    ['legacy','puppeteer-extra-plugin-stealth','package.json#L18','旧文章导入脚本保留的扩展依赖，仅记录项目沿革。','历史依赖 2.11.2','plugin'],
  ]),
  ...group('maintenance','workflow',[
    ['published','旧文发布字段整理','scripts/add-published-flag.mjs','历史批处理会给文章添加发布字段。使用前需要逐篇确认公开范围。','文章 元数据'],
    ['clear','旧文封面字段清理','scripts/clear-hero-images.mjs','清空旧文章的封面字段，会影响多篇文章的显示。','封面 元数据'],
    ['clean','MDX 格式整理','scripts/fix-mdx-files.mjs','处理导入文章中不符合 MDX 语法的 HTML 标签。','MDX 格式'],
    ['deep','MDX 二次清理','scripts/deep-clean-mdx.mjs','对已导入的 MDX 文件做进一步清理。','MDX 格式'],
    ['final','MDX 特殊字符清理','scripts/final-clean-mdx.mjs','处理格式整理后仍会影响编译的特殊字符。','MDX 格式'],
    ['curl','Curl Noise 格式修正','scripts/fix-curl-noise.mjs','这篇文章曾单独修正格式，脚本只对应当时的稿件。','CurlNoise 单篇'],
    ['curl-deep','Curl Noise 二次修正','scripts/deep-fix-curl-noise.mjs','保留了同一篇文章的后续修复步骤。','CurlNoise 单篇'],
    ['curl-final','Curl Noise 内容重排','scripts/final-fix-curl-noise.mjs','记录这篇文章的最终重排方式，适用范围限于原稿。','CurlNoise 单篇'],
    ['images','旧文配图归档','scripts/download-zhihu-images.mjs','记录旧文配图的原始地址和文件名映射。','图片 迁移'],
    ['column','专栏迁移记录','scripts/fetch-zhihu-column.mjs','整理专栏文章列表和正文的历史脚本，站点构建不执行。','文章 迁移'],
    ['articles','指定文章迁移记录','scripts/fetch-known-zhihu-articles.mjs','旧文迁移时按文章地址整理内容的脚本，站点构建不执行。','文章 迁移'],
  ]),
];
