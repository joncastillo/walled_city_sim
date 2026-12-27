import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, glow } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { crossLane, fromPlan, type Plan } from './plan'
import { lots } from './lots'
import { infill } from './infill'
import { barberSide, shops } from './shops'

// A few lit doorways and bare tubes along the cross lane, so it reads as somewhere to walk while staying dim.
// Metres. Each sits on a real wall, found from the lot outlines. Only three carry a light (none on Low); the rest is
// glow and a soft patch painted on the floor. at: index along crossLane, side: which wall to try first.
const spots: { at: number, side: 1 | -1, kind: 'door' | 'tube', lit: boolean }[] = [
  { at: 2, side: 1, kind: 'door', lit: true },
  { at: 6, side: -1, kind: 'tube', lit: false },
  { at: 12, side: 1, kind: 'door', lit: false },
  { at: 14, side: -1, kind: 'tube', lit: true },
  { at: 18, side: 1, kind: 'door', lit: true },
  { at: 22, side: -1, kind: 'tube', lit: false },
]

// The first wall from p along (ux, uz), within 2.5 m, with its direction.
function wall(polys: Plan[][], p: Plan, ux: number, uz: number) {
  let best: { d: number, x: number, z: number, ex: number, ez: number } | undefined
  for (const poly of polys) poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], den = ux * ez - uz * ex
    if (Math.abs(den) < 1e-6) return
    const d = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / den, t = ((a[0] - p[0]) * uz - (a[1] - p[1]) * ux) / den
    if (d < .3 || d > 2.5 || t < 0 || t > 1 || best && d >= best.d) return
    const run = Math.hypot(ex, ez)
    best = { d, x: p[0] + ux * d, z: p[1] + uz * d, ex: ex / run, ez: ez / run }
  })
  return best
}

// The salon's cross lane face has its own modelled door (shops/barber/front.ts).
function onSalon(x: number, z: number) {
  const { corner: [cx, cz], along: [ax, az], length } = barberSide(shops.find(s => s.kind === 'barber')!)
  const d = (x - cx) * ax + (z - cz) * az, off = (x - cx) * az - (z - cz) * ax
  return d > -.6 && d < length + .6 && Math.abs(off) < .5
}

export function crossLights(root: T.Group, low: boolean) {
  const line = crossLane.map(fromPlan)
  const polys: Plan[][] = [...lots.map(l => l.poly.map(fromPlan)), ...infill().map(l => l.poly)]
  const soft = canvasMap(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g; c.fillRect(0, 0, 64, 64)
  })
  const pool = (color: string) => new T.MeshBasicMaterial({ map: soft, color, transparent: true, opacity: .07, depthWrite: false, blending: T.AdditiveBlending })
  const warm = pool('#ffb868'), cool = pool('#dfeaff')
  // A bead curtain's worth of room behind each door: warm light, brightest high up, with dark shapes low down.
  const inside = new T.MeshBasicMaterial({ map: canvasMap(64, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#b98a4c'); g.addColorStop(1, '#3a2614')
    c.fillStyle = g; c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#2a1b10'; c.fillRect(4, 78, 26, 50); c.fillRect(34, 96, 24, 32); c.fillRect(8, 40, 22, 4)
    for (let x = 3; x < 64; x += 6) c.fillRect(x, 0, 1, 34)
  }) })
  for (const { at, side, kind, lit } of spots) {
    const a = line[at], b = line[at + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len
    const hit = wall(polys, a, nx * side, nz * side) ?? wall(polys, a, -nx * side, -nz * side)
    if (!hit || onSalon(hit.x, hit.z)) continue
    // Frame on the wall: x along it, +z out into the lane.
    const g = new T.Group()
    let ox = -hit.ez, oz = hit.ex
    if (ox * (a[0] - hit.x) + oz * (a[1] - hit.z) < 0) { ox = -ox; oz = -oz }
    g.position.set(hit.x, 0, hit.z)
    g.rotation.y = Math.atan2(ox, oz)
    root.add(g)
    const flat = (w: number, h: number, m: T.Material, x: number, y: number, z: number) => {
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m)
      mesh.position.set(x, y, z)
      g.add(mesh)
      return mesh
    }
    if (kind === 'door') {
      flat(.85, 2.05, inside, 0, 1.03, .025)
      for (const x of [-.47, .47]) box(g, [x, 1.05, .04], [.09, 2.14, .09], '#4a3b2c')
      box(g, [0, 2.12, .04], [1.03, .09, .09], '#4a3b2c')
      box(g, [-.29, 1.02, .07], [.26, 2, .03], '#3f4a42') // the door leaf, part open
      // A worn stone sill, and strings of a bead curtain hanging short of it, a few pushed aside.
      box(g, [0, .04, .1], [1.05, .08, .2], '#6d685d')
      // A little bare-bulb lamp on a bent bracket over the head of the frame, under a tin shade.
      const tin = new T.MeshStandardMaterial({ color: '#3f5348', roughness: .45, metalness: .6, side: T.DoubleSide })
      box(g, [0, 2.3, .03], [.07, .09, .03], '#2e2d29')
      box(g, [0, 2.32, .12], [.022, .022, .18], '#2e2d29')
      const shade = new T.Mesh(new T.CylinderGeometry(.03, .11, .06, 18, 1, true), tin)
      shade.position.set(0, 2.29, .22)
      g.add(shade)
      const bulb = new T.Mesh(new T.SphereGeometry(.032, 12, 8), glow('#ffd59a', 1.6))
      bulb.position.set(0, 2.252, .22)
      g.add(bulb)
      const beads = ['#8a3a2e', '#c9b27a', '#3f6a5a'].map(color => new T.MeshStandardMaterial({ color, roughness: .3, metalness: .2 }))
      // One merged mesh a colour, so a curtain costs three draws.
      const strung: T.BufferGeometry[][] = [[], [], []]
      for (let k = 0; k < 13; k++) {
        const x = -.13 + k * .042, long = 24 + k * 7 % 9
        for (let n = 0; n < long; n++) {
          const down = n / long, sway = k > 8 ? (k - 8) * .012 * down : Math.sin(k * 2.1) * .006 * down
          strung[(n + k * 2) % 11 < 6 ? 1 : (n + k) % 3].push(new T.SphereGeometry(.011, 6, 5).scale(1, 1.7, 1).translate(x + sway, 2.05 - n * .045, .07))
        }
      }
      strung.forEach((list, i) => g.add(new T.Mesh(mergeGeometries(list)!, beads[i])))
    } else {
      box(g, [0, 2.42, .05], [.8, .06, .06], '#4a4a44')
      box(g, [0, 2.37, .1], [.72, .035, .035], glow('#e6eefc', 1.3))
      flat(1.7, 1.4, cool, 0, 2.1, .035)
      // End caps hold the tube, a starter can sits on the channel and its flex climbs the wall in clips.
      for (const x of [-.375, .375]) box(g, [x, 2.385, .1], [.035, .07, .055], '#d8d4c4')
      box(g, [.22, 2.465, .05], [.04, .04, .045], '#8d9094')
      const flex = new T.CatmullRomCurve3([[-.39, 2.43, .05], [-.47, 2.47, .022], [-.49, 2.7, .018], [-.45, 2.95, .02], [-.47, 3.3, .018]].map(p => new T.Vector3(...p as [number, number, number])))
      g.add(new T.Mesh(new T.TubeGeometry(flex, 24, .008, 6), new T.MeshStandardMaterial({ color: '#171614', roughness: .6 })))
      for (const y of [2.62, 2.88, 3.14]) box(g, [-.47, y, .02], [.045, .014, .026], '#77786f')
    }
    flat(1.5, 1.3, kind === 'door' ? warm : cool, 0, .06, .6).rotation.x = -Math.PI / 2
    if (lit && !low) {
      const light = new T.PointLight(kind === 'door' ? '#ffb868' : '#e9f1ff', kind === 'door' ? 1.8 : 2, 5, 1.6)
      light.position.set(0, kind === 'door' ? 1.9 : 2.25, .4)
      g.add(light)
    }
  }
}
