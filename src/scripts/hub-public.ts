// The public Sync branch is an untrusted input. No local data or queries go into the request.
const remote = 'https://raw.githubusercontent.com/CaptainRex0428/CaptainRex0428.github.io/refs/heads/codex/knowledge/hub/index.json'
export const sections=['灵感库','项目库','知识库','经验库','工作流库','AI 能力库','工具库','参考资源库','作品与案例库','管理方法库'] as const
export const scenarios=['基础能力','设计与创作','数字艺术与技术','工程与开发','影音与自媒体','教学与研究','机构与管理','简历与求职'] as const
export const assetTypes=['项目与组合','知识与规范','AI 能力','工程实现','工具与模型','来源与参考','待核实来源'] as const
export const noteKinds={decision:'决策',progress:'进度',fix:'修复',test:'测试',blocker:'待解决'}
export const assetKinds={skill:'Skill',agent:'Agent',plugin:'插件'}
type Note={type:'note';eventId:string;kind:keyof typeof noteKinds;summary:string;evidence:string[]}
type Asset={type:'asset';kind:keyof typeof assetKinds;id:string;version:string|null;digest:string}
type Knowledge={
  type:'knowledge';knowledgeId:string;version:number;supersedes:string;title:string;summary:string
  section:typeof sections[number];scenario:typeof scenarios[number];assetType:typeof assetTypes[number]
  body:string;source:string;related:string[];capabilities:string[]
  validation:'verified'|'adopted';visibility:'public';level:'reviewed'|'reusable';createdAt:string
}
export type RecordRow={id:string;projectId:string;entry:Note|Asset|Knowledge}
const hex=(s:unknown)=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const sensitive=/(?:password|passwd|api[-_ ]?key|authorization|secret|token|cookie|密码|密钥|令牌)\s*[:=：]|\bbearer\s+\S+|-----BEGIN |\\|[a-z]:\/(?!\/)|(?:^|[\s"'(=：，。])\/|\/(?:Users|home|etc|root|var|tmp|private|mnt)\/|[\w.+-]+@[\w.-]+\.\w+|1[3-9]\d{9}|(?:sk-|gh[pousr]_|github_pat_)[\w-]{8,}|[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]|<\/?(?:script|iframe|img|svg|style|form|object|embed|meta|html|link|a)\b/i
const identifier=(s:unknown)=>typeof s==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(s)&&!sensitive.test(s)
const clean=(s:unknown,n:number,multiline=false)=>typeof s==='string' && s.length<=n && s.trim()===s
  && !sensitive.test(s) && (multiline||!s.includes('\n')) && !/(?:\w+:\/\/|www\.)/i.test(s)
const fields=(obj:object,keys:string)=>Object.keys(obj).join(',')===keys
const ids=(v:string[])=>Array.isArray(v)&&v.length<=16&&new Set(v).size===v.length&&v.every(identifier)
function validSource(s:string){
  if(typeof s!=='string'||s.length>1024||s!==s.trim()||sensitive.test(s))return false
  if(!s.startsWith('https://'))return clean(s,1024)&&!/(?:^|\/)\.\.?(?:$|\/)|^[a-z][a-z0-9+.-]*:|(?:^|\/)\.env(?:\.|$)|\.(pem|key|pfx)$/i.test(s)
  if(/[\s?#@%<>"']/.test(s))return false
  try{
    const u=new URL(s)
    return !u.username&&!u.password&&!u.port&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)
      &&!/(^|\.)(localhost|internal|local|lan|invalid)$/.test(u.hostname)
  }catch{return false}
}
function publishable(e:RecordRow['entry']){
  if(!e||typeof e!=='object')return false
  if(e.type==='knowledge'){
    return fields(e,'type,knowledgeId,version,supersedes,title,summary,section,scenario,assetType,body,source,related,capabilities,validation,visibility,level,createdAt')
      && e.visibility==='public'&&(e.level==='reviewed'||e.level==='reusable')&&(e.validation==='verified'||e.validation==='adopted')
      && identifier(e.knowledgeId)&&Number.isSafeInteger(e.version)&&e.version>0&&(e.version===1?e.supersedes==='':hex(e.supersedes))
      && sections.includes(e.section)&&scenarios.includes(e.scenario)&&assetTypes.includes(e.assetType)
      && clean(e.title,120)&&!!e.title&&clean(e.summary,500)&&!!e.summary&&clean(e.body,6000,true)&&validSource(e.source)&&!!(e.body||e.source)
      && ids(e.related)&&!e.related.includes(e.knowledgeId)&&ids(e.capabilities)
      && typeof e.createdAt==='string'&&Number.isFinite(Date.parse(e.createdAt))&&new Date(e.createdAt).toISOString()===e.createdAt
  }
  if(typeof e.kind!=='string')return false
  if(e.type==='asset')return fields(e,'type,kind,id,version,digest')&&Object.hasOwn(assetKinds,e.kind)
    &&clean(e.id,180)&&/^[\p{L}\p{N}_][\p{L}\p{N}_.+ -]{0,179}$/u.test(e.id)&&hex(e.digest)
    &&(e.version===null||(typeof e.version==='string'&&/^[\w.+-]{1,64}$/.test(e.version)))
  return e.type==='note'&&fields(e,'type,eventId,kind,summary,evidence')&&Object.hasOwn(noteKinds,e.kind)&&identifier(e.eventId)
    &&clean(e.summary,500)&&!!e.summary&&!e.summary.includes('/')&&Array.isArray(e.evidence)&&e.evidence.length>=1&&e.evidence.length<=8
    &&e.evidence.every(s=>clean(s,240)&&!/[\\:*?"<>|]/.test(s)&&!/\.(pem|key|pfx|env)$/i.test(s)&&s.split('/').every(p=>p&&!p.startsWith('.')&&!/[. ]$/.test(p)))
}
async function matchesId({projectId,entry,id}:RecordRow){
  const bytes=new TextEncoder().encode(JSON.stringify({schema:1,projectId,entry}))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return id===Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
}
async function approved(data:{schema:number,items:RecordRow[]}){
  if(data?.schema!==1||!Array.isArray(data.items)||data.items.length>5000||!fields(data,'schema,items'))throw Error('invalid')
  const versions=new Map<string,Map<number,string>>(), latest=new Map<string,RecordRow>()
  const events=new Set<string>(), eligible:RecordRow[]=[]
  let previous=''
  for(const row of data.items){
    if(!hex(row?.id)||row.id<=previous||!identifier(row.projectId)||!fields(row,'id,projectId,entry'))throw Error('invalid')
    previous=row.id
    const e=row.entry
    if(e?.type==='knowledge'){
      // Reject conflicting versions. Missing versions may have remained private.
      if(!identifier(e.knowledgeId)||!Number.isSafeInteger(e.version)||e.version<1)throw Error('invalid')
      const key=row.projectId+'/'+e.knowledgeId
      const ids=versions.get(key)??new Map<number,string>()
      if(ids.has(e.version))throw Error('invalid')
      ids.set(e.version,row.id)
      versions.set(key,ids)
      const old=latest.get(key)?.entry
      if(!old||old.type!=='knowledge'||e.version>old.version)latest.set(key,row)
    }else{
      if(!publishable(e))throw Error('invalid')
      if(e.type==='note'){
        const key=row.projectId+'/'+e.eventId
        if(events.has(key))throw Error('invalid')
        events.add(key)
      }
      eligible.push(row)
    }
  }
  for(const [key,row] of latest){
    const e=row.entry
    if(e.type!=='knowledge')continue
    const prev=versions.get(key)?.get(e.version-1)
    if(prev&&prev!==e.supersedes)throw Error('invalid')
    // Never select a previously approved version after a newer one became ineligible.
    if(publishable(e))eligible.push(row)
  }
  for(let i=0;i<eligible.length;i+=128){
    const checks=await Promise.all(eligible.slice(i,i+128).map(matchesId))
    if(!checks.every(Boolean))throw Error('invalid')
  }
  return eligible
}
async function loadIndex(){
  const response=await fetch(remote,{signal:AbortSignal.timeout(10000),cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
  if(!response.ok||!response.body)throw Error('network')
  const reader=response.body.getReader()
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let size=0,raw=''
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>4*1024*1024){await reader.cancel();throw Error('invalid')}
    raw+=decoder.decode(value,{stream:true})
  }
  return approved(JSON.parse(raw+decoder.decode()))
}

let rows:RecordRow[]=[]
let fetched=false,unavailable=false,pending:Promise<void>|undefined
export const snapshot=()=>rows
export const unavailableNow=()=>unavailable
export function refreshRecords(){
  if(!pending)pending=loadIndex().then(result=>{
    rows=result
    unavailable=false
  }).catch(()=>{
    // Keep only the built-in collection after a failed validation or fetch.
    rows=[]
    unavailable=true
  }).finally(()=>{
    const count=document.querySelector('#side nav [href="#public"] span')
    if(count)count.textContent=unavailable?'':String(rows.length)
    fetched=true
    pending=undefined
  })
  return pending
}
export const ready=()=>pending||(fetched?Promise.resolve():refreshRecords())
export function summaryLink(parent:HTMLElement){
  const anchor=document.createElement('a')
  anchor.className='public-summary'
  anchor.href='#public'
  const detail=document.createElement('small')
  const heading=document.createElement('b')
  heading.textContent='公开记录'
  const action=document.createElement('span')
  action.textContent='浏览 →'
  anchor.append(heading,detail,action)
  parent.append(anchor)
  void ready().then(()=>{
    detail.textContent=unavailable?'暂时无法读取 GitHub':rows.length?new Set(rows.map(r=>r.projectId)).size+' 个项目 · '+rows.length+' 条记录':'还没有公开的 Git 记录'
  })
}
