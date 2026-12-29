export const sections=['灵感库','项目库','知识库','经验库','工作流库','AI 能力库','工具库','参考资源库','作品与案例库','管理方法库']
export const scenarios=['基础能力','设计与创作','数字艺术与技术','工程与开发','影音与自媒体','教学与研究','机构与管理','简历与求职']
export const assetTypes=['项目与组合','知识与规范','AI 能力','工程实现','工具与模型','来源与参考','待核实来源']

// The page and the downloadable index must classify the same native ID identically.
export function category(row) {
  if(row.type==='article'){
    const section=row.project==='restartengine'?sections[3]:row.project==='restart-projectsh'?sections[8]:sections[2]
    const scenario=row.project==='projecta-cpp'?scenarios[5]:['easyta','restart-projectsh'].includes(row.project)?scenarios[2]:scenarios[3]
    return {section,scenario,assetType:assetTypes[1]}
  }
  const ext=row.scope==='reference'
  const ai=ext&&(row.type==='skill'||row.type==='plugin')
  const section=row.id==='site-content'?sections[9]:row.id==='site-notes'?sections[3]:row.id==='site-game'?sections[8]:
    ai?sections[5]:row.type==='project'?sections[1]:row.type==='workflow'?sections[4]:
    row.type==='tool'||row.type==='plugin'?sections[6]:ext?sections[7]:sections[2]
  const scenario=['figma','figma-implement-design','site-design','site-styles','site-layout','site-fonts'].includes(row.id)?scenarios[1]:
    ['site-game','game-studio','godot-demos','renderdoc','gltf-validator','gltf-tutorials','gltf-samples','ray-tracing'].includes(row.id)?scenarios[2]:
    ['remotion','transcribe'].includes(row.id)?scenarios[4]:row.id==='jupyter-notebook'?scenarios[5]:
    ['site-content','site-published','site-images'].includes(row.id)?scenarios[6]:['pdf','site-readme','site-git','site-node','site-npm'].includes(row.id)?scenarios[0]:scenarios[3]
  const assetType=ai?assetTypes[2]:row.type==='project'?assetTypes[0]:row.type==='component'||row.type==='workflow'?assetTypes[3]:
    row.type==='tool'||row.type==='plugin'?assetTypes[4]:ext?assetTypes[5]:assetTypes[1]
  return {section,scenario,assetType}
}
