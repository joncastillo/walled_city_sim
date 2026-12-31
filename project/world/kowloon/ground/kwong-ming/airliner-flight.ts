import * as T from 'three'
import { alive } from '../../../../../engine/ready-made/alive'
import { tag } from '../../../../../engine/tag'
import { airliner } from './airliner'

// The airliner on its way down to Kai Tak, full size and well clear of the City. The approach sloped down at about
// three degrees. The height here is an estimate from that slope. Its wheels pass about 78 m up. The tallest
// surveyed roofs, along Lung Chun Road, reach about 39 m and the aerials about 43 m.
export const flight = {
  // Metres a second, and seconds from one plane to the next.
  speed: 62, every: 24,
  // It is right overhead after so many seconds, over this place, with its middle this high. It sinks as it goes.
  overheadAt: 4.5, x: -4, z: -4, y: 85, sink: 3.2,
}
// Beyond this it is out of sight, behind the buildings or in the haze.
const gone = 330
// The plane stays this far inside the end of the view, which the player can set (apps/main.ts).
const margin = 6, halfLength = 37

export function planeAt(seconds: number, out: T.Vector3) {
  const left = flight.overheadAt - seconds % flight.every
  return out.set(flight.x + left * flight.speed, flight.y + left * flight.sink, flight.z)
}

// A thing twice as near and half as large looks the same. So a plane out of the camera's reach is brought nearer to
// the eye and made smaller by as much, and whoever looks sees it where it really is. Returns how large it is then.
export function bringNear(place: T.Vector3, eye: T.Vector3, far = 70) {
  const size = Math.min(1, (far - margin) / (place.distanceTo(eye) + halfLength))
  place.sub(eye).multiplyScalar(size).add(eye)
  return size
}

const viewEnd = (camera: T.Camera) => (camera as T.PerspectiveCamera).far ?? 70

export function flyOver(plane: T.Group) {
  const run = new T.Group(), eye = new T.Vector3()
  run.name = 'kai-tak-flyover'
  // Before the first draw, keep the plane near its flight path so the initial view cannot see it on the ground.
  plane.position.set(flight.x, flight.y, flight.z)
  // Drawn before the plane, and sees nothing itself: it puts the plane in its place for each view.
  const guide = new T.Mesh(new T.BoxGeometry(.01, .01, .01), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  guide.frustumCulled = false
  guide.renderOrder = -1
  guide.onBeforeRender = (_renderer, _scene, camera) => {
    planeAt(performance.now() / 1000, plane.position)
    plane.visible = Math.abs(plane.position.x - flight.x) < gone
    plane.scale.setScalar(bringNear(plane.position, run.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld)), viewEnd(camera)))
    plane.updateMatrixWorld()
  }
  // Where it stood for the last view says nothing about this one.
  plane.traverse(object => { object.frustumCulled = false })
  run.add(guide, plane)
  run.userData.live = true
  run.userData.movedInDraw = true
  return run
}

// The street export records the builder so the game can position the plane during each flyover.
export const addFlyover = alive('kai-tak-flyover', (root: T.Object3D) => {
  root.add(tag(flyOver(airliner()), 'road-estate'))
}, { always: true })
