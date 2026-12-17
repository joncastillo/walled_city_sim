import * as T from 'three'
import { enamel } from '../../../../components/signs/enamel'
import { random } from '../../../../engine/objects'

export function painted(text:string,w:number,h:number,bg:string,fg:string,subtitle='') {
  const face = enamel(text,w,h,bg,fg,0,subtitle)
  const map = face.material.map!
  const canvas = map.image as HTMLCanvasElement
  const c = canvas.getContext('2d')!
  const {width,height} = canvas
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
  const surface = new T.MeshLambertMaterial({map,color:'#d3c8b5'})
  return new T.Mesh(face.geometry,surface)
}
