import {buildCatalog} from './hub-taxonomy.mjs'
import {createHash} from 'node:crypto';
import {category} from './hub-categories.mjs';
import {siteProject, siteKnowledgeId} from './hub-identity.mjs';

// Resource cards entered the published directory in e91b49c. Never use build time.
const publishedAt = '2026-12-23T14:55:55.000Z';

// This is a directory of published sources, not an endorsement of linked code.
function describe(row) {
  const url = new URL(row.url);
  if (url.protocol !== 'https:' || url.username || url.password || url.search ||
      !['github.com', 'captainrex0428.github.io'].includes(url.host) ||
      (url.hash && !(url.host === 'github.com' && /^#L\d+(?:-L\d+)?$/.test(url.hash)))) {
    throw Error('Review public source URL for ' + row.id);
  }
  const line = url.hash;
  url.hash = '';
  const {section, scenario, assetType} = category(row);
  const article = row.type === 'article';
  // Three existing public excerpts end in partial code/command examples.
  // Keep the prose prefix only. Empty descriptions fall back to the series.
  const summary = row.description.trim().split(/\s+\//, 1)[0].trim() || row.series;
  if (!summary) throw Error('Missing public description for ' + row.id);
  const details = [
    article ? [row.series, row.date].join(' · ') : [row.type, row.author].join(' · '),
    row.tags.join(' · '),
    line && '源码位置 ' + line,
    row.scope === 'reference' && '外部参考资料，使用前请核对原项目的版本和许可。'
  ].filter(Boolean);
  const entry = {
    type: 'knowledge', knowledgeId: siteKnowledgeId(row.id), version: 1, supersedes: '', title: row.title.trim(), summary,
    section, scenario, assetType, body: details.join('\n'), source: url.href,
    related: row.project === 'restartengine' ? ['restartengine'] : [],
    capabilities: [], validation: 'adopted', visibility: 'public', level: 'reviewed',
    createdAt: article ? row.posted : publishedAt
  };
  const projectId = siteProject;
  const id = createHash('sha256').update(JSON.stringify({schema:1, projectId, entry})).digest('hex');
  return {id, projectId, entry};
}

export function siteCatalog(items, articles, site) {
  const ids = new Map(), urls = new Set();
  function add(row) {
    if (ids.has(row.id) || urls.has(row.url)) throw Error('Conflicting public source ' + row.id);
    ids.set(row.id, row);
    urls.add(row.url);
  }
  for (const item of items) add(item);
  for (const {post, id, path, date, project, series} of articles) {
    if (post.data.published !== true) continue;
    const url = new URL(path, site).href;
    const prior = ids.get(id);
    if (prior && prior.type === 'knowledge' && prior.url === url) {
      ids.delete(id);
      urls.delete(url);
    }
    add({type:'article', id, url, date, posted:post.data.date.toISOString(), project, series, title:post.data.title,
      description:post.data.description, tags:post.data.tags});
  }
  return [...ids.values()].map(describe);
}

export function indexData(items, metadata, pages) {
  const hash=createHash('sha256').update(JSON.stringify({schema:1,items})).digest('hex')
  const latest=new Map()
  for (const row of items) {
    const e=row.entry
    const key=e.type==='knowledge'?row.projectId+'/'+e.knowledgeId:row.id
    if(!latest.has(key)||latest.get(key).entry.version<e.version) latest.set(key,row)
  }
  const catalog=buildCatalog([...latest.values()],hash,metadata,pages)
  return {schema:2,items,catalog}
}

export async function mergePublic(native, input, approved, publishable, metadata, pages) {
  const extra = JSON.parse(input);
  if (JSON.stringify(extra) !== input || Buffer.byteLength(input) > 4*1024*1024) throw Error('Invalid Hub entries file');
  await approved(extra);
  if (extra.items.some(r => r.projectId === siteProject)) throw Error('Reserved site namespace');
  const rows = [...native, ...extra.items].sort((a,b) => a.id < b.id ? -1 : 1);
  const data=indexData(rows,metadata,pages);
  // The submitted catalog holds reviewed metadata. Preserve it across rebuilds.
  const reviewed=new Map(extra.catalog.entries.map(c=>[c.id,c]));
  data.catalog.entries=data.catalog.entries.map(c=>reviewed.get(c.id)??c);
  const tags=new Map(data.catalog.tags.map(t=>[t.id,t]));
  for(const tag of extra.catalog.tags){
    if(tags.has(tag.id)&&tags.get(tag.id).group!==tag.group)throw Error('Conflicting tag group');
    tags.set(tag.id,tag);
  }
  const used=new Set(data.catalog.entries.flatMap(c=>c.tags));
  data.catalog.tags=[...tags.values()].filter(t=>used.has(t.id)).sort((a,b)=>a.id<b.id?-1:1);
  const raw = JSON.stringify(data);
  if (rows.length > 5000 || Buffer.byteLength(raw) > 4*1024*1024) throw Error('Public Hub index exceeds reader limits');
  // Validate every version, including older entries omitted by the browser.
  for (const {id, projectId, entry} of rows) {
    const hash = createHash('sha256').update(JSON.stringify({schema:1, projectId, entry})).digest('hex');
    if (!publishable(entry) || id !== hash) throw Error('Unpublishable Hub entry');
  }
  await approved(data);
  return raw;
}
