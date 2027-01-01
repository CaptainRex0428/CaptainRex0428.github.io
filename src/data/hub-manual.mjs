import {existsSync,lstatSync,readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {siteProject} from './hub-identity.mjs'
import {sdcChapter} from './sdc-collection.mjs'
import {parsePresentation,splitBlocks} from '../scripts/hub-presentation.mjs'

export const pagePath = slug => '/hub/pages/'+slug+'/'

// Read only this explicit collection. Markdown is displayed as data, never compiled as MDX.
function read(file) {
  const attr = lstatSync(file)
  if (!attr.isFile() || attr.nlink !== 1 || attr.size > 2*1024*1024) throw Error('Invalid Hub document file')
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(file))
}
export function sources(folder) {
  if (!existsSync(folder)) return []
  const attr = lstatSync(folder)
  if (!attr.isDirectory() || attr.isSymbolicLink()) throw Error('Invalid Hub collection')
  const docs = []
  for (const dir of readdirSync(folder,{withFileTypes:true})) {
    if (dir.isSymbolicLink()) throw Error('Link in Hub collection')
    if (!dir.isDirectory()) continue
    const meta = JSON.parse(read(join(folder,dir.name,'meta.json')))
    if (meta.published !== true || meta.visibility !== 'public') continue
    docs.push({slug:dir.name, meta, body:read(join(folder,dir.name,'body.md')).replace(/\r\n/g,'\n').trim()})
  }
  return docs
}

export function localPages(site,docs,publishable) {
  const pages = [], ids = new Set()
  for (const {slug,meta:m,body} of docs) {
    if (m.published !== true || m.visibility !== 'public') continue
    const marker = '[hub:'+(m.kind==='render'?'render:'+m.renderer:m.kind)+']'
    if (!/^[a-z][a-z0-9-]{0,59}$/.test(slug) || slug.startsWith('sync-') || ids.has(slug) ||
      !['prompt','article','solution','workflow','render'].includes(m.kind) ||
      (m.kind==='render'?m.renderer!=='eye':m.renderer!==undefined) ||
      !parsePresentation(marker+'\n'+body) ||
      !['verified','adopted'].includes(m.validation) ||
      (m.home!==undefined && typeof m.home!=='boolean')) throw Error('Invalid or duplicate Hub page '+slug)
    // Long-form pages may contain code and prose outside the portable index
    // grammar. Reject credential-shaped material before using an index-only summary.
    if (typeof body!=='string' || /(?:password|passwd|api[-_ ]?key|authorization|secret|token|cookie|密码|密钥|令牌)\s*[:=：]|\bbearer\s+\S+|-----BEGIN |(?:sk-|gh[pousr]_|github_pat_)[\w-]{8,}|[a-z]:[\\/](?!\/)|\/(?:Users|home|etc|root|var|tmp|private|mnt)\/|[\w.+-]+@[\w.-]+\.\w+|1[3-9]\d{9}|[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/i.test(body))
      throw Error('Review public Hub body '+slug)
    ids.add(slug)
    const directory = splitBlocks(body).filter(b=>b.type==='h2'||b.type==='h3').map(b=>b.text)
    // The public exchange file is an index. Preserve the full document at its permalink.
    // Pair the summary with a content fingerprint even when shape or length prevents embedding.
    const hash = createHash('sha256').update(body).digest('hex').match(/.{4}/g).join('-')
    const index = [m.kind,'请在本站原文中查看完整内容。','SHA-256 '+hash,...directory].join('\n')
    const entry = {
      type:'knowledge',knowledgeId:'hub-'+slug,version:1,supersedes:'',title:m.title,summary:m.summary,
      section:m.section,scenario:m.scenario,assetType:m.assetType,
      body:marker+'\n'+body,source:new URL(pagePath(slug),site).href,related:m.related??[],capabilities:m.capabilities??[],
      validation:m.validation,visibility:'public',level:'reviewed',createdAt:m.createdAt
    }
    if (m.kind==='workflow'&&(!publishable(entry)||m.section!=='工作流库')) throw Error('Invalid Hub workflow '+slug)
    if (!publishable(entry)) {
      entry.body = index
      if (!publishable(entry)) entry.body = index.split('\n').slice(0,3).join('\n')
    }
    if (!publishable(entry)) throw Error('Review public Hub fields '+slug)
    const id = createHash('sha256').update(JSON.stringify({schema:1,projectId:siteProject,entry})).digest('hex')
    pages.push({slug,kind:m.kind,body,home:m.home===true,row:{id,projectId:siteProject,entry}})
  }
  return pages
}

export function syncPages(records) {
  return records.flatMap(row=>{
    if (row.entry.type!=='knowledge'||row.projectId===siteProject) return []
    const chapter = sdcChapter(row)
    if (chapter?.pinned && chapter.collection==='baker') return [{
      slug:chapter.slug,kind:chapter.key==='usage'?'solution':'article',
      body:row.entry.body,home:false,row
    }]
    const parsed = parsePresentation(row.entry.body)
    return parsed ? [{slug:chapter?.pinned ? chapter.slug : 'sync-'+row.id,...parsed,home:false,row}] : []
  })
}
