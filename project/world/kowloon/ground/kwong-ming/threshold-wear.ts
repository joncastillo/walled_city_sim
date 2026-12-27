import { clippings } from '../../../../components/props/hair-clippings'
import { salon } from '../../shops/barber/plan'
import * as T from 'three'
import { wornSill, stoneFinish } from '../../../../components/props/worn-stone'
import { random } from '../../../../../engine/objects'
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
  // It is laid in three dressed blocks, open joints packed with flour paste, and stands proud of the lane.
  for(const [i,[z,long]] of [[-2.9,.28],[-2.55,.4],[-2.17,.34]].entries()){
    const stone=wornSill(long-.012,.046,.19,23+i*7,stoneFinish(['#8f8b7e','#a09b8c','#837f73'][i],.5))
    stone.position.set(1.02,.001+i%2*.002,z)
    stone.rotation.y=Math.PI/2
    g.add(stone)
  }
  tracks(g)

  if(!salonOpen)return
  const trail=clippings(1.24,1,135,179,r=>{
    const t=r()**1.8
    return [-salon.advance+t*(salon.advance+.49),(r()+r()-1)*(.46-.11*t)]
  })
  trail.position.set(salon.x+salon.advance,.016,salon.z+.99)
  g.add(trail)
}

// Floury shoe prints walked out of the works, fading as the sole cleans itself on the wet paving.
function tracks(g:T.Group) {
  const r=random(619)
  const sole=canvasMap(64,128,c=>{
    c.fillStyle='#fff'
    c.beginPath(); c.ellipse(32,38,21,34,0,0,7); c.fill()
    c.beginPath(); c.ellipse(32,102,16,21,0,0,7); c.fill()
    // Tread bars and patchy pickup.
    c.globalCompositeOperation='destination-out'
    for(let y=20;y<112;y+=22) c.fillRect(0,y,64,2)
    for(let i=0;i<520;i++){ c.beginPath(); c.arc(r()*64,r()*128,.6+r()*1.7,0,7); c.fill() }
  })
  for(let i=0;i<9;i++){
    const print=new T.Mesh(new T.PlaneGeometry(.105,.26),new T.MeshStandardMaterial({
      map:sole,color:'#b5ab8f',roughness:1,transparent:true,depthWrite:false,opacity:.45*(1-i/11)}))
    print.rotation.set(-Math.PI/2,0,Math.PI/2+(r()-.5)*.35-i*.05)
    print.position.set(.86-i*.13,.0095+i*.0001,-2.5+(i%2?.09:-.09)+i*i*.004)
    g.add(print)
  }
}
