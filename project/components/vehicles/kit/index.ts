import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import { random } from '../../../../engine/objects'
import { contactShadow } from '../contact-shadow'
import { vehicleShadow, type RunningGear } from '../contact-shadow/vehicle'

// Parts for the period road vehicles. Metres; nose toward +X, centred, tyres standing on y 0.
// A vehicle is collected part by part and merged by material when done(), so each costs a handful of draws.
export type UV = [number, number]

const cache = new Map<string, T.Material>()
function share<M extends T.Material>(key: string, make: () => M) {
  let m = cache.get(key) as M | undefined
  if (!m) cache.set(key, m = make())
  return m
}

// Road film: splash low down, rain streaks from the roof gutter, a few chips showing primer and rust.
function grime(color: string, seed: number) {
  return canvasMap(1024, 512, c => {
    const r = random(seed)
    c.fillStyle = color
    c.fillRect(0, 0, 1024, 512)
    // v runs from the road (canvas foot) to 2.6 m (canvas head).
    const splash = c.createLinearGradient(0, 512, 0, 340)
    splash.addColorStop(0, 'rgba(74,62,44,.66)'); splash.addColorStop(1, 'rgba(74,62,44,0)')
    c.fillStyle = splash
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = 20 + r() * 260, long = 20 + r() * 120
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(70,56,38,.2)'); run.addColorStop(1, 'rgba(70,56,38,0)')
      c.fillStyle = run
      c.fillRect(x, y, 1 + r() * 3, long)
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 9 ? 'rgba(96,82,60,.22)' : 'rgba(104,54,26,.6)'
      const low = 512 - r() * r() * 420
      c.fillRect(r() * 1024, low, 1 + r() * r() * 6, 1 + r() * 3)
    }
  })
}

export const paint = (color: string) => share('paint' + color, () => new T.MeshPhysicalMaterial({
  map: grime(color, 77), roughness: .42, metalness: .12, clearcoat: .45, clearcoatRoughness: .22,
  envMap: streetReflection(), envMapIntensity: .35 }))
export const finish = (color: string, roughness = .8, metalness = 0) => share(color + roughness + metalness,
  () => new T.MeshStandardMaterial({ color, roughness, metalness }))
export const glass = () => share('glass', () => new T.MeshStandardMaterial({
  color: '#1c2a2e', roughness: .06, metalness: .35, envMap: streetReflection(), envMapIntensity: 1.1, side: T.DoubleSide }))
// Window glass with something to see behind it: mostly clear, with the street caught across it.
export const clearGlass = () => share('clearglass', () => new T.MeshStandardMaterial({
  color: '#6d8488', roughness: .04, metalness: .5, envMap: streetReflection(), envMapIntensity: 1.5,
  transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide }))
export const chrome = () => share('chrome', () => new T.MeshStandardMaterial({
  color: '#b9bab2', roughness: .26, metalness: .95, envMap: streetReflection(), envMapIntensity: .8 }))
export const rubber = () => finish('#161616', .88)
export const trim = () => finish('#222320', .65)

export function vehicle() {
  const root = new T.Group()
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  const add = (geometry: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const keep = geometry.userData.keepUV
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    if (rx) g.rotateX(rx)
    if (ry) g.rotateY(ry)
    if (rz) g.rotateZ(rz)
    g.translate(x, y, z)
    // Side-on texture coordinates put the road film low on every painted panel.
    if ((m as T.MeshStandardMaterial).map && !keep) {
      const p = g.attributes.position, uv = new Float32Array(p.count * 2)
      for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) + p.getZ(i) * .7) / 6, p.getY(i) / 2.6], i * 2)
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    const list = parts.get(m)
    if (list) list.push(g)
    else parts.set(m, [g])
    return g
  }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, round = 0, rz = 0) =>
    add(round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2, h / 2, d / 2)) : new T.BoxGeometry(w, h, d), m, x, y, z, 0, 0, rz)
  const rod = (m: T.Material, a: [number, number, number], b: [number, number, number], radius: number, sides = 8) => {
    const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from)
    const g = new T.CylinderGeometry(radius, radius, way.length(), sides).translate(0, way.length() / 2, 0)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
    return add(g, m, ...a)
  }
  const done = (length: number, width: number, shadow: boolean | RunningGear = true) => {
    for (const [m, list] of parts) {
      for (const g of list) if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
      for (const g of list) g.clearGroups()
      root.add(new T.Mesh(mergeGeometries(list), m))
    }
    if (shadow === true) root.add(contactShadow(length * 1.22, width * 1.5))
    else if (shadow) root.add(vehicleShadow(length, width, shadow))
    return root
  }
  return { root, add, box, rod, done }
}
export type Vehicle = ReturnType<typeof vehicle>

// How far the sides lean in above the waist line: factor at the roof.
export type Taper = { from: number, to: number, factor: number }
const lean = (y: number, t?: Taper) => !t ? 1 : 1 - (1 - t.factor) * T.MathUtils.clamp((y - t.from) / (t.to - t.from), 0, 1)

// A body shell: a side outline extruded across the width, edges rounded, sides leaning in above the waist.
// The outline runs anticlockwise from the rear foot; arches cuts wheel openings into its lower edge at `floor`.
export function shell(v: Vehicle, m: T.Material, outline: UV[], width: number,
  o: { floor?: number, arches?: number[], radius?: number, wheel?: number, taper?: Taper, bevel?: number } = {}) {
  const s = new T.Shape()
  const bevel = o.bevel ?? .055
  if (o.arches) {
    const y = o.floor ?? .42, r = o.radius ?? .4, cy = o.wheel ?? .32, a = Math.asin(Math.min(1, (y - cy) / r))
    s.moveTo(outline[0][0], outline[0][1])
    for (const x of [...o.arches].sort((p, q) => p - q)) {
      s.lineTo(x - Math.cos(a) * r, y)
      s.absarc(x, cy, r, Math.PI - a, a, true)
    }
    for (const [x, y] of outline.slice(1)) s.lineTo(x, y)
  } else {
    s.moveTo(...outline[0])
    for (const p of outline.slice(1)) s.lineTo(...p)
  }
  s.closePath()
  let g: T.BufferGeometry = new T.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelThickness: bevel, bevelSize: bevel * .8,
    bevelOffset: -bevel * .8, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -width / 2 + bevel)
  if (o.taper) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * lean(p.getY(i), o.taper))
    g.computeVertexNormals()
  }
  v.add(g, m)
}

// A window on one side (s = 1 or -1) with its rubber seal, following the lean of the body.
export function sidePane(v: Vehicle, points: UV[], s: number, half: number, taper?: Taper, seal = .016, pane: T.Material = glass()) {
  const at = ([x, y]: UV) => new T.Vector3(x, y, s * (half * lean(y, taper) + .006))
  const verts = points.map(at), index: number[] = []
  for (let i = 1; i < verts.length - 1; i++) index.push(0, i, i + 1)
  const g = new T.BufferGeometry().setFromPoints(verts)
  g.setIndex(index)
  g.computeVertexNormals()
  v.add(g, pane)
  for (let i = 0; i < verts.length; i++) v.rod(rubber(), verts[i].toArray(), verts[(i + 1) % verts.length].toArray(), seal, 5)
}

// A screen across the body between two heights: a sloping quad with its seal. x0 is at the foot, x1 at the head.
export function screen(v: Vehicle, x0: number, y0: number, w0: number, x1: number, y1: number, w1: number, seal = .022, pane: T.Material = glass()) {
  const c: [number, number, number][] = [[x0, y0, -w0 / 2], [x0, y0, w0 / 2], [x1, y1, w1 / 2], [x1, y1, -w1 / 2]]
  const g = new T.BufferGeometry().setFromPoints(c.map(p => new T.Vector3(...p)))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.computeVertexNormals()
  v.add(g, pane)
  for (let i = 0; i < 4; i++) v.rod(rubber(), c[i], c[(i + 1) % 4], seal, 6)
}

// A window pillar on side s, from (x0, y0) up to (x1, y1), leaning in with the body. It leaves the cab hollow
// between pillars, so an interior can be seen through the glass.
export function pillar(v: Vehicle, m: T.Material, [x0, y0]: UV, [x1, y1]: UV, wide: number, s: number, half: number, taper?: Taper, deep = .07) {
  const g = new T.BoxGeometry(wide, y1 - y0, deep, 1, 4, 1).translate(0, (y0 + y1) / 2, 0), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    p.setXYZ(i, p.getX(i) + T.MathUtils.lerp(x0, x1, (y - y0) / (y1 - y0)), y, p.getZ(i) + s * (half * lean(y, taper) - deep / 2))
  }
  g.computeVertexNormals()
  v.add(g, m)
}

// Tread grooves round a tyre and the raised rings of its wall, for wheels seen from the pavement.
export function tread(v: Vehicle, x: number, z: number, out: number, radius: number, width: number) {
  const groove = finish('#050505', 1), wall = finish('#242321', .95)
  for (const d of [-.24, 0, .24]) v.add(new T.TorusGeometry(radius * .999, .005, 4, 40), groove, x, radius, z + d * width)
  for (let k = 0; k < 44; k++) {
    const a = k / 44 * Math.PI * 2
    v.add(new T.BoxGeometry(.012, .006, width * .24), groove, x + Math.cos(a) * (radius - .0028), radius + Math.sin(a) * (radius - .0028), z + out * width * .14 * (k % 2 ? 1 : -1), 0, 0, a + Math.PI / 2)
  }
  for (const r of [.74, .86]) v.add(new T.TorusGeometry(radius * r, .006, 4, 40), wall, x, radius, z + out * width * .5)
}

// Oil dripped from a standing vehicle: a soft, broken stain with a few stray spots, flat on the asphalt.
export function drips(v: Vehicle, x: number, z: number, across = .5) {
  const m = share('drips', () => new T.MeshStandardMaterial({ color: '#080706', roughness: .22, metalness: .2,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: canvasMap(128, 128, c => {
      const r = random(37)
      c.fillStyle = '#000'
      c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 60; i++) {
        const far = i < 34 ? r() * 18 : 18 + r() * 40, a = r() * 6.3, size = i < 34 ? 6 + r() * 13 : 1 + r() * 4
        const px = 64 + Math.cos(a) * far, py = 64 + Math.sin(a) * far, fade = c.createRadialGradient(px, py, 0, px, py, size)
        fade.addColorStop(0, 'rgba(255,255,255,.5)'); fade.addColorStop(.7, 'rgba(255,255,255,.3)'); fade.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = fade
        c.fillRect(px - size, py - size, size * 2, size * 2)
      }
    }) }))
  const g = new T.PlaneGeometry(across, across)
  g.userData.keepUV = true
  v.add(g, m, x, .004, z, -Math.PI / 2)
}

// A wheel standing on y = 0: a turned tyre with a rounded shoulder, a dished rim, hub and nuts. out is +1 or -1.
export function wheel(v: Vehicle, x: number, z: number, out: number, radius = .32, width = .2, hub = chrome() as T.Material) {
  const w = width / 2, lathe = (profile: UV[], m: T.Material, depth: number) =>
    v.add(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 28), m, x, radius, z + out * depth, out * Math.PI / 2)
  lathe([[radius * .62, -w * .9], [radius * .9, -w], [radius * .985, -w * .7], [radius, -w * .35], [radius * .975, -w * .28],
    [radius, -w * .2], [radius, w * .2], [radius * .975, w * .28], [radius, w * .35], [radius * .985, w * .7], [radius * .9, w], [radius * .62, w * .9]], rubber(), 0)
  lathe([[radius * .64, w * .72], [radius * .6, w * .92], [radius * .54, w * .7], [radius * .44, w * .45], [radius * .28, w * .5], [radius * .24, w * .9], [.001, w * .98]], hub, 0)
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, at = (d: number): [number, number, number] => [x + Math.cos(a) * radius * .36, radius + Math.sin(a) * radius * .36, z + out * d]
    v.rod(trim(), at(w * .45), at(w * .68), radius * .035, 6)
  }
}

// The liner behind a wheel opening, so nobody sees through the body.
export function archLip(v: Vehicle, m: T.Material, x: number, z: number, radius: number, cy = .32) {
  v.add(new T.TorusGeometry(radius, .022, 5, 24, Math.PI), m, x, cy, z)
}

// Hong Kong plates: white to the front, yellow to the rear. The numbers are invented.
export function plate(v: Vehicle, x: number, y: number, z: number, front: boolean, text: string) {
  const m = share('plate' + text + front, () => new T.MeshStandardMaterial({ roughness: .42, map: canvasMap(256, 64, c => {
    c.fillStyle = front ? '#e8e6dc' : '#d9ab2c'
    c.fillRect(0, 0, 256, 64)
    c.strokeStyle = '#17140f'; c.lineWidth = 3; c.strokeRect(3, 3, 250, 58)
    c.fillStyle = '#17140f'; c.textAlign = 'center'; c.font = 'bold 44px Arial'
    c.fillText(text, 128, 48, 230)
    c.fillStyle = '#3a2c1a30'
    for (let i = 0; i < 260; i++) c.fillRect((i * 71) % 256, 36 + (i * 37) % 28, 2 + i % 5, 2)
  }) }))
  const g = new T.PlaneGeometry(.42, .11)
  g.userData.keepUV = true
  v.add(g, m, x + (front ? .004 : -.004), y, z, 0, front ? Math.PI / 2 : -Math.PI / 2)
}

// Painted lettering on a flat panel facing out from one side.
export function lettering(v: Vehicle, key: string, x: number, y: number, z: number, w: number, h: number, yaw: number,
  draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const m = share('letters' + key, () => new T.MeshStandardMaterial({ roughness: .55, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(1024, Math.round(1024 * h / w), c => draw(c, c.canvas.width, c.canvas.height)) }))
  const g = new T.PlaneGeometry(w, h)
  g.userData.keepUV = true
  v.add(g, m, x, y, z, 0, yaw)
}

// Lamps, mirrors and bumpers that every road vehicle here carries.
export function lamp(v: Vehicle, color: string, x: number, y: number, z: number, radius: number, front: boolean) {
  const dir = front ? 1 : -1
  v.rod(chrome(), [x - dir * .02, y, z], [x + dir * .018, y, z], radius * 1.15, 18)
  v.rod(finish(color, .14, .2), [x + dir * .012, y, z], [x + dir * .028, y, z], radius, 18)
}
export function mirror(v: Vehicle, x: number, y: number, z: number, s: number, h = .22) {
  v.rod(trim(), [x, y - .08, z], [x + .07, y, z + s * .17], .012, 6)
  v.rod(trim(), [x, y + .1, z], [x + .07, y + .06, z + s * .17], .012, 6)
  v.box(trim(), x + .08, y + .02, z + s * .2, .07, h, .12, .03)
  v.box(glass(), x + .043, y + .02, z + s * .2, .006, h - .04, .095)
}
