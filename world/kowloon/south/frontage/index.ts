import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { batch } from '../../../../engine/objects'
import { flyover } from '../../../../components/aircraft/airliner/pass'
import { block } from './block'

export function frontage(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const back = document.createElement('a')
  back.href = './'
  back.textContent = 'Explore the alley'
  back.className = 'back'
  document.body.append(back)
  const facade = block()
  batch(facade)
  const sun = new T.DirectionalLight(0xffdfa8, 2.45)
  sun.position.set(-16, 22, 8)
  scene.background = new T.Color('#92bccb')
  scene.fog = new T.FogExp2('#e2dbc8', 0.005)
  scene.add(facade, sun, new T.HemisphereLight(0xfffeff, 0xa49f92, 1.73))
  camera.position.set(-4, 7, 17)
  const orbit = new OrbitControls(camera, canvas)
  camera.far = 350
  camera.updateProjectionMatrix()
  orbit.target.set(0, 16, 0)
  orbit.maxPolarAngle = 1.96
  orbit.minAzimuthAngle = -1.05
  orbit.maxAzimuthAngle = 1.05
  orbit.update()
  const pass = flyover(scene)
  return (_time: number, dt: number) => pass(dt)
}
