// The public record is immutable. Only the pinned guide for this build has matching screenshots.
const view = [1245,951], windowSize = [1520,1080], map = [512,512]
const originals=import.meta.glob('../assets/baker/0.11.138/*.png',{eager:true,import:'default',query:'?url'})
function shot(file,label,focus,size=view) {
  const [width,height]=size
  const [x,y,w,h]=focus??[0,0,width,height]
  const src=originals['../assets/baker/0.11.138/'+file+'.png']
  if(!src) throw Error('Missing Baker image '+file)
  return {file,label,width,height,focus:[x,y,w,h],src}
}
const face = [342,157,555,608]
const atlas = [489,110,649,680]
export const turntable = [shot('sdf-045','45°',face),shot('sdf-090','90°',face),shot('sdf-135','135°',face)]
export const highlights = [
  {target:'calibration',image:shot('calibration','四点校准',[135,338,638,386])},
  {target:'alignment',image:shot('alignment','图集对齐',[514,211,600,363],windowSize)},
  {target:'export',image:shot('painted-normal','导出法线',[0,173,500,303],map)}
]
const steps = [
  ['已安装同名旧版','找到法线工作台','在 3D 视图按 N，打开 Nose Normal。先核对右上角的版本号，再选头部网格。',[
    shot('workbench','Nose Normal · v0.11.138',[180,35,1065,735])]],
  ['ol','按灯光方向排好图片','这组示例从正面转到背面。白色是亮面，黑色是阴影。五张图共用一套 UV，最后一张全黑。',[
    ...['000','045','090','135','180'].map(file=>shot(file,Number(file)+'°',null,map))]],
  ['在“模型”选中目标','自动识别失败时，用四点校准','按顺序点两眼中心、鼻尖和嘴中心。图中已选前三点，下一步点嘴中心。点错可按 Backspace 退一步。',[
    shot('calibration','四点校准 · 第 4 步',[174,22,667,732])]],
  ['可选的“生成二次元基础法线”','从脸部细修进入图集','进入脸部细修后，在右侧「绘制参数」里点「阴影图集生成法线」。',[
    shot('session','绘制参数 · 脸部细修',[320,57,922,710])]],
  ['import','选对原模型和 UV','示例中的 FBX 用 Face UV。导入后逐张看文件名和角度，特别留意正面、侧面和背面。',[
    shot('sequence','图片序列 · 5 张参考图',[489,110,649,811],windowSize)]],
  ['import','对齐后再生成','左图是原模型 UV，右图是当前脸部。先看鼻尖附近的亮区，再检查眼角和嘴角。核对无误后勾选确认，点「生成 SDF 材质与法线」。',[
    shot('alignment','脸部对齐 · 已勾选确认',atlas,windowSize)]],
  ['先看 **SDF','跟着光位看鼻侧亮区','同一组图集，光从画面左前方转到左后方。沿着鼻尖和脸颊看，亮区会逐渐变小。',turntable],
  ['切换 **法线预览','同一光位，对照两种结果','固定在 90°，切换「SDF 形状优先」和「法线预览」。重点看鼻尖亮区和额头的分界。',[
    shot('sdf-090','SDF 形状优先 · 90°',face),shot('normal-090','法线预览 · 90°',face)]],
  ['切换 **法线预览','红色标出了哪些差异','从左到右依次是参考阴影、导出法线近似和两者的差异。灰色区域没有参与比较。要看 SDF 材质的效果，回到模型上转光。',[
    shot('difference','生成结果 · 第 3 张，共 5 张',[480,8,668,568],windowSize)]],
  ['在“输出”中指定目录','导出前，确认绿色通道和 UV','这次用 512 × 512，勾选了「翻转绿色通道」。导出后，同名 JSON 中的 green_channel 应为 DirectX。',[
    shot('export','输出 · 导出法线 PNG',[945,480,290,310]),shot('painted-normal','实际导出的切线法线',null,map)]],
]
export function guideFigures(block) {
  return steps.filter(([start])=>block.type==='table'?start==='import'&&block.head[0]==='页面':
    block.type==='ol'?start==='ol':block.type==='p'&&block.text.startsWith(start))
    .map(([,title,caption,images])=>({title,caption,images}))
}
