import * as T from 'three'
import { steelDoor } from '../../../../../components/architecture/steel-door'
import { panelDoor } from '../../../../../components/architecture/panel-door'
import { concreteFloor } from '../../../../../materials/concrete'
import { wallFinish } from '../../../../../materials/wall-finish'
import { worn } from '../../../../../materials/surfaces'
import { tag } from '../../../../../../engine/tag'
import { local, type Pixel } from '../../../survey/map'
import trace from '../../../survey/trace.json'

// The traced street with real walls: first dressing of the 1:1 layout. Shop fronts and fittings come next.
export const storey = 2.74
type P = { x:number, z:number }
const at = (p:number[]) => local(p as Pixel)

export function inside(ring:P[], x:number, z:number) {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) hit = !hit
  }
  return hit
}
export const lots = trace.lots.map(lot => ({ ...lot, ring: lot.at.map(at) }))
const way = [trace.street, trace.keep].map(ring => ring.map(at))
export const ground = (x:number, z:number) => way.some(ring => inside(ring, x, z)) && !lots.some(lot => inside(lot.ring, x, z))

export function shell(scene:T.Scene) {
  const root = new T.Group()
  scene.add(root)
  // A dark base under everything keeps the sky out of the cracks between traced outlines.
  const bed = new T.Mesh(new T.BoxGeometry(150, .2, 180), new T.MeshLambertMaterial({ color:'#141310' }))
  bed.position.set(0, -.15, -50)
  root.add(bed)
  const paving = concreteFloor()
  for (const [i, ring] of way.entries()) {
    const geometry = new T.ShapeGeometry(new T.Shape(ring.map(p => new T.Vector2(p.x, -p.z))))
    geometry.rotateX(-Math.PI / 2)
    const uv = geometry.attributes.uv
    for (let n = 0; n < uv.count; n++) uv.setXY(n, uv.getX(n) / 3, uv.getY(n) / 3)
    const slab = tag(new T.Mesh(geometry, paving), 'lane-ground')
    slab.position.y = -.002 * i
    root.add(slab)
  }
  const lower = [worn('plaster', 45), worn('tile', 21), wallFinish('cement', 207, '#978b7b', 1.2)]
  const upper = ['#8d8678', '#7d8079', '#948a7c'].map((tint, i) => wallFinish('cement', 60 + i, tint, 1.1))
  const shutter = worn('shutter', 48)
  const glass = new T.MeshLambertMaterial({ color:'#1d272c' }), lit = new T.MeshBasicMaterial({ color:'#8a7a55' })
  const iron = new T.MeshStandardMaterial({ color:'#3c3f38', roughness:.8 })
  const unit = new T.BoxGeometry(1, 1, 1)
  const windows:Record<'glass'|'lit'|'iron', T.Matrix4[]> = { glass:[], lit:[], iron:[] }
  const place = new T.Object3D()
  function box(material:T.Material, x:number, y:number, z:number, turn:number, w:number, h:number, d:number) {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    mesh.rotation.y = turn
    root.add(mesh)
    return mesh
  }
  let bays = 0
  for (const [n, lot] of lots.entries()) {
    const height = lot.floors * storey, ring = lot.ring
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length]
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
      if (length < .05) continue
      // The normal that leaves the lot.
      let nx = dz / length, nz = -dx / length
      if (inside(ring, (a.x + b.x) / 2 + nx * .05, (a.z + b.z) / 2 + nz * .05)) { nx = -nx; nz = -nz }
      const turn = Math.atan2(nx, nz), tx = dx / length, tz = dz / length
      // A point s metres along the wall and out metres in front of its face.
      const point = (s:number, out:number) => ({ x:a.x + tx * s + nx * out, z:a.z + tz * s + nz * out })
      const face = (material:T.Material, s:number, y:number, w:number, h:number, out:number, d:number) => {
        const p = point(s, out)
        return box(material, p.x, y, p.z, turn, w, h, d)
      }
      face(upper[n % 3], length / 2, storey + (height - storey) / 2, length, height - storey, -.04, .08)
      face(lower[n % 3], length / 2, storey / 2, length, storey, -.04 - (n % 2) * .001, .08)
      const fronts = ground(point(length / 2, .3).x, point(length / 2, .3).z)
      if (!fronts) continue
      const count = Math.max(1, Math.floor(length / 1.6)), span = length / count
      for (let k = 0; k < count; k++) {
        const s = (k + .5) * span, choice = bays++ % 4
        if (span < 1) continue
        if (choice === 0) tag(face(shutter, s, 1.1, Math.min(1.35, span - .3), 2.2, .012, .03), 'lane-shutter')
        else if (choice < 3) {
          const door = tag(choice === 1 ? steelDoor(.85, 2.1, 'teal') : panelDoor(.82, 2.05, '#4a5d52', '#3b4b43'), 'lane-door')
          const p = point(s, .02)
          door.position.set(p.x, 0, p.z)
          door.rotation.y = turn
          root.add(door)
        }
        face(iron, s, 2.55, span - .1, .06, .06, .12)
      }
      for (let level = 1; level < lot.floors; level++)
        for (let k = 0; k < count; k++) {
          const s = (k + .5) * span, w = Math.min(.95, span - .35), y = level * storey + 1.35
          if (w < .4) continue
          const add = (list:T.Matrix4[], along:number, up:number, sx:number, sy:number, out:number, d:number) => {
            const p = point(along, out)
            place.position.set(p.x, up, p.z)
            place.rotation.set(0, turn, 0)
            place.scale.set(sx, sy, d)
            place.updateMatrix()
            list.push(place.matrix.clone())
          }
          add((level * 5 + k * 3 + n) % 11 ? windows.glass : windows.lit, s, y, w, 1.1, .006, .012)
          for (let bar = -2; bar <= 2; bar++) add(windows.iron, s + bar * w / 5, y, .018, 1.16, .05, .018)
          add(windows.iron, s, y - .6, w + .1, .05, .06, .12)
        }
    }
    const lid = new T.ShapeGeometry(new T.Shape(ring.map(p => new T.Vector2(p.x, -p.z))))
    lid.rotateX(-Math.PI / 2)
    const roof = new T.Mesh(lid, upper[n % 3])
    roof.position.y = height
    root.add(roof)
  }
  for (const [name, material, id] of [['glass', glass, 'lane-window'], ['lit', lit, 'lane-window'], ['iron', iron, 'lane-bars']] as const) {
    const mesh = tag(new T.InstancedMesh(unit, material, windows[name].length), id)
    windows[name].forEach((m, i) => mesh.setMatrixAt(i, m))
    root.add(mesh)
  }
  return root
}
