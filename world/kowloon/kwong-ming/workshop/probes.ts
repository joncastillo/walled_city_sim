import * as T from 'three'
import { diffuseGrid } from '../../../../engine/lighting/probes'
import url from './probes.png?url'

const params=new URLSearchParams(location.search)
const grid=params.get('neon')==='off' || params.get('bake')==='off' ? null : diffuseGrid({
  url, size:new T.Vector3(45,12,45), origin:new T.Vector3(-5.5,.125,-5.5), spacing:.25,
})

export function lightFromShops(group:T.Object3D){
  grid?.apply(group)
}

export function setShopBounce(intensity:number){
  if(grid)grid.bounceAmount.value=intensity
}
