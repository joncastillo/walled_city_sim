import { clippings } from '../../../../components/props/hair-clippings'
import { salon } from '../../shops/barber/plan'
import * as T from 'three'
import { wornSill, stoneFinish } from '../../../../components/props/worn-stone'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export function thresholdWear(g:T.Group, salonOpen:boolean) {
  const r=random(384)
  const map=canvasMap(768,384,c=>{
    for(let i=0;i<58;i++){
      const x=103+570*r(), y=110+r()*140
      const a=.05+.34*x/768
      const dust=c.createRadialGradient(x,y,0,x,y,15+r()*79)
      dust.addColorStop(0,'rgba(244,226,182,'+a+')')
      dust.addColorStop(1,'#efe4c800')
      c.fillStyle=dust
      c.fillRect(x-96,y-96,192,192)
    }
    for(let i=0;i<6800;i++){
      const x=58+684*Math.sqrt(r()), y=192+(r()+r()-1)*170
      c.fillStyle=i%3?'#eee3c660':'#ead8b29a'
      c.fillRect(x,y,1+3*r(),1+2*r())
    }
  })
  const patch=new T.Mesh(new T.PlaneGeometry(2.91,.8),
    new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
  patch.rotation.x=-Math.PI/2
  patch.position.set(1.81,.016,-2.47)
  g.add(patch)

  // The granite doorstone of the noodle workshop, hollowed where sacks are dragged over it.
  const stone=wornSill(1,.05,.17,23,stoneFinish('#827d70',.6))
  stone.position.set(1.02,.004,-2.54)
  stone.rotation.y=Math.PI/2
  g.add(stone)

  if(!salonOpen)return
  const trail=clippings(1.24,1,135,179,r=>{
    const t=r()**1.8
    return [-salon.advance+t*(salon.advance+.49),(r()+r()-1)*(.46-.11*t)]
  })
  trail.position.set(salon.x+salon.advance,.016,salon.z+.99)
  g.add(trail)
}
