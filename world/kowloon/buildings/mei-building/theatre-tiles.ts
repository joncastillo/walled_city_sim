// A pale green tiled dado round the 7/F operating room, so it can be hosed and wiped. No photo shows this room: the
// tiles are an analogue of period clinics.
import * as T from 'three'
import { paintedFinish } from '../../../../components/architecture/b1-parts/paint-skin'
import { floorPlan, rect } from './layout'
import { floorY } from './plan'
import { alcove } from './rooms/alcove'

const high = 1.5

export function tileTheatre(building: T.Object3D, walls: T.Material[]) {
  const placed = floorPlan(7).find(p => p.name === 'Operating room' && p.room !== alcove)
  if (!placed) return
  const { west, east, north, south } = rect(placed), floor = floorY(7), n = (v: number) => v.toFixed(3)
  // Only the faces inside the room: a partition's far face stands further out.
  const inside = `step(${n(west - .03)}, wearAt.x) * step(wearAt.x, ${n(east + .03)}) * step(${n(north - .03)}, wearAt.z) * step(wearAt.z, ${n(south + .03)})`
  const where = `${inside} * step(${n(floor)}, wearAt.y) * step(wearAt.y, ${n(floor + high)}) * step(abs(wearUp.y), .5)`
  const room = new T.Box3(new T.Vector3(west, floor, north), new T.Vector3(east, floor + high, south)), box = new T.Box3()
  for (const o of building.children) if (o instanceof T.Mesh && walls.includes(o.material as T.Material) && box.setFromObject(o).intersectsBox(room))
    o.material = paintedFinish(o.material as T.Material, { picture: 'greentile', span: .62, origin: [0, floor], mix: 1, mode: 'colour', where,
      then: `{
        float tiled = ${where};
        float cap = tiled * step(${n(floor + high - .045)}, wearAt.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.78, .76, .68) * (.75 + .35 * wFbm(wearAt * 3.)), tiled);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .16, .12), cap);
        if (tiled > .5) { wearRough = .24; wearBump = 0.; }
      }` })
}
