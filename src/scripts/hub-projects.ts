export type ProjectRow = { name:string; group:string; level:string; id:string };
export type Relation = { name:string; type:string; id:string; projectId:string; evidence:string; url?:string };
const fields = ['名称','所属领域','项目层级','登记编号'];
const optional = ['类型','关联项目','关联依据','来源地址'];

export function cleanProjects(records:unknown):ProjectRow[] {
  if (!Array.isArray(records) || records.length>2000) throw new Error();
  const projects:ProjectRow[]=[];
  const seen=new Set<string>();
  for (const row of records) {
    if (!row || typeof row!=='object') throw new Error();
    const { name,group,level,id }=row;
    if (group==='外部参考') continue;
    if (level!=='正式项目' && level!=='专题与子项目') continue;
    if ([name,group,id].some(v=>typeof v!=='string'||!v.trim()||v.length>180||/[\x00-\x1f]/.test(v))) throw new Error();
    if (seen.has(id)) continue;
    seen.add(id);
    projects.push({ name,group,level,id });
  }
  return projects;
}

// Ignore other columns, including notes that can contain commas, quotes or line breaks.
export function readProjects(raw:string) {
  if (raw.length>8*1024*1024) throw new Error();
  const csv=raw.replace(/^\uFEFF/,'')+'\n';
  const records:ProjectRow[]=[];
  const links:Relation[]=[];
  let indexes:number[]=[];
  let row:string[]=[];
  let value='',quoted=false,ended=false;
  for(let pos=0;pos<csv.length;pos++){
    const ch=csv[pos];
    if(quoted){
      if(ch!=='"')value+=ch;
      else if(csv[pos+1]==='"'){value+='"';pos++;}
      else{quoted=false;ended=true;}
    }else if(ch===','||ch==='\r'||ch==='\n'){
      row.push(value.trim());
      value=''; ended=false;
      if(row.length>200)throw new Error();
      if(ch===',')continue;
      if(ch==='\r'&&csv[pos+1]==='\n')pos++;
      if(row.some(Boolean)){
        if(!indexes.length){
          indexes=fields.map(key=>row.indexOf(key));
          if(indexes.includes(-1))throw new Error();
          indexes.push(...optional.map(key=>row.indexOf(key)));
        }else{
          const [name,group,level,id,type,targets,evidence,source]=indexes.map(index=>row[index]||'');
          if(level==='正式项目'||level==='专题与子项目')records.push({name,group,level,id});
          if(name && type && targets && evidence){
            if(name.length>180||id.length>180||type.length>60||targets.length>2000||evidence.length>800)throw new Error();
            // A source is only a join key against known items, never a request or a new link.
            const url=source.length<=600 && source.startsWith('https://') ? source : undefined;
            for(const projectId of new Set(targets.split(/[;,；，、|\s]+/).filter(Boolean))){
              if(links.length>=2000)throw new Error();
              links.push({name,type,id,projectId,evidence,url});
            }
          }
        }
      }
      row=[];
    }else if(ended)throw new Error();
    else if(ch==='"'&&!value)quoted=true;
    else value+=ch;
  }
  if(quoted||!records.length)throw new Error();
  const projects=cleanProjects(records);
  const ids=new Set(projects.map(row=>row.id));
  return {projects,relations:links.filter(row=>ids.has(row.projectId))};
}
