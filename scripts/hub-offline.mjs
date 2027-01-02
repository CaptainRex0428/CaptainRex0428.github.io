import {existsSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {join, sep} from 'node:path';
import {parse} from 'parse5';
import {init, parse as imports} from 'es-module-lexer';

await init;
const site = 'https://captainrex0428.github.io';
const root = realpathSync('dist');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const cache = new Map();
const MiB = 1024 ** 2;
let total = 0;

function css(text, base) {
  for (const [,url] of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) add(url, base);
}

function html(text, path) {
  // The reader transplants only .post-content .prose from fetched articles.
  const blog = path.startsWith('/blog/');
  let found = false;
  function visit(node, post = false, active = !blog) {
    const attr = Object.fromEntries((node.attrs || []).map(a => [a.name,a.value]));
    const classes = (attr.class || '').split(/\s+/);
    if (post && classes.includes('prose')) active = found = true;
    const tag = node.tagName;
    if (active) {
      const base = blog ? '/hub/' : path;
      if (tag === 'link' && /^(icon|stylesheet|modulepreload|preload)$/.test(attr.rel)) add(attr.href, base);
      if (tag === 'script' && !blog && attr.src) add(attr.src, base);
      if (tag === 'style') css(node.childNodes[0]?.value || '', base);
      if (attr.style) css(attr.style, base);
      if (tag === 'img' || tag === 'source') {
        if (attr.src) add(attr.src, base);
        for (const candidate of (attr.srcset || '').split(',')) {
          if (candidate.trim()) add(candidate.trim().split(/\s+/)[0], base);
        }
      }
      if (tag === 'a' && attr['data-row'] && attr.href?.startsWith('/hub/pages/')) add(attr.href, base);
      if (tag === 'article' && classes.includes('reading')) {
        if (attr['data-image']) add(attr['data-image'], base);
        const prose = node.childNodes.find(n => n.attrs?.some(a => a.name === 'class' && a.value === 'prose'));
        if (!prose?.childNodes.some(n => n.tagName)) add(attr['data-url'], base);
      }
    }
    for (const child of node.childNodes || []) visit(child, post || classes.includes('post-content'), active);
  }
  visit(parse(text));
  if (blog && !found) throw Error('Missing article body: '+path);
}

function add(ref, base = '/') {
  if (!ref || ref.startsWith('#') || ref.startsWith('data:')) return;
  const url = new URL(ref, site + base);
  if (url.origin !== site) return;
  const parts = url.pathname.slice(1).split('/').map(decodeURIComponent);
  if (!parts.at(-1)) parts[parts.length-1] = 'index.html';
  if (parts.some(s => !s || /[\\/:\x00]/.test(s) || /^\.{1,2}$/.test(s))) throw Error('Bad path: '+ref);
  const path = '/' + parts.map(encodeURIComponent).join('/');
  if (cache.has(path)) return;
  if (!/^\/(?:favicon\.svg|hub\/(?:index\.(?:html|json)|pages\/[\w.-]+\/index\.html)|_astro\/[\w.-]+\.(?:js|css|woff2?|ttf|svg|png|webp|gif|jpe?g)|blog\/.+\/(?:index\.html|[^/]+\.(?:png|webp|gif|jpe?g|svg)))$/i.test(path)) throw Error('Unexpected asset: '+path);
  const file = realpathSync(join(root,...parts));
  if (!file.startsWith(root + sep)) throw Error('Outside dist: '+path);
  let bytes = readFileSync(file);
  // Keep system fallbacks without issuing an external font request offline.
  if(path.endsWith('.css'))bytes=Buffer.from(bytes.toString().replace(/@import\s*["']https:\/\/fonts\.googleapis\.com\/[^"']+["'];/g,''));
  total += bytes.length;
  if (!bytes.length || bytes.length > 12*MiB || total > 64*MiB || cache.size >= 1024) throw Error('Invalid asset size or count: '+path);
  cache.set(path, bytes);
  if (path.endsWith('.html')) html(bytes.toString(), path);
  if (path.endsWith('.css')) css(bytes.toString(), path);
  if (path.endsWith('.js')) {
    for (const {n,d} of imports(bytes.toString())[0]) {
      if (d === -2) continue; // import.meta
      if (!n) throw Error('Non-literal import: '+path);
      add(n, path);
    }
  }
}

add('/hub/');
if(existsSync(join(root,'hub/pages/workflow-studio/index.html')))add('/hub/pages/workflow-studio/');
add('/hub/index.json');
const index=JSON.parse(cache.get('/hub/index.json'));
if(index.schema!==2||index.catalog?.indexSha256!==sha(JSON.stringify({schema:1,items:index.items})))throw Error('Mismatched Hub catalog');
const paths = [...cache.keys()].sort();
const files = paths.map(path => ({path,size:cache.get(path).length,sha256:sha(cache.get(path))}));
const bytes = gzipSync(Buffer.concat(paths.map(path => cache.get(path))));
const bundle = {size:bytes.length,sha256:sha(bytes)};
const version = sha(JSON.stringify(files));
const manifest = JSON.stringify({schema:1,version,files,bundle});
if (Buffer.byteLength(manifest) > 256*1024 || bytes.length > 64*MiB) throw Error('Offline package exceeds limit');
writeFileSync(join(root,'hub/offline-bundle.bin'), bytes);
writeFileSync(join(root,'hub/offline-manifest.json'), manifest);
console.log('Hub offline',version,files.length,total,bundle.size);
