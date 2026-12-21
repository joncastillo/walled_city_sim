import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { alleyBMetres, alleyWidth, crossLane, fromPlan } from '../plan'
import { alleyLength, pointAt } from '../elevation'
import { extensions, Plain, distToLine } from '../extensions'
import { abreast, groundOutline, groundHeight, lotMetres, shops } from '../shops'
import { lots } from '../lots'
import { clearSpace } from '../pipe-space'
import { lanePipes } from '../lane-pipes'
import { paintGeometry } from '../painted-geometry'
import { pavement } from './receivers'

// Bake only the alley. Reuse the game wall openings and pipe racks, omitting
// moving people, loose wires, decals and the unrelated street front.
export function bakeScene() {
  const room = new T.Group(), half = alleyWidth / 2
  room.userData.quadsOnly = true
  const finish = (color: string) => new T.MeshStandardMaterial({ color })
  const steel = finish('#555249'), concrete = finish('#7c786e'), lit = new T.MeshBasicMaterial()
  room.add(pavement(finish('#524d46')).patch)
  const plain = ['#8a8880', '#6f706b', '#8d877b', '#5f605c'].map(color => ({ part: new Plain(), color }))
  const hardware: T.BufferGeometry[] = []
  function add(geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, yaw = 0) {
    paintGeometry(geo, color, x, y, z, yaw)
    // Keep the major runs and brackets that cast shadows at atlas resolution.
    if (geo.type === 'TubeGeometry' && (geo as T.TubeGeometry).parameters.radius < .024) return
    if (geo.type !== 'BoxGeometry' && geo.type !== 'TubeGeometry' && geo.type !== 'CylinderGeometry') return
    const b = geo.boundingBox!, size = b.getSize(new T.Vector3())
    if (b.min.y > 6 || size.length() < .26) return
    hardware.push(geo)
  }
  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    add(new T.BoxGeometry(w, h, d), color, x, y, z, yaw)
  }
  const parts = { add, box, strap: box }
  extensions(plain, parts, [], [concrete, concrete, concrete], false)
  for (const { part, color } of plain) {
    if (part.panels.length) room.add(part.faces(finish(color)))
    if (part.parts.length) room.add(part.mesh(concrete))
  }
  // Surrounding towers exclude most sky. Cut their lower storeys around
  // the actual rooms, leaving a route for the shopfront spill.
  for (const { id } of lots) {
    const poly = lotMetres(id)
    if (!poly.some(p => distToLine(p, alleyBMetres) < 6)) continue
    const ground = groundOutline(poly, shops.filter(shop => shop.lot === id))
    const h = groundHeight(id)
    for (const [outline, y, depth] of [[ground, h, h], [poly, 25, 25 - h]] as const) {
      const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, z)))
      const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
      room.add(new T.Mesh(geometry.rotateX(Math.PI / 2).translate(0, y, 0), concrete))
    }
  }
  const at = (s: number, o: number) => {
    const p = pointAt(s)
    return { ...p, x: p.x + p.nx * o, z: p.z + p.nz * o }
  }
  const cross = crossLane.map(fromPlan)
  const skip = (x: number, z: number) => z < 10.2 || distToLine([x, z], cross) < 1.9 || abreast(x, z, .5, 2.4)
  clearSpace()
  const { lamps } = lanePipes(parts, { at, total: alleyLength, half, skip, low: false })
  if (hardware.length) room.add(new T.Mesh(mergeGeometries(hardware), steel))
  for (const lamp of lamps) room.add(new T.Mesh(lamp, lit))
  const tube = (x: number, y: number, z: number, yaw: number, length: number) => {
    const geo = new T.CylinderGeometry(.022, .022, length, 8)
    room.add(new T.Mesh(geo.rotateZ(Math.PI / 2).rotateY(yaw).translate(x, y, z), lit))
  }
  for (const s of shops) {
    if (s.kind === 'dentist' || s.kind === 'barber') continue
    tube(s.x - s.nx * .12, 2.566, s.z - s.nz * .12, Math.atan2(-s.tz, s.tx), Math.min(1.2, s.width - .6))
  }
  // The three wall lights and the glare under the cable mat.
  for (const [k, side] of [[15, 1], [13, -1], [19, 1]]) {
    const [x, z] = alleyBMetres[k], [bx, bz] = alleyBMetres[k + 1]
    const yaw = Math.atan2(z - bz, bx - x)
    let d = side * (half - .04)
    if (abreast(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d, .5)) d *= -1
    d -= Math.sign(d) * .12
    tube(x + Math.sin(yaw) * d, k === 15 ? 2.5 : 2.45, z + Math.cos(yaw) * d, yaw, .62)
  }
  const bulb = at(39.9, .45 - half)
  room.add(new T.Mesh(new T.SphereGeometry(.09, 10, 6).translate(bulb.x, 2.85, bulb.z), lit))
  return { room, size: 1024, samples: 64, lamp: 36, lampColor: [.92, .98, 1], sky: [.38, .44, .51] }
}
