import type { APIRoute } from 'astro';
import {originals} from '@/data/hub-docs';
import {items} from '@/data/hub';
import {getHubContent} from '@/data/hub-content';
import {siteCatalog, mergePublic} from '@/data/hub-export.mjs';
import {readFileSync} from 'node:fs';
import {approved, publishable} from '@/scripts/hub-public';

// A literal index.json.ts becomes /hub.json in Astro. Keep the exact Hub URL.
export function getStaticPaths() {
  return [{params:{name:'index'}}];
}

export const GET: APIRoute = async ({site}) => {
  const rows = siteCatalog(items, await getHubContent(), site);
  rows.push(...originals(site!).map(p=>p.row));
  const raw = await mergePublic(rows, readFileSync('public/hub/entries.json', 'utf8'), approved, publishable);
  return new Response(raw, {headers: {'Content-Type': 'application/json; charset=utf-8'}});
};
