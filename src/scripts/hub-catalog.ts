import type { HubItem } from '../data/hub'
import { sections, scenarios, assetTypes, assetKinds, noteKinds, snapshot, ready, refreshRecords, unavailableNow, type RecordRow } from './hub-public'
import '../styles/hub-catalog.css'

type Page={id:string;title:string;description:string;tags:string[];date:string;url:string;image:string;project:string;series:string}
type Card={
  id:string; title:string; summary:string; project:string; projectName:string; section:string; scenario:string
  assetType:string; badge:string; origin:string; icon:string; image?:string; stamp?:string; terms:string
  article?:Page; item?:HubItem; record?:RecordRow
}
type Options={
  pages:Page[];items:HubItem[];open:(item:HubItem)=>void;graph:(id:string,label:string)=>HTMLButtonElement
  icon:(key:string)=>SVGSVGElement;input:HTMLInputElement
}
type Mode='project'|'scenario'|'assetType'
const modes:[Mode,string,string][]=[['project','项目','folder'],['scenario','用途场景','workflow'],['assetType','资产类型','library']]
const iconSet=['star','folder','knowledge','clock','workflow','skill','tool','link','project','list']
const labels={project:'项目',tool:'工具',skill:'Skill',plugin:'插件',knowledge:'知识',component:'组件',workflow:'工作流'}
const gitOrigin='Git 公开'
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
    const section=p.project==='restartengine'?sections[3]:p.project==='restart-projectsh'?sections[8]:sections[2]
    const scenario=p.project==='projecta-cpp'?scenarios[5]:['easyta','restart-projectsh'].includes(p.project)?scenarios[2]:scenarios[3]
    list.push({id:'post:'+p.id,title:p.title.replace(/^重启\s*RestArtEngine\s*/i,'').replace(/^重启\s*/,''),
      summary:p.description,project:p.project,projectName:seriesName(p.series),section,scenario,
      assetType:assetTypes[1],badge:'文章',origin:'站内文章',icon:'file',image:p.image,stamp:p.date,
      article:p,terms:[p.id,p.title,p.url,...p.tags].join(' ')})
  }
  for(const i of items){
    const url=i.url.replace(/\/$/,'')
    if(seen.has(url))continue
    seen.add(url)
    const ext=i.scope==='reference'
    const ai=ext&&(i.type==='skill'||i.type==='plugin')
    const section=i.id==='site-content'?sections[9]:i.id==='site-notes'?sections[3]:i.id==='site-game'?sections[8]:
      ai?sections[5]:i.type==='project'?sections[1]:i.type==='workflow'?sections[4]:
      i.type==='tool'||i.type==='plugin'?sections[6]:ext?sections[7]:sections[2]
    const scenario=['figma','figma-implement-design','site-design','site-styles','site-layout','site-fonts'].includes(i.id)?scenarios[1]:
      ['site-game','game-studio','godot-demos','renderdoc','gltf-validator','gltf-tutorials','gltf-samples','ray-tracing'].includes(i.id)?scenarios[2]:
      ['remotion','transcribe'].includes(i.id)?scenarios[4]:i.id==='jupyter-notebook'?scenarios[5]:
      ['site-content','site-published','site-images'].includes(i.id)?scenarios[6]:['pdf','site-readme','site-git','site-node','site-npm'].includes(i.id)?scenarios[0]:scenarios[3]
    const assetType=ai?assetTypes[2]:i.type==='project'?assetTypes[0]:i.type==='component'||i.type==='workflow'?assetTypes[3]:
      i.type==='tool'||i.type==='plugin'?assetTypes[4]:ext?assetTypes[5]:assetTypes[1]
    const own=i.type==='project'
    list.push({id:'item:'+i.id,title:i.title,summary:i.description,project:own?i.id:ext?'references':'site-portfolio',
      projectName:own?i.title:ext?'外部参考':'CaptainRex 个人站',section,scenario,assetType,badge:labels[i.type],
      origin:ext?'外部引用':i.scope==='maintenance'?'维护记录':'本站资源',icon:i.type,item:i,
      terms:[i.id,i.url,i.author,...i.tags].join(' ')})
  }
  return list
}

function remoteCard(row:RecordRow):Card{
  const {entry:e,projectId}=row
  const common={project:'public:'+projectId,projectName:projectId,origin:gitOrigin,record:row}
  if(e.type==='knowledge')return {...common,id:knowledgeKey(projectId,e.knowledgeId),title:e.title,summary:e.summary,
    section:e.section,scenario:e.scenario,assetType:e.assetType,badge:e.validation==='adopted'?'采用中':'已验证',
    icon:iconSet[sections.indexOf(e.section)],stamp:'v'+e.version,
    terms:[e.knowledgeId,e.source,e.body,e.createdAt,e.level==='reusable'?'可复用':'已审核',e.related.join(' '),e.capabilities.join(' ')].join(' ')}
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
  label.append(make('small',gitOrigin+'  /  '+row.projectId),close)
  const item=remoteCard(row)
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
    if(e.body)content.append(make('div',e.body,'record-body'))
    field('版本','v'+e.version+' · '+item.badge+' · '+(e.level==='reusable'?'可复用':'已审核'))
    field('记录时间',e.createdAt.slice(0,10)+' UTC')
    field('分类',[e.section,e.scenario,e.assetType].join(' / '))
    field('知识编号',e.knowledgeId)
    if(e.source)field('来源',e.source.startsWith('https://')?link(e.source,e.source+' ↗'):e.source)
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
  actions.append(link('https://github.com/CaptainRex0428/CaptainRex0428.github.io/blob/codex/knowledge/hub/index.json','查看 Git 索引 ↗'))
  content.append(list,actions)
  dialog.replaceChildren(content)
  if(!dialog.open)dialog.showModal()
  close.focus({preventScroll:true})
  dialog.scrollTop=0
}
function card(c:Card,options:Options,usedImages?:Set<string>){
  const line=make('div','','catalog-row')
  line.dataset.entry=c.id
  const hit=c.article?link('#read/'+encodeURIComponent(c.article.id),''):make('button')
  if(c.record)hit.onclick=()=>openRecord(c.record!,options)
  if(c.item)hit.onclick=()=>options.open(c.item!)
  hit.className='catalog-hit'
  const cover=make('span','','catalog-media')
  if(c.image&&!usedImages?.has(c.image)){
    usedImages?.add(c.image)
    const image=make('img')
    image.alt=''
    image.loading='lazy'
    image.onerror=()=>cover.replaceChildren(options.icon(c.icon))
    image.src=c.image
    cover.append(image)
  }else cover.append(options.icon(c.icon))
  const copy=make('span','','catalog-text')
  const title=make('strong',c.title)
  const info=make('small')
  if(c.record)info.append(make('b',gitOrigin))
  info.append(make('span',c.badge),make('span',c.section))
  if(c.stamp)info.append(make('span',c.stamp))
  if(!c.article&&!c.record)info.append(make('span',c.origin))
  copy.append(title)
  if(c.summary)copy.append(make('span',c.summary,'catalog-excerpt'))
  copy.append(info)
  hit.append(cover,copy)
  line.append(hit)
  return line
}

// Both the public-only route and the workbench use the same entry IDs and index.
export function workspace(host:HTMLElement,rail:HTMLElement,options:Options,gitOnly=false){
  const local=gitOnly?[]:builtIn(options.pages,options.items)
  let all:Card[]=[]
  let mode:Mode='project',section='',selection='',origin=gitOnly?'git':''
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
  source.add(new Option('原站收录','site'))
  source.add(new Option('Git 公开','git'))
  const count=make('small','','catalog-count')
  count.setAttribute('role','status')
  const browse=make('select','','catalog-mobile')
  browse.setAttribute('aria-label','选择板块')
  const clear=make('button','清空筛选','catalog-reset')
  clear.onclick=()=>{section='';selection='';origin=gitOnly?'git':'';options.input.value='';reset()}
  bar.append(choose,browse)
  if(!gitOnly)bar.append(source)
  bar.append(count,clear)
  const board=make('div','','catalog-groups')
  const more=make('button','查看更多分组','catalog-more')
  more.onclick=()=>{groupLimit+=12;render()}
  const info=make('div','','catalog-info')
  const hint=make('span','正在读取 Git 公开记录…')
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
  if(gitOnly){
    panel.append(make('p','这里只列出已确认公开的记录。导入的清单、收藏和搜索内容都留在浏览器里。'),link('https://github.com/CaptainRex0428/CaptainRex0428.github.io/tree/codex/knowledge/hub','在 GitHub 查看 ↗'))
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
    const pool=all.filter(c=>(!origin||(origin==='git')===!!c.record)&&term.every(w=>c.terms.includes(w)))
    const groupName=(c:Card)=>mode==='project'?c.projectName:c[mode]
    const groups=new Map<string,string>()
    if(mode!=='project')for(const g of mode==='scenario'?scenarios:assetTypes)groups.set(g,g)
    else for(const c of all)groups.set(c.project,c.projectName+(c.record?' · Git':''))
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
    clear.hidden=!(section||selection||(!gitOnly&&origin)||options.input.value)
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
      const onlyGit=origin==='git'&&!snapshot().length
      empty.append(options.icon(onlyGit?'cloud':'search'),make('h3',onlyGit?(unavailableNow()?'暂时无法读取 GitHub 索引':refresh.disabled?'正在读取 GitHub 索引…':'还没有公开的 Git 记录'):'没有匹配的条目'))
      empty.append(make('p',onlyGit?'你仍然可以浏览站内文章、项目和工具。':'试试其他关键词，或清空筛选重新选择。'))
      if(onlyGit){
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
      let cursor=0
      function fill(size=4){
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
      group.open=expandAll||index===0||selected.length===1
      if(group.open)fill(expandAll?8:4)
      board.append(group)
    })
  }
  function update(){
    if(!wrap.isConnected)return
    const remote=snapshot().map(remoteCard)
    all=[...remote,...local].map(c=>({...c,terms:searchable(c)}))
    if(mode==='project'&&selection&&!all.some(c=>c.project===selection))selection=''
    render()
  }
  source.onchange=()=>{origin=source.value;selection='';reset()}
  browse.onchange=()=>{section=browse.value;selection='';reset()}
  choose.onchange=()=>{selection=choose.value;reset()}
  async function load(force=false){
    refresh.disabled=true
    hint.textContent='正在读取 Git 公开记录…'
    await (force?refreshRecords():ready())
    if(!wrap.isConnected)return
    refresh.disabled=false
    hint.textContent=unavailableNow()?'Git 索引暂不可用':'Git 公开 · '+snapshot().length+' 条'
    update()
  }
  refresh.onclick=()=>{void load(true)}
  update()
  void load()
  return reset
}
export function searchRecords(parent:HTMLElement,search:string,options:Options){
  const section=make('section','','record-results')
  parent.append(section)
  const term=words(search)
  void ready().then(()=>{
    if(!section.isConnected)return
    const list=snapshot().map(remoteCard).filter(c=>{
      const text=searchable(c)
      return term.every(w=>text.includes(w))
    })
    if(!list.length)return
    section.append(make('h2','Git 公开记录 · '+list.length))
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
