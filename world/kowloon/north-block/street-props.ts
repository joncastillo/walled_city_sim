import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { shops } from './shops'

// Small things that stand about on the pavement, all merged into one mesh: folding tables with bowls and stools
// (U22-04), stacked plastic crates (U16-03), tied sacks (U13-01), a bank of letter boxes (U28-02) and a drum for
// burning paper offerings with loose sheets round it (U19-02, U19-03).
type Block = { x: number, z: number, hw: number, hd: number }

export function streetProps(root: T.Group, blockers: Block[], free: (x: number) => boolean, low: boolean) {
  const parts: T.BufferGeometry[] = []
  let seed = 91
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const add = (g: T.BufferGeometry, color: string, x: number, y: number, z: number, yaw = 0) => {
    const flat = g.index ? g.toNonIndexed() : g
    flat.rotateY(yaw).translate(x, y, z)
    const c = new T.Color(color), n = flat.attributes.position.count
    flat.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3))
    flat.deleteAttribute('uv')
    parts.push(flat)
  }
  const box = (color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) => add(new T.BoxGeometry(w, h, d), color, x, y, z, yaw)
  const tube = (color: string, x: number, y: number, z: number, top: number, bottom: number, h: number, open = false) => add(new T.CylinderGeometry(top, bottom, h, 10, 1, open), color, x, y, z)
  const floor = .09
  const put = (x: number, z: number, hw: number, hd: number, make: () => void) => {
    if (!free(x)) return
    make()
    blockers.push({ x, z, hw, hd })
  }

  const table = (x: number, z: number) => put(x, z, .75, .55, () => {
    tube('#8a5a3a', x, floor + .66, z, .42, .42, .04)
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6; box('#4a3a2c', x + Math.cos(a) * .25, floor + .32, z + Math.sin(a) * .25, .04, .64, .04) }
    for (let k = 0; k < 4; k++) { const a = r() * 6, d = r() * .28; tube('#d9d5c8', x + Math.cos(a) * d, floor + .71, z + Math.sin(a) * d, .07, .045, .06) }
    tube('#7d8a86', x + .05, floor + .78, z - .08, .06, .08, .2)
    for (let k = 0; k < 3; k++) {
      const a = k * 2.2 + r(), sx = x + Math.cos(a) * .66, sz = z + Math.sin(a) * .5
      tube(['#b23a30', '#2f6d8c', '#8a7a52'][k], sx, floor + .41, sz, .15, .15, .04)
      for (let l = 0; l < 3; l++) box('#3b3430', sx + Math.cos(l * 2.1) * .1, floor + .2, sz + Math.sin(l * 2.1) * .1, .03, .4, .03)
    }
  })
  const crates = (x: number, z: number) => put(x, z, .5, .3, () => {
    for (let c = 0; c < 2; c++) for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++) {
      const cx = x - .25 + c * .5 + (r() - .5) * .05, y = floor + .14 + k * .29, color = ['#b23a30', '#2f6fb0', '#3f7a52', '#c9a23a'][Math.floor(r() * 4)], yaw = (r() - .5) * .15
      box(color, cx, y - .11, z, .44, .04, .34, yaw)
      box(color, cx, y + .11, z + .16, .44, .04, .02, yaw)
      box(color, cx, y + .11, z - .16, .44, .04, .02, yaw)
      for (const sx of [-.21, -.07, .07, .21]) { box(color, cx + sx, y, z + .16, .025, .24, .02, yaw); box(color, cx + sx, y, z - .16, .025, .24, .02, yaw) }
    }
  })
  const sacks = (x: number, z: number) => put(x, z, .55, .35, () => {
    for (let k = 0; k < 5; k++) {
      const sx = x + (k % 3 - 1) * .33 + (r() - .5) * .08, y = floor + (k > 2 ? .56 : .2)
      // A slumped hessian sack: wide at the foot, drawn in to a tied neck.
      const h = .26 + r() * .08, at = z + (r() - .5) * .1
      tube(['#75674b', '#665b45', '#837457'][k % 3], sx, y - .2 + h / 2, at, .19, .25, h)
      tube(['#75674b', '#665b45', '#837457'][k % 3], sx, y - .2 + h + .04, at, .06, .19, .08)
      tube('#3a3226', sx, y - .2 + h + .1, at, .065, .045, .05)
    }
  })
  const mail = (x: number) => put(x, 1.56, .5, .08, () => {
    box('#4d5a52', x, 1.3, 1.6, .98, .66, .1)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const bx = x - .36 + i * .24, y = 1.09 + j * .21
      box(['#7d857c', '#6f756c', '#8a8a7a'][(i + j) % 3], bx, y, 1.545, .21, .18, .015)
      box('#1c1d1b', bx, y + .04, 1.535, .12, .016, .006)
      if (r() < .4) box('#d8d2bd', bx + .02, y + .075, 1.53, .09, .06, .004, (r() - .5) * .5)
    }
  })
  const drum = (x: number, z: number) => put(x, z, .28, .28, () => {
    tube('#5a3a2a', x, floor + .28, z, .22, .2, .56, true)
    for (const y of [.06, .3, .54]) add(new T.TorusGeometry(.22, .012, 4, 14).rotateX(Math.PI / 2), '#3a2a22', x, floor + y, z)
    tube('#1c1a18', x, floor + .2, z, .19, .19, .02)
    for (let k = 0; k < 14; k++) box(k % 3 ? '#cbb26a' : '#b8473a', x + (r() - .5) * 1.1, floor + .006 + k * .0005, z + (r() - .5) * .5, .1, .004, .07, r() * 3)
    for (let k = 0; k < 5; k++) box('#7a1f18', x + .34 + k * .03, floor + .16, z + .05, .008, .32, .008)
  })

  // A baker's rack of floured trays with rounds on them, and a bench in front (U13-02, U13-03).
  const bakery = (x: number, z: number) => put(x, z, .6, .4, () => {
    for (const sx of [-.42, .42]) for (const sz of [-.22, .22]) box('#6a5038', x + sx, floor + .72, z + sz, .04, 1.44, .04)
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = floor + .34 + shelf * .34
      box('#a98d64', x, y, z, .88, .025, .48)
      box('#d9d2bf', x, y + .016, z, .8, .006, .42)
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (r() < .85) {
        const g = new T.SphereGeometry(.07, 8, 5)
        g.scale(1, .55, 1)
        add(g, ['#c98f45', '#b97c36', '#d9a85c'][(i + j) % 3], x - .3 + i * .2, y + .05, z - .1 + j * .2)
      }
    }
  })
  // A glazed vat, nested enamel basins and a pole rack of washing tubes (U16-01, U16-02).
  const basins = (x: number, z: number) => put(x, z, .7, .35, () => {
    tube('#5a3f2a', x - .3, floor + .3, z, .3, .22, .6, true)
    tube('#2b2a22', x - .3, floor + .5, z, .28, .28, .02)
    for (let k = 0; k < 5; k++) tube(k % 2 ? '#d9d5c8' : '#7d93a0', x + .3, floor + .05 + k * .05, z, .25 - k * .012, .17 - k * .012, .06, true)
    for (const sx of [-.65, .65]) box('#4a4a44', x + sx, floor + .8, z + .2, .035, 1.6, .035)
    box('#4a4a44', x, floor + 1.58, z + .2, 1.34, .035, .035)
    for (let k = 0; k < 6; k++) add(new T.TorusGeometry(.09 + r() * .06, .012, 4, 16), ['#3f6f66', '#8a3a30', '#2a2c2e'][k % 3], x - .5 + k * .2, floor + 1.43, z + .2)
  })
  // Site fencing: rusty corrugated sheets on posts, leaning a little, where ground has been cleared (U18-03).
  const fence = (x: number, z: number, sheets: number) => {
    for (let k = 0; k < sheets; k++) {
      const sx = x + k * .92, color = ['#7a5a44', '#8a8f88', '#55655c', '#8b4a34'][Math.floor(r() * 4)], h = 1.8 + r() * .25
      for (let i = 0; i < 9; i++) box(color, sx + i * .1, floor + h / 2, z + (i % 2) * .035, .1, h, .02)
      box('#3b342c', sx - .06, floor + 1.05, z + .08, .07, 2.1, .07)
    }
    blockers.push({ x: x + sheets * .46, z, hw: sheets * .46, hd: .15 })
  }

  // Canvas and tin awnings over the ground-floor fronts, each a little different in drop and length (U02-03, U04-03,
  // U29-02).
  for (const [x, color, stripe] of [[-25, '#3f6a58', '#3f6a58'], [-17, '#b9b4a2', '#8a3a30'], [6, '#8d968f', '#8d968f'], [23, '#3f6a58', '#c9c4b0'], [30.5, '#b9b4a2', '#b9b4a2'], [-37, '#7a5a44', '#7a5a44']] as [number, string, string][]) {
    if (!free(x) || (low && x > 20)) continue
    const wide = 1.9 + r() * .9, deep = .7 + r() * .3, y = 2.62 + r() * .1, n = Math.round(wide / .2), front = 1.64 - deep
    for (let k = 0; k < n; k++) {
      const sx = x - wide / 2 + (k + .5) * wide / n, c = k % 2 ? stripe : color
      add(new T.BoxGeometry(wide / n + .004, .025, deep).rotateX(-.3), c, sx, y - .11 + (k % 2) * .006, 1.64 - deep / 2)
      box(c, sx, y - .3, front + .02, wide / n - .012, .12 + (k % 2) * .025, .012)
    }
    for (const s of [-1, 1]) add(new T.BoxGeometry(.025, .025, deep).rotateX(.35), '#3a3d3a', x + s * (wide / 2 - .05), y - .29, 1.64 - deep / 2)
  }

  // Small parked lorries along the kerb (U23-02, U24-02).
  const lorry = (x: number, color: string) => {
    const z = -3.9
    box('#22231f', x, .55, z, 3.9, .18, 1.5)
    box(color, x - 1.35, 1.3, z, 1.15, 1.35, 1.65)
    box('#2b3438', x - 1.93, 1.55, z, .02, .55, 1.4)
    for (const s of [-1, 1]) box('#2b3438', x - 1.35, 1.55, z + s * .835, .8, .5, .02)
    box('#5a4a38', x + .6, .72, z, 2.55, .12, 1.7)
    for (const s of [-1, 1]) box(color, x + .6, 1.02, z + s * .82, 2.55, .5, .06)
    box(color, x + 1.86, 1.02, z, .06, .5, 1.7)
    for (let k = 0; k < 7; k++) box(['#8a6a48', '#a89a7c', '#3f6f66'][k % 3], x - .3 + (k % 4) * .55, 1.02 + Math.floor(k / 4) * .45, z + (r() - .5) * .8, .5, .42, .55 + r() * .3, (r() - .5) * .2)
    for (const dx of [-1.35, 1.25]) for (const s of [-1, 1]) {
      add(new T.CylinderGeometry(.34, .34, .22, 14).rotateX(Math.PI / 2), '#161616', x + dx, .34, z + s * .72)
      add(new T.CylinderGeometry(.14, .14, .24, 10).rotateX(Math.PI / 2), '#8a8d86', x + dx, .34, z + s * .72)
    }
    blockers.push({ x, z, hw: 2.05, hd: .9 })
  }
  lorry(-31, '#3f5f74')
  if (!low) lorry(33, '#8a3a2a')

  bakery(24.8, 1.15); basins(-10, 1.15)
  if (!low) { bakery(-37, 1.15); basins(36, 1.15) }
  fence(-52, -1.6, 9); fence(44, -1.6, 9)

  table(-28, -1.1); crates(-17.3, 1.2); drum(-17.8, -2.2); mail(-12.4); sacks(13, 1.2)
  if (!low) { table(22.5, -1.1); crates(32.2, 1.2); sacks(-33, 1.2); mail(17.4); crates(-7.4, 1.2) }

  // Shop fronts carry the light on this lane: a bare fluorescent tube in a tin trough under the sign, and a small wall
  // fan beside it (U09-01). The dentist's front already has its own tube.
  const glow = new T.MeshBasicMaterial({ color: '#dfe8f4' })
  for (const s of shops) {
    if (s.kind !== 'provisions') continue // The others already have a hung tube (build.ts).
    const yaw = Math.atan2(s.nx, s.nz), long = Math.min(1.3, s.width * .55), at = (u: number, out: number) => [s.x + s.tx * u + s.nx * out, s.z + s.tz * u + s.nz * out]
    const [tx, tz] = at(0, .11), [hx, hz] = at(0, .09)
    box('#5d625c', hx, 2.36, hz, long + .1, .03, .12, yaw)
    const tube = new T.Mesh(new T.BoxGeometry(long, .035, .035), glow)
    tube.position.set(tx, 2.325, tz); tube.rotation.y = yaw
    root.add(tube)
    if (!low) {
      const light = new T.PointLight('#eaf2ff', 1.4, 3.4, 1.6)
      const [lx, lz] = at(0, .3)
      light.position.set(lx, 2.25, lz)
      root.add(light)
    }
    const [fx, fz] = at(s.width / 2 - .22, .13)
    for (const radius of [.15, .09]) add(new T.TorusGeometry(radius, .006, 4, 18), '#8c928c', fx, 2.1, fz, yaw)
    for (let k = 0; k < 4; k++) add(new T.BoxGeometry(.006, .3, .006).rotateZ(k * Math.PI / 4), '#8c928c', fx, 2.1, fz, yaw)
    for (let k = 0; k < 3; k++) add(new T.BoxGeometry(.05, .12, .004).translate(0, .06, 0).rotateZ(k * Math.PI * 2 / 3), '#4f6a66', fx - s.nx * .02, 2.1, fz - s.nz * .02, yaw)
    const [mx, mz] = at(s.width / 2 - .22, .07)
    box('#4a4d48', mx, 2.1, mz, .09, .09, .1, yaw)
  }

  if (!parts.length) return
  const mesh = new T.Mesh(mergeGeometries(parts)!, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.name = 'street-props'
  root.add(mesh)
}
