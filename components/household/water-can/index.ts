import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { footShade, paintedMark, polythene } from './finish'
import url from './water-can.glb?url'

let model:T.Group
const cap=new T.MeshStandardMaterial({color:'#3e372b',roughness:.62})

export async function loadWaterCan(){
  if(model) return
  const {scene}=await new GLTFLoader().loadAsync(url)
  model=scene
}

// Floor origin, front faces +Z. mark is brushed above the moulded cross.
export function waterCan(color='#a63926',mark=''){
  const g=model.clone()
  const plastic=polythene(color)
  g.traverse(obj=>{
    if(!(obj instanceof T.Mesh)) return
    obj.geometry=obj.geometry.clone()
    obj.material=obj.name.startsWith('Cap') ? cap : plastic
  })
  if(mark){
    const word=new T.Mesh(new T.PlaneGeometry(.098,.037),paintedMark(mark))
    word.position.set(0,.214,.078)
    g.add(word)
  }
  g.add(footShade())
  return g
}
