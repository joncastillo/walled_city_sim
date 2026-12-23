import * as T from 'three'
import { worker } from '../../../../components/characters/worker'
import { salonDay } from '../../shops/barber'
import { building } from '../../buildings/mei-building'
import { lightFromShops } from './probes'
import { tag } from '../../../../engine/tag'
import { tier } from '../../../../engine/quality'

// The stool already blocks movement behind the counter.
export function staff(scene:T.Scene,shade:T.Texture){
  const shadow=(seated:boolean)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(.82,.72),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    plane.rotation.x=-Math.PI/2
    plane.position.set(0,.006,seated ? -.24 : 0)
    return plane
  }
  const keeper=worker(true,new T.Vector3())
  keeper.model.position.set(3.26,0,2.05)
  keeper.model.add(shadow(true))
  scene.add(tag(keeper.model,'shop-keeper'))
  // The hairdresser in Mei's building and the customer in the chair.
  const salon=scene.getObjectByName('salon-ground-floor')
  const day=salon ? salonDay(building.shop,salon,tier==='low',building.shopPost) : null
  if(day){
    const {model,client,extras}=day
    lightFromShops(client.model)
    lightFromShops(model)
    model.add(shadow(false))
    scene.add(tag(client.model,'shop-customer'),tag(model,'shop-barber'),...extras)
  }
  function update(time:number,dt:number,pos:T.Vector3){
    keeper.model.visible=keeper.model.position.distanceToSquared(pos)<100
    if(keeper.model.visible)keeper.update(time,dt,pos)
    if(!day)return
    const near=day.client.model.position.distanceToSquared(pos)<100
    day.model.visible=day.client.model.visible=near
    if(near)day.update(time,dt,pos)
  }
  return {update,client:day?.client,keeper,barber:day ?? undefined}
}
