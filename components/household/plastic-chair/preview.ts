import * as T from 'three'
import { plasticChair } from './index'

export function preview(scene:T.Scene,camera:T.PerspectiveCamera) {
  scene.background=new T.Color('#b4ad9f')
  scene.add(plasticChair(),new T.HemisphereLight('#fff7ed','#b7a793',2.5))
  camera.position.set(.72,.73,.99)
  camera.lookAt(0,.42,0)
  return () => {}
}
