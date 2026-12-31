import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {buildSync} from 'esbuild';
import {indexData,mergePublic,siteCatalog} from '../src/data/hub-export.mjs';
import {sources,localPages,syncPages} from '../src/data/hub-manual.mjs';
import {parsePresentation,splitBlocks} from '../src/scripts/hub-presentation.mjs';
import {siteProject,isSdcManual,sdcProject} from '../src/data/hub-identity.mjs';
import {sdcChapter,characterKeys,characterPath} from '../src/data/sdc-collection.mjs';
import {bakerChapter,bakerModule,bakerBlocks,bakerLinks} from '../src/data/hub-baker.mjs';

// Load the same TS checks used by the browser and by the static Astro endpoint.
const bundle = buildSync({entryPoints:['src/scripts/hub-public.ts'],bundle:true,format:'esm',write:false});
const {publishable,approved} = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const site = 'https://captainrex0428.github.io';
const article = {post:{data:{published:true,title:'A',description:'Summary',tags:[],date:new Date('2025-01-01')}},
  id:'a',path:'/blog/a/',series:'Series',project:'series',date:'2025-01-01'};
const asset = {id:'b',title:'B',url:site+'/b',description:'Tool',tags:[],type:'tool',author:'Bob'};
const native = siteCatalog([asset],[article],site);
const entry = native[0].entry;
function extra(changes={}) {
  const projectId='other', value={...entry,...changes};
  const id=createHash('sha256').update(JSON.stringify({schema:1,projectId,entry:value})).digest('hex');
  return {id,projectId,entry:value};
}
const merge = (rows,items)=>mergePublic(rows,JSON.stringify(indexData(items)),approved,publishable);

test('only published articles and public card fields, shared alias appears once', () => {
  const draft = {post:{data:{published:false}}};
  const alias = {...asset,id:'a',type:'knowledge',url:site+'/blog/a/',prompt:'DO_NOT_EXPORT'};
  const rows = siteCatalog([alias],[draft,article],site);
  assert.equal(rows.length,1);
  assert.equal(rows[0].entry.title,'A');
  assert.equal(rows[0].entry.source,alias.url);
  assert.ok(!JSON.stringify(rows).includes(alias.prompt));
  assert.throws(()=>siteCatalog([asset,{...asset,id:'c'}],[],site));
  assert.throws(()=>siteCatalog([{...asset,url:'https://example.com/?credential=secret'}],[],site));
});

test('canonical bytes, stable across builds, public additions retain history',async()=>{
  const first=extra(), next=extra({version:2,supersedes:first.id,title:'New'});
  const additions=[first,next].sort((a,b)=>a.id.localeCompare(b.id));
  const raw=await merge(native,additions);
  assert.equal(await merge([...native].reverse(),additions),raw);
  const payload=JSON.parse(raw);
  assert.equal(payload.items.length,4);
  const readable=await approved(payload);
  assert.equal(readable.length,3);
  assert.equal(readable.find(x=>x.projectId==='other').entry.title,'New');
  assert.ok(readable.some(x=>x.projectId===siteProject && x.entry.knowledgeId===entry.knowledgeId));
});

test('reject private records, conflicting versions, spoofed native namespace and invalid digests',async()=>{
  for(const invalid of [[extra({visibility:'private'})], [extra(),extra()], [native[0]], [{...extra(),id:'0'.repeat(64)}]]) {
    await assert.rejects(merge(native,invalid));
  }
  await assert.rejects(mergePublic(native,'{"schema":1,"items":[]}\n',approved,publishable));
});

test('built page and index have the same set of published articles',async()=>{
  const raw=readFileSync('dist/hub/index.json','utf8');
  const data=JSON.parse(raw);
  assert.equal(raw,JSON.stringify(data));
  const expected=[...readFileSync('dist/hub/index.html','utf8').matchAll(/<article [^>]*?data-id="([^"]+)"/g)].map(m=>m[1]);
  const actual=(await approved(data)).filter(r=>r.projectId===siteProject&&r.entry.source.startsWith(site+'/blog/')).map(r=>r.entry.knowledgeId);
  assert.ok(expected.length>0);
  assert.deepEqual(actual.sort(),expected.sort());
  const extra=readFileSync('public/hub/entries.json','utf8');
  assert.deepEqual(JSON.parse(await mergePublic(data.items.filter(x=>x.projectId===siteProject),extra,approved,publishable)).items,data.items);
});

test('Hub format markers are explicit, local and data-only',()=>{
  assert.equal(parsePresentation('plain'),null);
  for(const body of [' [hub:prompt]\nraw','[hub:render:bad]\ntext','[hub:article]\n  ','x\n[hub:solution]\ny'])
    assert.equal(parsePresentation(body),null);
  for(const kind of ['article','prompt','solution','render:eye']){
    const e=extra({body:'[hub:'+kind+']\n## Plain text'});
    const page=syncPages([e])[0];
    assert.equal(page.kind,kind.split(':')[0]);
    assert.equal(page.slug,'sync-'+e.id);
    assert.equal(page.home,false);
  }
  const text='<img src=x onerror=alert(1)>';
  assert.deepEqual(splitBlocks('## Intro\n- One\n- Two\n```js\n'+text+'\n```'),[
    {type:'h2',text:'Intro'},{type:'ul',items:['One','Two']},{type:'code',text}]);
});

test('standalone pages keep complete text, independent home selection and the public schema',async()=>{
  const inputs=sources('src/hub/examples');
  const pages=localPages(site,inputs,publishable);
  assert.equal(pages.length,4);
  assert.ok(pages.every(p=>!p.home&&p.row.entry.source===site+'/hub/pages/'+p.slug+'/'));
  assert.equal((await approved(JSON.parse(await merge(pages.map(p=>p.row),[])))).length,4);
  const input=inputs.find(p=>p.meta.kind==='article');
  const pick=meta=>localPages(site,[{...input,meta:{...input.meta,...meta}}],publishable);
  assert.equal(pick({home:true})[0].home,true);
  assert.equal(pick({home:undefined})[0].home,false);
  assert.equal(pick({home:true})[0].row.id,pick({home:false})[0].row.id);
  for(const fields of [{published:false},{published:undefined},{visibility:'private'},{visibility:undefined}])
    assert.equal(pick({home:true,...fields}).length,0);
  for(const bad of [{home:'yes'},{kind:'render',renderer:'arbitrary'},{validation:'unverified'},{kind:'html'}])
    assert.throws(()=>pick(bad));
  const compile=body=>localPages(site,[{...input,body}],publishable)[0];
  const long='## First\n'+('测试长文。'.repeat(1600));
  const page=compile(long);
  assert.equal(page.body,long);
  assert.ok(page.row.entry.body.includes('First')&&page.row.entry.body.length<6000);
  assert.notEqual(page.row.id,compile(long+'a').row.id);
  assert.throws(()=>compile(long+'\npassword: private'));
  assert.throws(()=>localPages(site,[input,input],publishable));
  assert.throws(()=>localPages(site,[{...input,slug:'../unsafe'}],publishable));
});

test('the normal build excludes synthetic pages and has no implicit homepage link',()=>{
  const source=sources('src/hub/documents');
  const front=readFileSync('dist/index.html','utf8');
  const hub=readFileSync('dist/hub/index.html','utf8');
  for(const file of [front,hub,readFileSync('dist/hub/index.json','utf8')])
    assert.doesNotMatch(file,/hub-demo-eye|hub\/pages\/demo-eye/);
  for(const {slug,meta} of source){
    const href='/hub/pages/'+slug+'/';
    assert.equal(front.includes(href),meta.home===true);
    assert.ok(hub.includes(href));
    assert.ok(readFileSync('dist'+href+'index.html','utf8').includes('<article'));
  }
});

test('SDF Normal Baker uses the original seven records, with two scoped library shortcuts',async()=>{
  const rows=await approved(JSON.parse(readFileSync('dist/hub/index.json','utf8')));
  const records=rows.filter(r=>bakerChapter(r)?.pinned);
  assert.equal(records.length,7);
  assert.equal(new Set(records.map(r=>bakerChapter(r).group)).size,1);
  assert.deepEqual(records.map(r=>bakerChapter(r).resource).filter(Boolean).sort(),['tool','workflow']);
  const example=records[0];
  assert.equal(bakerChapter({...example,projectId:'other'}),undefined);
  assert.equal(bakerChapter({...example,entry:{...example.entry,knowledgeId:'nose-toon-normal-baker-other'}}),undefined);
  assert.equal(bakerChapter({...example,entry:{...example.entry,source:'https://example.com/'}}).pinned,false);
  const html=readFileSync('dist/hub/index.html','utf8');
  const modules=new Set();
  for(const page of syncPages(records)){
    const path='/hub/pages/'+page.slug+'/';
    assert.ok(html.includes(path));
    const output=readFileSync('dist'+path+'index.html','utf8');
    assert.ok(output.includes(bakerChapter(page.row).title));
    assert.ok(output.includes(bakerLinks.package));
    assert.equal(page.body,page.row.entry.body);
    if(page.slug.includes('modules-')){
      for(const m of output.matchAll(/href="([^"]+\/src\/nose_toon_normal_baker\/(\w+\.py))"/g)){
        assert.equal(m[1],bakerModule(m[2]));
        modules.add(m[2]);
      }
    }
  }
  assert.equal(modules.size,91);
  assert.equal(bakerModule('../file.py'),undefined);
  assert.equal(bakerBlocks('|a|b|\n|---|---|\n|x|')[0].type,'p');
});

test('Baker guide places real Blender captures, inputs and output only on its pinned usage page',()=>{
  const prefix='src/assets/baker/0.11.138/';
  const read=key=>readFileSync('dist/hub/pages/sync-sdf-normal-baker-'+key+'/index.html','utf8');
  const html=read('usage');
  const paths=new Set([...html.matchAll(/<img [^>]*src="(\/_astro\/[^"]+\.png)"/g)].map(m=>m[1]));
  const files=['workbench','calibration','session','sequence','alignment','sdf-045','sdf-090',
    'sdf-135','normal-090','difference','export','painted-normal','000','045','090','135','180'];
  const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
  const originals=new Set(files.map(file=>sha(readFileSync(prefix+file+'.png'))));
  assert.equal(paths.size,17);
  const offline=JSON.parse(readFileSync('dist/hub/offline-manifest.json','utf8'));
  for(const path of paths){
    assert.ok(html.includes('href="'+path+'"'));
    const bytes=readFileSync('dist'+path);
    assert.equal(bytes.toString('hex',0,8),'89504e470d0a1a0a');
    assert.ok(originals.delete(sha(bytes)),path);
    assert.ok(offline.files.some(f=>f.path===path && f.sha256===sha(bytes)),path);
    assert.ok(!read('catalog').includes(path));
  }
  assert.equal(html.match(/<figure class="baker-step"/g)?.length,10);
  assert.equal(originals.size,0);
});

test('UE material translation groups the method and solution without renaming the entire project',()=>{
  const records = JSON.parse(readFileSync('dist/hub/index.json','utf8')).items
  const row = id => records.find(r=>r.projectId===sdcProject && r.entry.knowledgeId===id)
  const method = row('stable-parameter-key-display-metadata')
  const solution = row('ue-material-translation-001')
  const group = sdcChapter(method)
  assert.equal(group.series,'UE 材质参数翻译')
  assert.equal(group.group,'public:'+sdcProject+'/material-translation')
  assert.equal(sdcChapter(solution).group,group.group)
  assert.equal(sdcChapter(solution).series,group.series)
  assert.equal(group.pinned,false)
  assert.equal(sdcChapter({...method,projectId:'other'}),undefined)
  assert.equal(sdcChapter({...solution,entry:{...solution.entry,knowledgeId:'ue-material-translation-002'}}),undefined)
  assert.notEqual(sdcChapter(row('nose-toon-normal-baker-usage')).group,group.group)
})

test('SDC manuals are scoped to the project and separate the character and Baker series',async()=>{
  const records=await approved(JSON.parse(readFileSync('dist/hub/index.json','utf8')));
  const baker=records.find(row=>sdcChapter(row)?.key==='usage');
  const example={projectId:sdcProject,entry:{...baker.entry,version:1,knowledgeId:'sdc-character-overall',
    source:site+characterPath('overall'),body:'[hub:solution]\nExample'}};
  assert.equal(isSdcManual({row:example,kind:'solution'}),true);
  assert.equal(isSdcManual({row:example,kind:'article'}),true);
  for(const kind of ['prompt','render'])assert.equal(isSdcManual({row:example,kind}),false);
  for(const id of ['other',siteProject]){
    const row={...example,projectId:id};
    assert.equal(sdcChapter(row),undefined);
    assert.equal(isSdcManual({row,kind:'article'}),false);
  }
  assert.notEqual(sdcChapter(example).group,sdcChapter(baker).group);
  assert.equal(sdcChapter({...example,entry:{...example.entry,source:site+'/'}}).pinned,false);
  assert.equal(sdcChapter({...example,entry:{...example.entry,version:2}}).pinned,false);
  assert.equal(syncPages([{...example,entry:{...example.entry,body:'No marker'}}]).length,0);
  const read=slug=>readFileSync('dist/hub/pages/'+slug+'/index.html','utf8');
  const guide=read(sdcChapter(baker).slug);
  assert.equal(guide.match(/class="sdc-turn"/g)?.length,1);
  for(const key of ['calibration','alignment','export']){
    assert.ok(guide.includes('href="#shot-'+key+'"'));
    assert.ok(guide.includes('id="shot-'+key+'"'));
  }
  const manuals=syncPages(records).filter(p=>sdcChapter(p.row)?.pinned && sdcChapter(p.row).collection==='character');
  if(manuals.length!==characterKeys.length)return;
  for(const page of manuals){
    const key=sdcChapter(page.row).key;
    const html=read(page.slug);
    assert.ok(html.includes('class="sdc-text"'));
    assert.ok(html.includes('/hub/pages/'+sdcChapter(baker).slug+'/'));
    assert.doesNotMatch(html,/media\/lookdev|Slot 7 使用|[A-Z]:\\|ReviewKit|\.bundle"/);
    for(const k of characterKeys)if(k!==key)assert.ok(html.includes(characterPath(k)));
    const count={'hair-art':21,'skin-art':36,'eye-art':62}[key];
    if(count)assert.equal(html.match(/near-0\.webp/g)?.length,count);
    if(key==='overall')assert.equal(html.match(/<video /g)?.length,2);
    if(key.endsWith('-tech'))assert.ok(html.includes('<summary>Mermaid</summary>'));
  }
});
