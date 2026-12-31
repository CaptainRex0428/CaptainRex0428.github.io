import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'hub-fixture-'));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  const put = (path,data) => {
    const file = join(cwd,'dist',path);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,data);
  };
  put('hub/index.json',JSON.stringify({schema:2,items:[],catalog:{schema:1,indexSha256:sha('{"schema":1,"items":[]}'),tags:[],entries:[]}}));
  const run = () => spawnSync(process.execPath,[resolve('scripts/hub-offline.mjs')],{cwd,encoding:'utf8'});
  return {put,run,cwd};
}

test('only Hub dependencies, in canonical byte order, including lazy reader and modules', t => {
  const {put,run,cwd} = fixture(t);
  put('hub/index.html','<link rel="icon" href="/favicon.svg"><script src="/_astro/main.js"></script>'+
    '<article class="reading" data-url="/blog/post/"><div class="prose"></div></article>'+
    '<article class="reading" data-url="/blog/embedded/"><div class="prose"><p>embedded</p></div></article>'+
    '<a href="/hub/pages/demo/" data-row="{}">demo</a><a href="/admin/">ignore</a>');
  put('favicon.svg','<svg/>');
  put('_astro/main.js','import("./graph.js")');
  put('_astro/graph.js','import "./shared.js"');
  put('_astro/shared.js','export default 1;');
  put('hub/pages/demo/index.html','<link rel="stylesheet" href="/_astro/page.css">');
  put('_astro/page.css','body{background:url(./photo.webp)}');
  put('_astro/photo.webp',Buffer.from([0,255]));
  put('blog/post/index.html','<img src="/ignored.png"><div class="post-content"><div class="prose">'+
    '<img src="/blog/post/中文 图.png"><img src="/blog/post/%E4%B8%AD%E6%96%87%20%E5%9B%BE.png"></div></div>');
  put('blog/post/中文 图.png',Buffer.from([3,2,1]));
  put('hub/entries.json','excluded');
  const result = run();
  assert.equal(result.status,0,result.stderr);
  const read = path => readFileSync(join(cwd,'dist',decodeURIComponent(path)));
  const {schema,version,files,bundle} = JSON.parse(read('/hub/offline-manifest.json'));
  assert.equal(schema,1);
  assert.equal(version,sha(JSON.stringify(files)));
  assert.deepEqual(files.map(f=>f.path),[
    '/_astro/graph.js','/_astro/main.js','/_astro/page.css','/_astro/photo.webp','/_astro/shared.js',
    '/blog/post/'+encodeURIComponent('中文 图.png'),'/blog/post/index.html','/favicon.svg',
    '/hub/index.html','/hub/index.json','/hub/pages/demo/index.html'
  ]);
  const bytes = read('/hub/offline-bundle.bin');
  assert.deepEqual(bundle,{size:bytes.length,sha256:sha(bytes)});
  assert.deepEqual(gunzipSync(bytes),Buffer.concat(files.map(({path,size,sha256}) => {
    const data = read(path);
    assert.equal(sha(data),sha256);
    assert.equal(data.length,size);
    return data;
  })));
});

test('missing or unexpected assets stop packaging', t => {
  const {put,run} = fixture(t);
  put('hub/index.html','<img src="/blog/post/missing.png">');
  assert.match(run().stderr,/ENOENT/);
  put('hub/index.html','<img src="/internal/config.json">');
  assert.match(run().stderr,/Unexpected asset/);
  put('hub/index.html','<img src="/blog/post/..%2Fsecret.png">');
  assert.match(run().stderr,/Bad path/);
});

test('offline CSS uses local fallback and a detached catalog stops packaging', t=>{
  const {put,run,cwd}=fixture(t)
  put('hub/index.html','<link rel="stylesheet" href="/_astro/main.css">')
  put('_astro/main.css','@import"https://fonts.googleapis.com/css2?family=Inter";body{font-family:sans-serif}')
  assert.equal(run().status,0)
  const html=gunzipSync(readFileSync(join(cwd,'dist/hub/offline-bundle.bin'))).toString()
  assert.doesNotMatch(html,/googleapis/)
  assert.match(html,/font-family:sans-serif/)
  put('hub/index.json','{"schema":2,"items":[],"catalog":{}}')
  assert.match(run().stderr,/Mismatched Hub catalog/)
})
