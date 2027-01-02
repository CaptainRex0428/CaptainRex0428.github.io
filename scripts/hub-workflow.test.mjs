import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {parseWorkflow,orderWorkflow,flowLayout,workflowText,readWorkflowFile,workflowHandoff,rssReviewExample} from '../src/scripts/hub-workflow.mjs'

const source=parseWorkflow(readFileSync(new URL('../src/hub/documents/wf-library/body.md',import.meta.url),'utf8').trim())

test('handoff binds the original version and graph including failure text, without leaking the text',async()=>{
 const code=await workflowHandoff(source)
 assert.equal(code,'hub-n8n:v1:wf-library:1.0.0:22b363537326985ea7ce5abf7662e3b00b6e7f5548a9c5d75a84ba948377600a')
 const rss=parseWorkflow(readFileSync(new URL('../src/hub/documents/wf-rss-editorial/body.md',import.meta.url),'utf8').trim())
 assert.equal(await workflowHandoff(rss),'hub-n8n:v1:wf-rss-editorial:1.0.0:a0fbb2c22ad81af097de0c0712c3120eb7e9e3ff0d1d97c9b816ba245d4e27e7')
 const edited=structuredClone(source)
 edited.steps[0].failure+='new'
 assert.notEqual(await workflowHandoff(edited),code)
 assert.equal(await workflowHandoff({...source,position:[80,30]}),code)
})
test('fixed n8n example is the approved inactive fixture, three samples in and two distinct records out',()=>{
 const sample=rssReviewExample()
 const bytes=JSON.stringify(sample)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'a48f4cbdddfd141a38e1759c3e63e5b2fb3ec9d44f99d3a32cf14e8a4f07c567')
 assert.equal(sample.settings.saveManualExecutions,true)
 assert.equal(sample.settings.saveDataSuccessExecution,'all')
 const base=structuredClone(sample)
 Object.assign(base.settings,{saveManualExecutions:false,saveDataSuccessExecution:'none'})
 assert.equal(createHash('sha256').update(JSON.stringify(base)).digest('hex'),'68c5c80c058507cd4f3c60ffdcff0d68d0bb4c0339d499ed82f97a8464e7f934')
 assert.equal(sample.active,false)
 const parsed=readWorkflowFile(bytes).flow
 assert.equal(parsed.steps.length,6)
 assert.equal(parsed.steps.flatMap(s=>s.after).length,7)
 const rows=sample.nodes.filter(n=>n.type==='n8n-nodes-base.set').map(n=>n.parameters.jsonOutput)
 assert.equal(rows.length,3)
 assert.equal(new Set(rows).size,2)
})
test('levels center parallel branches horizontally and vertically',()=>{
 const [start,a,b,end]=flowLayout(source,false)
 assert.equal(a[0],b[0])
 assert.equal(a[1]+b[1],0)
 assert.ok(start[0]<a[0]&&a[0]<end[0])
 const [,c,d]=flowLayout(source,true)
 assert.equal(c[1],d[1])
 assert.ok(c[0]+174<d[0])
})
test('edits sort steps, preserve merge input order and invalidate validation',()=>{
 const flow=structuredClone(source)
 flow.steps.reverse()
 const sorted=orderWorkflow(flow)
 assert.equal(sorted.steps[0].id,'collect')
 assert.equal(sorted.status,'reference')
 assert.deepEqual(sorted.steps.find(s=>s.id==='adapt').after,['index','inspect'])
 assert.equal(source.status,'checked')
 for(const after of [['collect'],['index'],['missing'],['index','index']]){
  const invalid=structuredClone(source)
  invalid.steps[0].after=after
  assert.equal(orderWorkflow(invalid),null)
 }
 const duplicate=structuredClone(source)
 duplicate.steps.push(duplicate.steps[0])
 assert.equal(orderWorkflow(duplicate),null)
})
test('portable JSON is readable near the size limit, retains strict grammar and imports as reference',()=>{
 const flow={...source,status:'verified'}
 flow.title+='a'.repeat(5985-JSON.stringify(flow).length)
 assert.equal(workflowText(flow).length,5985)
 assert.deepEqual(parseWorkflow(workflowText(flow)),flow)
 assert.equal(readWorkflowFile(workflowText(flow)).flow.status,'reference')
 assert.equal(readWorkflowFile(workflowText(flow)+' '),null)
 assert.equal(readWorkflowFile(JSON.stringify({...source,title:'<html>'})),null)
 assert.equal(readWorkflowFile('{"id":"x",'+JSON.stringify(source).slice(1)),null)
 assert.equal(readWorkflowFile('x'.repeat(1048577)),null)
})
test('draft coordinates are bounded, complete, and kept outside the portable schema',()=>{
 const points=flowLayout(source,true)
 const draft={format:'hub-layout-1',body:JSON.stringify(source),vertical:true,points}
 const roundtrip=readWorkflowFile(JSON.stringify(draft))
 assert.deepEqual(roundtrip.points,points)
 assert.equal(roundtrip.flow.status,'reference')
 assert.equal(parseWorkflow(JSON.stringify(draft)),null)
 for(const bad of [[],[...points,null],points.map(()=>[0,999999]),points.map(()=>[0,'0'])])
  assert.equal(readWorkflowFile(JSON.stringify({...draft,points:bad})),null)
})
test('n8n strips names and parameters and rejects ambiguous ports and unsupported types',()=>{
 const nodes=['manualTrigger','set','removeDuplicates','merge'].map((type,i)=>({
  type:'n8n-nodes-base.'+type,name:'private'+i,parameters:{text:'private'},credentials:{name:'private'}}))
 const edge=(i,index=0)=>({type:'main',node:nodes[i].name,index})
 const connections={private0:{main:[[edge(1),edge(2)]]},private1:{main:[[edge(3,1)]]},private2:{main:[[edge(3)]]}}
 const load=()=>readWorkflowFile(JSON.stringify({nodes,connections}))
 assert.deepEqual(load().flow.steps[3].after,['step3','step2'])
 assert.equal(load().n8n,true)
 assert.ok(!readWorkflowFile(workflowText(load().flow)).n8n)
 assert.ok(!JSON.stringify(load()).includes('private'))
 connections.private1.main[0][0].index=0
 assert.equal(load(),null)
 connections.private1.main[0][0].index=1
 nodes[1].type='n8n-nodes-base.code'
 assert.equal(load(),null)
})
