// What households built onto the upper floors of a tenement front: enclosed balconies, barred bays, windows with
// iron grilles, tin awnings, poles and a rusted steel riser. Every part works in the same frame: x to the right as
// seen from the street, y up from the floor's base, z out from the wall toward the viewer.
import * as T from 'three'
import { sheer } from '../../household/cloth/sheer'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { wallFinish } from '../../../materials/wall-finish'
import { plain } from '../../household/cloth/print'

type XYZ = [number, number, number]
const concrete = new Map<string, T.Material>()
// Limewashed or painted render, stained; one material per colour.
export function render(tint: string, seed = 7) {
  let made = concrete.get(tint)
  if (!made) concrete.set(tint, made = wallFinish('exterior', seed, tint, .8))
  return made
}
const tins = new Map<string, T.Material>()
const flats = new Map<string, T.Material>()
function sheet(color: string, rough = .8, metal = .15) {
  const key = color + rough + metal
  let made = flats.get(key)
  if (!made) flats.set(key, made = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, side: T.DoubleSide }))
  return made
}

let stain: T.Material | undefined
// Thin runs of rust and damp on a face at depth z, hanging from height top. They stand clear of the face, and fade
// out toward their feet and edges, so they read as stain and not as anything hung there. `soft` also fades in that
// share of each run at its head, for a run that starts in the open rather than under a sill or ledge.
export function weeps(g: T.Object3D, x0: number, x1: number, top: number, long: number, z: number, seed: number, count = 14, soft = 0) {
  const r = random(seed), tint = new T.Color()
  stain ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, transparent: true, depthWrite: false })
  for (let i = 0; i < count; i++) {
    const h = long * (.2 + r() * r() * .8), w = .01 + r() * r() * .045
    const geo = new T.PlaneGeometry(w, h, 2, 4), at = geo.attributes.position
    tint.set(['#6b4730', '#54402f', '#463f33', '#7a5030'][i % 4])
    const colors: number[] = []
    for (let k = 0; k < at.count; k++) {
      const down = .5 - at.getY(k) / h, edge = Math.abs(at.getX(k)) > w / 4
      colors.push(tint.r, tint.g, tint.b, edge ? 0 : .7 * (1 - down) ** .8 * (soft ? Math.min(1, down / soft) : 1))
      // A run wanders as it falls.
      at.setX(k, at.getX(k) + Math.sin(down * 5 + i) * w * .25 * down)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    const run = new T.Mesh(geo, stain)
    run.position.set(x0 + w + r() * (x1 - x0 - 2 * w), top - h / 2, z + .0025 + i % 3 * .0004)
    g.add(run)
  }
}

// Upright bars between two rails.
export function bars(g: T.Object3D, x0: number, x1: number, y0: number, y1: number, z: number, gap: number,
  iron: T.Material, { rails = [] as number[], radius = .009, flat = false } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / gap))
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n
    if (flat) box(g, [x, (y0 + y1) / 2, z], [radius * 3.4, y1 - y0, radius * .9], iron)
    else rod(g, [x, y0, z], [x, y1, z], radius, iron, 6)
  }
  for (const y of [y0 + .012, ...rails, y1 - .012]) box(g, [(x0 + x1) / 2, y, z + .004], [x1 - x0 + .035, .024, .022], iron)
}

export type Balcony = {
  x0: number, x1: number, depth: number, seed: number
  // The solid front below the rails: its colour and height above the floor.
  front: string, sill: number
  rail: string, top: number, style: 'bars' | 'slats' | 'glazed' | 'open', gap?: number
  // A sheet tied inside the rails to screen the household, and a tin lid over the whole bay.
  screen?: string, roof?: string
}

// A balcony built out on a cantilevered slab: solid parapet, rails or casements above, and angle arms below.
export function balcony(o: Balcony) {
  const g = new T.Group(), { x0, x1, depth, sill, top } = o, w = x1 - x0, mid = (x0 + x1) / 2, r = random(o.seed)
  const iron = aged(o.rail), dark = aged('#4a4238'), face = render(o.front)
  box(g, [mid, .06, depth / 2], [w, .12, depth], render('#6a6458', 11))
  box(g, [mid, .002, depth + .008], [w + .03, .06, .02], dark)
  for (let i = 0, n = Math.max(1, Math.round(w / .8)); i <= n; i++) {
    const x = x0 + .04 + i * (w - .08) / n
    box(g, [x, -.035, depth * .46], [.04, .05, depth * .9], dark)
    box(g, [x, -.05, .012], [.09, .1, .02], dark)
    for (const dz of [-.028, .028]) rod(g, [x + dz, -.05, .022], [x + dz, -.05, .032], .008, dark, 6)
  }
  // Parapet: front and both ends, with a rounded coping.
  box(g, [mid, (sill + .12) / 2, depth - .028], [w - .004, sill - .12, .056], face)
  for (const s of [x0 + .03, x1 - .03]) box(g, [s, (sill + .12) / 2, (depth - .058) / 2], [.056, sill - .124, depth - .06], face)
  box(g, [mid, sill + .016, depth - .022], [w + .024, .032, .09], render('#8b8678', 13))
  rod(g, [x0, sill + .016, depth + .024], [x1, sill + .016, depth + .024], .016, render('#8b8678', 13), 8)
  weeps(g, x0 + .02, x1 - .02, sill - .002, sill - .14, depth, o.seed + 3, 16)
  // Scupper pipes drain the floor, each with its own stain.
  for (const x of [x0 + w * .17, x1 - w * .12]) {
    rod(g, [x, .15, depth - .02], [x, .135, depth + .07], .018, dark, 8)
    weeps(g, x - .03, x + .03, .128, .13, depth + .001, o.seed + 5, 3)
  }
  const y0 = sill + .034, z = depth - .02
  if (o.style !== 'open') {
    for (const x of [x0 + .022, x1 - .022]) box(g, [x, (y0 + top) / 2, z], [.04, top - y0, .04], iron)
    if (o.style === 'glazed') {
      const n = Math.max(2, Math.round(w / .36))
      box(g, [mid, (y0 + top) / 2, z - .07], [w - .06, top - y0 - .04, .006], sheet('#27313a', .25, .5))
      for (let i = 0; i <= n; i++) box(g, [x0 + .03 + (w - .06) * i / n, (y0 + top) / 2, z - .03], [.028, top - y0, .03], iron)
      for (const y of [y0 + .02, y0 + (top - y0) * .7, top - .02]) box(g, [mid, y, z - .024], [w - .03, .03, .024], iron)
    } else bars(g, x0 + .05, x1 - .05, y0, top, z, o.gap ?? (o.style === 'slats' ? .11 : .13), iron,
      { rails: [y0 + (top - y0) * .5], flat: o.style === 'slats' })
    for (const x of [x0 + .022, x1 - .022]) {
      for (let k = 1; k < 4; k++) rod(g, [x, y0, z * k / 4], [x, top, z * k / 4], .008, iron, 6)
      for (const y of [y0 + .012, top - .012]) box(g, [x, y, z / 2], [.024, .022, z], iron)
    }
  }
  if (o.screen) {
    // Tied at intervals, so it bellies between the ties.
    const geo = new T.PlaneGeometry(w - .12, top - y0 - .12, 36, 10), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 11) * .012 + Math.sin(p.getY(i) * 7 + p.getX(i) * 3) * .009)
    geo.computeVertexNormals()
    const cloth = new T.Mesh(geo, sheet(o.screen, .95, 0))
    cloth.position.set(mid, (y0 + top) / 2 - .03, z - .09)
    g.add(cloth)
  }
  if (o.roof) {
    const lid = awning(x0 - .03, x1 + .03, top + .14, .02, top + .05, depth + .12, o.roof, o.seed + 9)
    g.add(lid)
  }
  // Dirt trodden to the parapet foot and a rag caught on the rail.
  if (o.style !== 'open' && r() < .9) g.add(hung(x0 + w * (.15 + r() * .6), y0 + (top - y0) * .5, depth + .028, .14, .24, '#8d8a7e', o.seed))
  return g
}

// A corrugated sheet from a high edge at the wall to a ragged low lip, on raking stays.
export function awning(x0: number, x1: number, y0: number, z0: number, y1: number, z1: number, color: string, seed: number, stays = false) {
  const g = new T.Group(), r = random(seed), w = x1 - x0, n = Math.max(4, Math.round(w / .08)) * 4
  const positions: number[] = [], index: number[] = [], uv: number[] = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + w * i / n, rib = Math.cos(i * Math.PI / 2) * .012, ragged = i % 3 ? 0 : r() * .025
    positions.push(x, y0 + rib, z0, x, y1 + rib, z1 - ragged, x, y1 + rib - .022, z1 - ragged + .004)
    uv.push(x / .9, 1, x / .9, .03, x / .9, 0)
    if (i) {
      const a = (i - 1) * 3
      index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  let tin = tins.get(color)
  if (!tin) {
    tins.set(color, tin = aged(color).clone())
    tin.side = T.DoubleSide
    tin.userData.grain = 0
  }
  g.add(new T.Mesh(geo, tin))
  const iron = aged('#4a3f34')
  if (stays) for (let i = 0; i < 3; i++) {
    const x = x0 + .08 + (w - .16) * i / 2, k = .82
    const lip: XYZ = [x, y0 + (y1 - y0) * k - .028, z0 + (z1 - z0) * k]
    rod(g, [x, y0 - .03, z0], lip, .012, iron, 6)
    rod(g, [x, y1 - .22, .01], lip, .01, iron, 6)
    box(g, [x, y1 - .22, .009], [.05, .08, .016], iron)
  }
  return g
}

// A cloth hung over a line or rail: folded down its length and uneven at the hem.
export function hung(x: number, y: number, z: number, w: number, h: number, color: string, seed: number) {
  const r = random(seed + 71), geo = new T.PlaneGeometry(w, h, 10, 8), p = geo.attributes.position, phase = r() * 6
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = .5 - p.getY(i) / h
    p.setXYZ(i, p.getX(i) * (1 - .12 * v), p.getY(i) + (v > .9 ? Math.sin(u * 9 + phase) * .02 : 0), Math.sin(u * 14 + phase) * .022 * (.3 + v))
  }
  geo.computeVertexNormals()
  const m = new T.Mesh(geo, plain(color))
  m.position.set(x, y - h / 2, z)
  return m
}

// A timber or steel casement set in the wall: reveal, glass, glazing bars, sill, and one light swung open.
export function casement(x0: number, x1: number, y0: number, y1: number, frame: string, seed: number, { open = false, lights = 3 } = {}) {
  const g = new T.Group(), r = random(seed), w = x1 - x0, mid = (x0 + x1) / 2, iron = aged(frame), stone = render('#8b8678', 13)
  box(g, [mid, (y0 + y1) / 2, .009], [w - .02, y1 - y0 - .02, .012], sheet('#1d262c', .2, .55))
  for (const x of [x0, x1]) box(g, [x, (y0 + y1) / 2, .033], [.05, y1 - y0 + .05, .06], iron)
  for (const y of [y0, y1]) box(g, [mid, y, .035], [w - .052, .048, .058], iron)
  for (let i = 1; i < lights; i++) box(g, [x0 + w * i / lights, (y0 + y1) / 2, .03], [.028, y1 - y0 - .05, .03], iron)
  for (const k of [.34, .67]) box(g, [mid, y0 + (y1 - y0) * k, .024], [w - .056, .014, .018], iron)
  for (let i = 0; i < lights; i++) if (r() < .35) box(g, [x0 + w * (i + .5) / lights, y0 + (y1 - y0) * (.17 + .33 * Math.floor(r() * 3)), .019],
    [w / lights - .05, (y1 - y0) * .28, .006], sheet(['#c9c3ad', '#8a7458', '#d8d4c4'][i % 3], 1, 0))
  // Some households hang a net across the lower part, behind the bars (inferred).
  if (!open && seed % 3 === 0) g.add(lacedPanes(x0 + .034, x1 - .034, y0 + .03, y0 + (y1 - y0) * .64))
  box(g, [mid, y0 - .05, .05], [w + .14, .05, .096], stone)
  box(g, [mid, y1 + .07, .03], [w + .18, .075, .056], stone)
  weeps(g, x0, x1, y0 - .078, .4, .001, seed, 7)
  if (open) {
    const leaf = new T.Group(), lw = w / lights - .02, h = y1 - y0 - .06
    leaf.position.set(x1 - .03, (y0 + y1) / 2, .075)
    leaf.rotation.y = 1.1
    for (const x of [0, -lw]) box(leaf, [x, 0, 0], [.028, h, .024], iron)
    for (const y of [-h / 2, -h / 6, h / 6, h / 2]) box(leaf, [-lw / 2, y, 0], [lw - .03, .024, .022], iron)
    box(leaf, [-lw / 2, 0, 0], [lw - .03, h - .03, .004], sheet('#54646c', .15, .6))
    g.add(leaf)
  }
  return g
}

// A net hung flat against the inside of the glass, 2 mm and more clear of it. Its gathers show as bands of shade
// in the vertex colours, as there is no room between glass and bars for real folds.
function lacedPanes(x0: number, x1: number, y0: number, y1: number) {
  const wide = x1 - x0, cols = Math.max(6, Math.round(wide * 40)), hem = Math.min(.05, (y1 - y0) * .2), g = new T.Group()
  for (const [kind, low, top, deep] of [['lace', y0 + hem, y1, y1 - y0 - hem], ['hem', y0, y0 + hem, .05]] as const) {
    const geometry = new T.PlaneGeometry(wide, top - low, cols, 1), uv = geometry.getAttribute('uv')
    const shade = new Float32Array(uv.count * 3)
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i)
      shade.fill(.82 + .18 * Math.sin(u * wide * 75 + Math.sin(u * 9)), i * 3, i * 3 + 3)
      uv.setXY(i, u * wide * 1.5, uv.getY(i) * deep)
    }
    geometry.setAttribute('color', new T.BufferAttribute(shade, 3))
    const net = new T.Mesh(geometry, sheer(kind, '#cbc6b2', { shaded: true }))
    net.position.set((x0 + x1) / 2, (low + top) / 2, .0172)
    net.userData.excludeFromBake = true
    g.add(net)
  }
  return g
}

// A welded grille standing off a window: bars, two bands of scrollwork and its ties back to the wall.
export function grille(x0: number, x1: number, y0: number, y1: number, z: number, color: string, scrolls = true) {
  const g = new T.Group(), iron = aged(color), w = x1 - x0
  bars(g, x0, x1, y0, y1, z, .115, iron, { rails: scrolls ? [y0 + (y1 - y0) * .26, y1 - (y1 - y0) * .26] : [(y0 + y1) / 2] })
  for (const x of [x0, x1]) for (const y of [y0 + .012, y1 - .012]) box(g, [x, y, z / 2], [.022, .022, z], iron)
  if (scrolls) {
    const n = Math.max(2, Math.round(w / .23)), r = Math.min(.055, w / n / 4.4)
    const curl = new T.TorusGeometry(r, .006, 5, 16, Math.PI * 1.6)
    for (const [y, flip] of [[y0 + (y1 - y0) * .13, 1], [y1 - (y1 - y0) * .13, -1]]) for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const one = new T.Mesh(curl, iron)
      one.position.set(x0 + w * (i + .5) / n + s * r * 1.02, y, z + .012)
      one.rotation.z = (s > 0 ? Math.PI * .7 : -Math.PI * .3) * flip
      g.add(one)
    }
    // A ring and a diamond in the middle light.
    const mid = (x0 + x1) / 2, cy = (y0 + y1) / 2, ring = new T.Mesh(new T.TorusGeometry(Math.min(.17, w * .2), .008, 5, 28), iron)
    ring.position.set(mid, cy, z + .016)
    g.add(ring)
    const d = Math.min(.24, w * .28)
    wire(g, [[mid - d, cy, z + .03], [mid, cy + d, z + .03]], .006, iron)
    wire(g, [[mid, cy + d, z + .03], [mid + d, cy, z + .03]], .006, iron)
    wire(g, [[mid + d, cy, z + .03], [mid, cy - d, z + .03]], .006, iron)
    wire(g, [[mid, cy - d, z + .03], [mid - d, cy, z + .03]], .006, iron)
  }
  return g
}

// Diamond wire netting stretched in an angle-iron frame.
export function netting(x0: number, x1: number, y0: number, y1: number, z: number, color = '#7c7b70') {
  const g = new T.Group(), steel = sheet(color, .5, .6), gap = .085, span = (x1 - x0) + (y1 - y0)
  for (const way of [1, -1]) for (let d = gap / 2; d < span; d += gap) {
    // The wire x + y = d (mirrored for the other way), cut to the frame.
    const from = Math.max(0, d - (y1 - y0)), to = Math.min(x1 - x0, d)
    if (to - from < .02) continue
    const at = (u: number): XYZ => [way > 0 ? x0 + u : x1 - u, y0 + d - u, z + way * .0035]
    rod(g, at(from), at(to), .0028, steel, 4)
  }
  const iron = aged('#5e584c')
  for (const x of [x0, x1]) box(g, [x, (y0 + y1) / 2, z], [.03, y1 - y0 + .03, .022], iron)
  for (const y of [y0, y1]) box(g, [(x0 + x1) / 2, y, z + .002], [x1 - x0 - .032, .03, .022], iron)
  for (const x of [x0, x1]) for (const y of [y0 + .05, y1 - .05]) rod(g, [x, y, 0], [x, y, z - .01], .009, iron, 6)
  return g
}

// A slatted blind rolled part way down on two cords.
export function blind(x0: number, x1: number, y0: number, y1: number, z: number, color: string) {
  const g = new T.Group(), w = x1 - x0, slat = sheet(color, .8, .1)
  for (let y = y0 + .02, i = 0; y < y1 - .08; y += .048, i++) {
    const m = box(g, [(x0 + x1) / 2 + Math.sin(i * 2.1) * .006, y, z], [w, .038, .008], slat)
    m.rotation.x = .28
  }
  rod(g, [x0 - .02, y1 - .03, z], [x1 + .02, y1 - .03, z], .032, slat, 10)
  for (const x of [x0 + w * .2, x1 - w * .2]) rod(g, [x, y0, z + .02], [x, y1, z + .038], .004, '#4a4438', 5)
  for (const x of [x0 + .04, x1 - .04]) rod(g, [x, y1 - .03, 0], [x, y1 - .03, z - .02], .01, aged('#4a3f34'), 6)
  return g
}

// A long pole pushed across the front, wired at each tie to a short arm. The arms are fixed at depth back: the wall,
// or the face of whatever stands between.
export function pole(from: XYZ, to: XYZ, radius: number, color: string, { ties = 2, back = 0 } = {}) {
  const g = new T.Group(), skin = sheet(color, .6, .35), iron = aged('#4a3f34')
  const a = new T.Vector3(...from), b = new T.Vector3(...to), dir = b.clone().sub(a).normalize()
  rod(g, from, to, radius, skin, 10)
  for (const end of [a, b]) {
    const cap = new T.Mesh(new T.SphereGeometry(radius * 1.04, 10, 6), skin)
    cap.position.copy(end)
    g.add(cap)
  }
  for (let i = 0; i < ties; i++) {
    const p = a.clone().lerp(b, i / (ties - 1))
    const at = (s: number) => p.clone().addScaledVector(dir, s).toArray() as XYZ
    rod(g, at(-.03), at(.03), radius * 1.35, sheet('#6e5a3e', 1, 0), 8)
    wire(g, [[p.x, p.y - radius * 1.2, p.z], [p.x + .01, p.y - .09, p.z - .06], [p.x, p.y - .2, p.z - .2]], .004, iron)
    rod(g, [p.x, p.y - .2, back + .006], [p.x, p.y - .2, p.z - .18], .011, iron, 6)
    box(g, [p.x, p.y - .2, back + .009], [.04, .09, .016], iron)
  }
  return g
}

// A flat box riser of rusted steel plate, made in lengths bolted together through angle frames.
export function riser(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, seed: number) {
  const g = new T.Group(), r = random(seed), w = x1 - x0, mid = (x0 + x1) / 2, d = z1 - z0
  const plate = [aged('#7a4a30'), aged('#62402e'), aged('#84563a')], frame = aged('#4e3424')
  for (let y = y0, i = 0; y < y1 - .1; y += 1.16, i++) {
    const top = Math.min(y1, y + 1.16), h = top - y
    box(g, [mid, y + h / 2, z0 + d / 2], [w, h - .004, d], plate[(i + Math.floor(r() * 2)) % 3])
    for (const ry of [y + .025, top - .03]) {
      box(g, [mid, ry, z0 + d / 2 + .009], [w + .034, .042, d + .002], frame)
      for (let k = 0; k < 4; k++) rod(g, [x0 + .045 + k * (w - .09) / 3, ry, z1 + .018], [x0 + .045 + k * (w - .09) / 3, ry, z1 + .03], .011, frame, 6)
    }
    for (const x of [x0 + .014, x1 - .014]) box(g, [x, y + h / 2, z1 + .008], [.03, h - .096, .012], frame)
    weeps(g, x0 + .03, x1 - .03, top - .06, h * .8, z1, seed + i * 7, 8)
    // Wall straps hold each length.
    for (const s of [x0 - .045, x1 + .045]) {
      box(g, [s, y + h * .55, .011], [.09, .05, .018], frame)
      rod(g, [s, y + h * .55, .018], [s + (s < mid ? .045 : -.045), y + h * .55, z0 + .02], .012, frame, 6)
    }
  }
  box(g, [mid, y1 + .016, z0 + d / 2 + .01], [w + .08, .032, d + .07], frame)
  return g
}
