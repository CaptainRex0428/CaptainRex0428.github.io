import {sdcProject} from './hub-identity.mjs'
import {bakerChapter,bakerName} from './hub-baker.mjs'

export const sdcProjectName = 'SeaSun-SDC-Game'
export const characterKeys = ['overall','hair-art','hair-tech','skin-art','skin-tech','eye-art','eye-tech']
export const characterName = '角色渲染手册'
export const characterSlug = key => 'sync-sdc-character-'+key
export const characterPath = key => '/hub/pages/'+characterSlug(key)+'/'

const designKeys = new Set(['direction','assembly','isolation','projection','sdf','lighting','specular','exposure','hair','brim','eye','delivery'])

export function sdcDesignPath({projectId,entry}) {
  if (projectId !== sdcProject || entry?.type !== 'knowledge' || entry.version !== 1) return
  const key = entry.knowledgeId?.slice('sdc-design-'.length)
  if (!designKeys.has(key) || entry.knowledgeId !== 'sdc-design-'+key) return
  const path = '/handbooks/sdc/design/'+key+'/'
  if (entry.source === 'https://captainrex0428.github.io'+path) return path
}

const materialTranslationIds = new Set(['stable-parameter-key-display-metadata','ue-material-translation-001'])

export function sdcChapter(row) {
  const {projectId,entry:e} = row
  if (projectId!==sdcProject || e.type!=='knowledge') return
  if (materialTranslationIds.has(e.knowledgeId)) return {
    collection:'material-translation',series:'UE 材质参数翻译',
    group:'public:'+sdcProject+'/material-translation',pinned:false
  }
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
