// The windows of the lane walls, seen at head height (U14-02, U19-01).
import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from './fittings'
import { claimed, claimOpening } from './wall-claims'

type Lane = {
  at: (s: number, o: number) => { x: number, z: number, nx: number, nz: number, dx: number, dz: number }
  total: number, half: number, skip: (x: number, z: number) => boolean, r: () => number
}

export function laneWindows(soup: Parts, decals: T.Mesh[], { at, total, half, skip, r }: Lane) {
  // Deep set windows and gate jambs dressed in small mosaic, green or cream, some pieces gone (U14-02, U19-01).
  const mosaic = ['#5e8a78', '#c9bf9f'].map((tone, k) => new T.MeshLambertMaterial({ map: canvasMap(128, 512, c => {
    const q = random(61 + k)
    c.fillStyle = '#6d695e'; c.fillRect(0, 0, 128, 512)
    for (let x = 0; x < 128; x += 16) for (let y = 0; y < 512; y += 16) {
      if (q() < .04) continue
      c.fillStyle = tone; c.fillRect(x + 1, y + 1, 14, 14)
      c.fillStyle = 'rgba(20,18,12,' + q() * .35 + ')'; c.fillRect(x + 1, y + 1, 14, 14)
    }
  }) }))
  for (let s = 7 + r() * 3, n = 0; s < total - 3; s += 7 + r() * 5, n++) {
    const side = r() < .5 ? -1 : 1, p = at(s, side * (half - .045)), a = at(s - .42, side * (half - .045)), b = at(s + .42, side * (half - .045))
    if (skip(p.x, p.z) || skip(a.x, a.z) || skip(b.x, b.z)) continue
    // Only where no door, gate or pasted sheet already has the wall.
    const area = new T.Box3().setFromPoints([new T.Vector3(a.x, 1, a.z), new T.Vector3(b.x, 2.05, b.z)])
    if (claimed(area) || decals.some(d => d.userData.paper && area.containsPoint(d.position))) continue
    claimOpening([a.x, a.z], [b.x, b.z])
    const turn = Math.atan2(p.dx, p.dz), m = mosaic[n % 2]
    const bar = (u: number, y: number, out: number, deep: number, tall: number, long: number, color: string) => {
      const c = at(s + u, side * (half - out))
      soup.box(color, c.x, y, c.z, deep, tall, long, turn)
    }
    bar(0, 1.52, .012, .012, .72, .58, '#0c0e10')
    for (let u = -.2; u <= .21; u += .1) bar(u, 1.52, .05, .016, .72, .016, '#3b362c')
    bar(0, 1.52, .052, .016, .016, .58, '#3b362c')
    bar(0, 1.12, .07, .12, .06, .78, '#77736a')
    for (const [u, y, w, h] of [[-.35, 1.52, .12, .82], [.35, 1.52, .12, .82], [0, 1.99, .82, .12]]) {
      const c = at(s + u, side * (half - .075)), tile = new T.Mesh(new T.PlaneGeometry(w, h), m)
      tile.position.set(c.x, y, c.z)
      tile.rotation.y = Math.atan2(-c.nx * side, -c.nz * side)
      decals.push(tile)
      bar(u, y, .045, .055, h, w, '#57534a')
    }
  }
}
