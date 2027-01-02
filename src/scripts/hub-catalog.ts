import {formatLabels} from './hub-presentation.mjs'
import {classify,normalizeTag,groups} from '../data/hub-taxonomy.mjs'
import type {ProjectRow,Relation} from './hub-projects'
import { category } from '../data/hub-categories.mjs'
import { sdcChapter, sdcDesignPath } from '../data/sdc-collection.mjs'
import type { HubItem } from '../data/hub'
import { directory,nativeKey, hubIndexUrl, sections, scenarios, assetTypes, assetKinds, noteKinds, snapshot, ready, refreshRecords, unavailableNow, type RecordRow } from './hub-public'
import '../styles/hub-catalog.css'

type Page={id:string;title:string;description:string;tags:string[];date:string;url:string;image:string;project:string;series:string}
export type Card={
  local?:boolean;temporary?:ProjectRow;topic?:string;series?:string;tags?:string[];author?:string;sourceVersion?:string;evidence?:string
  id:string; title:string; summary:string; project:string; projectName:string; section:string; scenario:string
  assetType:string; badge:string; origin:string; icon:string; image?:string; stamp?:string; terms:string
  format?:string;pageUrl?:string;article?:Page; item?:HubItem; record?:RecordRow
}
type Options={
  local:HubItem[];projects:ProjectRow[];relations:Relation[];favorites:string[];recent:string[]
  visit:(card:Card)=>void;toggle:(card:Card)=>void;redraw:()=>void;showProject:(row:ProjectRow)=>void
  pages:Page[];items:HubItem[];open:(item:HubItem)=>void;graph:(id:string,label:string)=>HTMLButtonElement
  icon:(key:string)=>SVGSVGElement;input:HTMLInputElement
}
const iconSet=['star','folder','knowledge','clock','workflow','skill','tool','link','project','list']
const labels={project:'项目',tool:'工具',skill:'Skill',plugin:'插件',knowledge:'知识',component:'组件',workflow:'工作流'}
const indexOrigin='公开索引'
const seriesName=(s:string)=>s.replace(/^重启\s*/,'')
function make<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const el=document.createElement(tag)
  el.textContent=text
  el.className=cls
  return el
}
function link(href:string,name:string){
  const a=make('a',name)
  a.href=href
  if(href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a
}

// Classify the site's public material once. Article aliases already in the resource
// directory keep their article ID; local bookmarks and imported files never join this set.
function builtIn(pages:Page[],items:HubItem[]):Card[]{
  const seen=new Set<string>()
  const list:Card[]=[]
  for(const p of pages){
    const url=p.url.replace(/\/$/,'')
    if(seen.has(url))continue
    seen.add(url)
    const {section,scenario,assetType}=category({type:'article',project:p.project})
    list.push({id:'post:'+p.id,title:p.title,
      summary:p.description,project:p.project,projectName:seriesName(p.series),section,scenario,
      assetType,badge:'文章',origin:'站内文章',icon:'file',image:p.image,stamp:p.date,
      article:p,terms:[p.id,p.title,p.url,...p.tags].join(' ')})
  }
  for(const i of items){
    const url=i.url.replace(/\/$/,'')
    if(seen.has(url))continue
    seen.add(url)
    const ext=i.scope==='reference'
    const {section,scenario,assetType}=category(i)
    const own=i.type==='project'
    list.push({id:'item:'+i.id,title:i.title,summary:i.description,project:own?i.id:ext?'references':'site-portfolio',
      projectName:own?i.title:ext?'外部参考':'CaptainRex 个人站',section,scenario,assetType,badge:labels[i.type],
      origin:ext?'外部引用':i.scope==='maintenance'?'维护记录':'本站资源',icon:i.type,item:i,
      terms:[i.id,i.url,i.author,...i.tags].join(' ')})
  }
  return list
}

// Link only to a page emitted by the same build with the exact verified content ID.
// A later remote change never supplies a URL, markup or component to this mapping.
const docs = new Map(Array.from(document.querySelectorAll<HTMLAnchorElement>('#hub-documents a'), a=>{
  const row:RecordRow=JSON.parse(a.dataset.row!)
  return [row.id,{row,kind:a.dataset.kind!,path:a.getAttribute('href')!,image:a.querySelector('img')?.src,builtIn:a.dataset.builtIn==='true',terms:a.textContent}] as const
}))
// These are library shortcuts to existing public pages, not new index entries.
export const publishedWorkflows=Array.from(docs.values()).filter(page=>page.kind==='workflow')
export const libraryShortcuts:HubItem[]=[]
for(const {row,path,kind} of docs.values()){
  if(kind==='workflow'&&row.entry.type==='knowledge'){
    libraryShortcuts.push({id:'workflow-'+row.id,type:'workflow',title:row.entry.title,scope:'published',
      description:row.entry.summary,url:path,author:row.projectId,tags:[row.entry.section,row.entry.scenario]})
    continue
  }
  const chapter=sdcChapter(row)
  if(!chapter?.resource||!chapter.pinned||row.entry.type!=='knowledge')continue
  libraryShortcuts.push({id:row.entry.knowledgeId,type:chapter.resource==='workflow'?'workflow':'tool',
    title:chapter.title,scope:'published',description:row.entry.summary,url:path,
    author:'CaptainRex',tags:['Blender','ToonSkin',row.entry.title]})
}

function remoteCard(row:RecordRow):Card{
  const {entry:e,projectId}=row
  const page=docs.get(row.id)
  const design=sdcDesignPath(row)
  const chapter=sdcChapter(row)
  const common={project:chapter?.group??'public:'+projectId,projectName:chapter?.series??projectId,origin:indexOrigin,record:row}
  if(design){
    common.project='public:'+projectId+'/character-design'
    common.projectName='角色设计与渲染'
  }
  if(e.type==='knowledge')return {...common,id:knowledgeKey(projectId,e.knowledgeId),title:e.title,summary:e.summary,
    section:e.section,scenario:e.scenario,assetType:e.assetType,format:page?.kind,pageUrl:design??page?.path,badge:page?formatLabels[page.kind as keyof typeof formatLabels]:nativeKey(row)?'本站收录':e.validation==='adopted'?'采用中':'已验证',
    icon:iconSet[sections.indexOf(e.section)],image:page?.image,stamp:'v'+e.version,
    terms:[e.title,e.knowledgeId,e.source,e.body,page?.terms,e.createdAt,e.level==='reusable'?'可复用':'已审核',e.related.join(' '),e.capabilities.join(' ')].join(' ')}
  if(e.type==='asset')return {...common,id:'asset:'+row.id,title:e.id,summary:assetKinds[e.kind]+' · 公开资源快照',
    section:sections[5],scenario:scenarios[0],assetType:assetTypes[2],badge:assetKinds[e.kind],icon:e.kind==='plugin'?'plugin':'skill',
    stamp:e.version??'',terms:e.digest}
  return {...common,id:'note:'+row.id,title:e.summary,summary:e.evidence.join(' · '),section:['fix','test','blocker'].includes(e.kind)?sections[3]:sections[1],
    scenario:scenarios[3],assetType:assetTypes[1],badge:noteKinds[e.kind],icon:'file',terms:e.eventId}
}
const knowledgeKey=(project:string,id:string)=>'knowledge:'+project+'/'+id
const searchable=(c:Card)=>[c.title,c.summary,c.projectName,c.project,c.section,c.scenario,c.assetType,c.badge,c.stamp,c.origin,c.terms].join(' ').toLowerCase()
const words=(value:string)=>value.trim().toLowerCase().split(/\s+/)
export function openRecord(row:RecordRow,options:Options){
  const dialog=document.querySelector<HTMLDialogElement>('#record-dialog')!
  const content=make('div','','record-content')
  const close=make('button','关闭','record-dismiss')
  close.onclick=()=>dialog.close()
  const label=make('div','','record-heading')
  const item=remoteCard(row)
  label.append(make('small',indexOrigin+'  /  '+item.projectName),close)
  const title=make('h2',item.title)
  title.id='record-heading'
  content.append(label,title)
  const e=row.entry
  const list=make('dl')
  const field=(name:string,value:string|HTMLElement)=>{
    const dd=make('dd')
    dd.append(value)
    list.append(make('dt',name),dd)
  }
  const meta=directory().entries.find((m:any)=>m.id===row.id) as any
  if(meta){
    if(meta.author)field('作者',meta.author)
    if(meta.sourceVersion)field('来源版本',meta.sourceVersion)
    if(meta.evidence)field('依据',meta.evidence)
    field('目录',[meta.topic,meta.series,meta.format].filter(Boolean).join(' / '))
    if(meta.tags.length)field('标签',meta.tags.join(' · '))
  }
  if(e.type==='knowledge'){
    content.append(make('p',e.summary,'record-summary'))
    if(item.pageUrl)content.append(link(item.pageUrl,'打开'+item.badge+' →'))
    else if(e.body)content.append(make('div',e.body,'record-body'))
    field('版本','v'+e.version+' · '+item.badge+' · '+(e.level==='reusable'?'可复用':'已审核'))
    field('记录时间',e.createdAt.slice(0,10)+' UTC')
    field('分类',[e.section,e.scenario,e.assetType].join(' / '))
    field('知识编号',e.knowledgeId)
    const native=nativeKey(row)
    const original=native&&options.items.find(i=>i.id===native)?.url
    const source=original||e.source
    if(source)field('来源',source.startsWith('https://')?link(source,source+' ↗'):source)
    if(e.supersedes){
      const previous=make('details','','record-previous')
      previous.append(make('summary','查看上版指纹'),make('code',e.supersedes))
      field('版本依据',previous)
    }
    const current=snapshot().filter(r=>r.projectId===row.projectId)
    const related=current.filter(r=>r.entry.type==='knowledge'&&e.related.includes(r.entry.knowledgeId))
    const capabilities=current.filter(r=>r.entry.type==='asset'&&e.capabilities.includes(r.entry.id))
    for(const [name,references] of [['关联知识',related],['使用能力',capabilities]] as const){
      if(!references.length)continue
      const items=make('div','','record-links')
      for(const target of references){
        const ref=remoteCard(target)
        const button=make('button',ref.title+(ref.stamp?' · '+ref.stamp:''))
        button.onclick=()=>openRecord(target,options)
        items.append(button)
      }
      field(name,items)
    }
  }else if(e.type==='note'){
    field('记录类型',item.badge)
    field('记录编号',e.eventId)
    field('相关文件',e.evidence.join('\n'))
  }else{
    field('类型',item.badge)
    field('版本',e.version??'未注明')
    field('SHA-256',e.digest)
  }
  const actions=make('div','','record-actions')
  if(document.body.dataset.view!=='graph'){
    const graph=options.graph(item.id,item.title)
    graph.addEventListener('click',()=>dialog.close())
    actions.append(graph)
  }
  actions.append(link(hubIndexUrl,'查看本站索引'))
  content.append(list,actions)
  dialog.replaceChildren(content)
  if(!dialog.open)dialog.showModal()
  close.focus({preventScroll:true})
  dialog.scrollTop=0
}
function card(c:Card,options:Options,usedImages?:Set<string>){
  const line=make('div','','catalog-row')
  line.dataset.entry=c.id
  line.classList.toggle('selected',filters.selected===c.id)
  const hit=c.pageUrl?link(c.pageUrl,''):c.article?link('#read/'+encodeURIComponent(c.article.id),''):make('button')
  if(c.record&&!c.article&&!c.item&&!c.pageUrl)hit.onclick=()=>openRecord(c.record!,options)
  if(c.temporary)hit.onclick=()=>options.showProject(c.temporary!)
  hit.addEventListener('click',()=>options.visit(c))
  if(c.item)hit.onclick=()=>options.open(c.item!)
  hit.className='catalog-hit'
  const cover=make('span','','catalog-media')
  if(c.image&&!usedImages?.has(c.image)){
    usedImages?.add(c.image)
    const image=make('img')
    if(c.record && sdcChapter(c.record)?.pinned)cover.classList.add('sdc-thumb')
    image.alt=''
    image.loading='lazy'
    image.onerror=()=>cover.replaceChildren(options.icon(c.icon))
    image.src=c.image
    cover.append(image)
  }else cover.append(options.icon(c.icon))
  const copy=make('span','','catalog-text')
  const title=make('strong',c.title)
  const info=make('small')
  if(c.record&&!c.article&&!c.item&&!c.pageUrl)info.append(make('b',indexOrigin))
  info.append(make('span',c.badge),make('span',c.section))
  if(c.stamp&&!c.pageUrl)info.append(make('span',c.stamp))
  if(c.item||c.article||c.temporary||c.pageUrl)info.append(make('span',c.origin))
  if(c.author)info.append(make('span',c.author))
  if(c.sourceVersion)info.append(make('span',c.sourceVersion))
  if(c.tags?.length)info.append(make('b',c.tags.slice(0,3).join(' · ')))
  copy.append(title)
  if(c.summary)copy.append(make('span',c.summary,'catalog-excerpt'))
  copy.append(info)
  hit.append(cover,copy)
  line.append(hit)
  if(c.record&&(c.article||c.item||c.pageUrl)){
    const detail=make('button','','catalog-detail')
    detail.append(options.icon('list'),make('span','索引详情'))
    detail.setAttribute('aria-label','查看索引详情 · '+c.title)
    detail.onclick=()=>{options.visit(c);openRecord(c.record!,options)}
    line.append(detail)
  }
  const star=make('button','','catalog-star')
  star.setAttribute('aria-label','收藏 '+c.title)
  star.setAttribute('aria-pressed',String(options.favorites.includes(bookmark(c))))
  star.append(options.icon('star'))
  star.onclick=()=>options.toggle(c)
  line.append(star)
  return line
}

// The site owns the article, prompt and original link. Match only its exact public
// namespace and stable native ID. A different project may publish the same ID.
function mergeCards(local:Card[],indexOnly:boolean){
  const records=new Map<string,RecordRow>()
  const extra:Card[]=[]
  for(const row of snapshot()){
    const id=nativeKey(row)
    if(id)records.set(id,row)
    else extra.push(remoteCard(row))
  }
  const cards:Card[]=[]
  for(const native of local){
    const id=native.article?.id??native.item!.id
    const row=records.get(id)
    if(!row){
      if(!indexOnly)cards.push(native)
      continue
    }
    records.delete(id)
    const indexed=remoteCard(row)
    cards.push({...native,terms:native.terms+' '+searchable(indexed),record:row})
  }
  for(const row of records.values())extra.push(remoteCard(row))
  if(!indexOnly)for(const {row} of docs.values()){
    if(unavailableNow())extra.push({...remoteCard(row),record:undefined,origin:'站内阅读页'})
  }
  const chapterOrder=(c:Card)=>c.record?sdcChapter(c.record)?.order??Infinity:Infinity
  extra.sort((a,b)=>chapterOrder(a)-chapterOrder(b))
  return [...extra,...cards].map(c=>({...c,terms:searchable(c)}))
}

export const bookmark=(c:Card)=>c.article?.url??c.item?.url??c.pageUrl??c.id
export const historyId=(c:Card)=>c.article?.id??bookmark(c)
const modes={scenario:'方向',projectName:'项目',assetType:'类型'}
type Filters={mode:keyof typeof modes; fields:Record<string,string>; tags:string[]; selected:string; query:string}
const initial=():Filters=>({mode:'scenario',fields:{},tags:[],selected:'',query:''})
const store='captainrex.hub.directory.2'
export let filters=initial()
const expanded=new Set<string>()
let position=0,hydrated=false,temporary=false
const boards=new Map<string,boolean>()
try{
  const saved=JSON.parse(sessionStorage.getItem(store)??'null')
  if(saved&&Object.hasOwn(modes,saved.mode)&&Array.isArray(saved.tags)&&typeof saved.query==='string'&&saved.fields){
    filters=saved
    for(const key of saved.expanded??[])expanded.add(key)
    position=saved.position||0
  }
}catch{}
export function persist(){
  if(temporary)return
  try{sessionStorage.setItem(store,JSON.stringify({...filters,expanded:[...expanded],position}))}catch{}
}
export function resetFilters(){
  filters={...initial(),mode:filters.mode}
  position=0
  persist()
}
const activeFilters=()=>!!filters.query||!!filters.tags.length||Object.values(filters.fields).some(Boolean)
const names={scenario:'方向',topic:'主题',series:'专题',section:'板块',assetType:'资产类型',format:'内容形式',projectName:'项目',origin:'来源'}
const value=(c:Card,k:string)=>String(c[k as keyof Card]??'')
function directoryRows(o:Options){
  const data=directory()
  const meta=new Map<string,any>(data.entries.map((e:any)=>[e.id,e]))
  const tags=new Map<string,string>(data.tags.map((t:any)=>[t.id,t.group]))
  const rows=mergeCards(builtIn(o.pages,o.items),false)
  for(const i of o.local){
    rows.push({...builtIn([], [i])[0],local:true,origin:'本机引用',projectName:i.author,project:i.author})
  }
  for(const p of o.projects){
    const links=o.relations.filter(r=>r.projectId===p.id).map(r=>r.name).join(' ')
    rows.push({local:true,temporary:p,id:'local:'+p.id,title:p.name,summary:p.level+' · '+p.group,project:p.id,projectName:p.name,
      section:sections[1],scenario:scenarios.includes(p.group)?p.group:'待归类',assetType:assetTypes[0],icon:'project',origin:'临时清单',
      badge:p.level,terms:[p.id,links].join(' ')})
  }
  for(const c of rows){
    let entry=c.record&&meta.get(c.record.id)
    if(!entry){
      const type=c.article?'article':c.format??(c.temporary?c.temporary.level.includes('专题')?'series':'project':c.item?.type)
      const derived=classify(c.record??{id:c.id,projectId:c.local?'local':'captainrex-hub',entry:{...c,type:'knowledge',knowledgeId:c.article?.id??c.item?.id}},
        {type,tags:c.article?.tags??c.item?.tags,author:c.item?.author,project:c.projectName,series:c.article?.series})
      entry=derived.entry
      for(const t of derived.tags)tags.set(t.id,t.group)
      for(const label of c.item?.tags??[]){
        const t=normalizeTag(label)
        if(!tags.has(t))tags.set(t,'本机标签')
        if(!entry.tags.includes(t))entry.tags.push(t)
      }
    }
    const {project,format,topic,series,author,sourceVersion,evidence,scenario,section,assetType}=entry
    Object.assign(c,{projectName:project,format,topic,series,author,sourceVersion,evidence,scenario,section,assetType,tags:entry.tags})
    c.badge=format
    c.terms=[searchable(c),topic,series,author,sourceVersion,evidence,...entry.tags].join(' ').toLowerCase()
  }
  return {rows,tags}
}
function groupBy(rows:Card[],key:string){
  const result=new Map<string,Card[]>()
  for(const c of rows){
    const label=value(c,key)
    if(!result.has(label))result.set(label,[])
    result.get(label)!.push(c)
  }
  return result
}
const fieldOrder=(key:string)=>key==='scenario'?[scenarios[2],scenarios[3],...scenarios]:key==='assetType'?assetTypes:key==='section'?sections:[]
function sorted(rows:Card[],key:string){
  const ordered=fieldOrder(key)
  return [...groupBy(rows,key)].sort(([a],[b])=>ordered.length?
    (ordered.indexOf(a)+1||100)-(ordered.indexOf(b)+1||100):a.localeCompare(b,'zh'))
}
function tree(rows:Card[],o:Options){
  const root=document.querySelector<HTMLElement>('#tree')!
  const tabs=document.querySelector<HTMLElement>('.directory-tabs')!
  if(hydrated)position=root.scrollTop
  root.replaceChildren()
  tabs.replaceChildren()
  for(const [key,label] of Object.entries(modes)){
    const button=make('button',label)
    button.setAttribute('aria-pressed',String(filters.mode===key))
    button.onclick=()=>{filters.mode=key as Filters['mode'];root.scrollTop=0;o.redraw()}
    tabs.append(button)
  }
  const keys=[filters.mode,'topic','series']
  function branch(parent:HTMLElement,subset:Card[],depth:number,path:string[]){
    if(depth===keys.length){
      for(const c of subset){
        const leaf=c.pageUrl?link(c.pageUrl,''):c.article?link('#read/'+encodeURIComponent(c.article.id),''):make('button')
        leaf.className='directory-leaf'
        leaf.title=c.title+' · '+c.origin
        leaf.dataset.entry=c.id
        leaf.classList.toggle('selected',filters.selected===c.id)
        leaf.append(o.icon(c.icon),make('span',c.title),make('small',c.local?c.temporary?'临时':'本机':c.article?'文章':c.item?'资源':'索引'))
        leaf.onclick=()=>{
          o.visit(c)
          if(c.item)o.open(c.item)
          else if(c.temporary)o.showProject(c.temporary)
          else if(!c.article&&!c.pageUrl&&c.record)openRecord(c.record,o)
          document.body.classList.remove('show-side')
        }
        parent.append(leaf)
      }
      return
    }
    const key=keys[depth]
    const categories=groupBy(subset,key)
    const numbered=depth===0&&key==='scenario'
    const entries=numbered?[...scenarios,...[...categories.keys()].filter(k=>!scenarios.includes(k))].map(k=>[k,categories.get(k)??[]] as const):sorted(subset,key)
    for(const [label,list] of entries){
      const n=numbered?scenarios.indexOf(label)+1:0
      const title=n?String(n).padStart(2,'0')+'  '+label:label
      if(!list.length){
        if(!activeFilters()){
          const empty=make('div',title,'directory-zero')
          empty.append(make('small','0'))
          parent.append(empty)
        }
        continue
      }
      if(!label||path.includes(label)){branch(parent,list,depth+1,path);continue}
      const id=JSON.stringify([filters.mode,...path,key,label])
      const box=make('details')
      const head=make('summary')
      head.append(o.icon('chevron'),make('span',title),make('small',String(list.length)))
      box.append(head)
      box.open=expanded.has(id)||list.some(c=>c.id===filters.selected)||!!filters.query&&rows.length<18
      head.onclick=()=>requestAnimationFrame(()=>{
        if(box.open&&head.getBoundingClientRect().bottom>root.getBoundingClientRect().bottom-85)root.scrollTop+=head.getBoundingClientRect().top-root.getBoundingClientRect().top
      })
      box.ontoggle=()=>{
        if(!box.isConnected||list.some(c=>c.temporary))return
        if(box.open)expanded.add(id);else expanded.delete(id)
        persist()
      }
      if(label==='工作流库'&&document.body.dataset.view!=='home'){
        const templates=link('/hub/pages/workflow-studio/#templates','工作流模板')
        templates.className='directory-leaf workflow-template-link'
        templates.onclick=()=>document.body.classList.remove('show-side')
        box.append(templates)
      }
      branch(box,list,depth+1,[...path,label])
      parent.append(box)
    }
  }
  branch(root,rows,0,[])
  if(!rows.length)root.append(make('small','没有匹配的条目'))
  root.scrollTop=position
  hydrated=true
  root.onscroll=()=>{position=root.scrollTop;persist()}
  persist()
}
export function workspace(host:HTMLElement|null,o:Options,view:string,key=''){
  temporary=o.projects.length>0
  const {rows,tags}=directoryRows(o)
  const grouped=new Map<string,string[]>()
  for(const t of filters.tags){
    const group=tags.get(t)
    if(!group)continue
    grouped.set(group,[...grouped.get(group)??[],t])
  }
  const query=words(filters.query.replace(/\b(?:ue[45]?|unreal engine)\b|虚幻引擎/gi,'Unreal Engine'))
  const matches=rows.filter(c=>query.every(w=>c.terms.includes(w))
    &&Object.entries(filters.fields).every(([k,v])=>!v||value(c,k)===v)
    &&[...grouped.values()].every(group=>group.some(t=>c.tags?.includes(t))))
  const shown=matches.filter(c=>{
    if(view==='favorites')return o.favorites.includes(bookmark(c))
    if(view==='recent')return o.recent.includes(historyId(c))
    if(view==='public')return !!c.record
    if(view==='library')return key==='local'?!!c.item&&c.local:key?c.item?.type===key||libraryShortcuts.some(i=>i.url===c.pageUrl&&i.type===key):!!c.item||libraryShortcuts.some(i=>i.url===c.pageUrl)
    if(view==='projects')return c.item?.type==='project'||c.temporary||c.series
    if(view==='articles')return !!c.article&&(!key||key===c.article.project)
    if(view==='repositories')return (c.article as any)?.refs.length
    return true
  })
  if(view==='recent')shown.sort((a,b)=>o.recent.indexOf(historyId(a))-o.recent.indexOf(historyId(b)))
  tree(shown,o)
  if(!host)return shown
  const wrap=make('section','','hub-catalog')
  const bar=make('div','','catalog-bar')
  const count=make('small','','catalog-count')
  const local=shown.filter(c=>c.local).length
  count.setAttribute('role','status')
  count.textContent='公开 '+(shown.length-local)+' · 本机 '+local
  const reset=make('button','清空筛选','catalog-reset')
  reset.onclick=()=>{resetFilters();o.redraw()}
  if(view==='home')document.querySelector('#desk')!.classList.toggle('filtered',activeFilters())
  const advanced=make('details','','catalog-advanced')
  const moreFields=make('div')
  const active=make('div','','active-filters')
  const chip=(label:string,clear:()=>void)=>{
    const button=make('button',label+' ×')
    button.setAttribute('aria-label','移除筛选 '+label)
    button.onclick=()=>{clear();o.redraw()}
    active.append(button)
  }
  advanced.append(make('summary','更多筛选'),moreFields)
  for(const [k,v] of Object.entries(names)){
    const select=make('select')
    select.setAttribute('aria-label','筛选'+v)
    select.add(new Option(v,''))
    for(const [name,list] of sorted(rows,k))if(name)select.add(new Option(name+' ('+list.length+')',name))
    select.value=filters.fields[k]||''
    select.onchange=()=>{filters.fields[k]=select.value;o.redraw()}
    if(['scenario','topic'].includes(k))bar.append(select)
    else moreFields.append(select)
    if(filters.fields[k])chip(filters.fields[k],()=>{delete filters.fields[k]})
  }
  const choose=make('details','','tag-picker')
  choose.open=!!filters.tags.length
  const heading=make('summary','标签筛选'+(filters.tags.length?' · '+filters.tags.length:''))
  choose.append(heading,make('small','同组任选一项，跨组同时匹配。'))
  for(const g of [...groups,'本机标签']){
    const group=make('div')
    group.append(make('b',g))
    for(const [id,category] of tags){
      if(category!==g)continue
      const b=make('button',id)
      const active=filters.tags.includes(id)
      b.setAttribute('aria-pressed',String(active))
      b.onclick=()=>{filters.tags=active?filters.tags.filter(t=>t!==id):[...filters.tags,id];o.redraw()}
      group.append(b)
    }
    if(group.childElementCount>1)choose.append(group)
  }
  for(const tag of filters.tags)chip(tag,()=>{filters.tags=filters.tags.filter(t=>t!==tag)})
  bar.append(advanced,choose,count,reset)
  if(active.childElementCount)bar.append(active)
  wrap.append(bar)
  if(unavailableNow()){
    const info=make('div','公开索引暂时无法读取。仍可浏览本站资料和本机引用。','catalog-info')
    const retry=make('button','重试')
    retry.onclick=()=>{retry.disabled=true;void refreshRecords().then(o.redraw)}
    info.append(retry)
    wrap.append(info)
  }
  host.append(wrap)
  if(view==='graph')return shown
  if(!shown.length){
    const empty=make('div','','catalog-empty')
    empty.append(o.icon('search'),make('h3',view==='recent'&&!o.recent.length?'还没有阅读记录':view==='favorites'&&!o.favorites.length?'还没有收藏':'没有匹配的条目'),make('p','试试其他关键词，或清空筛选条件。'))
    wrap.append(empty)
  }
  const board=make('div','','catalog-groups')
  const sections=['recent','search','favorites'].includes(view)?[['结果',shown] as const]:sorted(shown,filters.mode)
  const used=new Set<string>()
  for(const [label,list] of sections){
    if(!list.length)continue
    const box=make('details','','catalog-group')
    const heading=make('summary')
    heading.append(o.icon('chevron'),make('strong',label),make('small',list.length+' 项'))
    box.append(heading)
    const groupKey=[view,filters.mode,label].join('/')
    box.open=boards.get(groupKey)??(board.childElementCount===0||shown.length<18||list.some(c=>c.id===filters.selected))
    box.ontoggle=()=>{if(box.isConnected&&!temporary)boards.set(groupKey,box.open)}
    const body=make('div','','catalog-cards')
    let n=0
    const more=make('button','','catalog-more')
    const show=()=>{
      for(const c of list.slice(n,n+8))body.append(card(c,o,used))
      n+=8
      more.hidden=n>=list.length
      more.textContent='查看更多 · 剩余 '+(list.length-n)+' 项'
    }
    more.onclick=show
    show()
    while(n<=list.findIndex(c=>c.id===filters.selected))show()
    box.append(body,more)
    board.append(box)
  }
  wrap.append(board)
  return shown
}
