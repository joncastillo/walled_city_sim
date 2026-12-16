import * as T from 'three'
import { box,light,rod } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { crossings, crossReach, halfWidth, laneStart, laneEnd } from './map'

export function junctions(shell:T.Group,scene:T.Scene,wall:T.Material){
  const floor=worn('paving',12)
  floor.map!.repeat.x=5
  const metal=worn('shutter',11)
  for(const {at} of crossings) {
    const south=at.z===laneStart
    const sign=south?1:-1
    const far=at.z+sign*halfWidth
    box(shell,[0,-.045,at.z],[18,.08,2*halfWidth],floor)
    box(shell,[0,3.25,at.z],[18,.14,2*halfWidth],wall)
    for(const s of [-1,1]) {
      box(shell,[5.25*s,1.6,at.z-sign*(halfWidth+.1)],[7.5,3.2,.2],wall)
      box(shell,[5.25*s,1.6,far+sign*.1],[7.5,3.2,.2],metal)
      rod(shell,[s*1.65,0,far],[s*1.65,3.2,far],.068,'#524433')
      box(shell,[s*(crossReach+2),1.6,at.z],[.14,3.2,2.26],wall)
    }
    if(south) {
      box(shell,[0,1.6,far+.1],[3,3.2,.2],wall)
      box(shell,[0,1.14,far-.04],[1.4,2.28,.09],'#9a2b19')
      for(const x of [-.31,.31])for(const y of [.59,1.63])
        box(shell,[x,y,far-.1],[.53,.92,.05],'#661d13')
      rod(shell,[.47,1,far-.13],[.47,1,far-.24],.048,'#e3ae53')
      light(scene,[0,2.1,at.z],'#ffca82',2.5,3)
    }
  }
  box(shell,[0,-.045,laneEnd-4],[3,.08,8],floor)
  for(const s of [-1,1])box(shell,[s*1.6,1.6,laneEnd-4.2],[.2,3.2,6.1],wall)
  box(shell,[0,1.6,laneEnd-7.3],[3,3.2,.2],metal)
}
