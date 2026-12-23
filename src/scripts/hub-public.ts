// The public branch is read-only here. No browser data is sent to GitHub.
const remote = 'https://raw.githubusercontent.com/CaptainRex0428/CaptainRex0428.github.io/refs/heads/codex/knowledge/hub/index.json'
type Note = { type:'note'; eventId:string; kind:keyof typeof noteKinds; summary:string; evidence:string[] }
type Asset = { type:'asset'; kind:keyof typeof assetKinds; id:string; version:string|null; digest:string }
export type RecordRow = { id:string; projectId:string; entry:Note|Asset }
const noteKinds = { decision:'决策', progress:'进度', fix:'修复', test:'测试', blocker:'待解决' }
const assetKinds = { skill:'Skill', agent:'Agent', plugin:'插件' }
const hex = (s:unknown) => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)
const identifier = (s:unknown) => typeof s === 'string' && /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(s)
const clean = (s:unknown, n:number) => typeof s === 'string' && s.length <= n && s.trim() !== '' && !/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(s)
function validEntry(e:Note|Asset) {
  if (!e || typeof e.kind !== 'string') return false
  if (e.type === 'asset') return Object.hasOwn(assetKinds,e.kind) && clean(e.id,180) && hex(e.digest)
    && (e.version === null || clean(e.version,64))
  return e.type === 'note' && Object.hasOwn(noteKinds,e.kind) && identifier(e.eventId)
    && clean(e.summary,500) && Array.isArray(e.evidence) && e.evidence.length >= 1 && e.evidence.length <= 8
    && e.evidence.every(p => clean(p,240) && !/[\\:*?"<>|]/.test(p) && p.split('/').every(part => part && !part.startsWith('.')))
}
async function loadIndex(url:string):Promise<RecordRow[]> {
  const response = await fetch(url, {signal:AbortSignal.timeout(8000),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
  if (!response.ok || !response.body) throw Error('network')
  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8',{fatal:true})
  const max = 4*1024*1024
  let size=0, raw=''
  for (;;) {
    const {done,value}=await reader.read()
    if (done) break
    size+=value.byteLength
    if(size>max) { await reader.cancel(); throw Error('invalid') }
    raw+=decoder.decode(value,{stream:true})
  }
  const data=JSON.parse(raw+decoder.decode())
  if(data?.schema!==1 || !Array.isArray(data.items) || data.items.length>5000) throw Error('invalid')
  let previous=''
  const events=new Set()
  for (const row of data.items) {
    if (!hex(row?.id) || row.id<=previous || !identifier(row.projectId) || !validEntry(row.entry)) throw Error('invalid')
    previous=row.id
    if(row.entry.type==='note') {
      const key=row.projectId+'/'+row.entry.eventId
      if(events.has(key)) throw Error('invalid')
      events.add(key)
    }
  }
  return data.items
}

const labels={...noteKinds,...assetKinds}
let rows:RecordRow[]=[]
let fetched=false, unavailable=false, pending:Promise<void>|undefined
export const snapshot=()=>rows
export function refreshRecords(){
  if(!pending)pending=loadIndex(remote).then(result=>{
    rows=result
    unavailable=false
    const count=document.querySelector('#side nav [href="#public"] span')
    if(count)count.textContent=String(result.length)
  }).catch(()=>{unavailable=true}).finally(()=>{fetched=true;pending=undefined})
  return pending
}
export const ready=()=>pending || (fetched?Promise.resolve():refreshRecords())
function make<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls=''){
  const element = document.createElement(tag)
  element.textContent = text
  element.className = cls
  return element
}
export function summaryLink(parent:HTMLElement){
  const anchor=make('a','','public-summary')
  anchor.href='#public'
  const count=make('small','正在读取…')
  anchor.append(make('b','公开记录'),count,make('span','浏览 →'))
  parent.append(anchor)
  void ready().then(()=>{
    count.textContent=unavailable?'索引暂时无法更新':rows.length?new Set(rows.map(r=>r.projectId)).size+' 个项目 · '+rows.length+' 条记录':'暂时没有公开条目'
  })
}
function matches({projectId,entry:e}:RecordRow,words:string[]){
  const text = [projectId,labels[e.kind],e.kind,...(e.type==='note'?[e.eventId,e.summary,...e.evidence]:[e.id,e.version])].join(' ').toLowerCase()
  return words.every(w=>text.includes(w))
}
function detail(row:RecordRow){
  const e=row.entry
  const box=make('details','','entry-detail')
  const title=make('summary')
  title.append(make('small',labels[e.kind]),make('span',e.type==='note'?e.summary:e.id))
  box.append(title)
  const fields=e.type==='note'?[['记录编号',e.eventId],['相关文件',e.evidence.join('\n')]]:[['版本',e.version??'未注明'],['SHA-256',e.digest]]
  const list=make('dl')
  for(const [key,value] of fields) list.append(make('dt',key),make('dd',value))
  box.append(list)
  return box
}
export function publicRecords(parent:HTMLElement,graphButton:(id:string,label:string)=>HTMLButtonElement,search?:string){
  const section=make('section','','public-records')
  const status=make('span','正在读取 GitHub 上的公开记录…')
  status.setAttribute('role','status')
  const toolbar=make('div','','public-tools')
  const refresh=make('button','刷新','public-refresh')
  const kind=make('select')
  kind.setAttribute('aria-label','公开记录类型')
  kind.add(new Option('全部类型',''))
  for(const [id,name] of Object.entries(labels))kind.add(new Option(name,id))
  const filter=make('input')
  filter.type='search'
  filter.autocomplete='off'
  filter.placeholder='搜索项目、记录或文件'
  filter.setAttribute('aria-label',filter.placeholder)
  const list=make('div')
  const hint=make('div','','public-hint')
  hint.hidden=true
  const browse=make('a','浏览项目库 →')
  browse.href='#projects'
  hint.append(make('p','项目记录由 Sync 更新。你也可以先看看项目和它们引用的仓库。'),browse)
  const next=make('button','显示更多','public-more')
  next.hidden=true
  if(search!==undefined){
    const heading=make('h2')
    const link=make('a','公开记录')
    link.href='#public'
    heading.append(link)
    section.append(heading)
    section.hidden=true
    filter.value=search
  }else{
    toolbar.append(filter,kind,refresh)
    section.append(toolbar)
  }
  section.append(status,hint,list,next)
  parent.append(section)
  let pageSize=40
  function render(){
    if(!section.isConnected)return
    const words=filter.value.trim().toLowerCase().split(/\s+/)
    const results=rows.filter(row=>(!kind.value||kind.value===row.entry.kind)&&matches(row,words))
    const byProject=new Map<string,RecordRow[]>()
    for(const row of results){
      if(!byProject.has(row.projectId))byProject.set(row.projectId,[])
      byProject.get(row.projectId)!.push(row)
    }
    const projects=[...byProject.entries()].sort(([a],[b])=>a.localeCompare(b))
    const count=projects.length+' 个项目 · '+results.length+' 条记录'
    const empty=rows.length?'没有匹配的记录。':'还没有公开条目。'
    section.hidden=search!==undefined && !results.length
    status.textContent=unavailable?(rows.length?'刷新失败，仍显示上次读取的记录。'+count:'暂时无法读取 GitHub 索引，请稍后刷新。'):results.length?count:empty
    hint.hidden=rows.length>0 || search!==undefined
    filter.hidden=kind.hidden=rows.length===0
    refresh.disabled=!!pending
    list.replaceChildren()
    next.hidden=projects.length<=pageSize
    for(const [id,records] of projects.slice(0,pageSize)){
      const group=make('details','','bucket public-project')
      const label=make('summary')
      label.append(make('strong',id),make('small',String(records.length)))
      group.append(label)
      function fill(){
        if(group.childElementCount>1)return
        group.append(graphButton('public:'+id,id))
        const more=make('button','查看更多记录','public-more')
        let start=0
        function append(){
          more.remove()
          const entries=records.slice(start,start+30)
          group.append(...entries.map(detail))
          start+=entries.length
          if(start<records.length)group.append(more)
        }
        more.onclick=append
        append()
      }
      group.ontoggle=()=>{if(group.open)fill()}
      if(projects.length<=3){group.open=true;fill()}
      list.append(group)
    }
  }
  const reset=()=>{pageSize=40;render()}
  next.onclick=()=>{pageSize+=40;render()}
  filter.oninput=kind.onchange=reset
  refresh.onclick=async()=>{
    refresh.disabled=true
    status.textContent='正在更新公开记录…'
    await refreshRecords()
    reset()
  }
  refresh.disabled=true
  void ready().then(reset)
}
