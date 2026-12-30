import {readFileSync} from 'node:fs'
import {sources,localPages,syncPages} from './hub-manual.mjs'
import {approved,publishable} from '../scripts/hub-public'
import {mergePublic} from './hub-export.mjs'

export const demo = process.env.HUB_DEMO==='1' && !process.env.CI
export function originals(site: URL) {
  const inputs = sources('src/hub/documents')
  if (demo) inputs.push(...sources('src/hub/examples'))
  return localPages(site,inputs,publishable)
}
export async function publishedPages(site: URL) {
  const pages = originals(site)
  const raw = await mergePublic(pages.map(p=>p.row),readFileSync('public/hub/entries.json','utf8'),approved,publishable)
  const synced = syncPages(await approved(JSON.parse(raw)))
  return [...pages,...synced]
}
