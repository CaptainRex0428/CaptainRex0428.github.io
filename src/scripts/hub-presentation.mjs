import {parseWorkflow} from './hub-workflow.mjs'
// One explicit marker on its own line. No links, HTML, script or component names are evaluated.
export function parsePresentation(value) {
  if (typeof value!=='string') return null
  const match = /^\[hub:(prompt|article|solution|workflow|render:eye)\]\r?\n/.exec(value)
  if (!match) return null
  const body = value.slice(match[0].length)
  if (!body.trim() || (match[1]==='workflow'&&!parseWorkflow(body))) return null
  return {kind:match[1].split(':')[0], body}
}

export function splitBlocks(body) {
  const blocks = []
  let lines = [], code = false
  function flush() {
    if (lines.length) blocks.push({type:code?'code':'p',text:lines.join('\n')})
    lines = []
  }
  for (const line of body.split(/\r?\n/)) {
    if (code) {
      if (line.trim() === '```') { flush(); code = false }
      else lines.push(line)
      continue
    }
    const heading = /^(#{2,3}) +(.+)/.exec(line)
    if (/^```[\w.+-]*\s*$/.test(line)) { flush(); code = true }
    else if (heading) {
      flush()
      blocks.push({type:heading[1].length===2?'h2':'h3',text:heading[2]})
    } else if (line.startsWith('- ')) {
      flush()
      if (blocks.at(-1)?.type !== 'ul') blocks.push({type:'ul',items:[]})
      blocks.at(-1).items.push(line.slice(2))
    } else if (!line.trim()) flush()
    else lines.push(line)
  }
  flush()
  return blocks
}

export const formatLabels = {workflow:'工作流',prompt:'提示词',article:'文章',solution:'解决方案',render:'交互演示'}
