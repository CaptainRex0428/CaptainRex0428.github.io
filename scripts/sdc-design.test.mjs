import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {sdcProject} from '../src/data/hub-identity.mjs'
import {sdcDesignPath} from '../src/data/sdc-collection.mjs'

test('only the approved SDC edition opens the corresponding illustrated page', () => {
  const path = '/handbooks/sdc/design/eye/'
  const entry = {type:'knowledge',version:1,knowledgeId:'sdc-design-eye',source:'https://captainrex0428.github.io'+path}
  const match = (patch={},projectId=sdcProject) => sdcDesignPath({projectId,entry:{...entry,...patch}})
  assert.equal(match(),path)
  assert.ok(existsSync('public'+path+'index.html'))
  assert.equal(match({},'other'),undefined)
  for (const patch of [{type:'note'},{version:2},{knowledgeId:'sdc-design-hair'},{source:'https://example.org'+path}]) {
    assert.equal(match(patch),undefined)
  }
})
