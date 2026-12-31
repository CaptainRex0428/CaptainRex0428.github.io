import {formatLabels} from './hub-presentation.mjs'
import { category } from '../data/hub-categories.mjs'
import { sdcChapter } from '../data/sdc-collection.mjs'
import type { HubItem } from '../data/hub'
import { nativeKey, hubIndexUrl, sections, scenarios, assetTypes, assetKinds, noteKinds, snapshot, ready, refreshRecords, unavailableNow, type RecordRow } from './hub-public'
import '../styles/hub-catalog.css'

type Page={id:string;title:string;description:string;tags:string[];date:string;url:string;image:string;project:string;series:string}
type Card={
  id:string; title:string; summary:string; project:string; projectName:string; section:string; scenario:string
  assetType:string; badge:string; origin:string; icon:string; image?:string; stamp?:string; terms:string
  format?:string;pageUrl?:string;article?:Page; item?:HubItem; record?:RecordRow
}
type Options={
  pages:Page[];items:HubItem[];open:(item:HubItem)=>void;graph:(id:string,label:string)=>HTMLButtonElement
  icon:(key:string)=>SVGSVGElement;input:HTMLInputElement
}
type Mode='project'|'scenario'|'assetType'
const modes:[Mode,string,string][]=[['project','项目','folder'],['scenario','用途场景','workflow'],['assetType','资产类型','library']]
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
    list.push({id:'post:'+p.id,title:p.title.replace(/^重启\s*RestArtEngine\s*/i,'').replace(/^重启\s*/,''),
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
export const libraryShortcuts:HubItem[]=[]
for(const {row,path} of docs.values()){
  const chapter=sdcChapter(row)
  if(!chapter?.resource||!chapter.pinned||row.entry.type!=='knowledge')continue
  libraryShortcuts.push({id:row.entry.knowledgeId,type:chapter.resource==='workflow'?'workflow':'tool',
    title:chapter.title,scope:'published',description:row.entry.summary,url:path,
    author:'CaptainRex',tags:['Blender','ToonSkin',row.entry.title]})
}

function remoteCard(row:RecordRow):Card{
  const {entry:e,projectId}=row
  const page=docs.get(row.id)
  const chapter=sdcChapter(row)
  const common={project:chapter?.group??'public:'+projectId,projectName:chapter?.series??projectId,origin:indexOrigin,record:row}
  if(e.type==='knowledge')return {...common,id:knowledgeKey(projectId,e.knowledgeId),title:chapter?.title??e.title,summary:e.summary,
    section:e.section,scenario:e.scenario,assetType:e.assetType,format:page?.kind,pageUrl:page?.path,badge:page?formatLabels[page.kind as keyof typeof formatLabels]:nativeKey(row)?'本站收录':e.validation==='adopted'?'采用中':'已验证',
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
  const hit=c.pageUrl?link(c.pageUrl,''):c.article?link('#read/'+encodeURIComponent(c.article.id),''):make('button')
  if(c.record&&!c.article&&!c.item&&!c.pageUrl)hit.onclick=()=>openRecord(c.record!,options)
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
  if(c.item)info.append(make('span',c.origin))
  copy.append(title)
  if(c.summary)copy.append(make('span',c.summary,'catalog-excerpt'))
  copy.append(info)
  hit.append(cover,copy)
  line.append(hit)
  if(c.record&&(c.article||c.item||c.pageUrl)){
    const detail=make('button','索引详情','catalog-detail')
    detail.setAttribute('aria-label','查看索引详情 · '+c.title)
    detail.onclick=()=>openRecord(c.record!,options)
    line.append(detail)
  }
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
    cards.push({...native,terms:native.terms+' '+searchable(indexed),record:indexOnly?row:undefined})
  }
  for(const row of records.values())extra.push(remoteCard(row))
  if(!indexOnly)for(const {row,builtIn} of docs.values()){
    if(builtIn && !records.has(nativeKey(row)!))extra.push({...remoteCard(row),record:undefined})
  }
  const chapterOrder=(c:Card)=>c.record?sdcChapter(c.record)?.order??Infinity:Infinity
  extra.sort((a,b)=>chapterOrder(a)-chapterOrder(b))
  return [...extra,...cards].map(c=>({...c,terms:searchable(c)}))
}

// Both the public-only route and the workbench use the same entry IDs and index.
export function workspace(host:HTMLElement,rail:HTMLElement,options:Options,indexOnly=false){
  const local=builtIn(options.pages,options.items)
  let all:Card[]=[]
  let mode:Mode='project',section='',selection='',origin=''
  let groupLimit=12
  const wrap=make('section','','hub-catalog')
  wrap.setAttribute('aria-label','知识分类浏览')
  host.replaceChildren(wrap)
  const nav=make('div','','catalog-tabs')
  nav.setAttribute('role','group')
  nav.setAttribute('aria-label','浏览方式')
  const buttons=new Map<Mode,HTMLButtonElement>()
  for(const [id,label,icon] of modes){
    const tab=make('button')
    tab.append(options.icon(icon),label)
    tab.onclick=()=>{mode=id;selection='';reset()}
    buttons.set(id,tab)
    nav.append(tab)
  }
  const graph=link('#graph','3D 关联网络')
  graph.prepend(options.icon('graph'))
  nav.append(graph)
  const bar=make('div','','catalog-bar')
  const choose=make('select')
  const source=make('select')
  source.setAttribute('aria-label','筛选来源')
  source.add(new Option('全部来源',''))
  source.add(new Option('站内文章','article'))
  source.add(new Option('资源与参考','item'))
  source.add(new Option('知识库专页','page'))
  source.add(new Option('其他公开记录','extra'))
  const format=make('select')
  format.setAttribute('aria-label','筛选展示形式')
  format.add(new Option('全部形式',''))
  for(const [id,label] of Object.entries(formatLabels))format.add(new Option(label,id))
  format.add(new Option('其他记录','other'))
  const count=make('small','','catalog-count')
  count.setAttribute('role','status')
  const browse=make('select','','catalog-mobile')
  browse.setAttribute('aria-label','选择板块')
  const clear=make('button','清空筛选','catalog-reset')
  clear.onclick=()=>{format.value='';section='';selection='';origin='';options.input.value='';reset()}
  bar.append(choose,browse)
  if(!indexOnly)bar.append(source)
  bar.append(format,count,clear)
  const board=make('div','','catalog-groups')
  const more=make('button','查看更多分组','catalog-more')
  more.onclick=()=>{groupLimit+=12;render()}
  const info=make('div','','catalog-info')
  const hint=make('span','正在读取本站索引…')
  const refresh=make('button','刷新','public-refresh')
  refresh.disabled=true
  info.append(hint,refresh)
  wrap.append(nav,bar,board,more)
  const panel=make('section','','catalog-panel')
  const filters=make('div','','catalog-sections')
  filters.setAttribute('role','group')
  filters.setAttribute('aria-label','知识板块')
  panel.append(make('h2','内容板块'),filters,info)
  rail.prepend(panel)
  if(indexOnly){
    panel.append(make('p','点标题查看原文或资源，点「索引详情」查看来源和版本。导入的清单、收藏和搜索内容只留在浏览器里。'),link(hubIndexUrl,'查看索引文件'))
    wrap.append(link('#home','查看全部站内资料 →'))
  }
  const buttonsBySection=new Map<string,HTMLButtonElement>()
  for(const [i,name] of ['',...sections].entries()){
    const button=make('button')
    button.append(options.icon(i===0?'home':iconSet[i-1]),make('span',name||'全部板块'),make('small'))
    button.onclick=()=>{section=name;selection='';reset()}
    filters.append(button)
    buttonsBySection.set(name,button)
    browse.add(new Option(name||'全部板块',name))
  }
  function reset(){groupLimit=12;render()}
  function render(){
    if(!wrap.isConnected)return
    const term=words(options.input.value)
    for(const [key,tab] of buttons)tab.setAttribute('aria-pressed',String(mode===key))
    const pool=all.filter(c=>{
      const form=c.format??(c.article?'article':c.item&&c.item.id!=='restartengine'?'prompt':'other')
      const kind=c.pageUrl?'page':c.article?'article':c.item?'item':'extra'
      return (!format.value||format.value===form)&&(!origin||origin===kind)&&term.every(w=>c.terms.includes(w))
    })
    const groupName=(c:Card)=>mode==='project'?c.projectName:c[mode]
    const groups=new Map<string,string>()
    if(mode!=='project')for(const g of mode==='scenario'?scenarios:assetTypes)groups.set(g,g)
    else for(const c of all)groups.set(c.project,c.projectName)
    const label=modes.find(x=>x[0]===mode)![1]
    choose.setAttribute('aria-label','筛选'+label)
    choose.replaceChildren(new Option('全部'+label,''))
    const available=new Map<string,Card[]>()
    const counts=new Map<string,number>()
    for(const c of pool){
      const key=c[mode]
      if(!selection||key===selection)counts.set(c.section,(counts.get(c.section)??0)+1)
      if(!section||c.section===section){
        if(!available.has(key))available.set(key,[])
        available.get(key)!.push(c)
      }
    }
    for(const [key,label] of groups)choose.add(new Option(label+' · '+(available.get(key)?.length??0),key))
    choose.value=selection
    source.value=origin
    browse.value=section
    const selected=[...available].filter(([key])=>!selection||key===selection)
    const n=selected.reduce((total,[,entries])=>total+entries.length,0)
    const total=[...counts.values()].reduce((a,b)=>a+b,0)
    count.textContent=n+' 条'
    clear.hidden=!(format.value||section||selection||(!indexOnly&&origin)||options.input.value)
    for(const [name,button] of buttonsBySection){
      const size=name?counts.get(name)??0:total
      button.lastElementChild!.textContent=String(size)
      button.setAttribute('aria-pressed',String(section===name))
    }
    for(const option of browse.options){
      option.text=(option.value||'全部板块')+' · '+(option.value?counts.get(option.value)??0:total)
    }
    board.replaceChildren()
    more.hidden=selected.length<=groupLimit
    if(!n){
      const empty=make('div','','catalog-empty')
      const noIndex=indexOnly&&!snapshot().length
      empty.append(options.icon(noIndex?'cloud':'search'),make('h3',noIndex?(unavailableNow()?'暂时无法读取本站索引':refresh.disabled?'正在读取本站索引…':'暂无公开记录'):'没有匹配的条目'))
      empty.append(make('p',noIndex?'你仍然可以浏览站内文章、项目和工具。':'试试其他关键词，或清空筛选重新选择。'))
      if(noIndex){
        const retry=make('button','重新读取')
        retry.disabled=refresh.disabled
        retry.onclick=()=>refresh.click()
        empty.append(retry)
      }
      board.append(empty)
      return
    }
    const expandAll=n<=8
    selected.slice(0,groupLimit).forEach(([id,entries],index)=>{
      const group=make('details','','catalog-group')
      const header=make('summary')
      header.append(options.icon('chevron'),make('strong',groupName(entries[0])),make('small',entries.length+' 条'))
      const body=make('div','','catalog-cards')
      const expand=make('button','','catalog-more')
      const usedImages=new Set<string>()
      const manual=mode==='project' && entries.length<=8 && entries.every(c=>c.record && sdcChapter(c.record)?.pinned)
      let cursor=0
      function fill(size=manual?8:4){
        expand.remove()
        const add=entries.slice(cursor,cursor+size)
        body.append(...add.map(c=>card(c,options,usedImages)))
        cursor+=add.length
        if(cursor<entries.length){
        expand.textContent='显示更多 · '+(entries.length-cursor)+' 条未展开'
          body.append(expand)
        }
      }
      expand.onclick=()=>fill(16)
      group.append(header,body)
      group.ontoggle=()=>{if(group.open&&!cursor)fill()}
      group.open=manual||expandAll||index===0||selected.length===1
      if(group.open)fill(expandAll?8:undefined)
      board.append(group)
    })
  }
  function update(){
    if(!wrap.isConnected)return
    all=mergeCards(local,indexOnly)
    if(mode==='project'&&selection&&!all.some(c=>c.project===selection))selection=''
    render()
  }
  format.onchange=()=>{selection='';reset()}
  source.onchange=()=>{origin=source.value;selection='';reset()}
  browse.onchange=()=>{section=browse.value;selection='';reset()}
  choose.onchange=()=>{selection=choose.value;reset()}
  async function load(force=false){
    refresh.disabled=true
    hint.textContent='正在读取本站索引…'
    await (force?refreshRecords():ready())
    if(!wrap.isConnected)return
    refresh.disabled=false
    hint.textContent=unavailableNow()?(indexOnly?'暂时无法读取本站索引':'索引暂不可用，仍可浏览站内资料'):'公开索引 · '+snapshot().length+' 条'
    update()
  }
  refresh.onclick=()=>{void load(true)}
  update()
  void load()
  return reset
}
export function searchRecords(parent:HTMLElement,search:string,options:Options,shown:Set<string>){
  const section=make('section','','record-results')
  parent.append(section)
  const term=words(search)
  void ready().then(()=>{
    if(!section.isConnected)return
    const list=mergeCards(builtIn(options.pages,options.items),false).filter(c=>
      !shown.has(c.article?.url??c.item?.url??c.pageUrl??'') && term.every(w=>c.terms.includes(w)))
    if(!list.length)return
    section.append(make('h2','更多匹配项 · '+list.length))
    let cursor=0
    const button=make('button','查看更多记录','catalog-more')
    function append(){
      button.remove()
      section.append(...list.slice(cursor,cursor+8).map(c=>card(c,options)))
      cursor+=8
      if(cursor<list.length)section.append(button)
    }
    button.onclick=append
    append()
  })
}
