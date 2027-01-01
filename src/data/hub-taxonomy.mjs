import {parsePresentation} from '../scripts/hub-presentation.mjs'
import {scenarios,sections,assetTypes} from './hub-categories.mjs'
import {sdcChapter,sdcProjectName} from './sdc-collection.mjs'
import {siteProject} from './hub-identity.mjs'

export const groups=['主题','技术领域','工具环境','对象','方法','应用','版本']
export const forms={solution:'方案',prompt:'提示词',render:'交互演示',note:'记录',asset:'资产',article:'文章',project:'项目',series:'专题',page:'阅读页',reference:'引用',skill:'技能',plugin:'插件',tool:'工具',workflow:'工作流',component:'组件',knowledge:'知识条目'}
// Rules are ordered. Explicit project + knowledge overrides take precedence.
const overrides=new Map([
  [siteProject+'/site-game',{topic:'网页游戏',tags:['游戏开发']}],
  [siteProject+'/site-design',{topic:'界面设计',tags:['界面设计']}]
])
const topics=[
  [/^projecta-cpp-/,'C++ 基础'],[/^projectut-/,'引擎工具开发'],[/^easyta-/,'美术工具开发'],
  [/^restart-projectsh-/,'实时渲染'],[/^restartengine/,'引擎开发'],
  [/^site-(?:pages|setup|checkout|deploy|artifact)|^gh-fix/,'持续集成'],
  [/^site-(?:header|footer|layout|toggle|row|shelf|styles|fonts|filter|sort|series|card|reveal|game-card)|^figma/,'界面设计'],
  [/^site-(?:clean|content|images|published|tags|articles|cover|clear|column|curl|deep|final|schema|prebuild|routes|slug)/,'内容管理'],
  [/^site-(?:puppeteer|extra|legacy)|^playwright/,'浏览器自动化'],
  [/^site-/,'网站开发'],[/^gltf-/,'三维资产'],[/^renderdoc|^ray-tracing/,'图形渲染'],
  [/^godot|^game-studio/,'游戏工程'],[/^transcribe|^remotion/,'影音制作'],
  [/^pdf/,'文档处理'],[/^jupyter/,'数据分析']
]
const lexicon=[
  [2,'n8n',/\bn8n\b/i],[3,'RSS',/\bRSS\b/i],
  [1,'C++',/C\+\+|ProjectA\b/i],[1,'计算机图形学',/渲染|着色|图形学|光线追踪|shader|ray tracing/i],
  [1,'前端开发',/\b(?:Astro|CSS|HTML|MDX)\b|前端|网页/i],[1,'技术美术',/EasyTA|技术美术/i],
  [2,'Unreal Engine',/\b(?:UE(?:[45](?:\.\d+)*)?|Unreal Engine(?: [45])?)\b|虚幻引擎|ProjecT?UT/i],
  [2,'Blender',/\bBlender\b/i],[2,'Astro',/\bAstro\b/i],[2,'Godot',/Godot/i],
  [2,'GitHub Actions',/GitHub Actions|actions\//i],[2,'Git',/\bGit\b/i],
  [2,'Figma',/Figma/i],[2,'Node.js',/Node\.js/i],[2,'Puppeteer',/puppeteer/i],
  [2,'Playwright',/playwright/i],[2,'KaTeX',/katex/i],[2,'RenderDoc',/renderdoc/i],
  [2,'Remotion',/remotion/i],[2,'Jupyter',/jupyter/i],[2,'Premake',/premake/i],
  [3,'材质参数',/材质参数/],[3,'法线',/法线|Normal Baker/i],[3,'头发',/头发|发丝|毛发/],
  [3,'贴图',/贴图|纹理/],[3,'glTF',/\bgl(?:tf|b)\b/i],[3,'MDX',/\bMDX\b/i],
  [3,'字符串',/字符串|wstring/i],[3,'数组',/数组|array/i],[3,'指针',/指针|pointer/i],
  [3,'函数',/函数|lambda/i],[3,'容器',/std::(?:vector|map|array)/],[3,'类与对象',/继承|构造|析构|类与对象|\bvirtual\b|\bstruct\b/i],
  [4,'参数翻译',/参数翻译|参数显示名/],[4,'烘焙',/烘焙|Baker/i],[4,'次表面散射',/次表面|SSS\b/i],
  [4,'各向异性',/各向异性/],[4,'距离场',/\bSDF\b|距离场/i],[4,'光线追踪',/光线追踪|ray tracing/i],
  [4,'自动化测试',/自动化测试|playwright/i],[4,'版本控制',/版本控制|Git\b/i],
  [5,'角色制作',/角色|面部|皮肤|头发|发丝/],[5,'站点维护',/站点|个人站|旧文/],[5,'编程教学',/ProjectA\b/i],
  [5,'游戏开发',/游戏|Godot/i],[5,'视频制作',/视频|Remotion/i]
]
export function normalizeTag(v){
  const tag=v.trim()
  if(/^(?:ue(?:[45](?:\.\d+)*)?|unreal engine(?: [45](?:\.\d+)*)?|虚幻引擎)$/i.test(tag))return 'Unreal Engine'
  return lexicon.find(([,name])=>name.toLowerCase()===tag.toLowerCase())?.[1]??tag
}
export function classify(row,meta={}){
  const {entry:e,id,projectId}=row
  const native=projectId===siteProject?e.knowledgeId:''
  const chapter=sdcChapter(row)
  const rule=overrides.get(projectId+'/'+e.knowledgeId)??{}
  const text=[e.title,e.summary,e.type==='asset'?e.id:'',...meta.tags??[]].join(' ')
  const tags=new Map()
  const put=(group,label)=>{if(label&&!tags.has(label))tags.set(label,{id:label,label,group:groups[group]})}
  const topic=rule.topic??(parsePresentation(e.body)?.kind==='workflow'?'工作流设计':undefined)??({'baker':'法线烘焙','character':'角色渲染','material-translation':'材质工具'})[chapter?.collection]
    ??topics.find(([re])=>re.test(native))?.[1]??'待归类'
  if(topic!=='待归类')put(0,topic)
  if(chapter?.collection==='material-translation')put(2,'Unreal Engine')
  if(chapter?.collection==='baker'){put(2,'Blender');put(5,'角色制作')}
  for(const tag of rule.tags??[])put(5,tag)
  if(/^site-/.test(native))put(5,'站点维护')
  if(/^restartengine/.test(native))put(2,'RestArtEngine')
  for(const [group,label,re] of lexicon){
    if(group===5&&/^projecta-cpp-/.test(native)&&label==='角色制作')continue
    if(re.test(text))put(group,label)
  }
  for(const v of text.matchAll(/\b(?:UE|Unreal Engine\s*)([45](?:\.\d+)*)\b/gi))put(6,'UE '+v[1])
  const series=chapter?.series??meta.series??''
  const project=meta.project||(chapter?sdcProjectName:'')||(native?'CaptainRex 个人站':projectId)
  const kind=meta.type??(chapter?.collection==='material-translation'&&e.knowledgeId==='ue-material-translation-001'?'solution':undefined)??parsePresentation(e.body)?.kind??(chapter?.pinned&&chapter.collection==='baker'?(chapter.key==='usage'?'solution':'article'):e.type)
  const format=forms[kind]??(meta.page?'阅读页':'知识条目')
  const entry={id,scenario:e.scenario??scenarios[3],section:e.section??sections[e.type==='asset'?5:3],
    assetType:e.assetType??assetTypes[e.type==='asset'?2:1],topic,series,format,tags:[...tags.keys()],project,author:meta.author??''}
  return {entry,tags:[...tags.values()]}
}

export function buildCatalog(rows,indexSha256,native=new Map(),pages=new Set()){
  const tags=new Map()
  const entries=rows.map(row=>{
    const meta=row.projectId===siteProject&&native.get(row.entry.knowledgeId)
    const result=classify(row,meta||{page:pages.has(row.id)||/^\[hub:(?:article|prompt|solution|workflow|render:eye)\]/.test(row.entry.body)})
    for(const tag of result.tags){
      if(tags.has(tag.id)&&tags.get(tag.id).group!==tag.group)throw Error('Ambiguous tag '+tag.id)
      tags.set(tag.id,tag)
    }
    return result.entry
  }).sort((a,b)=>a.id<b.id?-1:1)
  const catalog={schema:1,indexSha256,tags:[...tags.values()].sort((a,b)=>a.id<b.id?-1:1),entries}
  return validateCatalog(catalog,indexSha256,rows)
}
export function validateCatalog(c,indexSha256,rows){
  const safe=s=>typeof s==='string'&&s.length<=200&&!/[\x00-\x1f<>]/.test(s)
  const ids=new Set(rows.map(r=>r.id)), tags=new Set()
  if(Object.keys(c).join()!=='schema,indexSha256,tags,entries'||c.schema!==1||c.indexSha256!==indexSha256||!Array.isArray(c.entries)||!Array.isArray(c.tags)||c.entries.length!==rows.length)throw Error('Catalog mismatch')
  for(const t of c.tags){
    if(Object.keys(t).join()!=='id,label,group'||!groups.includes(t.group)||!safe(t.label)||!t.label||t.id!==t.label||tags.has(t.id))throw Error('Invalid tag')
    tags.add(t.id)
  }
  for(const e of c.entries){
    if(![e.sourceVersion??'',e.evidence??''].every(safe)||Object.keys(e).filter(k=>!['sourceVersion','evidence'].includes(k)).join()!=='id,scenario,section,assetType,topic,series,format,tags,project,author'||!ids.delete(e.id)||!scenarios.includes(e.scenario)||!sections.includes(e.section)||!assetTypes.includes(e.assetType)||
      !Object.values(forms).includes(e.format)||![e.topic,e.series,e.project,e.author].every(safe)||!e.topic||
      !Array.isArray(e.tags)||e.tags.some(t=>!tags.has(t))||new Set(e.tags).size!==e.tags.length)throw Error('Invalid catalog row')
  }
  return c
}
