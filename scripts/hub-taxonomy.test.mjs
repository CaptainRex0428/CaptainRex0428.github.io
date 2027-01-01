import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {buildSync} from 'esbuild'
import {classify,normalizeTag,groups} from '../src/data/hub-taxonomy.mjs'
import {indexData,mergePublic} from '../src/data/hub-export.mjs'
import {siteProject,sdcProject} from '../src/data/hub-identity.mjs'
import {sdcChapter,characterKeys} from '../src/data/sdc-collection.mjs'

const bundle=buildSync({entryPoints:['src/scripts/hub-public.ts'],bundle:true,format:'esm',write:false})
const {approved,publishable}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const json=path=>JSON.parse(readFileSync(path,'utf8'))
const input=json('public/hub/entries.json')
const output=json('dist/hub/index.json')
const hash=data=>createHash('sha256').update(JSON.stringify(data)).digest('hex')

test('one catalog, exact membership, scoped series and unchanged additional rows',async()=>{
  assert.equal(output.schema,2)
  assert.equal(existsSync('dist/hub/catalog.json'),false)
  const rows=await approved(output)
  assert.deepEqual(rows.filter(r=>r.projectId!==siteProject),await approved(input))
  const c=output.catalog
  assert.deepEqual(c.entries.map(e=>e.id),rows.map(r=>r.id).sort())
  assert.equal(c.indexSha256,hash({schema:1,items:output.items}))
  assert.equal(c.entries.filter(e=>e.series==='SDF Normal Baker').length,7)
  assert.equal(c.entries.filter(e=>e.series==='UE 材质参数翻译').length,2)
  assert.equal(c.entries.find(e=>e.id===rows.find(r=>r.entry.knowledgeId==='ue-material-translation-001').id).format,'方案')
  assert(c.entries.some(e=>e.format==='文章'))
  assert(c.tags.every(t=>groups.includes(t.group)))
  assert.equal(new Set(c.tags.map(t=>t.id)).size,c.tags.length)
})

test('SeaSun-SDC-Game keeps the existing source identity, separate series and explicit corrections',()=>{
  const entries=new Map(output.catalog.entries.map(c=>[c.id,c]))
  const own=output.items.filter(r=>sdcChapter(r) && entries.has(r.id))
  assert(own.length>=9)
  for(const row of own){
    assert.equal(row.projectId,sdcProject)
    assert.equal(entries.get(row.id).project,'SeaSun-SDC-Game')
    assert.equal(entries.get(row.id).series,sdcChapter(row).series)
  }
  for(const key of characterKeys){
    const row={projectId:sdcProject,entry:{...own[0].entry,knowledgeId:'sdc-character-'+key}}
    assert.equal(classify(row).entry.project,'SeaSun-SDC-Game')
    assert.equal(classify(row,{project:'校订项目'}).entry.project,'校订项目')
    assert.equal(classify({...row,projectId:'unrelated'}).entry.project,'unrelated')
  }
  assert.equal(classify({projectId:sdcProject,entry:{...own[0].entry,knowledgeId:'unrelated'}}).entry.project,sdcProject)
})

test('known aliases and version labels stay separate, unknown material is unclassified',()=>{
  for(const name of ['UE','ue5','Unreal Engine','UE5.6','虚幻引擎'])assert.equal(normalizeTag(name),'Unreal Engine')
  const row={id:'x',projectId:'demo',entry:{type:'knowledge',knowledgeId:'other',title:'UE5.6 UE Unreal Engine'}}
  const {entry}=classify(row)
  assert.equal(entry.topic,'待归类')
  assert.deepEqual(entry.tags,['Unreal Engine','UE 5.6'])
  for(const [kind,label] of [['article','文章'],['prompt','提示词'],['solution','方案'],['render:eye','交互演示']]){
    row.entry.body='[hub:'+kind+']\nbody'
    assert.equal(classify(row).entry.format,label)
  }
})

test('manual catalog annotations and source attribution survive merging',async()=>{
  const edited=structuredClone(input)
  const target=edited.catalog.entries[0]
  Object.assign(target,{topic:'示例主题',author:'Example',project:'Example',series:'示例专题',sourceVersion:'2026',evidence:'原文署名'})
  const merged=JSON.parse(await mergePublic([],JSON.stringify(edited),approved,publishable))
  assert.deepEqual(merged.catalog.entries[0],target)
  assert.deepEqual(merged.items,input.items)
})

test('reject detached catalog, injected fields, sensitive literals, unknown tags and duplicate placement',async()=>{
  for(const change of [
    d=>d.schema=1,
    d=>d.catalog.indexSha256='0'.repeat(64),
    d=>d.catalog.entries[0].author='password: example',
    d=>d.catalog.entries[0].evidence='C:/Users/Example',
    d=>d.catalog.entries[0].tags=['unknown'],
    d=>d.catalog.entries[0].local=true,
    d=>d.catalog.entries[0].id=d.catalog.entries[1].id,
    d=>d.catalog.entries.pop(),
  ]){
    const data=structuredClone(input)
    change(data)
    await assert.rejects(approved(data))
  }
})

test('retain history, expose exactly one current location',async()=>{
  const previous=input.items[0]
  const {projectId}=previous
  const entry={...previous.entry,version:previous.entry.version+1,supersedes:previous.id}
  const next={id:hash({schema:1,projectId,entry}),projectId,entry}
  const data=indexData([previous,next].sort((a,b)=>a.id.localeCompare(b.id)))
  assert.equal(data.items.length,2)
  assert.deepEqual(await approved(data),[next])
  assert.deepEqual(data.catalog.entries.map(e=>e.id),[next.id])
})

test('structured workflows stay searchable, portable and private to the Hub navigation',async()=>{
  const {parseWorkflow}=await import('../src/scripts/hub-workflow.mjs')
  const output=json('dist/hub/index.json')
  const all=await approved(output)
  const hub=readFileSync('dist/hub/index.html','utf8')
  const home=readFileSync('dist/index.html','utf8')
  for(const [id,status,tag] of [['wf-library','checked','n8n'],['wf-rss-editorial','reference','RSS']]){
    const row=all.find(r=>r.projectId===siteProject&&r.entry.knowledgeId==='hub-'+id)
    const meta=output.catalog.entries.find(c=>c.id===row.id)
    assert.equal(meta.format,'工作流')
    assert.equal(meta.section,'工作流库')
    assert.equal(meta.topic,'工作流设计')
    assert.ok(meta.tags.includes(tag))
    const {body}=row.entry
    const marker='[hub:workflow]\n'
    assert.ok(body.startsWith(marker))
    const flow=parseWorkflow(body.slice(marker.length))
    assert.equal(flow.id,id)
    assert.equal(flow.status,status)
    assert.equal(parseWorkflow(JSON.stringify({...flow,steps:[{...flow.steps[0],after:[flow.steps[0].id]}]})),null)
    const url='/hub/pages/'+id+'/'
    assert.ok(hub.includes(url)&&!home.includes(url))
    assert.ok(readFileSync('dist'+url+'index.html','utf8').includes(flow.trigger))
  }
})
