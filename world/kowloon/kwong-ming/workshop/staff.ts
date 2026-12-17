import * as T from 'three'
import { worker } from '../../../../components/characters/worker'
import { salon, barberSpot } from './salon'
import { lightFromShops } from './probes'

// The stool already blocks movement behind the counter.
export function staff(scene:T.Scene,shade:T.Texture){
  const people=[{x:3.26,z:2.05,yaw:0,seated:true}]
  if(salon.enabled && !salon.closed) people.push({...barberSpot,yaw:2.98,seated:false})
  const cast=people.map(({x,z,yaw,seated})=>{
    const person=worker(seated)
    person.model.position.set(x,0,z)
    person.model.rotation.y=yaw
    lightFromShops(person.model)
    const shadow=new T.Mesh(new T.PlaneGeometry(.82,.72),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    shadow.position.set(0,.006,seated ? -.24 : 0)
    person.model.add(shadow)
    scene.add(person.model)
    return person
  })
  return (time:number,dt:number,pos:T.Vector3)=>{
    for(const [i,person] of cast.entries()){
      person.model.visible=person.model.position.distanceToSquared(pos)<100
      if(person.model.visible)person.update(time+i*2.45,dt,pos)
    }
  }
}
