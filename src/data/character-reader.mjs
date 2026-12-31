import {createMarkdownProcessor} from '@astrojs/markdown-remark'
import {characterKeys,characterPath} from './sdc-collection.mjs'

// Only the reviewed local edition is Markdown. Synced entries stay in the data-only reader.
const texts = import.meta.glob('../handbooks/character/*.md',{eager:true,query:'?raw',import:'default'})
const photos = import.meta.glob('../assets/sdc/*.webp',{eager:true,query:'?url',import:'default'})
export const mediaBase='/handbooks/sdc/20261222/'
export function photo(name) {
  const src=photos['../assets/sdc/'+name+'.webp']
  if (!src) throw Error('Missing SDC photograph '+name)
  return src
}

function tables() {
  return tree=>{
    for (const table of tree.children.filter(n=>n.tagName==='table')) {
      const head=table.children.find(n=>n.tagName==='thead')
      const body=table.children.find(n=>n.tagName==='tbody')
      const labels=head.children.find(n=>n.tagName==='tr').children.filter(n=>n.tagName==='th').map(n=>n.children[0].value)
      if (labels[2]==='调整示例') table.properties.className='parameter-grid'
      for (const row of body.children.filter(n=>n.tagName==='tr')) {
        const cells=row.children.filter(n=>n.tagName==='td')
        cells.forEach((cell,i)=>cell.properties.dataLabel=labels[i])
        if(cells.some(c=>c.children.some(n=>n.tagName==='a'&&n.children[0]?.tagName==='img')))
          table.properties.className='photo-grid'
      }
    }
  }
}

const processor=createMarkdownProcessor({gfm:true,smartypants:false,syntaxHighlight:false,rehypePlugins:[tables]})
function address(name) {
  if (/^Role00[12]-[a-z]+\.webp$/.test(name)) return photo(name.slice(0,-5))
  if (!/^(?:cards\/[hse]\d\d\/(?:look-[01]\.webp|near-[01]\.webp|move\.(?:mp4|gif))|Role00[12]\.(?:mp4|gif)|(?:configuration|parameters)\.json)$/.test(name))
    throw Error('Unexpected handbook asset '+name)
  return mediaBase+name
}
function diagram(source) {
  const names=Object.fromEntries([...source.matchAll(/(\w+)\["([^"]+)"\]/g)].map(([,id,text])=>[id,text]))
  const rows=source.trim().split('\n').slice(1).map(line=>{
    const parts=line.replace(/\["[^"]+"\]/g,'').trim().match(/^(\w+)\s+(-->|-\.->)\s+(\w+)$/)
    if(!parts || !names[parts[1]] || !names[parts[3]]) throw Error('Unresolved pipeline edge '+line)
    return '|'+names[parts[1]]+'|'+(parts[2]==='-->'?'→':'⇢')+'|'+names[parts[3]]+'|'
  })
  return ['|输入|流向|输出|','|---|---|---|',...rows,'','<details><summary>Mermaid</summary>','','~~~text',source.trim(),'~~~','','</details>'].join('\n')
}

export async function readCharacter(key) {
  const source=texts['../handbooks/character/'+key+'.md']
  if(!source || !characterKeys.includes(key)) throw Error('Unknown character chapter')
  const md=source.replace(/\r\n/g,'\n').replace(/^# [^\n]+\n/,'')
    .replace(/\]\(index\.md(?:#[^)]*)?\)/g,']('+characterPath('overall')+')')
    .replace(/\]\(([a-z-]+)\.md(#[^)]*)?\)/g,(_,name,hash='')=>{
      if(!characterKeys.includes(name)) throw Error('Unresolved chapter '+name)
      return ']('+characterPath(name)+hash+')'
    })
    .replace(/\]\(media\/lookdev\/([^)]+)\)/g,(_,name)=>']('+address(name)+')')
    .replace(/!\[([^\]]+)\]\((\/_astro\/[^)]+)\)/g,'[![$1]($2)]($2)')
    .replace(/```mermaid\n([\s\S]+?)\n```/g,(_,flow)=>diagram(flow))
  const {code,metadata}=await (await processor).render(md)
  return {
    html:code.replaceAll('<img ','<img loading="lazy" decoding="async" width="1920" height="2400" '),
    headings:metadata.headings.map(h=>({text:h.text,id:h.slug,type:'h'+h.depth}))
  }
}
