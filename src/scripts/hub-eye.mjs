// The same procedural iris is shared by both methods. Only the specular term differs.
// Coordinates are orthographic, view direction +Z. Angles in degrees, roughness 0.06..0.6.
export function drawEye(canvas, angle, roughness, curved) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width, h = canvas.height, image = ctx.createImageData(w,h)
  const data = image.data, phi = angle*Math.PI/180
  const lx = .92*Math.sin(phi), ly = -.392, lz = .92*Math.cos(phi)
  const length = Math.hypot(lx,ly,lz+1)
  const exp = 2/(roughness*roughness)
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const x = (2*i-w)/(.86*h), y = (2*j-h)/(.86*h)
    const r = Math.sqrt(x*x+y*y)
    if (r>=1) continue
    const z = Math.sqrt(1-r*r), a = Math.atan2(y,x)
    const diffuse = .26+.74*Math.max(0,x*lx+y*ly+z*lz)
    const nh = Math.max(0,(x*lx+y*ly+z*(lz+1))/length)
    const spec = curved ? 1.35*Math.pow(nh,exp)
      : 1.35*Math.exp(-((x+.245)**2+(y+.295)**2)/(roughness*roughness))
    const ring = r/.735
    let R = 158, G = 149, B = 144
    if (ring<1) {
      const veins = .5+.21*Math.sin(93*a+8*r)+.16*Math.sin(201*a-6*Math.sin(3*a+r*4))+.13*Math.cos(317*a+12*r)
      const pigment = (.25+veins)*Math.min(1,(1-ring)*7)*Math.min(1,Math.max(0,ring-.32)*12)
      const warm = Math.exp(-((ring-.49)**2)/.014)
      R = 9+(62+108*warm)*pigment
      G = 14+(128-20*warm)*pigment
      B = 20+(143-75*warm)*pigment
      if (ring<.32) { R=3; G=5; B=8 }
    }
    const edge = .2+.8*Math.sqrt(z)
    const k = 4*(j*w+i)
    data[k]=R*diffuse*edge+244*spec
    data[k+1]=G*diffuse*edge+250*spec
    data[k+2]=B*diffuse*edge+255*spec
    data[k+3]=Math.min(255,(1-r)*h*110)
  }
  ctx.putImageData(image,0,0)
}
