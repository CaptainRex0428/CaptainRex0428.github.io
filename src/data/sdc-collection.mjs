import {sdcProject} from './hub-identity.mjs'
import {bakerChapter,bakerName} from './hub-baker.mjs'

export const characterKeys = ['overall','hair-art','hair-tech','skin-art','skin-tech','eye-art','eye-tech']
export const characterName = '角色渲染手册'
export const characterSlug = key => 'sync-sdc-character-'+key
export const characterPath = key => '/hub/pages/'+characterSlug(key)+'/'

export function sdcChapter(row) {
  const {projectId,entry:e} = row
  if (projectId!==sdcProject || e.type!=='knowledge') return
  const baker=bakerChapter(row)
  if (baker) return {...baker,series:bakerName,collection:'baker',slug:'sync-sdf-normal-baker-'+baker.key}
  const order=characterKeys.findIndex(k=>e.knowledgeId==='sdc-character-'+k)
  if (order<0) return
  const key=characterKeys[order]
  return {
    key,order,series:characterName,collection:'character',slug:characterSlug(key),
    group:'public:'+sdcProject+'/character-rendering',title:e.title,
    label:e.title.replace(/^角色渲染手册 · /,''),
    pinned:e.version===1 && e.source==='https://captainrex0428.github.io'+characterPath(key)
  }
}
