import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

const finishes=new Map<string,T.Material>()

export function washTile(width:number,height:number,floor=false){
  const nx=Math.round(width/.15), ny=Math.round(height/.15)
  const key=[nx,ny,floor].join('/')
  if(!finishes.has(key)){
    const r=random(nx*727+ny)
    const map=canvasMap(nx*64,ny*64,c=>{
      c.fillStyle='#655f51'
      c.fillRect(0,0,nx*64,ny*64)
      for(let x=0;x<nx;x++) for(let y=0;y<ny;y++){
        c.save()
        c.translate(x*64,y*64)
        c.fillStyle=floor?'#928e77':r()<.12?'#adb29d':'#bec1ac'
        c.fillRect(1,1,62,62)
        c.fillStyle='#ffffff40'
        c.fillRect(2,2,60,1)
        const damp=(y===ny-1 || x===0 || x===nx-1 || floor)
        const count=(damp?105:19)*r()
        for(let i=0;i<count;i++){
          const along=64*r(), depth=r()**3*15
          c.fillStyle=i%3?'#35382056':'#6e563749'
          c.beginPath()
          if(i%2)c.arc(along,64-depth,.3+r()*1.8,0,2*Math.PI)
          else c.arc(x===0?depth:64-depth,along,.3+r()*1.6,0,2*Math.PI)
          c.fill()
        }
        if(y===ny-1 || (floor && x===0)){
          const stain=r()**2
          const wash=c.createLinearGradient(0,64,0,30)
          wash.addColorStop(0,'rgba(49,50,28,'+(.26+.47*stain)+')')
          wash.addColorStop(1,'rgba(64,64,36,0)')
          c.fillStyle=wash
          c.fillRect(0,30,64,34)
          for(let i=0;i<stain*80;i++){
            c.fillStyle=i%2?'#262b1f85':'#53532c99'
            c.beginPath()
            c.arc(r()*64,64-r()**3*25,1+r()*1.8,0,2*Math.PI)
            c.fill()
          }
        }
        c.restore()
      }
    })
    finishes.set(key,new T.MeshStandardMaterial({map,roughness:floor?.76:.42}))
  }
  return finishes.get(key)!
}
