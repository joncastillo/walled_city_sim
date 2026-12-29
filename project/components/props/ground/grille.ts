import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { fbm, noise, scrap } from './index'
import { oldTimber, rustIron, scrapSkin, type Scraps } from './grille-skins'
import { grilleFinds } from './grille-finds'
import { grilleCaught } from './grille-caught'
import { brokenEnds, claims, metred, restOn } from './grille-fit'
import { grilleWire } from './grille-wire'

const smooth = T.MathUtils.smoothstep

// The height of the sagging mesh over the floor, so that whatever is left on it can rest there.
export function grilleHeight(wide: number, long: number, high: number, seed: number) {
  const span = long / Math.max(1, Math.round(long / .9))
  return (x: number, z: number) => {
    const along = T.MathUtils.clamp(z + long / 2, 0, long) % span
    const t = T.MathUtils.clamp((along - .026) / (span - .052), 0, 1)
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
  const at = new T.Object3D()
  const instanced = (geo: T.BufferGeometry, material: T.Material, count: number, place: (i: number, mesh: T.InstancedMesh) => void) => {
    const mesh = new T.InstancedMesh(geo, material, count)
    for (let i = 0; i < count; i++) { at.rotation.set(0, 0, 0); at.scale.set(1, 1, 1); place(i, mesh); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix) }
    g.add(mesh)
  }
  const radius = .0034
  const { mesh, tie } = grilleWire(wide, long, seed, yAt, iron)
  g.add(mesh)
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
  const top = high - .0141
  for (let z = -long / 2; z <= long / 2 + .01; z += span) {
    flat([0, top - .004, z], [wide - .047, .008, .045])
    flat([0, top - .0333, z - .018], [wide - .049, .05, .008])
    for (const s of [-1, 1]) {
      const edge = wide / 2
      flat([s * (edge + .02), high - .32, z], [.012, .48, .075])
      for (const y of [high - .12, high - .55]) {
        bar([s * (edge + .0137), y, z], [s * (edge - .001), y, z], .014, 6)
      }
      // The shoe fits under the horizontal flange, beside the downturned lip.
      const shoe = top - .0083
      flat([s * (edge - .43), shoe - .005, z + .004], [.092, .01, .034])
      bar([s * (edge - .46), shoe - .022, z + .004], [s * (edge - .46), shoe - .0103, z + .004], .011, 6)
      // Cut the lower end flush to the wall plate and the upper end to the shoe.
      const brace = new T.BoxGeometry(.6, .03, .024)
      metred(brace, z + s)
      const p = brace.attributes.position
      for (let i = 0; i < p.count; i++) {
        const end = p.getX(i) * s < 0, side = Math.sign(p.getY(i))
        const x = end ? edge - .418 + side * .02 : edge + .0137
        const y = end ? shoe - .0103 : high - .49 + side * .021
        p.setXYZ(i, s * x, y, z + .004 + p.getZ(i))
      }
      brace.computeVertexNormals()
      g.add(new T.Mesh(brace, iron))
    }
  }
  for (const x of [-wide / 2, wide / 2]) {
    flat([x, top - .004, 0], [.045, .008, long + .045])
    flat([x + Math.sign(x) * .018, top - .0333, 0], [.008, .05, long + .043])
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
    let x = 0, z = 0, best = Infinity
    for (let k = 0; k < 32; k++) {
      const px = (r() - .5) * (wide - .24), pz = (r() - .5) * (long - .24)
      const avoid = clear(px, pz)
      if (avoid < best) { x = px; z = pz; best = avoid }
      if (fbm(px * 1.5 + seed, pz * 1.5) > .5 && r() > avoid) {
        x = px
        z = pz
        break
      }
    }
    return [x, z, smooth(fbm(x * 1.5 + seed, z * 1.5), .5, .74)] as const
  }
  const pick = (kind: Scraps) => new T.Color(tints[kind][Math.floor(r() * tints[kind].length)]).multiplyScalar(.8)
  // Scale the loose litter to the exposed area instead of packing it into the remaining gaps.
  let coverage = 0
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 10; j++) coverage += 1 - clear((i - 4.5) * wide / 10, (j - 4.5) * long / 10)
  }
  if (!coverage) return g
  const area = wide * long * coverage / 100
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
      // Pinch the top around an opaque patch inside the torn texture.
      const loose = smooth(-y, 0, .38)
      const fold = Math.sin(x * 9 + y * 5) * .22 + (noise(y * 5 + 3, x * 4) - .5) * .3
      p.setXYZ(i, x * (.05 + 1.25 * loose) + (noise(y * 7, x * 3) - .5) * .35 * loose, y, fold * loose)
      strip.attributes.uv.setXY(i, .5 + x * (.1 + .9 * loose), .61 * (1 + y))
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
