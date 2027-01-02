import test from 'node:test'
import assert from 'node:assert/strict'
import {parseWorkflow,workflowHandoff,workflowTemplate,workflowV2,workflowArchive,readWorkflowFile,flowLayout,previewWorkflow} from '../src/scripts/hub-workflow.mjs'

const data=workflowTemplate()
const body=JSON.stringify(data)
const checked=f=>parseWorkflow(JSON.stringify(f))
test('native contract keeps legacy format strict and refuses unsafe references and invalid routes',()=>{
 assert.deepEqual(checked(data),data)
 for(const patch of [{when:'fork:yes'},{kind:'unknown'},{ref:'bad'},{kind:'tool',ref:'file/path'},{kind:'tool',ref:'tab text'},
  {kind:'agent',ref:'a'.repeat(129)},{ref:1},{when:'check:yes:later'},{after:[],when:'check:yes'},{when:'check:maybe'},{extra:true}]){
  const next=structuredClone(data)
  Object.assign(next.steps[1],patch)
  assert.equal(checked(next),null)
 }
 const old=structuredClone(data)
 old.schema=1
 assert.equal(checked(old),null)
 for(const step of old.steps){delete step.kind;delete step.when;delete step.ref}
 assert.ok(checked(old))
 assert.ok(checked(workflowV2(old)))
 for(const k of ['agent','skill','solution','tool','mcp','knowledge']){
  const next=structuredClone(data)
  Object.assign(next.steps[1],{kind:k,ref:'Example-1:node.v2'})
  assert.ok(checked(next))
 }
 assert.equal(parseWorkflow(body.replace('"when":','"when":"","when":')),null)
})
test('native handoff binds step types, refs and branches',async()=>{
 const original=await workflowHandoff(data)
 assert.match(original,/^restart-workflow:v2:editorial-check:1\.0\.0:[a-f0-9]{64}$/)
 for(const patch of [{kind:'step'},{kind:'skill',ref:'S-test'},{when:'check:no'}]){
  const next=structuredClone(data)
  Object.assign(next.steps[1],patch)
  assert.notEqual(await workflowHandoff(next),original)
 }
})
test('approval cannot be bypassed by next, and both paths finish all shared checks',()=>{
 const pending=previewWorkflow(data,['yes','next'])
 assert.equal(pending.current.kind,'approval')
 assert.equal(pending.states.get('approve'),'waiting')
 const refused=previewWorkflow(data,['yes','reject','next'])
 assert.ok(refused.stopped)
 assert.equal(refused.states.get('result'),'pending')
 for(const answers of [['yes','approve'],['no','next']]){
  const afterChoice=previewWorkflow(data,answers)
  assert.equal(afterChoice.current.kind,'parallel')
  assert.equal(afterChoice.skipped,1)
  const first=[...answers,'next']
  const second=[...first,'approve']
  for(const [votes,id] of [[first,'facts'],[second,'images']]){
   const waiting=previewWorkflow(data,[...votes,'next'])
   assert.equal(waiting.current.id,id)
   assert.equal(waiting.states.get(id),'waiting')
   const rejection=previewWorkflow(data,[...votes,'reject','approve','next'])
   assert.ok(rejection.stopped)
   assert.equal(rejection.states.get(id),'rejected')
   assert.equal(rejection.states.get('result'),'pending')
   if(id==='facts')assert.equal(rejection.states.get('images'),'pending')
  }
  const result=previewWorkflow(data,[...second,'approve','next'])
  assert.equal(result.complete,true)
  for(const id of ['facts','images','result'])assert.equal(result.states.get(id),'done')
 }
})
test('layout files and history survive round trips, bad rows and oversized archives fail closed',()=>{
 const legacy={format:'hub-layout-1',body,points:flowLayout(data,false),vertical:false}
 assert.deepEqual(readWorkflowFile(JSON.stringify(legacy)).flow,data)
 const draft={...legacy,format:'hub-layout-2',category:'测试',tags:['样例']}
 const text=JSON.stringify(draft)
 const row={id:'w1',snapshots:[{rev:'r1',time:100,text},{rev:'r0',time:90,text}]}
 const archive=rows=>workflowArchive(JSON.stringify({format:'restart-workspace-1',rows}))
 assert.deepEqual(archive([row]),[row])
 assert.equal(archive([row,row]),null)
 assert.equal(archive([{...row,snapshots:Array(21).fill(row.snapshots[0])}]),null)
 assert.equal(archive([{...row,snapshots:[{...row.snapshots[0],text:'{}'}]}]),null)
 assert.equal(workflowArchive(' '.repeat(1600001)),null)
 for(const patch of [{tags:['X','X']},{category:'<'},{points:[[0,1]]},{points:null}]){
  assert.equal(readWorkflowFile(JSON.stringify({...draft,...patch})),null)
 }
})
