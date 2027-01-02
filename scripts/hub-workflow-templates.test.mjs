import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {workflowTemplates,parseWorkflow,workflowV2,flowLayout} from '../src/scripts/hub-workflow.mjs'

test('public gallery matches the reviewed Manager template inventory',()=>{
 const rows=workflowTemplates
 assert.equal(rows.length,10)
 assert.equal(new Set(rows.map(r=>r.flow.id)).size,rows.length)
 assert.equal(new Set(rows.map(r=>r.sha256)).size,rows.length)
 assert.equal(rows.filter(r=>r.flow.status==='verified').length,1)
 assert.equal(rows.filter(r=>r.flow.status==='checked').length,9)
 assert.equal(rows.filter(r=>r.flow.schema===1).length,9)
 assert.equal(rows.find(r=>r.flow.id==='wf-review-inbox')?.flow.schema,2)
 // Update only after checking the projected rows against templateRows() in RestArtToolSet.
 assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
  '06f3e629c1139059d39fa3d848ca82a360e074d6435b85a14a687a2eee729a9e')
})

test('gallery JSON preserves the published contract through preview and conversion',()=>{
 for(const {flow,pluginId,skillId,pluginVersion,direction,sha256,keywords} of workflowTemplates){
  assert.match(sha256,/^[a-f0-9]{64}$/)
  assert.ok(pluginId&&pluginVersion&&skillId&&direction&&keywords.length)
  const raw=JSON.stringify(flow)
  assert.deepEqual(parseWorkflow(raw),flow)
  const editable=workflowV2(structuredClone(flow))
  assert.deepEqual(parseWorkflow(JSON.stringify(editable)),editable)
  for(const vertical of [true,false]){
   const points=flowLayout(flow,vertical)
   assert.equal(points.length,flow.steps.length)
   assert.ok(points.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)))
  }
  assert.equal(JSON.stringify(flow),raw)
 }
})
