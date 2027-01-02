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
function workflowReader(flow,node,pending=()=>false){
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
 const raw=workflowText(flow)
 const details=node('details'),pre=node('pre',raw)
 details.append(node('summary','查看参考 JSON'),pre)
 const actions=node('div','','flow-actions'),status=node('span')
 status.setAttribute('role','status')
 const copy=node('button','复制 JSON'),save=node('button','下载 JSON')
 copy.type=save.type='button'
 copy.onclick=async()=>{
  if(pending()){status.textContent='请先应用表单里的修改。';return}
  try{await navigator.clipboard.writeText(raw);status.textContent='已复制'}
  catch{details.open=true;status.textContent='请选中下方文本手动复制'}
 }
 save.onclick=()=>{
  if(pending()){status.textContent='请先应用表单里的修改。';return}
  const link=node('a')
  link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  link.download=flow.id+'.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 actions.append(copy,save,status)
 root.append(node('p','改动留在本机。页面不会上传或运行流程。Hub JSON 不含布局，不能直接导入 n8n。','flow-note'),actions,details)
 return root
}
// Import topology only. Never echo node names, parameters, credentials or expressions.
function flowFromN8n(raw){
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
 if(!record(raw)||!Array.isArray(raw.nodes)||!raw.nodes.length||raw.nodes.length>32||!record(raw.connections))return null
 const types=new Map([
  ['n8n-nodes-base.manualTrigger',['手动开始','由操作人启动流程。','确认启动条件。']],
  ['n8n-nodes-base.set',['设置字段','指定要保留或修改的字段。','核对字段名和类型。']],
  ['n8n-nodes-base.merge',['合并数据','汇总不同分支的数据。','检查各分支的输入和合并规则。']],
  ['n8n-nodes-base.removeDuplicates',['去重','按指定规则识别重复记录。','核对去重条件。']]
 ])
 const nodes=new Map(),queue=[]
 for(const n of raw.nodes){
  if(!record(n)||!types.has(n.type)||typeof n.name!=='string'||!n.name.trim()||nodes.has(n.name)||n.disabled||
     n.onError&&n.onError!=='stopWorkflow'||n.continueOnFail)return null
  const item={type:n.type,parents:[],children:[]}
  if(n.type==='n8n-nodes-base.manualTrigger')queue.push(item)
  nodes.set(n.name,item)
 }
 if(queue.length!==1)return null
 for(const [name,ports] of Object.entries(raw.connections)){
  const from=nodes.get(name)
  if(!from||!record(ports)||Object.keys(ports).length!==1||!Array.isArray(ports.main)||ports.main.length!==1||
     !Array.isArray(ports.main[0])||ports.main[0].length>=nodes.size)return null
  for(const edge of ports.main[0]){
   if(!record(edge)||edge.type!=='main'||!Number.isInteger(edge.index)||edge.index<0)return null
   const to=nodes.get(edge.node)
   if(!to||to===queue[0]||edge.index>=(to.type==='n8n-nodes-base.merge'?32:1)||to.parents[edge.index]||from.children.includes(to))return null
   from.children.push(to)
   to.parents[edge.index]=from
  }
 }
 for(const item of nodes.values()){
  const count=item.parents.length
  if(item===queue[0])continue
  if((item.type==='n8n-nodes-base.merge'?count<2:count!==1)||Object.keys(item.parents).length!==count)return null
 }
 const steps=[]
 for(const item of queue){
  const [name,detail,failure]=types.get(item.type)
  const num=steps.length+1
  item.id='step'+num
  steps.push({id:item.id,name:name+' '+num,detail,failure,after:item.parents.map(p=>p.id)})
  for(const child of item.children)if(child.parents.every(p=>p.id))queue.push(child)
 }
 // Every node must be reachable from the single trigger, with all parents resolved.
 if(steps.length!==nodes.size)return null
 return parseWorkflow(JSON.stringify({schema:1,id:'n8n-import',title:'从 n8n 导入的流程',version:'1.0.0',status:'reference',
  trigger:'手动开始',input:'待填写',output:'待填写',source:'n8n 文件，仅保留节点类型和连线',dependencies:[],steps}))
}

// Keep the portable format free of editor state. Only the local draft envelope
// carries coordinates. Never trust an imported validation badge.
function workflowText(flow){
 const pretty=JSON.stringify(flow,null,2)
 return pretty.length<=5985?pretty:JSON.stringify(flow)
}
function orderWorkflow(data){
 const pending=new Set(data.steps),done=new Set(),steps=[]
 if(pending.size!==data.steps.length)return null
 while(pending.size){
  const step=[...pending].find(s=>s.after.every(k=>done.has(k)))
  if(!step)return null
  pending.delete(step)
  steps.push(step)
  done.add(step.id)
 }
 return parseWorkflow(JSON.stringify({...data,steps,status:'reference'}))
}
function readWorkflowFile(text){
 if(typeof text!=='string'||text.length>1048576)return null
 try{
  const obj=JSON.parse(text)
  if(obj?.format==='hub-layout-1'){
   const flow=parseWorkflow(obj.body),points=obj.points
   if(!flow||typeof obj.vertical!=='boolean'||!Array.isArray(points)||points.length!==flow.steps.length||
      !points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=20000)))return null
   return {flow:{...flow,status:'reference'},points,vertical:obj.vertical}
  }
  const hub=parseWorkflow(text)
  if(hub)return {flow:{...hub,status:'reference'}}
  const flow=obj&&!Object.hasOwn(obj,'schema')?flowFromN8n(obj):null
  return flow?{flow,n8n:true}:null
 }catch{return null}
}
function flowLayout(flow,vertical){
 const levels=new Map(),counts=[],placed=[]
 for(const s of flow.steps){
  const level=Math.max(0,...s.after.map(id=>levels.get(id)+1))
  levels.set(s.id,level)
  counts[level]=(counts[level]||0)+1
 }
 return flow.steps.map(s=>{
  const level=levels.get(s.id),index=placed[level]||0
  placed[level]=index+1
  const offset=index-(counts[level]-1)/2
  return vertical?[offset*190,level*124]:[level*242,offset*160]
 })
}

// This fixed sample is independent of the editable graph. No draft data enters it.
function rssReviewExample(){
 return {
   "name": "RSS 双来源样本 · 批内去重待审",
   "nodes": [
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d450",
       "name": "手动开始",
       "type": "n8n-nodes-base.manualTrigger",
       "typeVersion": 1,
       "position": [
         0,
         220
       ],
       "parameters": {}
     },
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d451",
       "name": "来源 A · 样本 1",
       "type": "n8n-nodes-base.set",
       "typeVersion": 3.4,
       "position": [
         260,
         0
       ],
       "parameters": {
         "mode": "raw",
         "jsonOutput": "{\n  \"title\": \"材质参数对照\",\n  \"url\": \"https://a.example.invalid/materials\",\n  \"summary\": \"核对粗糙度与反射的差异。\",\n  \"published\": \"2026-01-10\",\n  \"status\": \"pending-review\"\n}",
         "options": {}
       }
     },
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d452",
       "name": "来源 A · 重复样本",
       "type": "n8n-nodes-base.set",
       "typeVersion": 3.4,
       "position": [
         260,
         220
       ],
       "parameters": {
         "mode": "raw",
         "jsonOutput": "{\n  \"title\": \"材质参数对照\",\n  \"url\": \"https://a.example.invalid/materials\",\n  \"summary\": \"核对粗糙度与反射的差异。\",\n  \"published\": \"2026-01-10\",\n  \"status\": \"pending-review\"\n}",
         "options": {}
       }
     },
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d453",
       "name": "来源 B · 样本 2",
       "type": "n8n-nodes-base.set",
       "typeVersion": 3.4,
       "position": [
         260,
         440
       ],
       "parameters": {
         "mode": "raw",
         "jsonOutput": "{\n  \"title\": \"角色动作检查\",\n  \"url\": \"https://b.example.invalid/motion\",\n  \"summary\": \"检查脚步接触和重心移动。\",\n  \"published\": \"2026-01-11\",\n  \"status\": \"pending-review\"\n}",
         "options": {}
       }
     },
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d454",
       "name": "合并三条样本",
       "type": "n8n-nodes-base.merge",
       "typeVersion": 3.2,
       "position": [
         540,
         220
       ],
       "parameters": {
         "mode": "append",
         "numberInputs": 3
       }
     },
     {
       "id": "1484ccbf-721f-4f10-81c7-52af24d3d455",
       "name": "按全部字段去重 · 待审",
       "type": "n8n-nodes-base.removeDuplicates",
       "typeVersion": 2,
       "position": [
         840,
         220
       ],
       "parameters": {
         "operation": "removeDuplicateInputItems",
         "compare": "allFields",
         "options": {}
       }
     }
   ],
   "connections": {
     "手动开始": {
       "main": [
         [
           {
             "node": "来源 A · 样本 1",
             "type": "main",
             "index": 0
           },
           {
             "node": "来源 A · 重复样本",
             "type": "main",
             "index": 0
           },
           {
             "node": "来源 B · 样本 2",
             "type": "main",
             "index": 0
           }
         ]
       ]
     },
     "来源 A · 样本 1": {
       "main": [
         [
           {
             "node": "合并三条样本",
             "type": "main",
             "index": 0
           }
         ]
       ]
     },
     "来源 A · 重复样本": {
       "main": [
         [
           {
             "node": "合并三条样本",
             "type": "main",
             "index": 1
           }
         ]
       ]
     },
     "来源 B · 样本 2": {
       "main": [
         [
           {
             "node": "合并三条样本",
             "type": "main",
             "index": 2
           }
         ]
       ]
     },
     "合并三条样本": {
       "main": [
         [
           {
             "node": "按全部字段去重 · 待审",
             "type": "main",
             "index": 0
           }
         ]
       ]
     }
   },
   "active": false,
   "settings": {
     "executionOrder": "v1",
     "saveManualExecutions": true,
     "saveDataSuccessExecution": "all",
     "saveDataErrorExecution": "none",
     "saveExecutionProgress": false
   }
 }
}
async function workflowHandoff(flow){
 const data=[flow.schema,flow.id,flow.title,flow.status,flow.version,flow.trigger,flow.input,flow.output,
  flow.source,flow.dependencies,flow.steps.map(s=>[s.id,s.name,s.detail,s.after,s.failure])]
 const bytes=new TextEncoder().encode(JSON.stringify(data))
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes)
 return 'hub-n8n:v1:'+flow.id+':'+flow.version+':'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
}

function workflowPanel(original,node,scope){
 const root=node('section','','hub-flow')
 if(!root.replaceChildren)return workflowReader(original,node)
 root.setAttribute('aria-label',original.title)
 const box=cls=>node('div','',cls)
 const button=(label,action,cls='')=>{
  const b=node('button',label,cls)
  b.type='button'
  b.onclick=action
  return b
 }
 const svg=(tag,attrs={})=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
  return el
 }
 const icons={
  input:'M13 2 4 14h7l-1 8 10-13h-8z',
  output:'M4 4h16v16H4z M8 12l3 3 5-6',
  branch:'M4 12h4c5 0 3-7 8-7h4m-4-3 4 3-4 3M7 12c6 0 4 7 9 7h4m-4-3 4 3-4 3',
  merge:'M4 5h3c5 0 3 7 9 7h5m-4-4 4 4-4 4M4 19h3c5 0 3-7 9-7',
  check:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  search:'M17 10a7 7 0 1 0 0 .1M15 15l6 6',
  step:'M4 5h16v14H4zM8 10l2 2-2 2m5 0h3',
  fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M8 8h8v8H8z',
  expand:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6M4 4l6 6m10 10-6-6M4 20l6-6M20 4l-6 6',
  close:'M5 5l14 14M5 19 19 5',
  undo:'M9 4 3 10l6 6M4 10h10q6 0 6 6v3',
  redo:'M15 4l6 6-6 6M20 10H10q-6 0-6 6v3',
  minus:'M4 12h16',plus:'M4 12h16M12 4v16'
 }
 function icon(key){
  const el=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true',class:'wf-icon'})
  el.append(svg('path',{d:icons[key]}))
  return el
 }
 function tool(key,title,fn){
  const el=button('',fn,'wf-tool')
  el.title=title
  el.setAttribute('aria-label',title)
  el.append(icon(key))
  return el
 }
 const shell=box('wf-shell'),top=box('wf-bar'),tools=box('wf-bar wf-tools')
 const read=box('wf-read'),modal=node('dialog','','wf-dialog')
 const viewport=box('wf-viewport'),scene=box('wf-scene'),wires=svg('svg',{class:'wf-wires',width:1,height:1})
 const info=box('wf-info'),notice=box('wf-notice'),inspect=box('wf-inspect'),meter=box('wf-bar wf-meter')
 const percent=button('',()=>zoom(1)),status=box('wf-status')
 percent.title='原始大小'
 shell.tabIndex=-1
 viewport.tabIndex=0
 viewport.setAttribute('aria-label','工作流画布，方向键平移，加减键缩放')
 notice.setAttribute('role','status')
 const say=s=>{notice.textContent=s}
 const undo=[],redo=[],cards=new Map()
 const pack=()=>JSON.stringify({format:'hub-layout-1',body:JSON.stringify(flow),points,vertical})
 let eligible=true,flow=original,points=[],vertical=false,selected='',from='',editing=false,changed=false,saved='',dirty=false
 let z=1,x=0,y=0,drag=null,manual=false
 const idKey=(scope||location.pathname)+'|'+JSON.stringify(original)
 let hash=0
 for(let i=0;i<idKey.length;i++)hash=(Math.imul(hash,31)+idKey.charCodeAt(i))>>>0
 const storage='hub.workflow.v1.'+original.id+'.'+hash.toString(36)+'.'+(scope||location.pathname)
 const current=()=>flow.steps.find(s=>s.id===selected)
 const confirmDiscard=()=>!dirty||confirm('这次填写的内容还没应用。要放弃这些改动吗？')
 const snapshot=()=>({flow,points,vertical,changed,manual,selected,eligible})
 function restore(state){
  ;({flow,points,vertical,changed,manual,selected,eligible}=state)
  from=''
  render()
 }
 function history(back,next){
  if(!back.length||!confirmDiscard())return
  next.push(snapshot())
  restore(back.pop())
  fit()
 }
 function update(data,coords,focus=selected,direction=vertical){
  const next=orderWorkflow(data)
  if(!next){
   say('请检查必填项、版本号和前置关系。Hub JSON 最多 5985 个字符。每项内容请写在一行内，避开网址、英文双引号、尖括号和反斜杠。')
   return false
  }
  undo.push(snapshot())
  if(undo.length>60)undo.shift()
  redo.length=0
  const byId=coords&&new Map(data.steps.map((s,i)=>[s.id,coords[i]]))
  restore({flow:next,points:byId?next.steps.map(s=>byId.get(s.id)):flowLayout(next,direction),
    vertical:direction,changed:true,manual:true,selected:focus,eligible:eligible&&data===flow})
  return true
 }
 function transform(){
  scene.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
  viewport.style.backgroundPosition=x+'px '+y+'px'
  const grid=20*(z<.5?z*4:z)
  viewport.style.backgroundSize=grid+'px '+grid+'px'
  percent.textContent=Math.round(z*100)+'%'
 }
 const width=174,height=88
 function fit(){
  const w=viewport.clientWidth,h=viewport.clientHeight
  if(w<=32||h<=32||!points.length)return
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
  const left=Math.min(...xs),right=Math.max(...xs)+width,top=Math.min(...ys),bottom=Math.max(...ys)+height
  z=Math.min(modal.open?1.35:1,(w-32)/(right-left),(h-32)/(bottom-top))
  x=(w-(left+right)*z)/2
  y=(h-(top+bottom)*z)/2
  transform()
 }
 function zoom(next,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2){
  const scale=Math.min(3,Math.max(.01,next))
  x=cx-(cx-x)*scale/z
  y=cy-(cy-y)*scale/z
  z=scale
  transform()
 }
 function center(i){
  z=Math.max(.85,z)
  x=viewport.clientWidth/2-(points[i][0]+width/2)*z
  y=viewport.clientHeight/2-(points[i][1]+height/2)*z
  transform()
 }
 function resize(){
  if(!viewport.clientWidth)return
  const narrow=viewport.clientWidth<640
  if(!manual&&vertical!==narrow){
   vertical=narrow
   points=flowLayout(flow,vertical)
   draw()
  }
  fit()
 }
 const resizeObserver=new ResizeObserver(resize)
 resizeObserver.observe(viewport)
 function fullscreen(){
  if(modal.open){
   modal.close()
   root.prepend(shell)
  }else{
   modal.append(shell)
   modal.showModal()
  }
  bar()
  resize()
  shell.focus({preventScroll:true})
 }
 modal.oncancel=e=>{e.preventDefault();fullscreen()}
 meter.append(tool('minus','缩小',()=>zoom(z/1.2)),percent,tool('plus','放大',()=>zoom(z*1.2)),tool('fit','适应画布',fit))
 scene.append(wires)
 viewport.append(scene)
 shell.append(top,tools,viewport,meter,notice,inspect)
 root.append(shell,modal,read)

 function drawEdges(coords){
  const pos=new Map(flow.steps.map((s,i)=>[s.id,coords[i]]))
  wires.replaceChildren()
  for(const s of flow.steps)for(const parent of s.after){
   const [a,b]=pos.get(parent),[c,d]=pos.get(s.id)
   const x1=a+(vertical?width/2:width),x2=c+(vertical?width/2:0)
   const y1=b+(vertical?height:height/2),y2=d+(vertical?0:height/2)
   const span=Math.max(38,(vertical?y2-y1:x2-x1)*.55)
   const dx=vertical?0:span,dy=vertical?span:0
   const path='M'+x1+' '+y1+' C'+[x1+dx,y1+dy,x2-dx,y2-dy,x2,y2].join(' ')
   const arrow=vertical?'m-5 -14 5 6 5 -6':'m-14 -5 6 5 -6 5'
   const active=selected===s.id||selected===parent
   const line=svg('path',{d:path+arrow,class:active?'wf-active':''})
   wires.append(line)
   if(editing){
    const hit=svg('path',{d:path,class:'wf-hit'})
    const title=svg('title')
    title.textContent='断开连线'
    hit.append(title)
    hit.onclick=()=>disconnect(parent,s.id)
    wires.append(hit)
   }
  }
 }
 function disconnect(parent,id){
  if(!confirmDiscard())return
  const data=structuredClone(flow)
  const step=data.steps.find(s=>s.id===id)
  step.after=step.after.filter(k=>k!==parent)
  if(update(data,points,id))say('已断开连线。可撤销。')
 }
 function connect(id,parent=from){
  if(!confirmDiscard())return
  if(!parent){say('先点上一步的输出端，再点这一步的输入端。');return}
  if(parent===id){say('不能连接到自己。');return}
  const data=structuredClone(flow)
  const target=data.steps.find(s=>s.id===id)
  if(target.after.includes(parent)){say('这两个步骤已经连上了。');return}
  target.after.push(parent)
  if(!update(data,points,id))say('这条连线会形成循环，或超出 Hub JSON 长度限制。')
 }
 function select(id){
  if(from){connect(id);return}
  if(!confirmDiscard())return
  selected=id
  draw()
  inspector()
  bar()
  cards.get(id).firstChild.focus({preventScroll:true})
  reveal()
 }
 function reveal(){
  if(!inspect.hidden&&inspect.getBoundingClientRect().bottom>Math.min(innerHeight,modal.open?modal.getBoundingClientRect().bottom:innerHeight))
   inspect.scrollIntoView({block:'nearest'})
 }
 function startWire(id){
  if(!confirmDiscard())return
  from=from===id?'':id
  selected=id
  draw()
  inspector()
  bar()
  cards.get(id).querySelector('.wf-out').focus({preventScroll:true})
 }
 function draw(){
  cards.clear()
  scene.classList.toggle('wf-vertical',vertical)
  scene.replaceChildren(wires)
  drawEdges(points)
  flow.steps.forEach((s,i)=>{
   const count=flow.steps.filter(t=>t.after.includes(s.id)).length
   const key=!s.after.length?'input':!count?'output':s.after.length>1?'merge':count>1?'branch':
    /检[查验]|核对|审|去重|验证|测试/.test(s.name)?'check':/改写|撰写|编辑|写入/.test(s.name)?'edit':/读取|提取|搜/.test(s.name)?'search':'step'
   const role=!s.after.length?'起点':!count?'终点':s.after.length>1?'汇合':count>1?'分支':'步骤'
   const card=box('wf-node'+(selected===s.id?' wf-selected':'')+(from===s.id?' wf-linking':''))
   card.dataset.id=s.id
   card.style.transform='translate('+points[i][0]+'px,'+points[i][1]+'px)'
   const main=button('',()=>select(s.id),'wf-face')
   main.title=s.name+' · '+s.detail
   main.setAttribute('aria-pressed',String(selected===s.id))
   main.append(icon(key),node('small',String(i+1).padStart(2,'0')+'  /  '+role),node('strong',s.name))
   main.onfocus=()=>{
    const bounds=card.getBoundingClientRect(),v=viewport.getBoundingClientRect()
    if(bounds.left<v.left||bounds.right>v.right||bounds.top<v.top||bounds.bottom>v.bottom)center(i)
   }
   main.onkeydown=e=>{
    if(!editing||!e.altKey||!directions[e.key])return
    e.preventDefault()
    if(!confirmDiscard())return
    const next=points.slice()
    next[i]=next[i].map((n,j)=>move(n+directions[e.key][j]*12))
    update(flow,next,s.id)
    cards.get(s.id).firstChild.focus({preventScroll:true})
   }
   card.append(main)
   for(const input of [true,false]){
    if(!editing&&!(input?s.after.length:count))continue
    const cls='wf-port '+(input?'wf-in':'wf-out')
    const port=editing?button('',()=>input?connect(s.id):startWire(s.id),cls):node('span','',cls)
    port.title=(input?'连到':'从这里连线')+' · '+s.name
    port.setAttribute('aria-label',port.title)
    card.append(port)
   }
   cards.set(s.id,card)
   scene.append(card)
  })
 }
 const directions={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
 const move=v=>Math.max(-20000,Math.min(20000,Math.round(v)))
 viewport.onwheel=e=>{
  if(!e.ctrlKey&&!modal.open)return
  e.preventDefault()
  const rect=viewport.getBoundingClientRect()
  zoom(z*Math.exp(-e.deltaY*.0015),e.clientX-rect.left,e.clientY-rect.top)
 }
 viewport.onpointerdown=e=>{
  if(drag||e.button!==0||e.target.closest('.wf-in,.wf-hit'))return
  const el=e.target.closest('.wf-node')
  const port=e.target.closest('.wf-out')
  if(editing&&port){
   const r=port.getBoundingClientRect(),v=viewport.getBoundingClientRect()
   const a=(r.left+r.width/2-v.left-x)/z,b=(r.top+r.height/2-v.top-y)/z
   drag={pointer:e.pointerId,wire:el.dataset.id,px:e.clientX,py:e.clientY,a,b}
   return
  }
  const index=editing&&el&&!from?flow.steps.findIndex(s=>s.id===el.dataset.id):-1
  drag={pointer:e.pointerId,index,el,px:e.clientX,py:e.clientY,x,y}
 }
 viewport.onpointermove=e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py
  if(!drag.active&&Math.hypot(dx,dy)<5)return
  if(!drag.active){
   if(drag.index>=0&&!confirmDiscard()){drag=null;return}
   viewport.setPointerCapture(e.pointerId)
   drag.active=true
  }
  if(drag.wire){
   const {a,b}=drag,v=viewport.getBoundingClientRect()
   const tx=(e.clientX-v.left-x)/z,ty=(e.clientY-v.top-y)/z
   const u=vertical?0:48,t=vertical?48:0
   if(!drag.preview){
    drag.preview=svg('path',{class:'wf-active','stroke-dasharray':'5 4','pointer-events':'none'})
    wires.append(drag.preview)
   }
   drag.preview.setAttribute('d','M'+a+' '+b+' C'+[a+u,b+t,tx-u,ty-t,tx,ty].join(' '))
  }else if(drag.index===-1){
   x=drag.x+dx;y=drag.y+dy;transform()
  }else{
   const i=drag.index
   const [a,b]=points[i],next=points.slice()
   next[i]=[move(a+dx/z),move(b+dy/z)]
   drag.el.style.transform='translate('+next[i][0]+'px,'+next[i][1]+'px)'
   drawEdges(next)
   drag.coords=next
  }
 }
 viewport.onpointerup=e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  if(drag.preview){
   drag.preview.remove()
   const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.wf-node')
   if(dest&&scene.contains(dest))connect(dest.dataset.id,drag.wire)
  }
  if(drag.coords)update(flow,drag.coords,drag.el.dataset.id)
  drag=null
 }
 viewport.onpointercancel=viewport.onlostpointercapture=()=>{
  drag?.preview?.remove()
  if(drag?.coords)draw()
  drag=null
 }
 shell.onkeydown=e=>{
  if(e.target.matches('input,textarea,select'))return
  if(e.key==='Escape'&&from){
   e.preventDefault()
   from=''
   draw()
   bar()
  }
  if(editing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
   e.preventDefault()
   if(e.shiftKey)history(redo,undo)
   else history(undo,redo)
  }
  if(!viewport.contains(e.target)&&e.target!==shell)return
  if(directions[e.key]&&!e.altKey){
   e.preventDefault()
   const [a,b]=directions[e.key]
   x+=a*30;y+=b*30;transform()
  }
  if(e.key==='+'||e.key==='=')zoom(z*1.2)
  if(e.key==='-')zoom(z/1.2)
  if(e.key==='0')fit()
 }

 function inspector(){
  dirty=false
  inspect.replaceChildren()
  const s=current()
  inspect.hidden=!s&&!(editing&&selected==='@')
  if(inspect.hidden)return
  if(!editing){
   inspect.append(node('strong',s.name),node('p',s.detail),node('div','异常处理 · '+s.failure,'flow-error'))
   return
  }
  const form=node('form','','wf-form')
  const fields=s?{name:'步骤名称',detail:'操作说明',failure:'异常处理'}:
   {title:'流程名称',version:'版本号',trigger:'触发条件',input:'输入',output:'输出',source:'来源',dependencies:'所需资源（每行一项）'}
  for(const [key,title] of Object.entries(fields)){
   const label=node('label',title)
   const input=node(['detail','failure','dependencies'].includes(key)?'textarea':'input')
   input.name=key
   input.required=key!=='dependencies'
   input.maxLength=5985
   input.value=key==='dependencies'?flow.dependencies.join('\n'):(s||flow)[key]
   if(key==='version'){
    input.pattern='[0-9]+[.][0-9]+[.][0-9]+'
    input.title='例如 1.0.0'
   }
   label.append(input)
   form.append(label)
  }
  if(s){
   const list=node('fieldset')
   list.append(node('legend','前置步骤'))
   const blocked=new Set([s.id])
   for(const step of flow.steps){
    if(step.after.some(k=>blocked.has(k)))blocked.add(step.id)
    if(blocked.has(step.id))continue
    const l=node('label'),check=node('input')
    check.type='checkbox'
    check.name='after'
    check.value=step.id
    check.checked=s.after.includes(step.id)
    l.append(check,node('span',step.name))
    list.append(l)
   }
   if(list.childElementCount===1)list.append(node('span','没有可选的前置步骤'))
   form.append(list)
  }
  const controls=box('wf-bar')
  const submit=button('应用修改',null,'wf-primary')
  submit.type='submit'
  controls.append(submit,button('取消',()=>{selected='';render()}))
  if(s){
   const remove=button('删除步骤',()=>{
    if(!confirm('删除「'+s.name+'」和它的全部连线？'))return
    const data=structuredClone(flow)
    data.steps=data.steps.filter(t=>t.id!==s.id)
    for(const t of data.steps)t.after=t.after.filter(id=>id!==s.id)
    update(data,points.filter((p,i)=>flow.steps[i].id!==s.id),'')
   },'wf-remove')
   remove.disabled=flow.steps.length===1
   controls.append(remove)
  }
  const feedback=node('span','','wf-feedback')
  feedback.setAttribute('role','status')
  controls.append(feedback)
  form.append(controls)
  form.oninput=()=>{dirty=true;feedback.textContent='还未应用'}
  form.onsubmit=e=>{
   e.preventDefault()
   const values=new FormData(form)
   const data=structuredClone(flow)
   const dest=s?data.steps.find(t=>t.id===s.id):data
   for(const key of Object.keys(fields))dest[key]=values.get(key).trim()
   if(s){
    const ids=values.getAll('after')
    dest.after=s.after.filter(id=>ids.includes(id)).concat(ids.filter(id=>!s.after.includes(id)))
   }else dest.dependencies=dest.dependencies.split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
   if(update(data,points)){
    say('已应用修改。要保留改动，请保存草稿或导出文件。')
   }else feedback.textContent=notice.textContent
  }
  inspect.append(form)
 }
 function add(){
  if(!confirmDiscard())return
  let i=flow.steps.length+1
  while(flow.steps.some(s=>s.id==='step'+i))i++
  const id='step'+i
  const parent=current()||flow.steps.at(-1)
  const data=structuredClone(flow)
  data.steps.push({id,name:'新步骤',detail:'填写操作说明',failure:'填写处理办法',after:[parent.id]})
  const [a,b]=points[flow.steps.indexOf(parent)]
  let cx=a+(vertical?0:242),cy=b+(vertical?124:0)
  while(points.some(([px,py])=>Math.abs(cx-px)<width+16&&Math.abs(cy-py)<height+16)){
   if(vertical)cx+=190
   else cy+=124
  }
  if(update(data,cx>20000||cy>20000?null:[...points,[cx,cy]],id)){
   center(flow.steps.length-1)
   inspect.querySelector('input').select()
   reveal()
  }
 }
 function load(text,local){
  const state=readWorkflowFile(text)
  if(!state){say('请检查文件格式。只支持 Hub JSON、草稿和部分 n8n 流程，详见编辑与导入说明。');return}
  if(state.n8n&&!confirm('只提取节点类型和连线，不保留原名称、参数或凭据，也不会运行流程。继续导入吗？'))return
  if(!confirmDiscard()||changed&&pack()!==saved&&!confirm('当前改动还没保存。要替换当前流程吗？'))return
  if(!update(state.flow,state.points,'',state.vertical??(viewport.clientWidth<640)))return
  if(local)saved=pack()
  bar()
  fit()
  say(local?'已恢复本机草稿。':'已导入参考方案。请核对步骤和连线。')
 }
 const file=node('input')
 file.type='file'
 file.accept='.json,application/json'
 file.hidden=true
 file.onchange=async()=>{
  const selectedFile=file.files[0]
  file.value=''
  if(!selectedFile)return
  if(selectedFile.size>1048576){say('请选择不超过 1 MB 的 JSON 文件。');return}
  try{
   const text=await selectedFile.text()
   if(editing)load(text,false)
  }catch{say('无法读取文件，请检查文件内容。')}
 }
 function saveDraft(){
  if(dirty){say('请先应用表单里的修改。');return}
  try{
   const existing=localStorage.getItem(storage)
   if(existing&&existing!==saved&&existing!==pack()&&!confirm('本机已有一份草稿。要覆盖它吗？'))return
   localStorage.setItem(storage,pack())
   saved=pack()
   bar()
   shell.focus({preventScroll:true})
   say('草稿和布局已保存在当前浏览器。')
  }catch{say('浏览器无法保存草稿，请导出草稿文件。')}
 }
 function restoreDraft(){
  let text
  try{text=localStorage.getItem(storage)}catch{say('浏览器无法读取草稿。');return}
  if(text)load(text,true)
  else say('当前浏览器里还没有这份流程的草稿。')
 }
 function exportDraft(){
  if(dirty){say('请先应用表单里的修改。');return}
  const link=node('a')
  link.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}))
  link.download=flow.id+'.draft.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 function reset(){
  if(!confirm('还原为原版流程和布局？已保存的本机草稿会保留。'))return
  undo.push(snapshot())
  if(undo.length>60)undo.shift()
  redo.length=0
  const narrow=viewport.clientWidth<640
  restore({flow:original,points:flowLayout(original,narrow),vertical:narrow,changed:false,manual:false,eligible:true,selected:''})
  fit()
 }

 const transfer=node('dialog','','wf-transfer')
 transfer.setAttribute('aria-label','交给 n8n')
 shell.append(transfer)
 transfer.onkeydown=e=>e.stopPropagation()
 function transferPanel(){
  const heading=box('wf-transfer-heading'),message=box('wf-feedback')
  heading.append(node('strong','交给 n8n'),tool('close','关闭交接面板',()=>transfer.close()))
  message.setAttribute('role','status')
  transfer.replaceChildren(heading)
  const intro=node('p',original.title+' · v'+original.version,'wf-source')
  const fallback=node('textarea','','wf-copytext')
  fallback.hidden=true
  fallback.readOnly=true
  fallback.setAttribute('aria-label','手动复制内容')
  async function copyText(text,feedback){
   fallback.hidden=true
   try{
    await navigator.clipboard.writeText(text)
    message.textContent=feedback
   }catch{
    message.textContent='请手动复制下方选中的内容。'
    fallback.value=text
    fallback.hidden=false
    fallback.select()
    fallback.scrollIntoView({block:'nearest'})
   }
  }
  const panel=box('wf-transfer-part')
  if(!eligible||dirty){
   panel.append(node('strong','当前是草稿'),node('p','草稿和导入的文件只供参考。要交接原版，请先保存需要的修改，再还原原版。'))
  }else{
   const code=node('input','','wf-code')
   code.readOnly=true
   code.setAttribute('aria-label','原版交接码')
   code.onclick=()=>code.select()
   const copy=button('复制交接码',()=>copyText(code.value,'已复制交接码，请粘贴到 Manager。'),'wf-primary')
   copy.disabled=true
   const line=box('wf-transfer-line')
   line.append(code,copy)
   panel.append(intro,node('strong','在 Manager 中核对流程'),line,
    node('p','在 Manager 的「知识库 → n8n 工作流」粘贴交接码，选择本机已授权的流程，核对版本后再确认运行。交接码只用于核对原版，不能授权运行。'))
   workflowHandoff(original).then(value=>{
    code.value=value
    copy.disabled=false
   }).catch(()=>{
    line.replaceChildren(node('p','当前浏览器无法计算交接码。请用支持 SHA-256 的浏览器打开 HTTPS 页面或本机预览。'))
   })
  }
  transfer.append(panel)
  const local=box('wf-transfer-part')
  const open=node('a','打开本机 n8n ↗','wf-open')
  open.href='http://localhost:5678/'
  open.target='_blank'
  open.rel='noopener noreferrer'
  open.referrerPolicy='no-referrer'
  const row=box('wf-transfer-line')
  row.append(open)
  if(eligible&&!dirty&&original.id==='wf-rss-editorial'){
   const raw=JSON.stringify(rssReviewExample(),null,2)
   const download=button('下载示例',()=>{
    const link=node('a')
    link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
    link.download='rss-review.n8n.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   })
   local.append(node('strong','在 n8n 中试用固定示例'),
    node('p','示例用 6 个节点、7 条连线处理 3 条内置样本，去重后剩 2 条。它不联网、不读取 RSS，也不执行正文里的 4 个步骤。'),
    node('p','复制后粘贴到 n8n 空白画布，或下载后从工作流菜单导入 JSON 文件。检查节点后手动执行。'),
    node('p','为方便核对结果，这份演示文件开启了手动执行和成功执行记录。只复制节点时，请在 n8n 中核对保存设置。','wf-hint'))
   row.prepend(button('复制示例',()=>copyText(raw,'已复制示例。请在空白 n8n 画布上粘贴。')),download)
  }
  local.append(row,node('p','请先启动本机 n8n。链接会在新标签页打开默认地址 localhost:5678，不传送画布内容。','wf-hint'))
  transfer.append(local,message,fallback)
  transfer.showModal()
 }

 function bar(){
  shell.classList.toggle('wf-editing',editing)
  top.replaceChildren()
  const total=flow.steps.reduce((n,s)=>n+s.after.length,0)
  status.textContent=changed?pack()===saved?'草稿已保存':'草稿未保存':
   {reference:'参考方案',checked:'已检查结构',verified:'已验证运行'}[flow.status]
  info.replaceChildren(status,node('span',flow.steps.length+' 步 · '+total+' 条连线'))
  const edit=button(editing?'结束编辑':'编辑流程',()=>{
   if(!confirmDiscard())return
   editing=!editing
   from=''
   if(!current())selected=''
   render()
   if(editing){
    if(current())reveal()
    else if(viewport.getBoundingClientRect().bottom>innerHeight)shell.scrollIntoView({block:'start'})
   }
  },'wf-edit wf-primary')
  edit.prepend(icon(editing?'check':'edit'))
  const handoff=button('交给 n8n',transferPanel,'wf-handoff')
  top.append(info,handoff,edit,tool(modal.open?'close':'expand',modal.open?'退出大图':'放大工作区',fullscreen))
  tools.replaceChildren()
  if(editing){
   const back=tool('undo','撤销',()=>history(undo,redo))
   const again=tool('redo','重做',()=>history(redo,undo))
   const addStep=button('添加步骤',add)
   addStep.prepend(icon('plus'))
   addStep.disabled=flow.steps.length>=32
   back.disabled=!undo.length
   again.disabled=!redo.length
   tools.append(addStep,button('流程设置',()=>{if(confirmDiscard()){selected='@';from='';render();reveal()}}),
    back,again,button('自动布局',()=>{
     if(confirmDiscard()&&update(flow,null,selected,viewport.clientWidth<640))fit()
    }),button('保存草稿',saveDraft),button('恢复草稿',restoreDraft),button('导入 JSON',()=>file.click()),
    file,button('导出草稿',exportDraft),button('还原原版',reset))
  }
  say(from?'点目标步骤完成连线，按 Esc 取消。':editing?'拖动步骤可调整位置。从输出端拖到下一步即可连线，点线可断开。':'点步骤看说明，拖动画布平移。')
 }
 function render(){
  const active=shell.contains(document.activeElement)||drag?.active
  bar()
  draw()
  inspector()
  const reader=workflowReader(flow,node,()=>dirty)
  const hint=node('details')
  hint.append(node('summary','编辑与导入说明'),
   node('p','选中步骤后，用 Alt + 方向键移动，用 Ctrl + Z 或 ⌘ + Z 撤销。每份流程只保留一份本机草稿。要换浏览器或端口，请先导出草稿，保留节点位置。'),
   node('p','可导入 Hub JSON、草稿和部分 n8n 文件，限 1 MB、32 步。n8n 流程须由一个手动触发器启动，其余节点只支持设置字段、合并和去重。导入时只保留节点类型和连线，舍弃原名称、参数和凭据。'))
  read.replaceChildren(hint,...reader.childNodes)
  if(changed)read.prepend(node('strong',flow.title))
  if(active&&!shell.contains(document.activeElement))shell.focus({preventScroll:true})
 }
 points=flowLayout(flow,vertical)
 render()
 return root
}
// END HUB WORKFLOW PANEL

export {parseWorkflow,workflowPanel,flowLayout,readWorkflowFile,orderWorkflow,workflowText,rssReviewExample,workflowHandoff}
