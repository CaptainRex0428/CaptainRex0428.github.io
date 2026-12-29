import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {buildSync} from 'esbuild';
import {mergePublic,siteCatalog} from '../src/data/hub-export.mjs';
import {siteProject} from '../src/data/hub-identity.mjs';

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
const merge = (rows,items)=>mergePublic(rows,JSON.stringify({schema:1,items}),approved,publishable);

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
  assert.equal(await mergePublic(data.items.filter(x=>x.projectId===siteProject),extra,approved,publishable),raw);
});
