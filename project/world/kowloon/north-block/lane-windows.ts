// The windows of the lane walls, seen at head height: barred casements, steel panes, wire screens, timber lights
// and louvres (P13, P24, P33, U14).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { windowMaterials, type WindowMaterials } from './lane-window-maps'
import { part } from './lane-window-parts'
import { frosted, windowTypes, type Kit } from './lane-window-types'
import type { Parts } from './fittings'
import { claim, claimed, claimOpening } from './wall-claims'
import { takeSpace } from './pipe-space'

type Lane = {
  at: (s: number, o: number) => { x: number, z: number, nx: number, nz: number, dx: number, dz: number }
  total: number, half: number, skip: (x: number, z: number) => boolean, r: () => number
}

// Frosted casements on the floor above. Their wall is taken before any pipe goes up, so none runs across them.
export function reserveUpperWindows({ at, total, half, skip }: Pick<Lane, 'at' | 'total' | 'half' | 'skip'>) {
  const spots: { s: number, side: number }[] = [], reach = frosted.w / 2 + .13
  for (let s = 19; s < total - 3 && spots.length < 3; s += 9) {
    const side = spots.length % 2 ? 1 : -1, p = at(s, side * (half - .045))
    if (skip(p.x, p.z) || (p.z > 37 && p.z < 38)) continue
    const run = [2.6, 2.95, 3.3].map(h => [-reach, reach].map(u => { const c = at(s + u, side * (half - .17)); return new T.Vector3(c.x, h, c.z) }))
    if (!takeSpace(run.map(([from, to]) => [from, to, .17]))) continue
    // Claimed too, so that pipe brackets and stubs stay off it.
    claim(new T.Box3().setFromPoints([-reach, reach].flatMap(u => [0, .45].map((out, i) => { const c = at(s + u, side * (half - out)); return new T.Vector3(c.x, i ? 3.4 : 2.5, c.z) }))))
    spots.push({ s, side })
  }
  return spots
}

export function laneWindows(soup: Parts, decals: T.Mesh[], { at, total, half, skip, r }: Lane, upper: { s: number, side: number }[]) {
  const m = windowMaterials(), planes = new Map<keyof WindowMaterials, T.BufferGeometry[]>()
  const own = random(727)
  let n = 0
  const placed: { s: number, side: number }[] = []
  const kitAt = (s: number, side: number, p: { nx: number, nz: number }): Kit => {
    const yaw = Math.atan2(-p.nx * side, -p.nz * side)
    const spot = (u: number, out: number): [number, number] => { // Stains and pasted sheets stand up to 45 mm proud of the plan line; the glass sits in front of them.
      const c = at(s + u, side * (half - .042 - out)); return [c.x, c.z] }
    return { soup, at: spot, yaw, r: own, drum(u, r, h) {
      // Flattened so it takes little of the lane.
      const [x, z] = spot(u, .04), add = (g: T.BufferGeometry, material: keyof WindowMaterials, high: number) => {
        g.scale(1, 1, .8).rotateY(yaw).translate(x, high, z)
        planes.set(material, [...(planes.get(material) || []), g])
      }
      add(new T.CylinderGeometry(r, r, h, 16, 1, false, -Math.PI / 2, Math.PI), 'ribbed', h / 2)
      for (const v of [.06, .5, .96]) add(new T.CylinderGeometry(r + .008, r + .008, .025, 16, 1, false, -Math.PI / 2, Math.PI), 'rust', h * v)
    }, pane(material, u, y, out, w, h, tile, turn = 0, roll = 0) {
      const g = new T.PlaneGeometry(w, h)
      if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile) }
      const [x, z] = spot(u, out)
      g.rotateZ(roll).rotateY(yaw + turn).translate(x, y, z)
      planes.set(material, [...(planes.get(material) || []), g])
    } }
  }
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
    const kit = kitAt(s, side, p)
    const y = 1.5 + (own() - .5) * .08
    type.draw(kit, y)
    // A rusty tin hood over some.
    if (n % 3 !== 2 && own() < .35) part(kit, own() < .5 ? '#5a4030' : '#4c5550', 0, y + type.h / 2 + .2, .08, type.w + .26, .025, .16)
  }
  // The shared stream is drawn as before so nothing placed later moves. A second pass with its own stream fills bare wall.
  for (let s = 7 + r() * 3; s < total - 3; s += 7 + r() * 5) place(s, r() < .5 ? -1 : 1)
  for (let s = 4.5; s < total - 3; s += .6) { const side = own() < .5 ? -1 : 1; place(s, side); place(s + .3, -side) }
  for (const s of upper) {
    const reach = frosted.w / 2 + .13, p = at(s.s, s.side * (half - .045))
    const a = at(s.s - reach, s.side * (half - .045)), b = at(s.s + reach, s.side * (half - .045))
    claimOpening([a.x, a.z], [b.x, b.z], 3.7)
    frosted.draw(kitAt(s.s, s.side, p), 2.95)
  }
  // One mesh for each material, however many windows.
  for (const [material, list] of planes) decals.push(new T.Mesh(mergeGeometries(list), m[material]))
}
