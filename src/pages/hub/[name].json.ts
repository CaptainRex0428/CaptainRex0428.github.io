import type { APIRoute } from 'astro';
import {originals,publishedPages} from '@/data/hub-docs';
import {items} from '@/data/hub';
import {getHubContent} from '@/data/hub-content';
import {siteCatalog, mergePublic} from '@/data/hub-export.mjs';
import {readFileSync} from 'node:fs';
import {approved, publishable} from '@/scripts/hub-public';

// A literal index.json.ts becomes /hub.json in Astro. Keep the exact Hub URL.
export function getStaticPaths() {
  return ['index'].map(name=>({params:{name}}));
}

export const GET: APIRoute = async ({site}) => {
  const posts = await getHubContent();
  const rows = siteCatalog(items, posts, site);
  rows.push(...originals(site!).map(p=>p.row));
  const native=new Map<string,object>(items.map(i=>[i.id,{type:i.type,author:i.author,tags:i.tags,
    project:i.type==='project'?i.title:i.scope==='reference'?'外部参考':'CaptainRex 个人站'}]));
  for(const p of posts)native.set(p.id,{type:'article',project:p.series,series:p.series,tags:p.post.data.tags,author:p.post.data.author});
  const docs=await publishedPages(site!);
  for(const p of docs)if(p.row.projectId==='captainrex-hub')native.set(p.row.entry.knowledgeId,{type:p.kind});
  const pages=new Set(docs.map(p=>p.row.id));
  const output=await mergePublic(rows,readFileSync('public/hub/entries.json','utf8'),approved,publishable,native,pages);
  return new Response(output, {headers: {'Content-Type': 'application/json; charset=utf-8'}});
};
