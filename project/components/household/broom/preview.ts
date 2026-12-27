import * as T from 'three'
import { broom } from './index'

export function preview(scene:T.Scene,camera:T.PerspectiveCamera) {
  scene.background=new T.Color('#cec6b9')
  scene.add(broom(),new T.HemisphereLight('#fff4de','#c4b29d',3))
  camera.position.set(.34,.68,1.6)
  camera.lookAt(0,.6,0)
  return () => {}
}
