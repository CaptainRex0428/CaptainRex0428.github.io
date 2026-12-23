import { siteItems } from './hub-site';

export type HubItem = {
  id: string;
  type: 'skill' | 'plugin' | 'tool' | 'project' | 'knowledge' | 'workflow' | 'component';
  scope?: 'site' | 'maintenance' | 'published' | 'reference';
  title: string;
  description: string;
  url: string;
  tags: string[];
  author: string;
  prompt?: string;
};

function withPrompt(item: HubItem): HubItem {
  const source = `《${item.title}》\n${item.url}\n`;
  const inspect = '请先只读查看以下来源：\n';
  const requests = {
    component: '请阅读组件结构，说明输入、输出和复用条件。',
    workflow: '请只读梳理工作流和依赖，不执行任何操作。',
    skill: `请检查这个 Skill 目录的 SKILL.md、依赖、脚本和权限。先告诉我安装位置和已有同名项，等我确认后再用 $skill-installer 只安装 ${item.id}，不要覆盖或安装其他技能。安装后说明如何验证。`,
    plugin: `请核对这个插件的清单、来源和 Codex 兼容性。列出所需权限和依赖，等我确认后只安装 ${item.id} 这个插件并验证。找不到对应插件时请停下说明，不要安装整套插件或连接账号。`,
    tool: '请说明工具的用途、支持的环境和一个最小使用示例，不要安装或运行程序。',
    project: '请梳理项目结构、主要功能和适用条件，指出最值得先看的文件或章节，不要下载或修改项目。',
    knowledge: '请用中文概括核心观点，按阅读顺序列出对应章节链接和一个可动手练习的问题。',
  };
  return { ...item, prompt: inspect + source + requests[item.type] };
}

const catalog: HubItem[] = [
  {
    id: 'playwright',
    type: 'skill',
    title: 'Playwright',
    description: '从终端操作真实浏览器。填一遍表单，截下关键步骤，排查交互问题。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/playwright',
    tags: ['浏览器', '自动化'],
    author: 'OpenAI',
  },
  {
    id: 'restartengine',
    type: 'project',
    title: 'RestArtEngine',
    description: '我和 AI 一起写的 Windows 场景引擎与编辑器。这里记录了怎么管理工程、编辑材质和做测试。',
    url: 'https://captainrex0428.github.io/works/restartengine-showcase/',
    tags: ['C++20', '引擎开发'],
    author: 'CaptainRex',
  },
  {
    id: 'remotion',
    type: 'plugin',
    title: 'Remotion',
    description: '用 React 编排视频，把动画、音轨和字幕放在同一条时间线上。',
    url: 'https://github.com/openai/plugins/tree/main/plugins/remotion',
    tags: ['React', '视频'],
    author: 'Remotion',
  },
  {
    id: 'renderdoc',
    type: 'tool',
    title: 'RenderDoc',
    description: '截取自己程序里的一帧，逐次查看绘制调用和当时的图形管线状态。',
    url: 'https://github.com/baldurk/renderdoc',
    tags: ['图形调试', '渲染'],
    author: 'baldurk',
  },
  {
    id: 'restartengine-devlog-03',
    type: 'knowledge',
    title: 'RestArtEngine DevLog 03',
    description: '渲染器怎么接入硬件光追？这篇开发日志记录了渲染管线的改造和五种实时全局光照方法。',
    url: 'https://captainrex0428.github.io/blog/restarengine-devlog-03/',
    tags: ['DXR', '实时渲染'],
    author: 'CaptainRex',
  },
  {
    id: 'godot-demos',
    type: 'project',
    title: 'Godot Demo Projects',
    description: '按引擎版本选好分支，就能找一份 2D 或 3D 示例工程，打开看它是怎么做的。',
    url: 'https://github.com/godotengine/godot-demo-projects',
    tags: ['游戏', 'Godot'],
    author: 'godotengine',
  },
  {
    id: 'gltf-tutorials',
    type: 'knowledge',
    title: 'glTF Tutorials',
    description: '从 glTF 文件结构读起，再看基于物理的渲染和材质扩展怎么用。',
    url: 'https://github.com/KhronosGroup/glTF-Tutorials',
    tags: ['glTF', 'PBR'],
    author: 'KhronosGroup',
  },
  {
    id: 'figma-implement-design',
    type: 'skill',
    title: 'Figma Implement Design',
    description: '给出 Figma 设计链接，参照稿件里的组件把界面写成前端代码。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/figma-implement-design',
    tags: ['Figma', '前端'],
    author: 'OpenAI',
  },
  {
    id: 'game-studio',
    type: 'plugin',
    title: 'Game Studio',
    description: '做一个能在浏览器里玩的 2D 或 3D 游戏原型，从准备素材到试玩都能用。',
    url: 'https://github.com/openai/plugins/tree/main/plugins/game-studio',
    tags: ['游戏', 'Web'],
    author: 'OpenAI',
  },
  {
    id: 'gltf-validator',
    type: 'tool',
    title: 'glTF Validator',
    description: '检查 glTF 和 GLB 文件，在 JSON 报告里查看格式问题和资源统计。',
    url: 'https://github.com/KhronosGroup/glTF-Validator',
    tags: ['glTF', '模型检查'],
    author: 'KhronosGroup',
  },
  {
    id: 'gh-fix-ci',
    type: 'skill',
    title: 'GitHub Actions CI 排查',
    description: 'PR 里的 GitHub Actions 检查没通过？用 GitHub CLI 查日志，找出失败原因，再拟修复方案。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/gh-fix-ci',
    tags: ['GitHub', 'CI'],
    author: 'OpenAI',
  },
  {
    id: 'ray-tracing',
    type: 'knowledge',
    title: 'Ray Tracing in One Weekend',
    description: '三册光线追踪入门书都能在线免费阅读，仓库里还有配套的 C++ 源码。',
    url: 'https://github.com/RayTracing/raytracing.github.io',
    tags: ['光线追踪', 'C++'],
    author: 'RayTracing',
  },
  {
    id: 'gltf-samples',
    type: 'project',
    title: 'glTF Sample Assets',
    description: '按 glTF 特性挑选示例模型，导入后对照样图检查显示效果。',
    url: 'https://github.com/KhronosGroup/glTF-Sample-Assets',
    tags: ['glTF', '3D'],
    author: 'KhronosGroup',
  },
  {
    id: 'pdf',
    type: 'skill',
    title: 'PDF',
    description: '阅读或制作 PDF 时，把页面渲染出来，逐页检查排版。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/pdf',
    tags: ['文档', '排版'],
    author: 'OpenAI',
  },
  {
    id: 'figma',
    type: 'plugin',
    title: 'Figma',
    description: '从设计稿还原界面，也能编写 Code Connect 模板、生成设计系统规则。',
    url: 'https://github.com/openai/plugins/tree/main/plugins/figma',
    tags: ['设计系统', 'Figma'],
    author: 'Figma',
  },
  {
    id: 'jupyter-notebook',
    type: 'skill',
    title: 'Jupyter Notebook',
    description: '用模板新建或修改 .ipynb 笔记本，记录实验步骤或编写教学示例。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/jupyter-notebook',
    tags: ['Python', '教学'],
    author: 'OpenAI',
  },
  {
    id: 'transcribe',
    type: 'skill',
    title: 'Transcribe',
    description: '把录音或视频里的对话转成文字，需要时可区分不同的发言人。',
    url: 'https://github.com/openai/skills/tree/main/skills/.curated/transcribe',
    tags: ['音频', '转写'],
    author: 'OpenAI',
  },
];

export const items: HubItem[] = [
  ...siteItems,
  ...catalog.map(item=>withPrompt({
    ...item, scope: item.id==='restartengine'||item.id==='restartengine-devlog-03'?'published':'reference'
  })),
];
