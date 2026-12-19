// The windows of the lane walls, seen at head height: barred casements, steel panes, wire screens, timber lights
// and louvres (P13, P24, P33, U14).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { windowMaterials, type WindowMaterials } from './lane-window-maps'
import { part } from './lane-window-parts'
import { frosted, windowTypes, type Kit } from './lane-window-types'
import type { Parts } from './fittings'
import { claimed, claimOpening } from './wall-claims'

type Lane = {
  at: (s: number, o: number) => { x: number, z: number, nx: number, nz: number, dx: number, dz: number }
  total: number, half: number, skip: (x: number, z: number) => boolean, r: () => number
}

export function laneWindows(soup: Parts, decals: T.Mesh[], { at, total, half, skip, r }: Lane) {
  const m = windowMaterials(), planes = new Map<keyof WindowMaterials, T.BufferGeometry[]>()
  const own = random(727)
  let n = 0
  const placed: { s: number, side: number }[] = []
  const place = (s: number, side: number) => {
    if (placed.some(w => w.side === side && Math.abs(w.s - s) < 2.2)) return
    const type = windowTypes[n % windowTypes.length], reach = type.w / 2 + .13
    const p = at(s, side * (half - .045)), a = at(s - reach, side * (half - .045)), b = at(s + reach, side * (half - .045))
    if (skip(p.x, p.z) || skip(a.x, a.z) || skip(b.x, b.z)) return
    // Near the mouth and at one bend a building face stands proud of the lane line and would bury the window.
    if (p.z < 16 || (p.z > 37 && p.z < 38)) return
    // Only where no door, gate or pasted sheet already has the wall.
    const area = new T.Box3().setFromPoints([new T.Vector3(a.x, .9, a.z), new T.Vector3(b.x, 2.2, b.z)])
    if (claimed(area) || decals.some(d => d.userData.paper && area.containsPoint(d.position))) return
    claimOpening([a.x, a.z], [b.x, b.z])
    n++
    placed.push({ s, side })
    const yaw = Math.atan2(-p.nx * side, -p.nz * side)
    const spot = (u: number, out: number): [number, number] => { // Stains and pasted sheets stand up to 45 mm proud of the plan line; the glass sits in front of them.
      const c = at(s + u, side * (half - .042 - out)); return [c.x, c.z] }
    const kit: Kit = { soup, at: spot, yaw, r: own, pane(material, u, y, out, w, h, tile, turn = 0, roll = 0) {
      const g = new T.PlaneGeometry(w, h)
      if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile) }
      const [x, z] = spot(u, out)
      g.rotateZ(roll).rotateY(yaw + turn).translate(x, y, z)
      planes.set(material, [...(planes.get(material) || []), g])
    } }
    const y = 1.5 + (own() - .5) * .08
    type.draw(kit, y)
    // A rusty tin hood over some; a frosted casement on the floor above others, kept clear of pipes.
    if (n % 3 === 2) {
      claimOpening([a.x, a.z], [b.x, b.z], 3.7)
      frosted.draw(kit, 2.95)
    } else if (own() < .35) part(kit, own() < .5 ? '#5a4030' : '#4c5550', 0, y + type.h / 2 + .2, .08, type.w + .26, .025, .16)
  }
  // The shared stream is drawn as before so nothing placed later moves. A second pass with its own stream fills bare wall.
  for (let s = 7 + r() * 3; s < total - 3; s += 7 + r() * 5) place(s, r() < .5 ? -1 : 1)
  for (let s = 4.5; s < total - 3; s += .6) { const side = own() < .5 ? -1 : 1; place(s, side); place(s + .3, -side) }
  // One mesh for each material, however many windows.
  for (const [material, list] of planes) decals.push(new T.Mesh(mergeGeometries(list), m[material]))
}
