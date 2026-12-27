import { about } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, light, glow, random } from '../../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { extension, partition, homeCeiling, loftCeiling, loftY } from './plan'

export function sealedDoor(g:T.Group,paint:T.Material,scene:T.Scene) {
  const [a,b,,z]=extension
  const x=-11.62, half=.425, top=loftY+2.04
  const mid=z+partition/2
  const cement=wallFinish('cement',86,'#989487',.83)
  const mortar=wallFinish('cement',51,'#726c5e',.94)
  function panel(left:number,right:number,low:number,high:number) {
    box(g,[(left+right)/2,(low+high)/2,mid],[right-left,high-low,partition],paint)
  }
  about(g, 'home-walls', () => { panel(a-partition,x-half,homeCeiling,loftCeiling)
  panel(x+half,b,homeCeiling,loftCeiling)
  panel(x-half,x+half,homeCeiling,loftY)
  panel(x-half,x+half,top,loftCeiling) })
  box(g,[x,loftY+1.02,mid],[half*2,2.04,partition-.024],cement)
  about(g, 'home-loft-lamp', () => { box(g,[x,loftY+2.27,z+.21],[.48,.095,.15],'#665e50')
  box(g,[x,loftY+2.211,z+.22],[.42,.025,.121],glow('#f5dfaa',1.2)) })
  light(scene,[x,loftY+1.95,z+.83],'#ffebc6',1.9,2.55)
  const r=random(87)
  for(const s of [-1,1]) {
    const face=mid+s*(partition/2-.005)
    for(const side of [-1,1]) {
      const edge=x+side*half
      box(g,[edge,loftY+1.02,face],[.042,2.04,.018],mortar)
      for(let i=0;i<44;i++){
        const chip=new T.Mesh(new T.DodecahedronGeometry(.013+r()*.026),mortar)
        chip.position.set(edge+r()*.022-.011,loftY+.032+i*.046,face)
        chip.scale.set(1,.7+r(),.34)
        chip.rotation.z=r()*3
        g.add(chip)
      }
      for(const y of [.24,1.02,1.82])
        box(g,[edge+side*.033,loftY+y,face+s*.005],[.027,.042,.013],'#615140')
    }
    box(g,[x,top-.004,face],[.91,.048,.021],mortar)
    box(g,[x,loftY+.025,face],[.844,.048,.029],mortar)
  }
}
