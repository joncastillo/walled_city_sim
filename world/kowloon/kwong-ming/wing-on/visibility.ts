import { opening as crossing } from '../../../../components/architecture/workshop-link'
import * as T from 'three'
import { bays, corridor, doorZ, floorY, lot, streetWindow, stair, top } from './plan'

// A sight line leaving a room must pass through a door or window.
// Test entire mesh bounds against the four planes through each opening.
function opening(a: T.Vector3, b: T.Vector3) {
  const center = a.clone().lerp(b, .5)
  const bounds = new T.Box3(a, b)
  const corners = [a, new T.Vector3(b.x, a.y, a.z), b, new T.Vector3(a.x, b.y, b.z)]
  if (a.x === b.x) {
    corners[1].z = b.z
    corners[3].z = a.z
  } else if (a.y === b.y) {
    corners[3].z = b.z
  }
  const cone = new T.Frustum()
  let visible = false
  return {
    update(eye: T.Vector3, view: T.Frustum) {
      visible = view.intersectsBox(bounds)
      if (!visible) return
      const face = cone.planes[4].setFromCoplanarPoints(a, corners[1], b)
      if (face.distanceToPoint(eye) > 0) face.negate()
      cone.planes[5].copy(face)
      for (let i = 0; i < 4; i++) {
        const plane = cone.planes[i].setFromCoplanarPoints(eye, corners[i], corners[(i+1)%4])
        if (plane.distanceToPoint(center) < 0) plane.negate()
      }
    },
    sees: (box: T.Box3) => visible && cone.intersectsBox(box),
  }
}

const point = (x: number, y: number, z: number) => new T.Vector3(x,y,z)
function zone(min: T.Vector3, max: T.Vector3, ...doors: ReturnType<typeof opening>[]) {
  const inside = new T.Box3(min,max)
  const cameraArea = inside.clone().expandByScalar(-.08)
  return {
    cameraArea, doors,
    blocked(box: T.Box3) {
      if (inside.intersectsBox(box)) return false
      for (const door of doors) if (door.sees(box)) return false
      return true
    },
  }
}

export function wingVisibility() {
  const x = lot.west, end = stair.end, z = stair.inner, south = lot.south
  const bottom = floorY(1), roof = floorY(top)
  // Keep the corridor, stair openings and bridge visible through the shaft.
  const bridge = floorY(crossing.floor)
  const zones = [zone(point(x,bottom,z),point(end,roof,south),
    opening(point(x,bottom,z),point(stair.landing,roof,z)),
    opening(point(crossing.from,bridge,south),point(crossing.to,bridge+crossing.head,south)),
    ...[bottom,roof].map(y=>opening(point(stair.landing,y,z),point(end,y,south))))]
  for (let n=1; n<top-1; n++) {
    const y = floorY(n), ceiling = floorY(n+1)-.2
    for (const [i,[north,south]] of bays.entries()) {
      const door = doorZ(i), {mid,width,sill,head} = streetWindow(n,i)
      zones.push(zone(point(corridor,y,north),point(lot.east,ceiling,south),
        opening(point(corridor,y,door-.48),point(corridor,y+2.1,door+.48)),
        opening(point(lot.east,sill-.04,mid-width/2-.04),point(lot.east,head+.04,mid+width/2+.04))))
    }
  }
  return (eye: T.Vector3, view: T.Frustum) => {
    const current = zones.find(area => area.cameraArea.containsPoint(eye))
    if (current) for (const door of current.doors) door.update(eye,view)
    return current
  }
}
