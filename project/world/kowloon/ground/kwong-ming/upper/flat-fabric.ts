import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { canvasMap } from '../../../../../materials/canvas-map'
import { wallCalendar as calendarPiece } from '../../../../../components/household/wall-calendar'
import { weave } from '../../../../../components/household/cloth'
import type { household } from './households'

const cotton=['#803931','#415d64','#817247','#715061'].map(color=>{
  const map=canvasMap(256,512,c=>{
    c.fillStyle=color
    c.fillRect(0,0,256,512)
    for(let i=0;i<512;i++){
      c.fillStyle=i%48<8?'#eadab871':i%12===0?'#ddd2bd99':'#32241723'
      c.fillRect(i,0,1,512)
      c.fillRect(0,i,256,1)
    }
  })
  return weave(new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide}),.69,1.21)
})

export function quilt(g:T.Group,x:number,y:number,id:number,rumpled=false) {
  const cloth=new T.PlaneGeometry(.69,1.21,14,26)
  const p=cloth.attributes.position
  for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getY(j)
    const fold=.012*Math.sin(28*u+v*6+id)+.007*Math.cos(42*v-u*9)
    if(rumpled) {
      const bunch=.5+.5*Math.cos(u*7+v*11)
      p.setY(j,v*.78+.083*Math.sin(u*6))
      p.setX(j,u+.035*Math.sin(10*v))
      p.setZ(j,.072+fold+.069*bunch+.034*Math.sin(v*30+u*15))
    } else p.setZ(j,.028+fold-.081*Math.pow(u/.345,12))
  }
  cloth.computeVertexNormals()
  const cover=new T.Mesh(cloth,cotton[id%cotton.length])
  cover.position.set(x,y,1.88)
  cover.rotation.x=-Math.PI/2
  g.add(cover)
  return cover
}

export function wallCalendar(g:T.Group,room:ReturnType<typeof household>,id:number) {
  const {x,side,width,y}=room
  const outer=(id%3===0 && side>0) || (id%3===2 && side<0)
  const edge=x-side*(width/2-(outer?.14:.07))
  const z=1.85+.22*(id%4)
  const piece=calendarPiece(id+3)
  piece.rotation.y=side*Math.PI/2
  piece.rotateZ(.043*Math.sin(id))
  piece.position.set(edge+side*.003,y+1.42,z)
  g.add(tag(piece, 'home-calendar'))
}
