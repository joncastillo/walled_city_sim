import * as T from 'three'
import { salonDay } from '../../shops/barber'
import type { NoodleDay } from '../../studies/shops/noodle-day'
import { building } from '../../buildings/mei-building'
import { lightFromShops } from './probes'
import { tag } from '../../../../engine/tag'
import { tier } from '../../../../engine/quality'

// Uncle Keung is not staff here: keung/ walks him round his shop.
export function staff(scene:T.Scene,shade:T.Texture){
  const shadow=()=>{
    const plane=new T.Mesh(new T.PlaneGeometry(.82,.72),
      new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
    plane.rotation.x=-Math.PI/2
    plane.position.y=.006
    return plane
  }
  // The hairdresser in Mei's building and the customer in the chair.
  const salon=scene.getObjectByName('salon-ground-floor')
  const day=salon ? salonDay(building.shop,salon,tier==='low',building.shopPost) : null
  if(day){
    const {model,client,extras}=day
    lightFromShops(client.model)
    lightFromShops(model)
    model.add(shadow())
    scene.add(tag(client.model,'shop-customer'),tag(model,'shop-barber'),...extras)
  }
  // The noodle workshop's three run their own day. Their shop may join the scene after this does.
  let crew:T.Object3D|undefined
  const at=new T.Vector3()
  function update(time:number,dt:number,pos:T.Vector3){
    crew??=scene.getObjectByName('noodle-crew')
    if(crew&&crew.getWorldPosition(at).distanceToSquared(pos)<225)(crew.userData.day as NoodleDay).update(time,dt,pos)
    if(!day)return
    const near=day.client.model.position.distanceToSquared(pos)<100
    day.model.visible=day.client.model.visible=near
    if(near)day.update(time,dt,pos)
  }
  return {update,client:day?.client,barber:day ?? undefined}
}
