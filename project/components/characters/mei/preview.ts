import { loadPeople } from '../people'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { mei } from './index'
import { light } from '../../../../engine/objects'

export async function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  await loadPeople()
  const girl = mei()
  scene.background = new T.Color('#273031')
  scene.add(girl.model, new T.HemisphereLight(0xffeedc, 0xcdcab9, 1.5), new T.GridHelper(4, 20))
  light(scene, [1, 2, -1], '#ffddb2', 4, 6)
  camera.position.set(0.64, 1, -1.25)
  const controls = new OrbitControls(camera, canvas)
  controls.target.y = 0.65
  controls.update()
  return (time: number, dt: number) => girl.animate(time, dt, 1.35)
}
