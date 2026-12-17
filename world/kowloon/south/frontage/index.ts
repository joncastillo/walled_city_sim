import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { flyover } from '../../../../components/aircraft/airliner/pass'
import { skyline } from '../walk/plan'

export function frontage(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLCanvasElement) {
  const menu = document.querySelector('main')!
  const link = document.querySelector<HTMLAnchorElement>('#flyover')!
  const back = document.createElement('a')
  back.href = '#'
  back.textContent = 'Return to Mei'
  back.className = 'back'
  document.body.append(back)
  const aerial = camera.clone()
  aerial.position.set(skyline.x - 17, 8, skyline.z - 2)
  const orbit = new OrbitControls(aerial, canvas)
  orbit.target.set(skyline.x, 16, skyline.z)
  orbit.enablePan = false
  orbit.minDistance = 9
  orbit.maxDistance = 21
  orbit.maxPolarAngle = 1.97
  orbit.minPolarAngle = .85
  orbit.minAzimuthAngle = -Math.PI / 2 - .45
  orbit.maxAzimuthAngle = -Math.PI / 2 + .45
  orbit.update()
  const airspace = new T.Group()
  airspace.position.set(skyline.x, 0, skyline.z)
  airspace.rotation.y = skyline.yaw
  scene.add(airspace)
  const pass = flyover(airspace)
  const far = camera.far
  function switchView(active: boolean) {
    menu.hidden = active
    orbit.enabled = active
    back.hidden = !active
    pass.button.hidden = !active
    canvas.toggleAttribute('data-orbit', active)
    camera.far = active ? 350 : far
    camera.updateProjectionMatrix()
    if (active) pass.restart()
  }
  link.onclick = e => {
    e.preventDefault()
    switchView(true)
  }
  back.onclick = e => {
    e.preventDefault()
    switchView(false)
  }
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' && orbit.enabled) switchView(false)
  })
  switchView(new URLSearchParams(location.search).get('preview') === 'facade')
  return (dt: number) => {
    pass.tick(dt)
    if (!orbit.enabled) return false
    camera.position.copy(aerial.position)
    camera.quaternion.copy(aerial.quaternion)
    return true
  }
}
