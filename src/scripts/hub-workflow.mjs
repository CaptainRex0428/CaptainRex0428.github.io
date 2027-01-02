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
  if(!exact(flow,['schema','id',...fields,'dependencies','steps'])||![1,2].includes(flow.schema)||
    !id(flow.id)||!fields.every(k=>plain(flow[k]))||!/^\d+\.\d+\.\d+$/.test(flow.version)||
    !['reference','checked','verified'].includes(flow.status)||!unique(flow.dependencies)||
    !Array.isArray(flow.steps)||!flow.steps.length||flow.steps.length>32)return null
  // Escapes are outside the portable body grammar. Count keys before JSON.parse hides duplicates.
  if((text.match(/"[^"]*"\s*:?/g)||[]).filter(s=>s.endsWith(':')).length!==11+(flow.schema===2?8:5)*flow.steps.length)return null
  const seen=new Set(),decisions=new Set()
  const kinds=['agent','skill','solution','tool','mcp','knowledge']
  const keys=['id','name','detail','after','failure']
  if(flow.schema===2)keys.push('kind','ref','when')
  for(const step of flow.steps){
    if(!exact(step,keys)||!id(step.id)||seen.has(step.id)||
      ![step.name,step.detail,step.failure].every(plain)||!unique(step.after)||!step.after.every(k=>seen.has(k)))return null
    if(flow.schema===2){
      if(![...kinds,'step','decision','parallel','review','approval','output'].includes(step.kind)||
         step.ref!==''&&(!kinds.includes(step.kind)||!plain(step.ref)||!/^[A-Za-z][A-Za-z0-9._:-]{0,127}$/.test(step.ref)))return null
      if(step.when!==''){
        if(!plain(step.when)||!/^([A-Za-z][A-Za-z0-9_-]{0,63}):(yes|no)$/.test(step.when))return null
        const source=step.when.split(':')[0]
        if(!step.after.includes(source)||!decisions.has(source))return null
      }
      if(step.kind==='decision')decisions.add(step.id)
    }
    seen.add(step.id)
  }
  return flow
}
// END HUB WORKFLOW CONTRACT

// BEGIN HUB WORKFLOW PANEL
// BEGIN HUB WORKFLOW TEMPLATES
const workflowTemplates=[{"pluginId":"turing-mcp","pluginVersion":"0.11.1","skillId":"turing-mcp","direction":"通用","keywords":["RSS","订阅","分支","复核","示例"],"sha256":"c86e6295e6b392621c2cd1a6ad48b2b334f7b894bb59fe302e2ff9160c366f67","flow":{"schema":2,"id":"wf-review-inbox","title":"整理订阅条目并复核","version":"1.0.0","status":"checked","trigger":"收到一批待整理的订阅条目","input":"只在本机提供标题和链接","output":"按站点分组的待审摘要或缺项说明","source":"Turing MCP 本机示例","dependencies":["整理分支需要已授权的 turing-automation"],"steps":[{"id":"check","name":"条目是否齐全","detail":"逐条检查标题和链接。","after":[],"failure":"无法判断时暂停。","kind":"decision","ref":"","when":""},{"id":"group","name":"合并重复条目","detail":"去掉跟踪参数，按站点分组，保留内容有变化的版本。","after":["check"],"failure":"检查缺项和无效链接。","kind":"solution","ref":"wf-rss-review","when":"check:yes"},{"id":"missing","name":"列出缺项","detail":"记录需要补齐的字段，保留原始条目。","after":["check"],"failure":"没有原始条目时请提供方补充。","kind":"step","ref":"","when":"check:no"},{"id":"review","name":"复核结果","detail":"核对重复数和分组，或确认缺项说明。","after":["group","missing"],"failure":"复核未通过时停止交付。","kind":"review","ref":"","when":""},{"id":"result","name":"交付本机结果","detail":"返回复核后的摘要或缺项说明，不对外发送。","after":["review"],"failure":"缺少结果时返回复核步骤。","kind":"output","ref":"","when":""}]}},{"pluginId":"turing-design","pluginVersion":"0.5.1","skillId":"turing-image","direction":"设计","keywords":["ComfyUI","批量出图","出图","图片","生成","图像","image","batch","seed"],"sha256":"515d715f5c5ad4baa5b1476769b7fc681bad9f095a89565d0238a9ba52f1867b","flow":{"schema":1,"id":"wf-comfyui-batch","title":"ComfyUI 批量出图前的对照检查","version":"1.0.0","status":"checked","trigger":"同一批商品图需要复用一套流程","input":"获准使用的样图、尺寸表、模型清单、节点版本和种子","output":"样图对照表、可复用参数和待修清单","source":"RestArtToolSet turing-image","dependencies":["已授权的 ComfyUI 环境","可核对来源的模型和输入图"],"steps":[{"id":"step1","name":"核对节点","detail":"从输出节点反查采样器、模型和输入图。按尺寸分组，每组选一张有细纹的样图。","after":[],"failure":"节点缺失或模型来源不明，暂停该组并记录缺项。"},{"id":"step2","name":"锁定对照","detail":"每组固定种子、采样步数和画幅，保留原流程作基准。只有明确获准出图后才跑样图。","after":["step1"],"failure":"同一输入无法复现时先比对模型散列和节点版本。"},{"id":"step3","name":"比较样图","detail":"每轮只改一项参数。把原图和样图等比例并排，核对轮廓、纹理和边缘。","after":["step2"],"failure":"边缘若被截断，改用同一画幅的留白方案再比较。"},{"id":"step4","name":"划定批次","detail":"给通过检查的尺寸组记下种子和参数，把其他组单列。批量运行需另行授权。","after":["step3"],"failure":"样图未通过的组不进入批量任务。"}]}},{"pluginId":"turing-three-d","pluginVersion":"0.6.1","skillId":"three-d-export-check","direction":"三维","keywords":["GLB","glTF","Blender","3D","模型","导出","材质","export","roundtrip"],"sha256":"dd4835a6016eefa693b1a11a51d17352fcc69de1b45f919e145efad3d319d96f","flow":{"schema":1,"id":"wf-glb-roundtrip","title":"GLB 导出后复查比例和材质","version":"1.0.0","status":"checked","trigger":"模型要交给其他软件查看或使用","input":"源场景、获准导出的对象、单位、目标查看器和交付要求","output":"重新导入后的对照表及通过或返修结论","source":"RestArtToolSet three-d-export-check","dependencies":["Blender","目标查看器"],"steps":[{"id":"step1","name":"记录基准","detail":"记下对象清单、包围盒尺寸、朝向、材质槽和关键帧。用一个已知尺寸的物体作参照。","after":[],"failure":"单位不明时先确定目标单位，暂不改源模型。"},{"id":"step2","name":"隔离导出","detail":"获准后只导出名单中的对象到新文件，在空场景中重新导入。","after":["step1"],"failure":"发现额外相机、灯光或测试物体，检查选择范围后重导。"},{"id":"step3","name":"分开定位差异","detail":"先对齐坐标和尺寸，再逐个核对贴图、透明度和动作首尾帧。","after":["step2"],"failure":"尺寸不符先核对单位和变换。仅材质异常时核对贴图路径和色彩空间。"},{"id":"step4","name":"核对目标端","detail":"在目标查看器复查相同视角，记录版本与截图对应的对象。","after":["step3"],"failure":"只在目标端出错时标记兼容性问题，保留复现样本。"}]}},{"pluginId":"turing-gamer","pluginVersion":"0.3.1","skillId":"turing-game-dev","direction":"游戏","keywords":["游戏","试玩","玩法","回归","存档","game","gameplay","demo","restart"],"sha256":"139aef528ebe27efe7feee38adbcf0c0afb4ed662a4ccd560e3f5e44e91e2b7c","flow":{"schema":1,"id":"wf-game-loop","title":"验证试玩版的胜负和重开流程","version":"1.0.0","status":"checked","trigger":"新增关卡或修改胜负条件后","input":"可试玩版本、操作说明、胜负条件和预期保存规则","output":"按输入顺序记录的复现步骤与回归结果","source":"RestArtToolSet turing-game-dev","dependencies":["隔离测试存档","可控的测试场景"],"steps":[{"id":"step1","name":"准备起点","detail":"在独立测试存档中记录初始位置、生命值、分数和随机种子。","after":[],"failure":"无法隔离存档时只写测试计划，避免影响玩家进度。"},{"id":"step2","name":"验证胜负分支","detail":"从同一起点分别走通获胜和失败路线。让两个判定在同一帧发生，核对优先顺序。","after":["step1"],"failure":"若重复结算，记录该帧输入和事件触发次数。"},{"id":"step3","name":"核对重开","detail":"从两种结局各重开一次，分别检查该清空的临时状态和该保留的解锁进度。","after":["step2"],"failure":"状态残留时对照初始记录，缩小到首次异常的步骤。"},{"id":"step4","name":"回归最短路径","detail":"用最少操作复现原问题，在修复版重走相同路径，再走另一条结局路线。","after":["step3"],"failure":"复现不稳定时保留种子和时间步长，标为待复核。"}]}},{"pluginId":"turing-development","pluginVersion":"0.7.0","skillId":"turing-automation","direction":"开发","keywords":["RSS","订阅","订阅源","摘要","去重","整理","feed","newsletter","review","deduplicate"],"sha256":"69d757af999cb5050673b1b2699496af939a96ca33e7e4b9a2ffcef14eccab69","flow":{"schema":1,"id":"wf-rss-review","title":"整理 RSS 条目并按来源去重","version":"1.0.0","status":"verified","trigger":"用户明确要求整理已提供的订阅条目","input":"1 至 100 条记录，标题 title 和网址 url 必填，摘要 summary 和日期 published 可选","output":"各主机名下的待审记录、重复数量、保留数量和本次结果标识","source":"RestArtToolSet 本机处理器，参考 Zie619 n8n-workflows 1122，94007c1 与 c4885ee","dependencies":["Turing MCP 的本机 RSS 处理器"],"steps":[{"id":"step1","name":"核对输入","detail":"检查标题、网址和可选字段。只接受 HTTP 或 HTTPS 链接，不访问链接。","after":[],"failure":"遇到账密、敏感查询参数或字段格式错误时退回整批。"},{"id":"step2","name":"统一网址","detail":"删除页内锚点、utm 系列跟踪参数、fbclid 和 gclid，按参数名排序。","after":["step1"],"failure":"不能解析的网址不参与去重，修正后重新提交整批。"},{"id":"step3","name":"识别不同修订","detail":"分别计算网址标识和内容版本。网址与标题、摘要、日期都相同才合并，同一网址的内容有变化就保留两个版本。","after":["step2"],"failure":"相同标题指向不同网址时分别保留，交给人工判断。"},{"id":"step4","name":"分组待审","detail":"按主机名分组，每条取摘要前 200 个字符，缺少摘要时取标题。返回计数和结果标识，不写库、不发布。","after":["step3"],"failure":"如需跨批去重，另行核对历史记录。本次只比较当前批次。"}]}},{"pluginId":"turing-media","pluginVersion":"0.5.1","skillId":"turing-media","direction":"媒体","keywords":["内容","选题","口播","引用","来源","事实核查","media","fact","check","evidence"],"sha256":"aad32e405bd313b7a3cdaa1a8767d968db5ba9e1d8470d29b99edffe1e951090","flow":{"schema":1,"id":"wf-media-evidence","title":"发布前核对稿件中的事实和引文","version":"1.0.0","status":"checked","trigger":"稿件将交给审核人","input":"待审稿、可访问的原始出处和预期受众","output":"逐条主张的出处、适用范围和修改意见","source":"RestArtToolSet turing-media","dependencies":["原始资料","稿件版本号"],"steps":[{"id":"step1","name":"拆出主张","detail":"按句标出数字、时间、因果判断和直接引语，每行只写一条可核实的说法。","after":[],"failure":"同一句混合观点和事实时拆开处理。"},{"id":"step2","name":"追到原文","detail":"给每条主张记下作者、日期、页码或时间码，核对前后文和统计口径。","after":["step1"],"failure":"只有转述时标记待查，不把多次转载当作独立证据。"},{"id":"step3","name":"判断能否保留","detail":"有直接证据就保留限定条件。证据相互冲突时，列出样本与时间范围的差别。","after":["step2"],"failure":"无法核实的关键结论先撤下，不用模糊措辞掩盖缺口。"},{"id":"step4","name":"复读最终稿","detail":"对照修改前后的数字、引语和主体，标明仍待审核的段落。","after":["step3"],"failure":"修改引入新事实时回到出处核查，不自动发布。"}]}},{"pluginId":"turing-education","pluginVersion":"0.5.1","skillId":"turing-research","direction":"教育","keywords":["论文","研究","文献","筛选","综述","research","paper","literature","review"],"sha256":"83e9c6e5e20cf6e1c6e3201ceeab12111119916b367d058a130417a90ac92b6b","flow":{"schema":1,"id":"wf-research-screen","title":"按研究问题筛选文献并保留反例","version":"1.0.0","status":"checked","trigger":"需要回答一个可检验的研究问题","input":"研究问题、检索结果、纳入条件和排除条件","output":"带排除理由的文献表、证据摘要与尚未回答的问题","source":"RestArtToolSet turing-research","dependencies":["题录及可合法阅读的全文"],"steps":[{"id":"step1","name":"固定条件","detail":"先写清研究对象、对照、结局指标、年份和语言范围。用一篇已知相关文献检查检索词。","after":[],"failure":"已知样本未命中时修订搜索词，保留两次检索的差别。"},{"id":"step2","name":"合并重复记录","detail":"优先按 DOI 合并，再核对标题、作者和年份。把预印本与正式发表版本关联。","after":["step1"],"failure":"同题但样本不同的研究分开保留。"},{"id":"step3","name":"分轮筛选","detail":"先读题名和摘要，再按全文复核。记录排除理由并另列与预期相反的研究。","after":["step2"],"failure":"全文不可得时标记待获取，不把摘要推断当作全文结论。"},{"id":"step4","name":"整理证据","detail":"并排记录方法、样本、指标、结果及局限，指出现有资料不能回答的部分。","after":["step3"],"failure":"指标不可比时分别陈述，不合并为单一数字。"}]}},{"pluginId":"turing-operations","pluginVersion":"0.5.1","skillId":"turing-operations","direction":"运营","keywords":["运营","漏斗","转化","异常","转化率","funnel","conversion","operations"],"sha256":"2b66438a662b048b6266bb0c5e4da251caf6cfff601b1b39b7660b592ee954de","flow":{"schema":1,"id":"wf-operations-drop","title":"定位转化率变化发生在哪一步","version":"1.0.0","status":"checked","trigger":"两个可比周期的转化率出现差异","input":"各阶段人数、统计周期、去重规则和渠道分组","output":"变化最大的环节、可能解释及下一次验证方法","source":"RestArtToolSet turing-operations","dependencies":["只读汇总表","指标口径说明"],"steps":[{"id":"step1","name":"统一口径","detail":"核对两个周期的时区、去重键、归因窗口和事件版本。把人数和次数分开。","after":[],"failure":"发现埋点改名或漏报，先核对数据，暂停业务判断。"},{"id":"step2","name":"逐步比较","detail":"用下一步人数除以上一步人数，列出各步人数和两期转化率的百分点差。","after":["step1"],"failure":"分母为零时标记无法计算。人数反常增加时核对跨期进入的人群。"},{"id":"step3","name":"按渠道复查","detail":"对变化最大的一步按渠道拆分，再固定各渠道的占比，重算两期结果。","after":["step2"],"failure":"若重算后差异消失，先检查渠道组合变化，暂不归因于页面。"},{"id":"step4","name":"设计复核","detail":"选一个可改变的因素，写明预期、观察周期和停止条件，等待审核。","after":["step3"],"failure":"同期还有其他改动时只报告相关性，不直接调整投放。"}]}},{"pluginId":"turing-sales","pluginVersion":"0.2.1","skillId":"turing-sales","direction":"销售","keywords":["销售","咨询","客户","跟进","需求","sales","lead","followup"],"sha256":"a7f3cfc4451aab95a89e06b333055c6e5f1b5fc6dba2f65240b1e15928fa8bb1","flow":{"schema":1,"id":"wf-sales-followup","title":"把咨询记录整理成下一次跟进计划","version":"1.0.0","status":"checked","trigger":"咨询结束，需要安排下一步","input":"经授权的咨询摘要、已确认的需求和联系许可","output":"待核实问题、下一次联系条件和不再联系标记","source":"RestArtToolSet turing-sales","dependencies":["当前产品资料","有效的联系许可记录"],"steps":[{"id":"step1","name":"提取需求","detail":"把客户明确说出的目标、时间和限制单独列出，与销售人员的推测分开。","after":[],"failure":"没有原话依据时改写成待确认的问题。"},{"id":"step2","name":"核实适配性","detail":"逐条对照当前产品条件，区分能满足、需要核实和无法满足的需求。","after":["step1"],"failure":"价格或交付周期未确认时不作承诺。"},{"id":"step3","name":"判断是否可联系","detail":"核对同意联系的渠道和时间。客户已拒绝时结束跟进，未明确时先核实许可。","after":["step2"],"failure":"许可缺失或互相矛盾时不发送消息。"},{"id":"step4","name":"交给负责人","detail":"为允许跟进的记录准备一个具体问题和下一步动作，保留停止联系的条件。","after":["step3"],"failure":"未获发送授权时只保留草稿，不联系客户。"}]}},{"pluginId":"turing-career","pluginVersion":"0.2.1","skillId":"turing-career","direction":"职业发展","keywords":["简历","求职","岗位","招聘","作品集","resume","job","career","portfolio"],"sha256":"cfbdcc331d465db9cb78451bc183378c920451de62bf90dc5b63770be78ea329","flow":{"schema":1,"id":"wf-career-evidence","title":"按岗位要求挑选简历项目证据","version":"1.0.0","status":"checked","trigger":"准备针对一个具体岗位调整简历","input":"岗位说明、本人项目经历及可公开成果","output":"岗位要求与项目经历的对照表、待补项和简历草稿","source":"RestArtToolSet turing-career","dependencies":["可公开的作品说明","本人职责记录"],"steps":[{"id":"step1","name":"拆分岗位条件","detail":"把岗位要求分成必备和加分两组，逐项标出招聘方希望看到的交付物。","after":[],"failure":"条件含糊时保留原文，避免擅自增加门槛。"},{"id":"step2","name":"选择证据","detail":"每项要求优先匹配本人负责且能展示结果的项目，写明任务、动作与结果。","after":["step1"],"failure":"只有团队成果时，单列本人实际负责的部分。"},{"id":"step3","name":"复查可公开范围","detail":"核对作品许可和可披露的数据范围。隐藏内部编号，保留方法和可核验的贡献。","after":["step2"],"failure":"不能公开的成果从对外版本移除，不补造数字。"},{"id":"step4","name":"模拟面试追问","detail":"为最重要的两条经历各准备一个取舍问题，并用原始记录核对回答。","after":["step3"],"failure":"答不清的结论退回待补项，不自动投递。"}]}}]
// END HUB WORKFLOW TEMPLATES
function workflowReader(flow,node,pending=()=>false){
 const root=node('section','','hub-flow')
 root.setAttribute('aria-label',flow.title)
 const states={reference:'参考方案',checked:'已检查结构',verified:'已验证运行'}
 const meta=node('div','','flow-meta')
 meta.append(node('b',flow.status==='verified'&&workflowTemplates.some(t=>t.flow===flow)?'随包验证，未在本机运行':states[flow.status]),node('span','v'+flow.version),node('span',flow.steps.length+' 步'))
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
  const parents=step.after.map(k=>positions.get(k).label+(step.when?.startsWith(k+':')?(step.when.endsWith(':yes')?'（是）':'（否）'):''))
  if(step.kind)card.append(node('div',workflowKinds[step.kind]+(step.ref?' · '+step.ref:''),'flow-error'))
  card.append(node('small',parents.length?'前置步骤 · '+parents.join('、'):'起点'),
    node('strong',label),node('p',step.detail),node('div','异常处理 · '+step.failure,'flow-error'))
  ;(levels[depth]??=[]).push(card)
 })
 for(const [i,cards] of levels.entries()){
  const row=node('div','','flow-row')
  row.append(...cards)
  root.append(node('div',(i?'↓　':'')+'第 '+(i+1)+' 层'+(flow.schema===1&&cards.length>1?'　可并行':''),'flow-level'),row)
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
  if(obj?.format==='hub-layout-1'||obj?.format==='hub-layout-2'){
   const flow=parseWorkflow(obj.body),points=obj.points
   if(!flow||typeof obj.vertical!=='boolean'||!Array.isArray(points)||points.length!==flow.steps.length||
      !points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=20000)))return null
   if(obj.format==='hub-layout-2'&&!workflowLabels(obj.category,obj.tags))return null
   return {flow:{...flow,status:'reference'},points,vertical:obj.vertical,
    ...(obj.format==='hub-layout-2'?{category:obj.category,tags:obj.tags}:{})}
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
  flow.source,flow.dependencies,flow.steps.map(s=>[s.id,s.name,s.detail,s.after,s.failure,...(flow.schema===2?[s.kind,s.ref,s.when]:[])])]
 const bytes=new TextEncoder().encode(JSON.stringify(data))
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes)
 return (flow.schema===2?'restart-workflow:v2:':'hub-n8n:v1:')+flow.id+':'+flow.version+':'+Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
}

const workflowKinds={
 step:'普通步骤',agent:'智能体',skill:'技能',solution:'方案',tool:'工具',mcp:'MCP',knowledge:'知识条目',
 decision:'条件判断',parallel:'并行',review:'复核',approval:'审批',output:'输出'
}
function workflowLabels(category,tags){
 const label=v=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=32&&!/[\x00-\x1f<>\u202a-\u202e\u2066-\u2069]/.test(v)
 return label(category)&&Array.isArray(tags)&&tags.length<=12&&tags.every(label)&&new Set(tags).size===tags.length
}
function workflowV2(flow){
 if(flow.schema===2)return flow
 return {...flow,schema:2,steps:flow.steps.map(s=>({...s,kind:'step',ref:'',when:''}))}
}
function workflowTemplate(blank=false){
 const step=(id,kind,name,detail,after=[],when='')=>({id,name,detail,after,failure:'暂停预演，核对本步内容。',kind,ref:'',when})
 return {schema:2,id:blank?'new-workflow':'editorial-check',version:'1.0.0',status:'reference',
  title:blank?'未命名流程':'稿件送审前检查',trigger:'手动开始',source:'RestArt Workflow',dependencies:[],
  input:blank?'待填写':'一份待审稿件',output:blank?'待填写':'待交接的稿件清单',
  steps:blank?[step('start','step','开始','填写这一步要做的事。')]:[
   step('check','decision','需要授权吗？','判断稿件中的素材是否需要额外授权。'),
   step('approve','approval','确认使用授权','请核对素材的授权范围。这里只模拟放行或拒绝。',['check'],'check:yes'),
   step('fill','step','注明素材来源','记录素材来源及使用依据。',['check'],'check:no'),
   step('fork','parallel','并行核对','收到上一环节的结果后，同时检查事实和配图。',['approve','fill']),
   step('facts','review','核对事实','对照原始资料，核对数字和引文。',['fork']),
   step('images','review','检查配图','核对图片与文字是否对应。',['fork']),
   step('result','output','送审清单','两项检查完成后，列出稿件、配图和来源。预演不会发送稿件。',['facts','images'])
  ]}
}
// A preview records manual choices only. No connector or capability is executed.
function previewWorkflow(flow,answers=[]){
 const states=new Map(),choices=new Map()
 let current=null,stopped=false,count=0,skipped=0
 for(const step of flow.steps){
  let status='pending'
  if(!current&&!stopped){
   const [source,branch]=(step.when||'').split(':')
   if(source&&choices.get(source)!==branch||step.after.length&&step.after.every(k=>states.get(k)==='skipped')){
    status='skipped'
    skipped++
   }else{
    const decision=step.kind==='decision',gate=step.kind==='approval'||step.kind==='review',answer=answers[count]
    if(gate&&answer==='reject'){
     stopped=true
     status='rejected'
    }else if((decision?['yes','no']:gate?['approve']:['next']).includes(answer)){
     if(decision)choices.set(step.id,answer)
     status='done'
     count++
    }else{
     current=step
     status=decision?'choice':gate?'waiting':'current'
    }
   }
  }
  states.set(step.id,status)
 }
 return {states,current,stopped,count,skipped,complete:!current&&!stopped}
}
function pastedWorkflow(text){
 const flow=parseWorkflow(text)
 if(!flow)return null
 const item=workflowTemplates.find(t=>JSON.stringify(t.flow)===JSON.stringify(flow))
 return item?{source:item.flow,item}:{source:{...flow,status:'reference'}}
}
function workflowStudio(node,scope='studio',mode='demo',host){
 const id=mode.startsWith('templates/')?mode.slice(10):''
 const template=workflowTemplates.find(row=>row.flow.id===id)
 if(mode==='templates'||id)return workflowPanel((template||workflowTemplates[0]).flow,node,scope,host,template?'template':'templates')
 return workflowPanel(workflowTemplate(),node,scope,host,mode)
}

function workflowArchive(text){
 try{
  if(typeof text!=='string'||text.length>1600000)return null
  const data=JSON.parse(text)
  const rows=data?.rows
  if(data?.format!=='restart-workspace-1'||!Array.isArray(rows)||rows.length>100||
   new Set(rows.map(r=>r.id)).size!==rows.length)return null
  const id=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(v)
  for(const row of rows){
   if(!id(row.id)||!Array.isArray(row.snapshots)||!row.snapshots.length||row.snapshots.length>20)return null
   for(const s of row.snapshots){
    if(!id(s.rev)||!Number.isSafeInteger(s.time)||s.time<0||s.time>8640000000000000||
     typeof s.text!=='string'||s.text.length>24000||!readWorkflowFile(s.text)?.category)return null
   }
  }
  return rows
 }catch{return null}
}
function rssWorkflow(){
 const flow=workflowTemplate(true)
 flow.title='RSS 样本去重'
 flow.input='两份来源的三条内置样本'
 flow.output='两条待审样本'
 Object.assign(flow.steps[0],{kind:'solution',ref:'wf-rss-review',name:'按字段去重',detail:'核对项目能力后，可在 Manager 中单独试用固定样本。预演不会请求 RSS。'})
 return flow
}

function workflowPanel(original,node,scope,host,studio){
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
  play:'M6 4l13 8-13 8z',more:'M4 12h1m6 0h1m6 0h1',share:'M4 14v6h16v-6M12 15V3M7 8l5-5 5 5',
  decision:'M12 2 22 12 12 22 2 12z M10 10a2 2 0 1 1 3 2l-1 1m0 3h.1',
  parallel:'M3 6h18m-5-5 5 5-5 5M3 18h18m-5-5 5 5-5 5',
  agent:'M4 7h16v13H4zM12 7V3m-2 0h4M8 12h1m6 0h1M9 16h6',
  skill:'M14 2 4 14h7l-1 8 10-12h-7z',
  solution:'M3 8l9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5',
  tool:'M15 4a5 5 0 0 0-6 7L3 17l4 4 6-6a5 5 0 0 0 7-6l-3 3-5-5z',
  mcp:'M3 4h6v6H3zM15 14h6v6h-6zM9 7h6v7M3 15v5h6',
  knowledge:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
  review:'M17 10a7 7 0 1 0 0 .1M15 15l6 6M7 10l2 2 4-4',
  approval:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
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
 const pack=()=>JSON.stringify({format:'hub-layout-2',body:JSON.stringify({...flow,status:'reference'}),points,vertical,category,tags})
 let eligible=true,flow=original,points=[],vertical=false,selected='',from='',editing=false,changed=false,saved='',dirty=false
 let z=1,x=0,y=0,drag=null,manual=false
 const idKey=(scope||location.pathname)+'|'+JSON.stringify(original)
 let hash=0
 for(let i=0;i<idKey.length;i++)hash=(Math.imul(hash,31)+idKey.charCodeAt(i))>>>0
 const storage='hub.workflow.v1.'+original.id+'.'+hash.toString(36)+'.'+(scope||location.pathname)
 const current=()=>flow.steps.find(s=>s.id===selected)
 const confirmDiscard=()=>!dirty||confirm('这次填写的内容还没应用。要放弃这些改动吗？')

 const libraryKey='hub.workflow.library.v2'
 const bench=node('dialog','','wf-transfer wf-bench')
 const runner=box('wf-run'),dispatch=box('wf-dispatch')
 let category='未分类',tags=[],record='',revision='',preview=null,answers=[],paused=false
 const meta=()=>({category,tags,record,revision})
 const docId=()=>globalThis.crypto?.randomUUID?.()||'wf-'+Date.now()+'-'+Math.random().toString(36).slice(2)
 const types=Object.keys(workflowKinds)
 const supportsRef=k=>['agent','skill','solution','tool','mcp','knowledge'].includes(k)
 const buttonList=(entries,cls='wf-options')=>{
  const list=box(cls)
  for(const [title,fn,iconName] of entries){
   const b=button(title,fn)
   if(iconName)b.prepend(icon(iconName))
   list.append(b)
  }
  return list
 }
 function choose(title){
  bench.classList.toggle('wf-gallery',title==='工作流模板')
  const heading=box('wf-transfer-heading')
  heading.append(node('strong',title),tool('close','关闭',()=>bench.close()))
  bench.setAttribute('aria-label',title)
  bench.replaceChildren(heading)
  if(!bench.open)bench.showModal()
  bench.scrollTop=0
 }
 const feedback=text=>{
  if(!bench.open){say(text);return}
  let target=bench.querySelector('.wf-feedback')
  if(!target){target=box('wf-feedback');target.setAttribute('role','status');bench.append(target)}
  target.textContent=text
  target.scrollIntoView({block:'nearest'})
 }
 const pending=()=>{
  if(!dirty)return false
  feedback('请先应用表单里的修改。')
  return true
 }
 const replaceOK=()=>!saving&&confirmDiscard()&&(!changed||saved===pack()||confirm('当前改动还没保存。仍要切换流程吗？'))
 // Only a trusted embedding page may supply a store. The public site has
 // no endpoint, discovery mechanism, or fallback from a failed private store.
 const libraryText=()=>host?.store?host.store.read():localStorage.getItem(libraryKey)
 const conflict='保存失败或版本冲突。请先导出当前草稿，再刷新页面重试。'
 let saving=false
 root.canLeave=()=>!saving&&replaceOK()
 function copyFlow(source,where){
  if(pending())return
  const raw=JSON.stringify(source)
  const fallback=()=>{
   if(!root.isConnected)return
   choose('复制 JSON')
   const area=node('textarea','','wf-copytext')
   area.readOnly=true
   area.value=raw
   area.setAttribute('aria-label','工作流 JSON')
   bench.append(node('p','浏览器无法直接复制。请复制已选中的文本。'),area,button('下载 JSON',()=>{
    const link=node('a')
    link.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
    link.download=source.id+'.json'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1000)
   }))
   area.focus()
   area.select()
  }
  const success=()=>{where.textContent='已复制「'+source.title+'」的 JSON。'}
  try{navigator.clipboard.writeText(raw).then(success,fallback)}catch{fallback()}
 }
 function origin(source,item){
  return {flow:source,category:item?.direction||'未分类',tags:item?.keywords.slice(0,12).filter(k=>k.length<=32)||[]}
 }
 let base=origin(original,workflowTemplates.find(t=>t.flow===original))
 category=base.category
 tags=base.tags
 const atEntry=()=>!studio&&base.flow===original
 function fork(source,item,name){
  const target=item?origin(source,item):source===base.flow?base:origin(source)
  const draft=structuredClone(source)
  draft.id='wf-'+docId().slice(0,36)
  draft.status='reference'
  if(name)draft.title=name.slice(0,80)
  openState({...target,flow:draft},null,false,target)
 }
 function showOriginal(target){
  if(bench.open)bench.close()
  base=target
  editing=false
  undo.length=redo.length=0
  saved=''
  const narrow=viewport.clientWidth<640
  restore({...base,points:flowLayout(base.flow,narrow),vertical:narrow,manual:false,
   selected:'',eligible:atEntry(),changed:false})
  fit()
  shell.scrollIntoView({block:'nearest'})
 }
 function viewTemplate(item){
  if(replaceOK())showOriginal(origin(item.flow,item))
 }
 function gallery(){
  choose('工作流模板')
  const line=box('wf-transfer-line'),search=node('input','','wf-search'),filter=node('select')
  const count=node('p','','wf-summary'),list=box('wf-template-grid'),message=box('wf-template-message')
  count.setAttribute('role','status')
  message.setAttribute('role','status')
  search.type='search'
  search.placeholder='搜索模板、步骤、关键词或能力 ID'
  search.setAttribute('aria-label','搜索工作流模板')
  filter.setAttribute('aria-label','模板方向')
  filter.append(new Option('全部方向',''))
  for(const d of new Set(workflowTemplates.map(row=>row.direction)))filter.append(new Option(d,d))
  line.append(search,filter)
  function drawTemplates(){
   list.replaceChildren()
   message.textContent=''
   const query=search.value.trim().toLowerCase()
   for(const row of workflowTemplates){
    const {direction,flow:f,pluginId,pluginVersion,skillId,keywords}=row
    if(filter.value&&filter.value!==direction)continue
    const terms=[direction,pluginId,pluginVersion,'v'+f.version,skillId,...keywords,f.id,f.title,f.trigger,f.input,f.output,f.source,
     ...f.steps.flatMap(s=>[s.name,s.detail,s.ref,workflowKinds[s.kind]])].join(' ').toLowerCase()
    if(!query.split(/\s+/).every(word=>terms.includes(word)))continue
    const card=box('wf-template-card'),open=button('',()=>viewTemplate(row),'wf-template-view')
    open.setAttribute('aria-label','查看画布 · '+f.title)
    const badge=box('wf-template-label')
    badge.append(node('b',direction),node('span',f.steps.length+' 步 · v'+f.version))
    open.append(badge,node('strong',f.title),node('span',f.output,'wf-template-output'),
     node('small',pluginId+' '+pluginVersion+' · '+skillId),node('small',keywords.slice(0,4).join('　')))
    const actions=box('wf-template-actions')
    actions.append(button('查看画布',()=>viewTemplate(row)),button('复制 JSON',()=>copyFlow(f,message)),
     button('编辑副本',()=>fork(f,row),'wf-primary'))
    card.append(open,actions)
    list.append(card)
   }
   const n=list.childElementCount
   count.textContent=n?'显示 '+n+' / '+workflowTemplates.length+' 份模板 · 独立于知识库条目':'没有匹配的模板。请换个关键词或选择全部方向。'
  }
  search.oninput=filter.onchange=drawTemplates
  bench.append(node('p','点模板看节点和连线。编辑时会创建独立副本，点「保存」后可在「我的流程」继续。模板不含运行权限。'),
   line,count,message,list)
  drawTemplates()
 }
 function readLibrary(raw=libraryText()){
  if(raw===null)return []
  const rows=workflowArchive(raw)
  if(!rows)throw Error()
  return rows
 }
 async function writeLibrary(rows,expected){
  if(saving)return false
  const text=JSON.stringify({format:'restart-workspace-1',rows})
  if(!workflowArchive(text)){
   feedback('已达到本机流程库的容量上限。请先导出草稿或备份全部流程。')
   return false
  }
  try{
   saving=true
   shell.inert=bench.inert=true
   if(host?.store){
    await host.store.write(text,expected)
    if(host.store.read()!==text)throw Error()
   }else{
    if(libraryText()!==expected)throw Error()
    localStorage.setItem(libraryKey,text)
   }
   return true
  }finally{
   saving=false
   shell.inert=bench.inert=false
  }
 }
 async function restoreBackup(text){
  const archive=workflowArchive(text)
  if(!archive?.length){feedback('备份文件为空或已损坏。原有流程没有变化。');return}
  try{
   const expected=libraryText(),rows=readLibrary(expected)
   if(!confirm('将新增 '+archive.length+' 份本机流程并保留各自的历史记录。继续导入吗？'))return
   const incoming=archive.map(row=>({id:docId(),snapshots:row.snapshots.map(s=>{
    const {flow:f,points:p,vertical:v,category:cat,tags:labels}=readWorkflowFile(s.text)
    return {time:s.time,rev:docId(),text:JSON.stringify({format:'hub-layout-2',body:JSON.stringify(f),points:p,vertical:v,category:cat,tags:labels})}
   })}))
   if(await writeLibrary([...incoming,...rows],expected))library()
  }catch{feedback(conflict)}
 }
 async function storeVersion(asCopy=false){
  if(pending())return
  if(!orderWorkflow(flow)){feedback('内容过长，无法保存为参考稿。请先精简流程。');return}
  try{
   const expected=libraryText(),rows=readLibrary(expected),previous=asCopy?null:rows.find(r=>r.id===record)
   if(record&&!asCopy&&previous?.snapshots[0].rev!==revision){
    feedback('这份流程已有其他改动。请另存副本，再打开最新版本。')
    return
   }
   const text=pack()
   if(previous?.snapshots[0].text===text){feedback('这份流程已经保存。');return}
   const entry={id:previous?.id||docId(),snapshots:[{time:Date.now(),rev:docId(),text},...(previous?.snapshots||[])].slice(0,20)}
   if(!await writeLibrary([entry,...rows.filter(r=>r.id!==entry.id)],expected))return
   record=entry.id
   revision=entry.snapshots[0].rev
   saved=text
   if(bench.open)bench.close()
   bar()
   say('已保存到「我的流程」。每份流程保留最近 20 次保存记录。')
  }catch{feedback(conflict)}
 }
 function openState(state,entry,latest=false,source){
  if(!replaceOK())return
  const next=orderWorkflow(state.flow)
  if(!next){feedback('内容超出了工作流格式限制。');return}
  if(bench.open)bench.close()
  undo.length=redo.length=0
  editing=true
  const narrow=state.vertical??(viewport.clientWidth<640)
  base=source||{flow:next,category:state.category||'未分类',tags:state.tags||[]}
  saved=entry?.snapshots[0].text||''
  restore({flow:next,points:state.points||flowLayout(next,narrow),vertical:narrow,manual:!!state.points,
   selected:'',eligible:false,changed:true,category:state.category||'未分类',tags:state.tags||[],
   record:entry?.id||'',revision:entry?.snapshots[0].rev||''})
  fit()
  if(entry&&!latest)say('已打开历史快照。点「保存」可将它另存为新版本。')
  else if(!entry)say('点步骤修改内容，或用「添加步骤」继续搭建。')
 }
 function library(){
  choose('我的流程')
  let rows
  try{rows=readLibrary()}catch{feedback('无法读取流程库。请先导出当前草稿，再刷新页面检查存储。');return}
  const search=node('input','','wf-search'),select=node('select'),results=box('wf-results')
  search.type='search'
  search.placeholder='搜索名称、标签、步骤或登记 ID'
  search.setAttribute('aria-label',search.placeholder)
  select.setAttribute('aria-label','按分类筛选')
  const entries=rows.map(row=>({row,...readWorkflowFile(row.snapshots[0].text)}))
  select.append(new Option('全部分类',''))
  for(const name of new Set(entries.map(e=>e.category)))select.append(new Option(name,name))
  const list=()=>{
   results.replaceChildren()
   const query=search.value.trim().toLowerCase()
   for(const entry of entries){
    const {row,flow:f,category:cat,tags:labels}=entry
    if(select.value&&select.value!==cat||![f.title,cat,...labels,...f.steps.flatMap(s=>[s.name,s.detail,s.ref,workflowKinds[s.kind]])]
     .join(' ').toLowerCase().includes(query))continue
    const item=box('wf-library-item')
    const load=button(f.title,()=>openState(entry,row,true))
    const history=button('历史 · '+row.snapshots.length,()=>versions(row))
    item.append(load,history,node('small',[cat,...labels.map(t=>'#'+t),f.steps.length+' 步',new Date(row.snapshots[0].time).toLocaleString()].join('　')))
    results.append(item)
   }
   if(!results.childElementCount)results.append(node('p',rows.length?'没有符合条件的流程。':'还没有保存过流程。新建一份，或从示例开始。'))
  }
  const line=box('wf-transfer-line')
  line.append(search,select)
  search.oninput=select.onchange=list
  bench.append(line,results,buttonList([['新建流程',newFlow,'plus'],['导入文件',()=>file.click(),'input']]),
   node('p',host?.store?'流程和历史保存在本机 Manager。换设备前，请备份全部流程。':'只在当前浏览器和站点保存。换设备或端口前，请先备份全部流程。','wf-help'))
  list()
 }
 function versions(row){
  choose('历史快照')
  bench.append(node('p','打开快照不会覆盖当前版本。再次保存时会新增一条记录，最多保留 20 条。','wf-help'))
  row.snapshots.forEach((snapshot,index)=>{
   const state=readWorkflowFile(snapshot.text)
   const item=box('wf-library-item')
   item.append(node('strong',state.flow.title),button(index?'恢复此版':'打开最新版',()=>openState(state,row,index===0)),
    node('small',new Date(snapshot.time).toLocaleString()+' · '+state.flow.steps.length+' 步'))
   bench.append(item)
  })
  bench.append(button('返回我的流程',library))
 }
 function pasteFlow(){
  choose('粘贴 JSON')
  const input=node('textarea','','wf-copytext')
  input.setAttribute('aria-label','粘贴工作流 JSON')
  input.spellcheck=false
  input.autocomplete='off'
  const importCopy=button('创建副本',()=>{
   const parsed=pastedWorkflow(input.value)
   if(!parsed){feedback('请粘贴「复制 JSON」得到的完整工作流。仅支持 Hub V1 和 V2，最多 32 步。');return}
   fork(parsed.source,parsed.item)
  },'wf-primary')
  bench.append(node('p','请在下方粘贴工作流 JSON。创建副本不会运行流程或授予权限。点「保存」后，副本才会加入「我的流程」。'),input,importCopy)
  input.focus()
 }
 function newFlow(){
  choose('新建流程')
  const title=node('input','','wf-search')
  title.placeholder='流程名称（可稍后填写）'
  title.setAttribute('aria-label','新流程名称')
  title.maxLength=80
  const make=(f,name)=>fork(f,null,title.value.trim()||name)
  bench.append(title,buttonList([
   ['从空白开始',()=>make(workflowTemplate(true),'未命名流程'),'plus'],
   ['复制原版',()=>make(base.flow,base.flow.title+' 副本'),'step'],
   ['分支与审批示例',()=>make(workflowTemplate(),workflowTemplate().title),'branch'],
   ['RSS 去重示例',()=>make(rssWorkflow(),rssWorkflow().title),'solution'],
   ['粘贴 JSON',pasteFlow,'input'],['从文件导入',()=>file.click(),'input']
  ]),node('p','每份新流程都有独立的保存记录，原版保持不变。','wf-help'))
 }
 function share(){
  if(pending())return
  choose('导出与分享')
  const reference=orderWorkflow(flow)
  if(!reference){feedback('参考稿超出长度限制，请先精简流程内容。');return}
  const compact=workflowText(reference)
  const raw=pack()
  const fallback=node('textarea','','wf-copytext')
  fallback.readOnly=true
  fallback.hidden=true
  const copy=async text=>{
   fallback.hidden=true
   try{await navigator.clipboard.writeText(text);feedback('已复制。分享前请检查内容中是否有私人信息。')}
   catch{fallback.value=text;fallback.hidden=false;fallback.select();feedback('请手动复制选中的内容。')}
  }
  const download=(text,suffix)=>{
   const a=node('a')
   a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
   a.download=flow.id+suffix+'.json'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  bench.append(node('strong','工作流草稿'),node('p','包含布局、分类和标签。对方可以直接导入，继续编辑。','wf-help'),
   buttonList([['下载草稿',()=>download(raw,'.draft')],['复制草稿',()=>copy(raw)]]),
   node('strong','Hub 参考稿'),node('p','只保留流程和步骤，标记为参考方案。文件不含历史快照或运行权限。','wf-help'),
   buttonList([['下载 Hub JSON',()=>download(compact,'')],['复制 Hub JSON',()=>copy(compact)]]),node('strong','本机流程库'),
   node('p','备份全部已保存的流程和历史，不含未保存的修改。请妥善保管文件。','wf-help'),
   button('备份全部流程',()=>{
    try{
     const rows=readLibrary()
     if(!rows.length){feedback('请先保存一份流程。');return}
     download(JSON.stringify({format:'restart-workspace-1',rows}),'.workspace')
    }catch{feedback('无法读取本机流程库。')}
   }),fallback)
 }
 function checkStructure(){
  if(pending())return
  const result=parseWorkflow(JSON.stringify(flow))
  if(!result){say('结构检查未通过。请核对步骤、连线和必填项。');return}
  choose('检查结构')
  const issues=[]
  for(const step of result.steps){
   if(step.kind==='decision'){
    const routes=new Set(result.steps.map(s=>s.when))
    for(const value of ['yes','no'])if(!routes.has(step.id+':'+value))issues.push('「'+step.name+'」没有设置「'+(value==='yes'?'是':'否')+'」分支。')
   }
   if(supportsRef(step.kind)&&!step.ref)issues.push('「'+step.name+'」尚未填写能力 ID。')
   if(step.kind==='parallel'&&result.steps.filter(s=>s.after.includes(step.id)).length<2)issues.push('「'+step.name+'」尚未连到两个并行步骤。')
  }
  bench.append(node('strong','结构检查通过 · '+result.steps.length+' 步'),
    node('p','已核对字段、前置关系和条件指向，没有循环或悬空连线。未调用外部能力，也未授予运行权限。','wf-help'))
  for(const note of issues)bench.append(node('p',note,'wf-help'))
  bench.append(button('另存副本',()=>storeVersion(true)),buttonList(result.steps.map((s,i)=>[
   String(i+1).padStart(2,'0')+'　'+s.name,()=>{
    bench.close()
    from=''
    center(i)
    select(s.id)
   },s.kind||'step'])))
 }
 function extras(){
  choose('更多选项')
  const entries=[['导出与分享',share,'share'],['粘贴 JSON',pasteFlow,'input'],['导入文件',()=>file.click(),'input'],
   ['另存副本',()=>storeVersion(true),'step'],['还原原版',()=>{bench.close();reset()},'redo']]
  if(atEntry())entries.push(['恢复旧版草稿',()=>{bench.close();restoreDraft()},'undo'])
  entries.push(['检查结构',checkStructure,'check'],['自动布局',()=>{
   if(!confirmDiscard())return
   bench.close()
   if(update(flow,null,selected,viewport.clientWidth<640))fit()
  },'fit'])
  bench.append(buttonList(entries),node('p','支持工作流草稿、Hub JSON、本机备份和部分 n8n 结构文件。','wf-help'))
  if(atEntry()&&eligible)bench.append(button('交给 n8n',()=>{bench.close();transferPanel()},'wf-handoff'))
 }

 function showSteps(){
  choose('查找步骤')
  const input=node('input','','wf-search')
  input.type='search'
  input.placeholder='搜索步骤、类型、登记 ID 或说明'
  input.setAttribute('aria-label',input.placeholder)
  const results=box('wf-options')
  const list=()=>{
   results.replaceChildren()
   flow.steps.forEach((s,i)=>{
    const name=workflowKinds[s.kind||'step']
    if(![s.name,s.detail,s.ref,name].join(' ').toLowerCase().includes(input.value.trim().toLowerCase()))return
    results.append(button(String(i+1).padStart(2,'0')+' · '+name+'　'+s.name,()=>{
     bench.close()
     from=''
     select(s.id)
     center(i)
    }))
   })
   if(!results.childElementCount)results.append(node('p','没有匹配的步骤。'))
  }
  input.oninput=list
  bench.append(input,results)
  list()
  input.focus()
 }
 function addMenu(){
  if(pending())return
  choose('添加步骤')
  bench.append(node('p','新步骤会接在「'+(current()||flow.steps.at(-1)).name+'」之后。','wf-help'),
   buttonList(types.map(kind=>[workflowKinds[kind],()=>{bench.close();add(kind)},kind])))
 }
 const runTitles={current:'当前',choice:'待判断',waiting:'待审批',done:'已走过',skipped:'略过',rejected:'已拒绝'}
 function rehearse(){
  if(pending())return
  from=''
  answers=[]
  paused=false
  editing=false
  selected=''
  inspector()
  nextStep()
 }
 function nextStep(choice){
  if(choice)answers.push(choice)
  preview=previewWorkflow(flow,answers)
  const {current:step,count,skipped,complete,stopped}=preview
  const done=complete||stopped
  selected=step?.id||''
  draw()
  bar()
  runner.replaceChildren()
  const summary=box('wf-summary')
  const progress=node('progress')
  progress.max=flow.steps.length
  progress.value=count+skipped
  progress.setAttribute('aria-label','预演进度')
  const rejected=stopped&&flow.steps.find(s=>preview.states.get(s.id)==='rejected')
  summary.append(node('strong',stopped?(rejected.kind==='review'?'复核未通过':'审批已拒绝'):complete?'预演结束':paused?'预演已暂停':'本机预演'),progress,
   node('small',count+' 步已走过 · '+skipped+' 步略过 · 共 '+flow.steps.length+' 步'))
  const body=box('wf-summary')
  const controls=box('wf-transfer-line')
  const advance=(title,value)=>button(title,()=>nextStep(value),'wf-primary')
  if(step){
   body.append(node('strong',step.name),node('span',step.detail))
   if(!paused){
    if(step.kind==='approval'||step.kind==='review'){
     const review=step.kind==='review'
     body.prepend(node('b',review?'等待复核':'等待审批'))
     controls.append(advance(review?'通过':'放行','approve'),button('拒绝',()=>nextStep('reject')))
    }else if(step.kind==='decision')controls.append(advance('是','yes'),advance('否','no'))
    else controls.append(advance('下一步','next'))
   }
   controls.append(button(paused?'继续预演':'暂停',()=>{paused=!paused;nextStep()}))
  }else{
   body.append(node('span',stopped?'已停止，后续步骤没有继续。':'预演只检查流程走向，没有调用外部能力。'))
   controls.append(button('再走一次',rehearse))
  }
  controls.append(button('退出预演',()=>{preview=null;selected='';runner.replaceChildren();render();fit()}))
  runner.append(summary,body,controls)
  const first=controls.firstChild
  first.focus({preventScroll:true})
  const card=cards.get(selected)
  if(card){
   const r=card.getBoundingClientRect(),v=viewport.getBoundingClientRect()
   if(z<.55||r.left<v.left||r.right>v.right||r.top<v.top||r.bottom>v.bottom)center(flow.steps.indexOf(step))
  }
  if(runner.getBoundingClientRect().bottom>innerHeight-12)runner.scrollIntoView({block:'end'})
 }
 function branchOptions(s){
  const control=node('select')
  control.name='when'
  control.append(new Option('前置完成后继续',''))
  for(const id of s.after){
   const parent=flow.steps.find(t=>t.id===id)
   if(parent?.kind==='decision'){
    control.append(new Option(parent.name+' · 是',id+':yes'),new Option(parent.name+' · 否',id+':no'))
   }
  }
  control.value=s.when||''
  return control
 }
 function setBranch(data,parent,target){
  if(data.steps.find(s=>s.id===parent)?.kind!=='decision'||target.when)return
  const yes=parent+':yes',no=parent+':no'
  target.when=data.steps.some(s=>s.when===yes)&&!data.steps.some(s=>s.when===no)?no:yes
 }
 const snapshot=()=>({flow,points,vertical,changed,manual,selected,eligible,...meta()})
 function restore(state){
  ;({flow,points,vertical,changed,manual,selected,eligible,category='未分类',tags=[],record='',revision=''}=state)
  from=''
  render()
 }
 function history(back,next){
  if(!back.length||!confirmDiscard())return
  next.push(snapshot())
  restore(back.pop())
  fit()
 }
 function update(data,coords,focus=selected,direction=vertical,labels={}){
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
    vertical:direction,changed:true,manual:true,selected:focus,eligible:eligible&&data===flow,...meta(),...labels})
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
 bench.onkeydown=e=>e.stopPropagation()
 shell.append(top,tools,viewport,meter,notice,runner,inspect,dispatch,bench)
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
   const inactive=preview&&(preview.states.get(parent)==='skipped'||preview.states.get(s.id)==='skipped')
   const active=preview?selected===s.id:selected===s.id||selected===parent
   const line=svg('path',{d:path+arrow,class:inactive?'wf-muted-wire':active?'wf-active':
    preview?.states.get(s.id)==='done'?'wf-traversed':''})
   wires.append(line)
   if(s.when?.startsWith(parent+':')){
    const label=svg('text',{x:(x1+x2)/2,y:(y1+y2)/2+4,class:'wf-route'})
    label.textContent=s.when.endsWith(':yes')?'是':'否'
    wires.append(label)
   }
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
  if(step.when?.startsWith(parent+':'))step.when=''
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
  setBranch(data,parent,target)
  if(!update(data,points,id))say('这条连线会形成循环，或超出 Hub JSON 长度限制。')
 }
 function select(id){
  if(preview)return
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
   const key=s.kind&&s.kind!=='step'?s.kind:!s.after.length?'input':!count?'output':s.after.length>1?'merge':count>1?'branch':
    /检[查验]|核对|审|去重|验证|测试/.test(s.name)?'check':/改写|撰写|编辑|写入/.test(s.name)?'edit':/读取|提取|搜/.test(s.name)?'search':'step'
   const state=preview?.states.get(s.id)
   const role=state==='waiting'&&s.kind==='review'?'待复核':runTitles[state]||(s.kind&&s.kind!=='step'?workflowKinds[s.kind]:!s.after.length?'起点':!count?'终点':s.after.length>1?'汇合':count>1?'分支':'步骤')
   const card=box('wf-node'+(selected===s.id?' wf-selected':'')+(from===s.id?' wf-linking':''))
   card.dataset.id=s.id
   card.dataset.kind=s.kind||'step'
   if(state)card.dataset.state=state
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
   if(s.ref)inspect.append(node('div',workflowKinds[s.kind]+' · '+s.ref,'flow-error'))
   inspect.append(node('strong',s.name),node('p',s.detail),node('div','异常处理 · '+s.failure,'flow-error'))
   return
  }
  const form=node('form','','wf-form')
  const field=(title,input)=>{
   const label=node('label',title)
   label.append(input)
   form.append(label)
  }
  let kind,ref,branch
  if(s){
   kind=node('select')
   kind.name='kind'
   for(const type of types)kind.append(new Option(workflowKinds[type],type))
   kind.value=s.kind||'step'
   field('步骤类型',kind)
   ref=node('input')
   ref.name='ref'
   ref.value=s.ref||''
   ref.placeholder='可选，填写已登记的 ID'
   ref.maxLength=128
   field('能力引用',ref)
   const toggle=()=>{ref.parentElement.hidden=ref.disabled=!supportsRef(kind.value)}
   kind.onchange=toggle
   toggle()
  }else{
   const cat=node('input'),labels=node('input')
   cat.name='category'
   cat.value=category
   cat.maxLength=32
   cat.required=true
   labels.name='tags'
   labels.value=tags.join('，')
   field('分类',cat)
   field('标签（用逗号分隔）',labels)
  }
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
   branch=branchOptions(s)
   field('进入条件',branch)
   const setOptions=()=>{
    const ids=[...list.querySelectorAll('input:checked')].map(c=>c.value)
    const before=branch.value
    const options=branchOptions({...s,after:ids})
    branch.replaceChildren(...options.children)
    branch.value=[...branch.options].some(o=>o.value===before)?before:''
    branch.parentElement.hidden=branch.options.length<2
   }
   list.onchange=setOptions
   setOptions()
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
    for(const t of data.steps){
     t.after=t.after.filter(id=>id!==s.id)
     if(t.when?.startsWith(s.id+':'))t.when=''
    }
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
   let labels={}
   const data=structuredClone(s&&(kind.value!=='step'||flow.schema===2)?workflowV2(flow):flow)
   const dest=s?data.steps.find(t=>t.id===s.id):data
   for(const key of Object.keys(fields))dest[key]=values.get(key).trim()
   if(s){
    if(data.schema===2){
     dest.kind=kind.value
     dest.ref=ref.disabled?'':ref.value.trim()
     dest.when=branch.value
     if(dest.kind!=='decision'&&s.kind==='decision'&&data.steps.some(t=>t.when.startsWith(s.id+':'))){
      if(!confirm('换型会清除本步骤的「是」和「否」条件，保留连线。继续吗？'))return
      for(const t of data.steps)if(t.when.startsWith(s.id+':'))t.when=''
     }
     if(dest.ref&&!/^[A-Za-z][A-Za-z0-9._:-]{0,127}$/.test(dest.ref)){
      feedback.textContent='请填写登记 ID，以英文字母开头，最多 128 个字符。'
      return
     }
    }
    const ids=values.getAll('after')
    dest.after=s.after.filter(id=>ids.includes(id)).concat(ids.filter(id=>!s.after.includes(id)))
   }else dest.dependencies=dest.dependencies.split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
   if(!s){
    labels={category:values.get('category').trim(),tags:[...new Set(values.get('tags').split(/[,，]/).map(t=>t.trim()).filter(Boolean))]}
    if(!workflowLabels(labels.category,labels.tags)){feedback.textContent='请填写分类，标签最多 12 个，每项不超过 32 个字符。';return}
   }
   if(update(data,points,selected,vertical,labels)){
    say('已应用修改。要保留改动，请保存草稿或导出文件。')
   }else feedback.textContent=notice.textContent
  }
  inspect.append(form)
 }
 function add(kind='step'){
  if(!confirmDiscard())return
  let i=flow.steps.length+1
  while(flow.steps.some(s=>s.id==='step'+i))i++
  const id='step'+i
  const parent=current()||flow.steps.at(-1)
  const data=structuredClone(kind==='step'?flow:workflowV2(flow))
  const step={id,name:kind==='step'?'新步骤':workflowKinds[kind],detail:'填写操作说明',failure:'填写处理办法',after:[parent.id]}
  if(data.schema===2)Object.assign(step,{kind,ref:'',when:''})
  setBranch(data,parent.id,step)
  data.steps.push(step)
  const [a,b]=points[flow.steps.indexOf(parent)]
  let cx=a+(vertical?0:242),cy=b+(vertical?124:0)
  while(points.some(([px,py])=>Math.abs(cx-px)<width+16&&Math.abs(cy-py)<height+16)){
   if(vertical)cx+=190
   else cy+=124
  }
  if(update(data,cx>20000||cy>20000?null:[...points,[cx,cy]],id)){
   center(flow.steps.length-1)
   inspect.querySelector('[name=name]').select()
   reveal()
  }
 }
 function load(text,local){
  if(!local){
   try{if(JSON.parse(text)?.format==='restart-workspace-1'){restoreBackup(text);return}}catch{}
  }
  const state=readWorkflowFile(text)
  if(!state){feedback('请检查文件格式。可导入 Hub JSON、工作流草稿、本机备份和部分 n8n 流程。');return}
  if(state.n8n&&!confirm('只提取节点类型和连线，不保留原名称、参数或凭据，也不会运行流程。继续导入吗？'))return
  openState(state,null,false,local?origin(original):null)
 }
 const file=node('input')
 file.type='file'
 file.accept='.json,application/json'
 file.hidden=true
 file.onchange=async()=>{
  const selectedFile=file.files[0]
  file.value=''
  if(!selectedFile)return
  if(selectedFile.size>6400000){feedback('文件过大，请检查是否为工作流备份。');return}
  try{
   const text=await selectedFile.text()
   load(text,false)
  }catch{feedback('无法读取文件，请检查文件内容。')}
 }
 function restoreDraft(){
  let text
  try{text=localStorage.getItem(storage)}catch{say('浏览器无法读取草稿。');return}
  if(text)load(text,true)
  else say('当前浏览器里还没有这份流程的草稿。')
 }
 function reset(){
  if(!saving&&confirm('还原「'+base.flow.title+'」并放弃未保存的改动？已保存的草稿会保留。'))showOriginal(base)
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
  if(!atEntry()||!eligible||dirty){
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
  const name=node('strong',flow.title,'wf-title')
  name.title=flow.title
  const item=workflowTemplates.find(row=>row.flow===flow)
  if(item)status.textContent=item.direction+'模板 · v'+flow.version
  else if(studio&&!changed)status.textContent='本机示例'
  info.replaceChildren(name,status,node('span',flow.steps.length+' 步 · '+total+' 条连线','wf-count'))
  tools.replaceChildren()
  root.setAttribute('aria-label',flow.title)
  if(!studio&&!atEntry())tools.append(button('返回原条目',()=>{if(replaceOK())showOriginal(origin(original))}))
  if(item)tools.append(node('span',item.pluginId+' '+item.pluginVersion+' · '+item.skillId+' · '+item.keywords.slice(0,4).join(' / '),'wf-template-credit'))
  const large=tool(modal.open?'close':'expand',modal.open?'退出大图':'放大工作区',fullscreen)
  if(preview){
   top.append(info,large)
   say('本机预演只模拟步骤顺序，不会调用能力或发送资料。')
   return
  }
  const copyMode=!editing&&!changed
  const edit=button(editing?'结束编辑':copyMode?'编辑副本':'编辑流程',()=>{
   if(copyMode){fork(flow,item);return}
   if(!confirmDiscard())return
   editing=!editing
   from=''
   if(!current())selected=''
   render()
   if(editing){
    if(current())reveal()
    else if(viewport.getBoundingClientRect().bottom>innerHeight)shell.scrollIntoView({block:'start'})
   }
  },'wf-edit'+(editing?'':' wf-primary'))
  edit.prepend(icon(editing?'check':'edit'))
  const play=button('预演',rehearse,'wf-play')
  play.prepend(icon('play'))
  const create=button('新建',newFlow,'wf-new')
  create.prepend(icon('plus'))
  top.append(info)
  if(!editing)top.append(button('复制 JSON',()=>copyFlow(flow,notice),'wf-copy-json'),edit)
  top.append(button('工作流模板',gallery,'wf-templates'),button('我的流程',library,'wf-library'),create,play)
  if(editing)top.append(edit)
  if(editing)top.append(button('保存',()=>storeVersion(),'wf-primary wf-save'))
  const more=button('更多',extras,'wf-extensions')
  more.title='更多选项'
  top.append(more)
  const search=tool('search','查找步骤',showSteps)
  if(editing){
   const back=tool('undo','撤销',()=>history(undo,redo))
   const again=tool('redo','重做',()=>history(redo,undo))
   const addStep=button('添加步骤',addMenu,'wf-add')
   addStep.prepend(icon('plus'))
   addStep.disabled=flow.steps.length>=32
   back.disabled=!undo.length
   again.disabled=!redo.length
   tools.append(addStep,button('流程设置',()=>{if(confirmDiscard()){selected='@';from='';render();reveal()}}),
    back,again,button('自动布局',()=>{
     if(confirmDiscard()&&update(flow,null,selected,viewport.clientWidth<640))fit()
    }),button('检查结构',checkStructure))
  }
  if(editing)tools.append(search,large)
  else top.append(search,large)
  if(host?.dispatch)tools.append(button('核对项目能力',()=>{
   if(pending())return
   const area=box('wf-capabilities')
   const checked=parseWorkflow(JSON.stringify(flow))
   if(!checked){say('请先核对流程结构。');return}
   dispatch.replaceChildren(node('p','核对项目能力不会运行流程。','wf-help'),area)
   host.dispatch(checked,area)
   dispatch.scrollIntoView({block:'nearest'})
  },'wf-dispatch-btn'))
  say(from?'点目标步骤完成连线，按 Esc 取消。':editing?'拖动步骤可调整位置。从输出端拖到下一步即可连线，点线可断开。':'点步骤看说明，拖动画布平移。')
 }
 function render(){
  dispatch.replaceChildren()
  const active=shell.contains(document.activeElement)||drag?.active
  bar()
  draw()
  inspector()
  const reader=workflowReader(flow,node,()=>dirty)
  if(!editing)reader.querySelector('.flow-actions button')?.remove()
  const hint=node('details')
  hint.append(node('summary','编辑与导入说明'),
   node('p','选中步骤后，用 Alt + 方向键移动，用 Ctrl + Z 或 ⌘ + Z 撤销。点「保存」可保留最近 20 次快照。换浏览器或端口前，在「更多 → 导出与分享」中备份全部流程。'),
   node('p','可导入 Hub JSON、草稿和部分 n8n 文件，限 1 MB、32 步。n8n 流程须由一个手动触发器启动，其余节点只支持设置字段、合并和去重。导入时只保留节点类型和连线，舍弃原名称、参数和凭据。'))
  read.replaceChildren(hint,...reader.childNodes)
  if(changed)read.prepend(node('strong',flow.title))
  if(active&&!shell.contains(document.activeElement))shell.focus({preventScroll:true})
 }
 points=flowLayout(flow,vertical)
 editing=!!studio&&!studio.startsWith('template')
 if(studio)eligible=false
 if(studio==='new')openState({flow:{...workflowTemplate(true),id:'wf-'+docId()}})
 else render()
 if(studio==='library')requestAnimationFrame(library)
 if(studio==='templates')requestAnimationFrame(()=>{if(bench.isConnected)gallery()})
 return root
}
// END HUB WORKFLOW PANEL

export {parseWorkflow,workflowPanel,flowLayout,readWorkflowFile,orderWorkflow,workflowText,rssReviewExample,workflowHandoff,workflowStudio,workflowTemplate,previewWorkflow,workflowArchive,workflowV2,workflowTemplates}
