import * as T from 'three'
import { loadWaterCan,waterCan } from './index'

export async function preview(scene:T.Scene,camera:T.PerspectiveCamera) {
  await loadWaterCan()
  const can=waterCan()
  const key=new T.DirectionalLight('#fff2dd',2)
  key.position.set(1,2,2)
  scene.background=new T.Color('#bdb4a5')
  scene.add(can,key,new T.HemisphereLight('#fff6de','#b5a189',1.6))
  camera.position.set(.25,.36,.42)
  camera.lookAt(0,.19,0)
  return (time:number)=>{can.rotation.y=time*.42}
}
