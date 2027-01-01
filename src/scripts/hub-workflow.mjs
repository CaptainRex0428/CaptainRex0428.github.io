// BEGIN HUB WORKFLOW CONTRACT
function parseWorkflow(text) {
  if(typeof text!=='string'||text.length>5985||/\\|:\/\/|www\.|[<>\u202a-\u202e\u2066-\u2069]/i.test(text))return null
  let flow
  try{flow=JSON.parse(text)}catch{return null}
  const exact=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
    Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
  const plain=s=>typeof s==='string'&&s.length>0&&s.trim()===s&&!/[\x00-\x1f\x7f]/.test(s)
  const id=s=>plain(s)&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(s)
  const unique=a=>Array.isArray(a)&&a.every(plain)&&new Set(a).size===a.length
  const fields=['title','version','status','trigger','input','output','source']
  if(!exact(flow,['schema','id',...fields,'dependencies','steps'])||flow.schema!==1||
    !id(flow.id)||!fields.every(k=>plain(flow[k]))||!/^\d+\.\d+\.\d+$/.test(flow.version)||
    !['reference','checked','verified'].includes(flow.status)||!unique(flow.dependencies)||
    !Array.isArray(flow.steps)||!flow.steps.length||flow.steps.length>32)return null
  // Escapes are outside the portable body grammar. Count keys before JSON.parse hides duplicates.
  if((text.match(/"[^"]*"\s*:?/g)||[]).filter(s=>s.endsWith(':')).length!==11+5*flow.steps.length)return null
  const seen=new Set()
  for(const step of flow.steps){
    if(!exact(step,['id','name','detail','after','failure'])||!id(step.id)||seen.has(step.id)||
      ![step.name,step.detail,step.failure].every(plain)||!unique(step.after)||!step.after.every(k=>seen.has(k)))return null
    seen.add(step.id)
  }
  return flow
}
// END HUB WORKFLOW CONTRACT

// BEGIN HUB WORKFLOW PANEL
function workflowPanel(flow,node){
 const root=node('section','','hub-flow')
 root.setAttribute('aria-label',flow.title)
 const states={reference:'参考方案',checked:'已检查结构',verified:'已验证运行'}
 const meta=node('div','','flow-meta')
 meta.append(node('b',states[flow.status]),node('span','v'+flow.version),node('span',flow.steps.length+' 步'))
 const facts=node('dl')
 for(const [key,value] of [['触发条件',flow.trigger],['输入',flow.input],['输出',flow.output],
    ['所需资源',flow.dependencies.join('、')||'无'],['来源',flow.source]])facts.append(node('dt',key),node('dd',value))
 root.append(meta,facts)
 const positions=new Map(),levels=[]
 flow.steps.forEach((step,i)=>{
  const depth=Math.max(0,...step.after.map(k=>positions.get(k).depth+1))
  const label=String(i+1).padStart(2,'0')+' '+step.name
  positions.set(step.id,{depth,label})
  const card=node('div','','flow-card')
  const parents=step.after.map(k=>positions.get(k).label)
  card.append(node('small',parents.length?'前置步骤 · '+parents.join('、'):'起点'),
    node('strong',label),node('p',step.detail),node('div','异常处理 · '+step.failure,'flow-error'))
  ;(levels[depth]??=[]).push(card)
 })
 for(const [i,cards] of levels.entries()){
  const row=node('div','','flow-row')
  row.append(...cards)
  root.append(node('div',(i?'↓　':'')+'第 '+(i+1)+' 层'+(cards.length>1?'　可并行':''),'flow-level'),row)
 }
 const raw=JSON.stringify(flow,null,2)
 const details=node('details'),pre=node('pre',raw)
 details.append(node('summary','查看参考 JSON'),pre)
 const actions=node('div','','flow-actions'),status=node('span')
 status.setAttribute('role','status')
 const copy=node('button','复制 JSON'),save=node('button','下载 JSON')
 copy.type=save.type='button'
 copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(raw);status.textContent='已复制'}
  catch{details.open=true;status.textContent='请选中下方文本手动复制'}
 }
 save.onclick=()=>{
  const link=node('a')
  link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  link.download=flow.id+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 actions.append(copy,save,status)
 root.append(node('p','可下载这份 JSON 作为改写底稿。页面不会执行流程，文件也不能直接导入 n8n。','flow-note'),actions,details)
 return root
}
// END HUB WORKFLOW PANEL

export {parseWorkflow,workflowPanel}
