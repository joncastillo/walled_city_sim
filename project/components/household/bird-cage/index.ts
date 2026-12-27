import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { random, type XYZ } from '../../../../engine/objects'

// A small round bamboo cage with a domed top and one bird, hung from the hook at the origin. Its parts are joined
// by material, so one cage costs a few draws.

const materials = new Map<string, T.MeshStandardMaterial>()
function finish(color: string, roughness: number, metalness = 0, grain = true) {
  const key = color + roughness + metalness
  let material = materials.get(key)
  if (!material) {
    const r = random(91)
    const map = grain ? canvasMap(64, 256, c => {
      c.fillStyle = color; c.fillRect(0, 0, 64, 256)
      // Handling darkens the cane; the joints show as short bands.
      for (let i = 0; i < 130; i++) { c.fillStyle = r() < .6 ? 'rgba(46,24,8,.26)' : 'rgba(255,222,160,.18)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 2, 6 + r() * 40) }
      for (let y = 30; y < 256; y += 74) { c.fillStyle = 'rgba(40,20,6,.5)'; c.fillRect(0, y, 64, 3) }
    }) : null
    material = new T.MeshStandardMaterial({ map, color: grain ? '#ffffff' : color, roughness, metalness })
    materials.set(key, material)
  }
  return material
}

// The sheet in the tray: a torn square of old newspaper, spotted by the bird.
let liner: T.MeshStandardMaterial | undefined
function newsprint() {
  return liner ??= new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 256, c => {
    const r = random(613)
    c.fillStyle = '#c2b695'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#4a44368c'
    for (let y = 14; y < 250; y += 7) for (let x = 10 + (y > 150 ? 0 : 90); x < 240; x += 11) c.fillRect(x, y, 5 + r() * 5, 2.4)
    c.font = 'bold 34px "Noto Serif CJK TC",serif'
    c.fillText('\u83ef\u50d1\u65e5\u5831', 16, 60)
    for (let i = 0; i < 34; i++) {
      const x = 40 + r() * 176, y = 40 + r() * 176, size = 2 + r() * r() * 7
      for (const [shrink, color] of [[1, '#e9e6d6'], [.45, '#5c5a3c']] as const) {
        c.fillStyle = color; c.beginPath(); c.ellipse(x, y, size * shrink, size * shrink * .7, r() * 3, 0, 7); c.fill()
      }
    }
    for (let i = 0; i < 40; i++) { c.fillStyle = '#7a5a2420'; c.beginPath(); c.arc(r() * 256, r() * 256, 4 + r() * 18, 0, 7); c.fill() }
  }) })
}

// 'hookTurn' turns the hook alone, so its loop can sit across a rail while the door stays in front. 'birdTurn' of
// half a turn faces the bird the other way on its perch, 'birdShift' moves it along the perch, and 'aged' gives the
// darker cane of a cage handled for years.
export type BirdCageLook = { hookTurn?: number, birdTurn?: number, birdShift?: number, aged?: boolean }

export function birdCage(drop = .18, { hookTurn = 0, birdTurn = 0, birdShift = 0, aged = false }: BirdCageLook = {}) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  let onPerch = false
  const add = (geometry: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    flat.clearGroups()
    flat.translate(...at)
    if (onPerch) flat.rotateY(birdTurn).translate(birdShift, 0, 0)
    parts.set(material, [...parts.get(material) ?? [], flat])
  }
  // Phones get fewer bars and rounder shapes with fewer faces.
  const low = tier === 'low'
  const cane = finish(aged ? '#8d6534' : '#a87c42', .42), dark = finish(aged ? '#573820' : '#6e4a28', .38), brass = finish('#9a7c3c', .35, .7, false)
  // Taller than wide with a low rounded top and an even grid, as the panorama drawing shows it.
  const radius = .125, top = -drop, floor = top - .36, shoulder = top - .065
  const tube = (points: XYZ[], gauge: number, material: T.Material, steps = points.length * 5, sides = 5) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), steps, gauge, sides), material)
  const stick = (from: XYZ, to: XYZ, gauge: number, material: T.Material, sides = 6, open = false) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), along = b.clone().sub(a)
    const geometry = new T.CylinderGeometry(gauge, gauge, along.length(), sides, 1, open)
    geometry.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize()))
    add(geometry, material, a.lerp(b, .5).toArray())
  }
  const hoop = (y: number, r: number, gauge: number, material = dark) =>
    add(new T.TorusGeometry(r, gauge, low ? 4 : 6, low ? 24 : 40).rotateX(Math.PI / 2), material, [0, y, 0])
  // Brass hook, swivel and the short neck to the crown.
  const turned = ([x, y]: number[]): XYZ => [x * Math.cos(hookTurn), y, -x * Math.sin(hookTurn)]
  tube([[0, -.038], [.017, -.02], [.006, -.001], [-.013, -.008], [-.012, -.022]].map(turned), .0032, brass, 24)
  stick([0, -drop, 0], [0, -.038, 0], .0025, brass)
  add(new T.SphereGeometry(.0075, 10, 8), brass, [0, -.042, 0])
  for (const [y, gauge] of [[floor + .012, .0055], [floor + .11, .0028], [floor + .205, .0028], [shoulder, .0055]]) hoop(y, radius, gauge)
  const bars = low ? 18 : 26
  for (let i = 0; i < bars; i++) {
    const a = i * Math.PI * 2 / bars, out = (r: number, y: number): XYZ => [Math.cos(a) * r, y, Math.sin(a) * r]
    stick(out(radius, floor), out(radius, shoulder), .0023, cane, 5, true)
    tube([out(radius, shoulder), out(radius * .9, top - .03), out(radius * .55, top - .011), out(.012, top - .003)], .0023, cane, low ? 5 : 8, 4)
  }
  hoop(top - .022, radius * .79, .0025)
  // Each upright is bound to the two stout hoops with split cane gone dark.
  if (!low) for (let i = 0; i < bars; i++) {
    const a = i * Math.PI * 2 / bars
    for (const y of [floor + .012, shoulder]) for (const lift of [-.0045, .0045])
      add(new T.TorusGeometry(.0031, .0011, 3, 6).rotateX(Math.PI / 2), finish('#3a2410', .6, 0, false), [Math.cos(a) * (radius + .0022), y + lift * 1.3, Math.sin(a) * (radius + .0022)])
  }
  // The turned crown with its knob.
  add(new T.LatheGeometry([[0, -.012], [.024, -.012], [.026, -.004], [.014, .001], [.011, .008], [.015, .016], [.008, .025], [0, .027]]
    .map(([x, y]) => new T.Vector2(x, y)), 18), dark, [0, top, 0])
  // The base: a turned rim, a slatted floor with paper under it and three short feet.
  add(new T.LatheGeometry([[0, -.02], [radius * .98, -.02], [radius * 1.07, -.028], [radius * 1.08, -.012], [radius * 1.03, -.006], [radius * 1.05, .006], [radius * .98, .006], [radius * .96, -.008], [0, -.008]]
    .map(([x, y]) => new T.Vector2(x, y)), 40), dark, [0, floor, 0])
  add(new T.CircleGeometry(radius * .93, 32).rotateX(-Math.PI / 2), newsprint(), [0, floor - .0065, 0])
  // Husks the bird has flicked out of its cup, and a shed feather or two.
  const r = random(77), husk = finish('#b89a58', .8, 0, false), down = finish('#8a8c4a', .9, 0, false)
  for (let i = 0; i < (low ? 14 : 70); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius * .88
    add(new T.OctahedronGeometry(1).scale(.0032, .0009, .0018).rotateY(r() * 3), husk, [Math.cos(a) * d, floor - .0055, Math.sin(a) * d])
  }
  for (const [x, z, turn] of [[-.05, .04, .6], [.03, -.065, 2.2]]) add(new T.SphereGeometry(1, 8, 4).scale(.017, .0008, .0045).rotateY(turn), down, [x, floor - .005, z])
  for (let i = 0; i < 3; i++) add(new T.SphereGeometry(.011, 8, 6), dark, [Math.cos(i * 2.09) * radius * .85, floor - .026, Math.sin(i * 2.09) * radius * .85])
  // The sliding door on the front, proud of the bars.
  for (const x of [-.036, .036]) stick([x, floor + .012, radius], [x, floor + .15, radius], .0032, dark)
  for (const y of [.03, .08, .15]) stick([-.04, floor + y, radius + .001], [.04, floor + y, radius + .001], .0028, dark)
  // Perches, and two porcelain cups wired to the bars.
  stick([-radius, floor + .1, 0], [radius, floor + .1, 0], .0048, cane)
  stick([0, floor + .185, -radius], [0, floor + .185, radius], .0036, cane)
  const china = finish('#e4e2d8', .2, 0, false), blue = finish('#2c4a7c', .25, 0, false)
  for (const x of [-.082, .082]) {
    add(new T.LatheGeometry([[0, 0], [.012, 0], [.019, .012], [.02, .028], [.017, .028], [.015, .012], [0, .009]]
      .map(([px, py]) => new T.Vector2(px, py)), 16), china, [x, floor + .048, .055])
    add(new T.TorusGeometry(.0185, .0016, 5, 20).rotateX(Math.PI / 2), blue, [x, floor + .068, .055])
    stick([x, floor + .065, .072], [x * 1.12, floor + .066, .09], .0014, brass, 4)
    if (x > 0) add(new T.CircleGeometry(.0162, 16).rotateX(-Math.PI / 2), finish('#7d9296', .06, .3, false), [x, floor + .07, .055])
    else for (let i = 0; i < (low ? 8 : 34); i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .014
      add(new T.OctahedronGeometry(.0025), husk, [x + Math.cos(a) * d, floor + .0685 + .003 * (1 - d / .014), .055 + Math.sin(a) * d])
    }
  }
  // A white-eye on the lower perch: olive back, yellow throat, the ring round its eye.
  const back = finish('#77802c', .8), throat = finish('#d9bc34', .8), belly = finish('#b9b6a4', .85), black = finish('#14120e', .4, 0, false)
  const blob = (size: XYZ, at: XYZ, material: T.Material, tilt = 0) =>
    add(new T.SphereGeometry(1, low ? 8 : 12, low ? 6 : 9).scale(...size).rotateZ(tilt), material, at)
  const y = floor + .1
  onPerch = true
  blob([.034, .023, .022], [.004, y + .032, 0], back, .42)
  blob([.028, .019, .0205], [.012, y + .025, 0], belly, .42)
  blob([.019, .018, .017], [.031, y + .056, 0], back)
  blob([.014, .013, .0155], [.037, y + .047, 0], throat, .5)
  for (const s of [-1, 1]) {
    add(new T.TorusGeometry(.0042, .0013, 5, 14), china, [.037, y + .06, s * .0163])
    blob([.0028, .0028, .0018], [.037, y + .06, s * .0167], black)
    blob([.028, .008, .004], [-.008, y + .034, s * .0205], finish('#4c521e', .8), .34)
    for (const k of [-1, 0, 1]) stick([-.012, y + .033 + k * .005, s * .0235], [-.05, y + .016 + k * .004, s * .012], .0013, finish('#2f3414', .7), 4)
    stick([.006, y + .016, s * .007], [.008, y + .004, s * .007], .0017, black, 4)
    stick([-.004, y + .004, s * .007], [.018, y + .004, s * .007], .0014, black, 4)
  }
  add(new T.ConeGeometry(.0052, .018, 8).rotateZ(-Math.PI / 2 - .15), black, [.056, y + .053, 0])
  for (const s of [-1, 0, 1]) stick([-.022, y + .022, s * .004], [-.072, y + .002, s * .011], .0034, finish('#4c521e', .8), 4)
  onPerch = false

  const g = new T.Group()
  for (const [material, list] of parts) g.add(new T.Mesh(mergeGeometries(list), material))
  return g
}
