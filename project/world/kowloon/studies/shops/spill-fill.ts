import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, T, rod } from './kit'

// What fills the baskets and crocks of the provisions stock, the tarpaulin bale behind them and the broom.

// Dry goods by the hundred: each a small solid, settled over a dome. One mesh to a heap.
const kinds = {
  // Dried mushrooms: flat caps, cracked brown.
  mushroom: { colors: ['#4a3220', '#5e4128', '#3a2618', '#76563a'], size: .034, shape: () => new T.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, 1.9).scale(1, .62, 1) },
  // Red dates, wrinkled.
  date: { colors: ['#7e2418', '#96301c', '#621a12', '#8a3a20'], size: .018, shape: () => new T.IcosahedronGeometry(1, 1).scale(1.35, .9, .9) },
  peanut: { colors: ['#c8a872', '#b8955c', '#d6bc8a', '#a8844e'], size: .016, shape: () => new T.SphereGeometry(1, 7, 5).scale(1.6, .85, .85) },
  // Dried bean curd sticks.
  beancurd: { colors: ['#d8b35c', '#c99c44', '#e4c674', '#b8892f'], size: .016, shape: () => new T.CylinderGeometry(.55, .55, 7, 6).rotateZ(Math.PI / 2) },
}
export type Dry = keyof typeof kinds
const paints = new Map<string, T.MeshStandardMaterial>()
const paint = (color: string) => paints.get(color) ?? paints.set(color, new T.MeshStandardMaterial({ color, roughness: .72 })).get(color)!

export function dryHeap(g: T.Object3D, kind: Dry, x: number, y: number, z: number, radius: number, high: number, seed: number) {
  const r = random(seed), { colors, size, shape } = kinds[kind], made = shape(), sets = colors.map(() => [] as T.BufferGeometry[])
  const count = Math.min(170, Math.round((radius / size) ** 2 * (kind === 'beancurd' ? 1.1 : 4)))
  const turn = new T.Euler(), quat = new T.Quaternion(), place = new T.Matrix4()
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, far = Math.sqrt(r()) * radius * .96, dome = high * (1 - (far / radius) ** 2)
    turn.set((r() - .5) * .9, r() * 6.3, (r() - .5) * .9)
    const s = size * (.8 + r() * .4)
    place.compose(new T.Vector3(x + Math.cos(a) * far, y + dome * (.7 + r() * .3) + r() * size * .5, z + Math.sin(a) * far),
      quat.setFromEuler(turn), new T.Vector3(s, s, s))
    sets[i % colors.length].push(made.clone().applyMatrix4(place))
  }
  for (const [i, set] of sets.entries()) g.add(new T.Mesh(mergeGeometries(set), paint(colors[i])))
}

// A soft mound of something fine, such as coarse salt: smooth shoulders, a little uneven.
export function mound(g: T.Object3D, material: T.Material, x: number, y: number, z: number, radius: number, high: number, seed: number) {
  const r = random(seed), geo = mergeVertices(new T.SphereGeometry(radius, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2))
  const at = geo.attributes.position, phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i)
    const wave = 1 + .09 * Math.sin(px / radius * 7 + phase) * Math.sin(pz / radius * 5 + phase) + .04 * Math.sin((px + pz) / radius * 17)
    at.setXYZ(i, px * wave, py / radius * high * wave, pz * wave)
  }
  geo.computeVertexNormals()
  const made = new T.Mesh(geo, material)
  made.position.set(x, y, z)
  g.add(made)
  return made
}

// A bale under an old tarpaulin, standing on end: hanging folds, the cloth bitten in by two turns of rope and
// bunched over the top.
export function bale(g: T.Object3D, cloth: T.Material, x: number, y: number, z: number, high: number) {
  const rings = 40, around = 48
  const geo = new T.CylinderGeometry(1, 1, high, around, rings, false), at = geo.attributes.position
  const ties = [-.18, .24]
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), v = py / high, a = Math.atan2(pz, px), far = Math.hypot(px, pz)
    const bite = ties.reduce((most, t) => Math.max(most, Math.exp(-(((v - t) / .025) ** 2))), 0)
    const fold = .1 * Math.sin(a * 5 + v * 4) + .06 * Math.sin(a * 11 - v * 9) + .03 * Math.sin(a * 19 + v * 37)
    // Broad at the foot, drawn in toward the gathered head; squarish, as whatever is inside.
    const wide = (.215 - v * .07 - Math.max(0, v - .34) * .55) * (1 + .07 * Math.cos(a * 4))
    const k = wide * (1 + fold * (1 - bite) - .13 * bite)
    at.setXYZ(i, px * k, py + (far < .01 && v > 0 ? .035 : 0), pz * k * .86)
  }
  geo.computeVertexNormals()
  const body = new T.Mesh(geo, cloth)
  body.position.set(x, y + high / 2, z)
  g.add(body)
  const rope = paint('#8a6e44')
  for (const t of ties) {
    const wide = (.215 - t * .07) * .9
    const loop = new T.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => {
      const a = i / 16 * Math.PI * 2
      return new T.Vector3(Math.cos(a) * wide, Math.sin(a * 2) * .008, Math.sin(a) * wide * .86)
    }), true)
    for (const lift of [0, .016]) {
      const tie = new T.Mesh(new T.TubeGeometry(loop, 48, .007, 5, true), rope)
      tie.position.set(x, y + high * (.5 + t) + lift, z)
      g.add(tie)
    }
  }
  // The knot with its loose end, on the pavement side.
  const knot = new T.Mesh(new T.TorusKnotGeometry(.016, .007, 32, 6), rope)
  knot.position.set(x + .03, y + high * .74, z + .175)
  g.add(knot)
  const end = new T.Vector3(x + .09, y + high * .68, z + .245)
  rod(g, [x + .03, y + high * .74, z + .18], end.toArray(), .004, rope, 5)
  return end
}

// A bamboo-twig broom stood head up: the handle, two windings and a fan of stiff twigs.
export function broom(g: T.Object3D, foot: [number, number, number], head: [number, number, number], seed: number) {
  const r = random(seed), from = new T.Vector3(...foot), to = new T.Vector3(...head), along = to.clone().sub(from).normalize()
  rod(g, foot, head, .014, paint('#a8884e'), 7)
  const twig = paint('#7c6438'), dry = paint('#9a8050')
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, spread = r()
    const start = to.clone().addScaledVector(along, -.02 + r() * .03)
    const end = to.clone().addScaledVector(along, .2 + r() * .13)
    end.x += Math.cos(a) * spread * .11
    end.z += Math.sin(a) * spread * .045
    rod(g, start.toArray(), end.toArray(), .0022 + r() * .0016, i % 3 ? twig : dry, 4)
  }
  for (const back of [.005, .04]) {
    const wind = new T.Mesh(new T.TorusGeometry(.024, .006, 5, 16), paint('#4a3824'))
    wind.position.copy(to).addScaledVector(along, back)
    wind.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), along)
    g.add(wind)
  }
}
