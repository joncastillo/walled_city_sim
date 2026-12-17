import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './water-can.glb?url'

let model:T.Group

export async function loadWaterCan(){
  if(model) return
  const {scene}=await new GLTFLoader().loadAsync(url)
  model=scene
}

export function waterCan(color='#a63926'){
  const g=model.clone()
  const plastic=new T.MeshStandardMaterial({color,roughness:.68})
  const cap=new T.MeshStandardMaterial({color:'#3e372b',roughness:.86})
  g.traverse(obj=>{
    if(!(obj instanceof T.Mesh)) return
    obj.geometry=obj.geometry.clone()
    obj.material=obj.name.startsWith('Cap') ? cap : plastic
  })
  return g
}
