import {splitBlocks} from '../scripts/hub-presentation.mjs'

// A collection shares the SDC project with other work. Never alias the project itself.
const project = 'f2a35e87-bb40-4670-a0eb-ebef33299dff'
const source = 'https://github.com/CaptainRex0428/RestArtToolSet/tree/8ee728678e53a3ed9573505048637ea635ccd26f9d26440997e6996157d889c9/tools/blender/nose-toon-normal-baker/0.11.138'
const chapters = ['usage','catalog','development-1','development-2','modules-1','modules-2','verification']
export const bakerName = 'SDF Normal Baker'

export function bakerChapter(row) {
  const e = row.entry
  if (row.projectId !== project || e.type !== 'knowledge') return
  const order = chapters.findIndex(key => e.knowledgeId === 'nose-toon-normal-baker-'+key)
  if (order < 0) return
  const key = chapters[order]
  const label = e.title.split(' · ').at(-1)
  return {
    key, order, label, title:bakerName+' · '+label,
    group:'public:'+project+'/sdf-normal-baker',
    resource:key==='usage'?'workflow':key==='catalog'?'tool':undefined,
    pinned:e.version===2 && e.source===source
  }
}

export const bakerLinks = {
  package:source,
  modules:source+'/src/nose_toon_normal_baker',
  file:source.replace('/tree/','/blob/')+'/'
}

export function bakerModule(file) {
  if (/^(?:__init__|_test_undo_tiles_blender|nose_toon_normal_baker_[a-z0-9_]+)\.py$/.test(file))
    return bakerLinks.file+'src/nose_toon_normal_baker/'+file
}

export function bakerBlocks(body) {
  const text = body.replace(/^~~~(text)?$/gm,'```$1').replace(/^# /gm,'## ')
  return splitBlocks(text).map(block=>{
    if (block.type!=='p') return block
    const lines = block.text.split('\n')
    if (lines.every(line=>/^\d+\. /.test(line))) {
      return {type:'ol',items:lines.map(line=>line.replace(/^\d+\. /,''))}
    }
    if (!/^\|(?:---\|)+$/.test(lines[1]) || !lines.every(line=>/^\|.+\|$/.test(line))) return block
    const [head,,...rows] = lines.map(line=>line.slice(1,-1).split('|'))
    return rows.every(row=>row.length===head.length)?{type:'table',head,rows}:block
  })
}
