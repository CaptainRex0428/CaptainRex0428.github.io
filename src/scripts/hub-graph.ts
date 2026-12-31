import type { HubItem } from '../data/hub';
import { nativeKey, type RecordRow } from './hub-public';
import { sdcChapter } from '../data/sdc-collection.mjs';
import '../styles/hub-graph.css';

type Ref = { title:string; url:string };
type Article = Ref & { id:string; project:string; series:string; refs:Ref[] };
type Project = { id:string; name:string; group:string; level:string };
type Relation = { name:string; type:string; id:string; projectId:string; evidence:string; url?:string };
export type GraphOptions = {
  records?: RecordRow[];
  onRecord?: (row:RecordRow) => void;
  pages: Article[];
  items: HubItem[];
  projects: Project[];
  relations: Relation[];
  focus?: string;
  onClear?: () => void;
  onImport?: () => void;
  onItem?: (item:HubItem) => void;
};
type Vertex = { id:string; name:string; type:string; home?:boolean; code?:string; href?:string; item?:HubItem; record?:RecordRow };
type Edge = { from:Vertex; to:Vertex; label:string; evidence:string; mutual?:boolean };
type Point = { v:Vertex; x:number; y:number; z:number };
type Hit = { v:Vertex; x:number; y:number; radius:number };
const kinds = {project:'项目', component:'组件', workflow:'工作流', knowledge:'知识', tool:'工具', plugin:'插件', skill:'Skill'};
const tau=Math.PI*2;

function localLabel(note:string) {
  if (/安装/.test(note)) return '安装记录';
  if (/非运行依赖|维护文件/.test(note)) return '维护记录';
  if (/不代表使用/.test(note)) return '目录收录';
  if (/entry_skill|tool_refs/.test(note)) return '清单引用';
  if (/目录|路径/.test(note)) return '项目归属';
  if (/内容与代码/.test(note)) return '关联工程';
  if (/索引|登记|INDEX|REGISTRY/i.test(note)) return '登记关联';
  return '清单关联';
}

// Only declared memberships and actual source links create edges. Shared labels never imply usage.
function network(opts:GraphOptions) {
  const nodes=new Map<string,Vertex>(), index=new Map<string,Vertex>();
  const edges=new Map<string,Edge>(), adjacency=new Map<Vertex,Edge[]>();
  const local=new Map<string,Vertex>();
  function add(v:Vertex) {
    if (!nodes.has(v.id)) { nodes.set(v.id,v); adjacency.set(v,[]); }
    return nodes.get(v.id)!;
  }
  function link(from:Vertex,to:Vertex,label:string,evidence:string) {
    const key=JSON.stringify([from.id,to.id]);
    if (from===to || edges.has(key)) return;
    const reverse=edges.get(JSON.stringify([to.id,from.id]));
    if(reverse && reverse.label===label && reverse.evidence===evidence) {
      reverse.mutual=true;
      return;
    }
    const edge={from,to,label,evidence};
    edges.set(key,edge);
    adjacency.get(from)!.push(edge);
    adjacency.get(to)!.push(edge);
  }
  const pathKey=(s:string)=>s.replace(/^https?:\/\/captainrex0428\.github\.io/i,'').replace(/\/$/,'');
  const site=opts.items.find(i=>i.scope==='site' && i.type==='project');
  const articles=new Set(opts.pages.map(p=>pathKey(p.url)));
  const publicItems=new Map<string,Vertex>();
  for(const item of opts.items) {
    if(articles.has(pathKey(item.url))||index.has(pathKey(item.url)))continue;
    const v=add({id:'item:'+item.id,name:item.title,type:kinds[item.type],home:item.type==='project',item});
    publicItems.set(item.id,v); index.set(pathKey(item.url),v);
  }
  const base=site && publicItems.get(site.id);
  if(base) for(const v of publicItems.values()) {
    const item=v.item!;
    if(!item.scope)continue;
    const label=item.scope==='site'?'本站使用':item.scope==='maintenance'?'维护记录':item.scope==='reference'?'外部引用':'站内作品';
    link(base,v,label,item.description);
  }
  const series=new Map<string,Vertex>();
  for(const p of opts.pages) {
    const owner=publicItems.get(p.project) || add({id:'series:'+p.project,name:p.series||p.project||'未分组文章',type:'系列',home:true});
    series.set(p.project,owner);
    if(base) link(base,owner,'收录系列',p.series);
    const post=add({id:'post:'+p.id,name:p.title,type:'文章',href:'#read/'+encodeURIComponent(p.id)});
    index.set(pathKey(p.url),post);
    link(owner,post,'收录文章',p.series+' · '+p.title);
    for(const r of p.refs) {
      const repo=add({id:'repo:'+r.url.toLowerCase(),name:r.title,type:'仓库',href:'#repo/'+encodeURIComponent(r.title)});
      index.set(pathKey(r.url),repo);
      link(post,repo,'正文引用',r.url);
    }
  }
  for(const p of opts.projects) {
    const v=base && p.name===base.name ? base : add({id:'local:'+p.id,name:p.name,type:p.level.includes('专题')?'专题':'项目',home:true,code:p.id});
    local.set(p.id,v);
  }
  for(const r of opts.relations) {
    const owner=local.get(r.projectId);
    if(!owner || !r.name || !r.evidence) continue;
    const existing=(r.url && index.get(pathKey(r.url))) || (r.type==='项目' && local.get(r.id));
    const v=existing || add({id:JSON.stringify(['asset',r.type,r.id,r.name]),name:r.name,type:r.type,code:r.id});
    link(owner,v,localLabel(r.evidence),r.evidence);
  }
  // An imported local ID cannot silently acquire the public project's relationships.
  const capabilities=new Map<string,Vertex[]>();
  const byRecord=new Map<string,Vertex>();
  for(const record of opts.records??[]) {
    const {id,projectId,entry}=record;
    const native=nativeKey(record);
    const existing=native && (nodes.get('post:'+native) || publicItems.get(native));
    if(existing){
      existing.record=record;
      byRecord.set('knowledge:'+projectId+'/'+native,existing);
      continue;
    }
    const chapter=sdcChapter(record);
    const owner=add({id:chapter?.group??'public:'+projectId,name:chapter?.series??projectId,type:'公开项目',home:true,code:projectId});
    if(entry.type==='knowledge'){
      const code=entry.knowledgeId;
      const v=add({id:'knowledge:'+projectId+'/'+code,name:entry.title,type:chapter?.resource?kinds[chapter.resource]:kinds.knowledge,code,record});
      byRecord.set(v.id,v);
      link(owner,v,'公开知识','v'+entry.version+' · '+entry.section+' · '+entry.summary);
    }else if(entry.type==='note') {
      const v=add({id:'note:'+id,name:entry.summary,type:'公开记录',code:entry.eventId,record});
      link(owner,v,'公开记录',entry.evidence.join(' · '));
    } else {
      const name=entry.id+(entry.version?' · '+entry.version:'');
      const type=entry.kind==='plugin'?'插件':entry.kind==='skill'?'Skill':'Agent';
      const v=add({id:'asset:'+id,name,type,code:entry.id,record});
      const key=projectId+'/'+entry.id;
      const refs=capabilities.get(key)??[];
      refs.push(v);
      capabilities.set(key,refs);
      link(owner,v,'资源快照','SHA-256 · '+entry.digest);
    }
  }
  // A relationship must explicitly point to a visible ID in the same project.
  for(const {projectId,entry} of opts.records??[]){
    if(entry.type!=='knowledge')continue;
    const prefix='knowledge:'+projectId+'/';
    const v=byRecord.get(prefix+entry.knowledgeId)!;
    for(const id of entry.related){
      const target=byRecord.get(prefix+id);
      if(target)link(v,target,'关联知识',entry.knowledgeId+' · v'+entry.version);
    }
    for(const id of entry.capabilities){
      for(const target of capabilities.get(projectId+'/'+id)??[])link(v,target,'能力引用','记录引用了 '+id+'，没有指定版本。');
    }
  }
  const projects=[...new Set([...local.values(),...Array.from(nodes.values()).filter(v=>v.home)])];
  const hasSkill=(v:Vertex)=>adjacency.get(v)!.some(e=>e.to.type==='Skill');
  const focus=opts.focus||'';
  const initial=byRecord.get(focus)||nodes.get(focus)||local.get(focus)||publicItems.get(focus)||series.get(focus)||
    projects.find(v=>v.id.startsWith('local:') && hasSkill(v) && adjacency.get(v)!.length<=8 && adjacency.get(v)!.some(e=>e.to.type==='工具'))||
    projects.find(v=>v.id.startsWith('local:')&&hasSkill(v))||base||projects[0];
  return {nodes:[...nodes.values()],edges:[...edges.values()],adjacency,projects,initial};
}

function element<K extends keyof HTMLElementTagNameMap>(tag:K,text='',cls='') {
  const el=document.createElement(tag);
  if(text) el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function button(text:string, action:()=>void, label='') {
  const el=element('button',text);
  el.type='button'; el.onclick=action;
  if(label) { el.setAttribute('aria-label',label); el.title=label; }
  return el;
}
function selector(label:string) {
  const el=element('select');
  el.setAttribute('aria-label',label);
  return el;
}
const other=(edge:Edge,v:Vertex)=>edge.from===v?edge.to:edge.from;
function plotLabel(v:Vertex,max:number) {
  let name=v.name;
  if(v.type==='文章')name=name.replace(/^重启\s*RestArtEngine\s*/i,'').replace(/^重启\s*RestArt\s+[^｜|]+[｜|]\s*/i,'');
  if(v.type==='仓库')name=name.split('/').pop()||name;
  if(name.length<=max)return name;
  return name.slice(0,max-5)+'…'+name.slice(-4);
}

export function renderGraph(root:HTMLElement, opts:GraphOptions) {
  const g=network(opts);
  const app=element('section','','rx-net');
  root.replaceChildren(app);
  if(!g.initial) {app.textContent='暂无项目记录。';return ()=>app.remove();}
  const toolbar=element('div','','rx-filters');
  const scope=selector('聚焦项目或系列'), type=selector('筛选节点类型');
  const query=element('input');
  query.type='search'; query.placeholder='搜索节点或编号'; query.setAttribute('aria-label',query.placeholder);
  query.autocomplete='off';
  const shell=element('div','','rx-shell'), stage=element('div','','rx-stage');
  const canvas=element('canvas'), controls=element('div','','rx-controls');
  const panel=element('section','','rx-panel'), detail=element('div','','rx-detail'), list=element('div','','rx-list');
  const legend=element('div','','rx-legend'), counter=element('div','','rx-count');
  canvas.tabIndex=0;canvas.setAttribute('aria-label','三维关联网络。方向键旋转，加减键缩放，也可通过关系列表选择节点。');
  panel.setAttribute('aria-label','节点和关系');
  const ctx=canvas.getContext('2d');
  scope.add(new Option('全部项目',''));
  for(const p of g.projects) scope.add(new Option(p.name,p.id));
  type.add(new Option('全部类型',''));
  for(const name of new Set(g.nodes.map(v=>v.type))) type.add(new Option(name,name));
  toolbar.append(scope,type,query);
  if(opts.onImport) toolbar.append(button(opts.projects.length?'更换清单':'打开本地清单',opts.onImport));
  if(opts.projects.length && opts.onClear)toolbar.append(button('清除',opts.onClear));
  app.append(toolbar);
  if(opts.onImport && !opts.relations.length) {
    app.append(element('p',opts.projects.length?'这份清单只有项目名称和分类。请打开含“关联项目”和“关联依据”的完整资产清单，查看技能与工具。':'打开本地资产清单，可查看项目关联的技能与工具。数据只在当前页面读取。','rx-hint'));
  }
  app.append(shell);
  stage.append(canvas,counter,controls,legend);
  shell.append(stage,panel);
  panel.append(detail,list);
  const tips=element('p','拖动旋转 · 滚轮或双指缩放 · 点选节点查看依据','rx-tips');
  if(!ctx)tips.textContent='当前浏览器无法绘制画布，请使用关系列表。';
  app.append(tips);
  let center:Vertex|undefined=g.initial, selected:Vertex|undefined=center;
  let active:Edge|undefined;
  let width=0,height=0,pitch=-0.22,yaw=0.07,zoom=1;
  let points:Point[]=[], shown:Edge[]=[], hits:Hit[]=[], frame=0;
  let hover:Vertex|undefined;
  const pointers=new Map<number,{x:number;y:number}>();
  let dragged=false,travel=0;
  const labelStyle=(v:Vertex)=>v.home?'project':v.type==='Skill'?'skill':v.type==='仓库'?'repo':'resource';
  for(const [symbol,text] of [['◆','项目 / 系列'],['●','Skill'],['■','仓库'],['○','其他']]) {
    const key=element('span',text);key.prepend(element('b',symbol));legend.append(key);
  }
  const heading=element('div','','rx-stage-info');
  stage.append(heading);
  function reset() {pitch=-0.22;yaw=0.07;zoom=1;hover=undefined;schedule();}
  function zoomBy(n:number){zoom=Math.min(4,Math.max(.5,zoom*n));schedule();}
  controls.append(button('−',()=>zoomBy(1/1.2),'缩小'),button('+',()=>zoomBy(1.2),'放大'),button('复位',reset,'重置视角'),button('全图',()=>focus(undefined),'返回全图'));
  function focus(v?:Vertex) {
    center=v;selected=v;active=undefined;
    query.value='';type.value='';reset();refresh();
  }
  function choose(v:Vertex,edge?:Edge) {
    const connected=g.adjacency.get(v)!;
    selected=v;
    active=edge || connected.find(e=>other(e,v)===center) ||
      (v!==center ? connected.find(e=>shown.includes(e)):undefined);
    inspect();schedule();
  }
  function matches(v:Vertex) {
    const q=query.value.trim().toLowerCase();
    return (!type.value||v.type===type.value) && (!q || [v.name,v.code,v.type,v.item?.tags.join(' ')].join(' ').toLowerCase().includes(q));
  }
  function refresh() {
    const filter=!!(type.value || query.value.trim());
    const visible=new Set<Vertex>();
    if(center) {
      visible.add(center);
      for(const edge of g.adjacency.get(center)!) {
        const v=other(edge,center);
        if(matches(v))visible.add(v);
        // Keep the article between a project and its actual repository reference.
        if(v.type==='文章' && edge.from===center) for(const e of g.adjacency.get(v)!) {
          if(e.from===v && e.to.type==='仓库' && (!filter||matches(v)||matches(e.to))) {
            visible.add(v);visible.add(e.to);
          }
        }
      }
    } else {
      g.nodes.filter(matches).forEach(v=>visible.add(v));
      if(filter) for(const e of g.edges) {
        if(matches(e.from)||matches(e.to)){visible.add(e.from);visible.add(e.to);}
      }
    }
    shown=g.edges.filter(e=>visible.has(e.from)&&visible.has(e.to));
    if(selected && !visible.has(selected)){selected=center;active=undefined;}
    for(const op of Array.from(scope.options))if(op.dataset.temp)op.remove();
    if(center && !center.home) {
      const op=new Option(center.name,center.id);op.dataset.temp='1';scope.add(op);
    }
    scope.value=center?.id||'';
    counter.textContent=visible.size+' 个节点   /   '+shown.length+' 条关系';
    heading.textContent=center?'局部视图':'全局视图';
    points=layout([...visible],shown,center);
    inspect();schedule();
  }
  function inspect() {
    detail.replaceChildren();list.replaceChildren();panel.scrollTop=0;
    const v=selected;
    const connections=v?g.adjacency.get(v)!:[];
    const overview=!v;
    detail.append(element('small',v?v.type+'   /   '+connections.length+' 条关联':'项目与系列'));
    detail.append(element('h3',v?.name||'全部项目'));
    if(active) {
      const note=element('div','','rx-evidence');
      note.append(element('b',active.label),element('div',active.from.name+(active.mutual?' ↔ ':' → ')+active.to.name),element('small',active.evidence));
      detail.append(note);
    } else if(v?.item)detail.append(element('p',v.item.description));
    else if(v?.code)detail.append(element('p',v.code));
    const actions=element('div','','rx-actions');
    if(v && v!==center) {
      actions.append(button('聚焦此节点',()=>focus(v)));
      actions.append(button('返回列表',()=>{selected=center;active=undefined;inspect();schedule();}));
    }
    if(v?.href) {
      const a=element('a',v.type==='文章'?'阅读文章':'查看引用');
      a.href=v.href;actions.append(a);
    }
    if(v?.item && opts.onItem)actions.append(button('资源详情',()=>opts.onItem!(v.item!)));
    if(v?.record && opts.onRecord)actions.append(button('查看记录',()=>opts.onRecord!(v.record!)));
    if(actions.childElementCount)detail.append(actions);
    const candidates=overview?g.nodes.filter(n=>matches(n)&&(n.home||query.value.trim()||type.value)):
      v===center?points.map(p=>p.v).filter(n=>n!==v&&matches(n)):
      connections.map(e=>other(e,v));
    const unique=[...new Set(candidates)];
    const heading=element('strong',(overview?'选择节点':'相关节点')+' · '+unique.length);
    detail.append(heading);
    const order=(a:Vertex,b:Vertex)=>Number(b.home)-Number(a.home)||a.type.localeCompare(b.type);
    const byType=new Map<string,Vertex[]>();
    for(const n of unique.sort(order)){
      if(!byType.has(n.type))byType.set(n.type,[]);
      byType.get(n.type)!.push(n);
    }
    if(!unique.length){
      const filtered=!!(query.value||type.value);
      list.append(element('p',filtered?'未找到匹配的节点。':'当前清单未记录关联。'));
      if(filtered && center)list.append(button('在全图中查找',()=>{
        center=selected=active=undefined;reset();refresh();
      }));
    }
    for(const [kind,group] of byType) {
      const section=element('details');section.open=candidates.length<25||!!type.value||!!query.value;
      section.append(element('summary',kind+' · '+group.length));
      for(const n of group) {
        const e=v && (connections.find(e=>other(e,v)===n) ||
          shown.find(e=>e.to===n && e.from.type==='文章'));
        const row=button('',()=>{
          if(!v||!points.some(p=>p.v===n))focus(n);
          else choose(n,e);
        });
        row.append(element('span',n.name),element('small',e?e.label:'聚焦'));
        section.append(row);
      }
      list.append(section);
    }
  }
  scope.onchange=()=>focus(g.nodes.find(v=>v.id===scope.value));
  type.onchange=()=>{selected=center;active=undefined;refresh();};
  query.oninput=()=>{selected=center;active=undefined;refresh();};
  query.onkeydown=e=>{if(e.key==='Enter'){
    const v=points.find(p=>p.v!==center&&matches(p.v))?.v;
    if(v)choose(v);
  }};

  function schedule() {
    if (!frame) frame=requestAnimationFrame(draw);
  }
  type Box={v:Vertex;x:number;y:number;w:number;h:number};
  let boxes:Box[]=[];
  function draw() {
    frame=0;
    if(!ctx||!width||!height)return;
    const c=ctx, scale=Math.min(width-36,height-110)*.43*zoom;
    c.clearRect(0,0,width,height);
    boxes=[];hits=[];
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);
    function project(x:number,y:number,z:number) {
      const d=z*cy-x*sy;
      const depth=y*sx+d*cx;
      const k=3.4/(3.4-depth);
      return {x:width/2+(x*cy+z*sy)*scale*k,y:height/2+(y*cx-d*sx)*scale*k,k};
    }
    // Rotate the reference plane with the network to give a depth cue during dragging.
    c.lineWidth=1;c.strokeStyle='#ffffff0d';
    for(let i=-4;i<=4;i++)for(const side of [0,1]) {
      const a=side?project(i/4,0,-1):project(-1,0,i/4);
      const b=side?project(i/4,0,1):project(1,0,i/4);
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
    const projected=points.map(({v,x,y,z})=>({v,...project(x,y,z)})).sort((a,b)=>a.k-b.k);
    const positions=new Map(projected.map(p=>[p.v,p]));
    const target=hover||selected;
    const near=new Set<Vertex>();
    for(const e of shown) {
      const a=positions.get(e.from)!,b=positions.get(e.to)!;
      const highlight=e.from===target || e.to===target;
      if(highlight)near.add(other(e,target!));
      c.strokeStyle=e===active?'#ffad68':highlight?(shown.length>60?'#ff913b57':'#ff913b99'):'#9094ac45';
      c.lineWidth=e===active?2:1;
      c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
    for(const {v,x,y,k} of projected) {
      const style=labelStyle(v),hot=v===target||v===selected;
      const radius=(hot?8:v.home?6:points.length>80?3:4.5)*k;
      hits.push({v,x,y,radius:Math.max(11,radius+4)});
      c.globalAlpha=hot||near.has(v)?1:Math.min(1,k*.74);
      c.save();c.translate(x,y);
      if(hot) {
        c.strokeStyle='#ff9e57';c.beginPath();c.arc(0,0,radius+5,0,tau);c.stroke();
      }
      if(style==='project')c.rotate(Math.PI/4);
      c.fillStyle=style==='project'?'#ff8832':style==='skill'?'#ffcb91':'#e9eaf1';
      c.strokeStyle=c.fillStyle;c.lineWidth=1.6;
      c.beginPath();
      if(style==='project'||style==='repo')c.rect(-radius,-radius,2*radius,2*radius);
      else c.arc(0,0,radius,0,tau);
      if(style==='resource'){c.stroke();c.fillStyle='#101016';}
      c.fill();c.restore();
    }
    c.globalAlpha=1;c.textBaseline='middle';
    const rank=(v:Vertex)=>v===target?6:v===selected?5:v===center?4:v.home?3:near.has(v)?2:1;
    const budget=Math.max(8,Math.floor(width*height/12000));
    for(const {v,x,y} of projected.reverse().sort((a,b)=>rank(b.v)-rank(a.v))) {
      if(boxes.length>=budget)break;
      if(!center && !type.value && !query.value && !v.home && !target)continue;
      if(x<0||x>width||y<0||y>height)continue;
      const hot=rank(v)>=4;
      c.font=(hot?'600 13px':'12px')+' system-ui, sans-serif';
      const name=plotLabel(v,width<450?15:23);
      const w=Math.ceil(c.measureText(name).width)+12,h=22;
      for(const [left,top] of [[x-w/2,y+16],[x-w/2,y-38],[x+15,y-11],[x-w-15,y-11]]) {
        const bx=Math.max(6,Math.min(width-w-6,left)),by=top;
        if(by<(width<500?70:46)||by+h>height-40)continue;
        if(boxes.some(b=>bx+w+2>b.x&&bx<b.x+b.w+2&&by+h+2>b.y&&by<b.y+b.h+2))continue;
        if(!hot&&hits.some(p=>p.x>bx-5&&p.x<bx+w+5&&p.y>by-5&&p.y<by+h+5))continue;
        boxes.push({x:bx,y:by,w,h,v});
        c.fillStyle=hot?'#342319':'#101017df';c.fillRect(bx,by,w,h);
        c.fillStyle=hot?'#ffb479':'#e1e1eb';c.fillText(name,bx+6,by+h/2);
        break;
      }
    }
  }
  function hit(e:PointerEvent) {
    const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    let dist=Infinity, result:Vertex|undefined;
    for(const h of hits) {
      const d=Math.hypot(x-h.x,y-h.y);
      if(d<=h.radius && d<=dist){result=h.v;dist=d;}
    }
    return result || boxes.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)?.v;
  }
  canvas.onpointerdown=e=>{
    if(!pointers.size){dragged=false;travel=0;}
    else dragged=true;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);
    if(!p) {
      hover=hit(e);canvas.style.cursor=hover?'pointer':'grab';schedule();return;
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    travel+=Math.hypot(dx,dy);
    if(travel>4)dragged=true;
    if(dragged) {
      hover=undefined;canvas.style.cursor='grabbing';
      const q=[...pointers.values()].find(a=>a!==p);
      if(q)zoomBy(Math.hypot(e.clientX-q.x,e.clientY-q.y)/Math.max(1,Math.hypot(p.x-q.x,p.y-q.y)));
      else {yaw+=dx*.009;pitch-=dy*.009;schedule();}
    }
    p.x=e.clientX;p.y=e.clientY;
  };
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);canvas.style.cursor='grab';
    const v=hit(e);
    if(!dragged&&v)choose(v);
  };
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);dragged=true;};
  canvas.onpointerleave=()=>{hover=undefined;schedule();};
  canvas.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001));};
  canvas.onkeydown=e=>{
    switch(e.key){
      case 'ArrowLeft':yaw-=.14;break;
      case 'ArrowRight':yaw+=.14;break;
      case 'ArrowUp':pitch+=.14;break;
      case 'ArrowDown':pitch-=.14;break;
      case '+':case '=':zoomBy(1.2);break;
      case '-':zoomBy(1/1.2);break;
      default:return;
    }
    e.preventDefault();schedule();
  };
  const observer=new ResizeObserver(()=>{
    const dpr=Math.min(devicePixelRatio,2);
    width=canvas.clientWidth;height=canvas.clientHeight;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx?.setTransform(dpr,0,0,dpr,0,0);schedule();
  });
  observer.observe(canvas);
  refresh();
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);app.remove();};
}

// Golden-angle shells keep dense lists readable without simulating extra relationships.
function layout(visible:Vertex[],shown:Edge[],center?:Vertex):Point[] {
  const result:Point[]=[];
  function scatter(group:Vertex[],radius:number,origin={x:0,y:0,z:0}) {
    group.forEach((v,i)=>{
      const sparse=group.length<11;
      const angle=sparse?tau*i/group.length-Math.PI/2:i*2.399963;
      const dz=sparse ? .35*Math.cos(2*angle+.5):1-2*(i+.5)/group.length;
      const r=radius*Math.sqrt(1-dz*dz);
      result.push({v,x:origin.x+Math.cos(angle)*r,y:origin.y+Math.sin(angle)*r,z:origin.z+radius*dz});
    });
  }
  if(center) {
    result.push({v:center,x:0,y:0,z:0});
    const direct=new Set(shown.filter(e=>e.from===center||e.to===center).map(e=>other(e,center)));
    const outer=visible.filter(v=>v!==center&&!direct.has(v));
    scatter([...direct],outer.length ? .61:.84);
    scatter(outer,1);
  } else {
    const roots=visible.filter(v=>v.home);
    const children=new Map(roots.map(v=>[v,[] as Vertex[]]));
    const parent=new Map<Vertex,Vertex>();
    for(const e of shown)if(e.from.home&&!e.to.home)parent.set(e.to,e.from);
    for(const v of visible)if(!v.home) {
      const owner=parent.get(v);
      if(owner)children.get(owner)!.push(v);
      else roots.push(v);
    }
    scatter(roots,.78);
    for(const p of result.slice())scatter(children.get(p.v)||[],.24,p);
  }
  return result;
}
