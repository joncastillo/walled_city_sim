import { tier as textureTier } from '../../../../../engine/quality'
import * as T from 'three'
import { enamel } from '../../../../components/signs/enamel'
import { random } from '../../../../../engine/objects'

export function painted(text:string,w:number,h:number,bg:string,fg:string,subtitle='') {
  const scale = textureTier !== 'high' ? 1 : 2
  const face = enamel(text,w,h,bg,fg,0,subtitle,scale)
  const map = face.material.map!
  const canvas = map.image as HTMLCanvasElement
  const c = canvas.getContext('2d')!
  const width=canvas.width/scale,height=canvas.height/scale
  c.scale(scale,scale)
  map.anisotropy = 8
  const r = random(text.charCodeAt(0))
  const wash = c.createLinearGradient(0,0,0,height)
  wash.addColorStop(0,'#291b12a3')
  wash.addColorStop(.2,'#40261513')
  wash.addColorStop(.76,'#bca0730a')
  wash.addColorStop(1,'#36211564')
  c.fillStyle=wash
  c.fillRect(0,0,width,height)
  for(let i=0;i<300;i++){
    c.fillStyle=i%3?'#2c180f17':'#e3c68822'
    c.fillRect(r()*width,r()*height,4+r()*width*.38,.3+r())
  }
  for (const x of [19,width-19]) for(const y of [19,height-19]) {
    const stain=c.createLinearGradient(0,y,0,y+37)
    stain.addColorStop(0,'#6b2f14bc')
    stain.addColorStop(1,'#63251100')
    c.fillStyle=stain
    c.fillRect(x-3,y,6,38)
    c.fillStyle='#493522'
    c.beginPath()
    c.arc(x,y,5,0,Math.PI*2)
    c.fill()
    c.fillStyle='#bdafa3'
    c.fillRect(x-2,y-3,4,2)
  }
  for(let i=0;i<120;i++){
    const x = r()*width, y = r()*height
    const t = r()<.5 ? 0 : 1
    const vertical = r()<.5
    const a = vertical ? t*width : x, b = vertical ? y : t*height
    const span = 1+r()**3*11
    for(let j=0;j<18;j++){
      c.fillStyle=j%4 ? '#56351dc4' : '#d3b38396'
      c.fillRect(a+(r()-.5)*span*2,b+(r()-.5)*span*2,r()*4+.4,r()*3+.3)
    }
  }
  for(let i=0;i<29;i++){
    const x=r()*width, depth=r()**2*height*.64
    const drip=c.createLinearGradient(x,0,x,depth+.1)
    drip.addColorStop(0,'#44230b73')
    drip.addColorStop(1,'#60361600')
    c.fillStyle=drip
    c.fillRect(x,0,1+r()*4,depth)
  }
  const surface = new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0007,roughness:.82})
  return new T.Mesh(face.geometry,surface)
}
