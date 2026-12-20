import * as T from 'three'
import { customer } from '../../../../components/characters/worker/customer'
import { layout } from '../../studies/hairdresser/layout'
import { worker } from '../../../../components/characters/worker'
import { salon, barberSpot } from './salon'
import { lightFromShops } from './probes'
import { tag } from '../../../../engine/tag'

// The stool already blocks movement behind the counter.
export function staff(scene:T.Scene,shade:T.Texture){
  const people=[{x:3.26,z:2.05,yaw:0,seated:true}]
  const client=salon.enabled && !salon.closed ? customer() : null
  if(client){
    people.push({...barberSpot,yaw:2.98,seated:false})
    client.model.position.set(salon.x+layout.chairX,0,salon.z+layout.seats[0])
    client.model.rotation.y=Math.PI/2
    lightFromShops(client.model)
    scene.add(tag(client.model,'shop-customer'))
  }
  const cast=people.map(({x,z,yaw,seated})=>{
    // The customer's crown, seen from where the barber stands.
    const work=new T.Vector3(salon.x+layout.chairX-x,1.315,salon.z+layout.seats[0]-z)
      .applyAxisAngle(new T.Vector3(0,1,0),-yaw)
    const person=worker(seated,work)
    person.model.position.set(x,0,z)
    person.model.rotation.y=yaw
    // The keeper sits in a power cut, lit only by his candles.
    if(!seated) lightFromShops(person.model)
    const shadow=new T.Mesh(new T.PlaneGeometry(.82,.72),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    shadow.rotation.x=-Math.PI/2
    shadow.position.set(0,.006,seated ? -.24 : 0)
    person.model.add(shadow)
    scene.add(tag(person.model, seated ? 'shop-keeper' : 'shop-barber'))
    return person
  })
  function update(time:number,dt:number,pos:T.Vector3){
    if(client){
      client.model.visible=client.model.position.distanceToSquared(pos)<100
      if(client.model.visible)client.update(time,dt,pos)
    }
    for(const [i,person] of cast.entries()){
      person.model.visible=person.model.position.distanceToSquared(pos)<100
      if(person.model.visible)person.update(time+i*2.45,dt,pos)
    }
  }
  return {update,client,keeper:cast[0],barber:cast[1] as typeof cast[0]|undefined}
}
