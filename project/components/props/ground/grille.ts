import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { scrap } from './index'
import { oldTimber, rustIron, scrapSkin, type Scraps } from './grille-skins'
import { grilleFinds } from './grille-finds'
import { grilleCaught } from './grille-caught'
import { brokenEnds, claims, metred, restOn } from './grille-fit'

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15
const smooth = T.MathUtils.smoothstep

// The height of the sagging mesh over the floor, so that whatever is left on it can rest there.
export function grilleHeight(wide: number, long: number, high: number, seed: number) {
  const span = long / Math.max(1, Math.round(long / .9))
  return (x: number, z: number) => {
    const t = ((z + long / 2) / span) % 1
    // Flat where the beams and edge angles hold it, loose between them.
    const loose = Math.sin(Math.PI * t), held = Math.min(1, Math.max(0, wide / 2 - Math.abs(x)) * 8)
    return high - .11 * loose * Math.max(0, 1 - (2 * x / wide) ** 2) + (noise(x * 3 + seed, z * 3) - .5) * .035 * loose * held
  }
}

// A wire grille stretched over a courtyard to catch what the flats above throw out (P32). Origin at the
// courtyard floor; the mesh hangs at `high` between beams that run wall to wall along X. It sags between
// them, carries clumped rubbish with gaps the light gets through, and drips rags and film underneath.
export function rubbishGrille(wide: number, long: number, high: number, seed: number, clear: (x: number, z: number) => number = () => 0,
  taken: [number, number, number][] = []) {
  const g = new T.Group(), r = random(seed), span = long / Math.max(1, Math.round(long / .9))
  const yAt = grilleHeight(wide, long, high, seed)
  const iron = rustIron(seed)
  const at = new T.Object3D(), up = new T.Vector3(0, 1, 0), way = new T.Vector3()
  const instanced = (geo: T.BufferGeometry, material: T.Material, count: number, place: (i: number, mesh: T.InstancedMesh) => void) => {
    const mesh = new T.InstancedMesh(geo, material, count)
    for (let i = 0; i < count; i++) { at.rotation.set(0, 0, 0); at.scale.set(1, 1, 1); place(i, mesh); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix) }
    g.add(mesh)
  }
  // Years of loads have pushed the wires out of square. The frame holds the edges.
  const bent = (x: number, z: number) => {
    const free = Math.min(1, (wide / 2 - Math.abs(x)) * 8, (long / 2 - Math.abs(z)) * 8)
    return [x + (noise(x * 4.3 + seed, z * 4.3) - .5) * .034 * free, z + (noise(x * 4.3, z * 4.3 + seed) - .5) * .034 * free]
  }
  // Round wire in short straight pieces along the sag. One run lies on top of the other.
  const radius = .0034
  const wires = (lines: number, alongX: boolean, thick: number, lift: number, tone: number) => {
    const section = metred(new T.CylinderGeometry(thick, thick, 1, 6, 1, true), thick, .085)
    const run = alongX ? wide : long, spread = alongX ? long : wide
    const steps = Math.ceil(run / .085), step = run / steps
    instanced(section, iron, (lines + 1) * steps, (i, m) => {
      const line = -spread / 2 + Math.floor(i / steps) * spread / lines
      const from = -run / 2 + (i % steps) * step, to = from + step
      const p = alongX ? bent(from, line) : bent(line, from), q = alongX ? bent(to, line) : bent(line, to)
      const py = yAt(p[0], p[1]) + lift, qy = yAt(q[0], q[1]) + lift
      way.set(q[0] - p[0], qy - py, q[1] - p[1])
      at.position.set((p[0] + q[0]) / 2, (py + qy) / 2, (p[1] + q[1]) / 2)
      at.scale.y = way.length() * 1.03
      at.quaternion.setFromUnitVectors(up, way.normalize())
      m.setColorAt(i, new T.Color().setScalar(tone * (.7 + .6 * noise(at.position.x * 5 + lines, at.position.z * 5))))
    })
  }
  const cell = .086
  // Where a run of wire really passes, so that whatever is tied on hangs from metal and not from the air.
  const lineZ = Math.round(long / cell), lineX = Math.round(wide / cell)
  const tie = (x: number, z: number) => {
    const [px, pz] = bent(x, -long / 2 + Math.round((z + long / 2) / long * lineZ) * long / lineZ)
    return new T.Vector3(px, yAt(px, pz) - radius * 2, pz)
  }
  wires(Math.round(long / cell), true, radius, -radius, .9)
  wires(Math.round(wide / cell), false, radius, radius, 1)
  // A heavier rod under every few wires.
  wires(Math.round(wide / .34), false, .0065, -radius * 2 - .0065, .75)
  // Angle-iron beams between two edge angles, and the struts that carry them off the walls.
  const flat = (at: [number, number, number], size: [number, number, number]) => {
    const m = box(g, at, size, iron)
    metred(m.geometry, at[0] + at[2])
  }
  const bar = (from: [number, number, number], to: [number, number, number], thick: number, sides: number) => {
    const m = rod(g, from, to, thick, iron, sides)
    metred(m.geometry, thick, Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]))
  }
  // Just under the heavier rods, which rest on the beams.
  const top = high - .0202
  for (let z = -long / 2; z <= long / 2 + .01; z += span) {
    flat([0, top - .004, z], [wide - .047, .008, .045])
    flat([0, top - .032, z - .018], [wide - .049, .05, .008])
    for (const s of [-1, 1]) {
      bar([s * (wide / 2 + .016), high - .5, z], [s * (wide / 2 - .42), top - .05, z], .016, 8)
      // A plate on the wall, bolted top and bottom.
      flat([s * (wide / 2 + .02), high - .32, z], [.012, .48, .075])
      // The strut is flattened and bolted up through the beam.
      flat([s * (wide / 2 - .43), top - .063, z], [.07, .01, .05])
      bar([s * (wide / 2 - .43), top - .078, z], [s * (wide / 2 - .43), top - .066, z], .011, 6)
      for (const y of [high - .12, high - .53]) bar([s * (wide / 2 + .017), y, z], [s * (wide / 2 + .002), y, z], .014, 6)
    }
  }
  for (const x of [-wide / 2, wide / 2]) {
    flat([x, top - .004, 0], [.045, .008, long + .045])
    flat([x + Math.sign(x) * .018, top - .032, 0], [.008, .05, long + .043])
  }

  // Rubbish: torn paper, film and cloth, crumpled and repeated in many colours, heaped where it has caught.
  const tints: Record<Scraps, string[]> = {
    paper: ['#e8e2d2', '#c4b28a', '#8f7c5c', '#a9aca0', '#a8867c', '#6f695c'],
    film: ['#c9cec6', '#8496a0', '#9c584c', '#6f8268', '#3c3a36'],
    cloth: ['#8a8374', '#6e5944', '#844a3e', '#56637a', '#57524a', '#8a7a4e'],
  }
  const skins: Record<Scraps, T.Material> = { paper: scrapSkin('paper', seed + 9), film: scrapSkin('film', seed + 10), cloth: scrapSkin('cloth', seed + 11) }
  // Rests on its lowest point, so a placed piece does not hang down through the wires.
  const crumple = (flat: number, s: number) => {
    const geo = new T.PlaneGeometry(1, 1, 9, 9)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setXYZ(i, x * (.75 + .5 * noise(x * 3 + s, z * 3)), (noise(x * 4 + s, z * 4) * .7 + noise(x * 11, z * 11 + s) * .3) * flat, z * (.75 + .5 * noise(x * 3, z * 3 + s)))
    }
    geo.computeBoundingBox()
    geo.translate(0, -geo.boundingBox!.min.y, 0)
    geo.computeVertexNormals()
    return geo
  }
  const spot = () => {
    let x = 0, z = 0
    for (let k = 0; k < 12; k++) { x = (r() - .5) * (wide - .24); z = (r() - .5) * (long - .24); if (fbm(x * 1.5 + seed, z * 1.5) > .5 && r() > clear(x, z)) break }
    return [x, z, smooth(fbm(x * 1.5 + seed, z * 1.5), .5, .74)] as const
  }
  const pick = (kind: Scraps) => new T.Color(tints[kind][Math.floor(r() * tints[kind].length)]).multiplyScalar(.8)
  const area = wide * long
  // Under the fresh litter, what has rotted there for years: a dark felt of pulp and fluff matted on the wires.
  const lie = (x: number, z: number, lift: number, turn: number, tip: number, roll: number) => {
    restOn(at, yAt, x, z, turn, tip, roll)
    at.position.y += lift
  }
  instanced(crumple(.09, 3), scrapSkin('mulch', seed + 12), Math.round(area * 34), (i, m) => {
    const [x, z, heap] = spot(), s = .05 + r() * .09 * (.5 + heap)
    at.scale.setScalar(s)
    lie(x, z, radius * 2 + .001 + r() * .006, r() * 6.3, 0, 0)
    m.setColorAt(i, new T.Color().setScalar(.55 + r() * .4))
  })
  const heaps: [Scraps, number, number, number, number][] = [
    ['paper', .2, 11, .17, 1], ['paper', .55, 8, .12, 1.3], ['film', .4, 8, .14, 1.2], ['cloth', .3, 9, .16, .8], ['cloth', .7, 5, .11, 1.4]]
  for (const [kind, flat, each, size, rise] of heaps) {
    instanced(crumple(flat, flat * 37), skins[kind], Math.round(area * each), (i, m) => {
      const [x, z, heap] = spot(), s = size * (.5 + r() * .9)
      // Long narrow tears as often as squarish ones.
      at.scale.set(s * (.6 + r() * .9), s * (.6 + r() * .7), s * (.5 + r() * .7))
      lie(x, z, radius * 2 + .004 + r() * r() * .075 * heap * rise, r() * 6.3, (r() - .5) * .3, (r() - .5) * .3)
      m.setColorAt(i, pick(kind))
    })
  }
  // Rags and torn film caught in the wires and hanging below, pinched where they are held.
  for (const kind of ['cloth', 'film'] as const) {
    const strip = new T.PlaneGeometry(1, 1, 4, 10)
    const p = strip.attributes.position
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) - .5, x = p.getX(i)
      const hold = Math.min(1, .25 - y * 3)
      // The torn outline in the skin narrows the ends, so the strip is drawn wider than it shows.
      p.setXYZ(i, x * 1.3 * hold + (noise(y * 7, x * 3) - .5) * .35, y, Math.sin(x * 9 + y * 5) * .22 + (noise(y * 5 + 3, x * 4) - .5) * .3)
    }
    strip.computeVertexNormals()
    instanced(strip, skins[kind], Math.round(area * 2.5), (i, m) => {
      let [x, z] = spot()
      // Clear of the struts, which run across under each beam.
      const beam = Math.round((z + long / 2) / span) * span - long / 2
      if (Math.abs(z - beam) < .1) z = beam + (z < beam && beam > -long / 2 || beam >= long / 2 - .01 ? -.1 : .1)
      // Most are short scraps; a few trail well down.
      at.position.copy(tie(x, z))
      at.scale.set(.04 + r() * .08, .07 + r() ** 3 * .42, .07)
      at.rotation.y = r() * 6.3
      m.setColorAt(i, pick(kind))
    })
  }
  // The bigger things: boards, tins, bottles. `taken` (x, z, radius) is what the location has already laid.
  const claim = claims(wide, long, spot, r, taken)
  const wood = oldTimber(seed + 5)
  for (let i = 0; i < Math.round(area * .7); i++) {
    const long = .25 + r() * .45, across = .05 + r() * .09, place = claim(long, across)
    if (!place) continue
    const [x, z, turn] = place
    const plank = new T.Mesh(brokenEnds(long, .018, across, seed + i), wood)
    restOn(plank, yAt, x, z, turn, 0, 0, radius * 2 + .012 + r() * .02)
    g.add(plank)
  }
  for (let i = 0; i < Math.round(area * 2); i++) {
    const place = claim(i % 2 ? .24 : .12, .07)
    if (!place) continue
    const [x, z, turn] = place, thing = scrap(i % 2 ? 'bottle' : 'can', seed * 7 + i)
    restOn(thing, yAt, x, z, turn, 0, 0, radius * 2 + .006 + r() * .025)
    g.add(thing)
  }
  g.add(grilleCaught(wide, long, seed, tie, spot, span))
  g.add(grilleFinds(area, seed, yAt, spot, claim))
  return g
}
