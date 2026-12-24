import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { dots, grit, scrap } from './index'
import { grilleFinds } from './grille-finds'

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15
const smooth = T.MathUtils.smoothstep

// A wire grille stretched over a courtyard to catch what the flats above throw out (P32). Origin at the
// courtyard floor; the mesh hangs at `high` between beams that run wall to wall along X. It sags between
// them, carries clumped rubbish with gaps the light gets through, and drips rags and film underneath.
export function rubbishGrille(wide: number, long: number, high: number, seed: number, clear: (x: number, z: number) => number = () => 0) {
  const g = new T.Group(), r = random(seed), span = long / Math.max(1, Math.round(long / .9))
  const yAt = (x: number, z: number) => {
    const t = ((z + long / 2) / span) % 1
    return high - .11 * Math.sin(Math.PI * t) * (1 - (2 * x / wide) ** 2) + (noise(x * 3 + seed, z * 3) - .5) * .035
  }
  const iron = new T.MeshStandardMaterial({ color: '#6d665a', roughness: .42, metalness: .75, bumpMap: grit(seed, 4), bumpScale: 1 })
  const at = new T.Object3D(), along = new T.Vector3(1, 0, 0), way = new T.Vector3()
  const instanced = (geo: T.BufferGeometry, material: T.Material, count: number, place: (i: number, mesh: T.InstancedMesh) => void) => {
    const mesh = new T.InstancedMesh(geo, material, count)
    for (let i = 0; i < count; i++) { at.rotation.set(0, 0, 0); at.scale.set(1, 1, 1); place(i, mesh); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix) }
    g.add(mesh)
  }
  // Each wire is short straight pieces laid along the sag.
  const mesh = (cell: number, alongX: boolean) => {
    const across = Math.round((alongX ? long : wide) / cell), steps = Math.round((alongX ? wide : long) / cell)
    const step = (alongX ? wide : long) / steps
    instanced(new T.BoxGeometry(1, .008, .008), iron, (across + 1) * steps, i => {
      const line = -(alongX ? long : wide) / 2 + Math.floor(i / steps) * (alongX ? long : wide) / across
      const from = -(alongX ? wide : long) / 2 + (i % steps) * step, to = from + step
      const p = alongX ? [from, line] : [line, from], q = alongX ? [to, line] : [line, to]
      const py = yAt(p[0], p[1]), qy = yAt(q[0], q[1])
      way.set(q[0] - p[0], qy - py, q[1] - p[1])
      at.position.set((p[0] + q[0]) / 2, (py + qy) / 2, (p[1] + q[1]) / 2)
      at.scale.x = way.length() * 1.04
      at.quaternion.setFromUnitVectors(along, way.normalize())
    })
  }
  mesh(.062, true); mesh(.062, false)
  // Every few wires a heavier flat bar, rubbed bright on top.
  const bright = new T.MeshStandardMaterial({ color: '#a9aaa4', roughness: .28, metalness: .85 })
  for (let x = -wide / 2; x <= wide / 2; x += .248) for (let k = 0; k < 14; k++) {
    const z = -long / 2 + (k + .5) * long / 14
    box(g, [x, yAt(x, z) + .006, z], [.012, .006, long / 14 * 1.02], bright)
  }
  // Angle-iron beams, edge rails and the struts that carry them off the walls.
  for (let z = -long / 2; z <= long / 2 + .01; z += span) {
    box(g, [0, high - .035, z], [wide + .08, .055, .045], iron)
    for (const s of [-1, 1]) {
      rod(g, [s * wide / 2, high - .5, z], [s * (wide / 2 - .42), high - .06, z], .018, iron, 8)
      box(g, [s * (wide / 2 + .02), high - .3, z], [.03, .5, .06], iron)
    }
  }
  for (const x of [-wide / 2, wide / 2]) box(g, [x, high - .02, 0], [.045, .05, long], iron)

  // Rubbish: a few crumpled shapes repeated in many colours, heaped where it has caught.
  const tints = ['#a8a396', '#6f695e', '#c4c0b4', '#4a3d30', '#5e241f', '#353f4e', '#7e6c6e', '#4f573f', '#8a7026', '#26231f', '#6b5940', '#8f8a7c']
  const skin = new T.MeshStandardMaterial({ roughness: .68, side: T.DoubleSide, map: dots('#d8d4ca', ['rgba(80,60,30,.35)', 'rgba(20,16,10,.3)', 'rgba(255,255,255,.45)', 'rgba(130,40,30,.3)'], seed + 9, 520, 7) })
  const crumple = (flat: number, s: number) => {
    const geo = new T.PlaneGeometry(1, 1, 7, 7)
    geo.rotateX(-Math.PI / 2)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i)
      p.setXYZ(i, x * (.6 + .8 * noise(x * 3 + s, z * 3)), (noise(x * 4 + s, z * 4) - .5) * flat, z * (.6 + .8 * noise(x * 3, z * 3 + s)))
    }
    geo.computeVertexNormals()
    return geo
  }
  const spot = () => {
    let x = 0, z = 0
    for (let k = 0; k < 12; k++) { x = (r() - .5) * (wide - .12); z = (r() - .5) * (long - .12); if (fbm(x * 1.5 + seed, z * 1.5) > .5 && r() > clear(x, z)) break }
    return [x, z, smooth(fbm(x * 1.5 + seed, z * 1.5), .5, .74)] as const
  }
  const area = wide * long
  for (const [flat, each, size, rise] of [[.16, 34, .15, 1], [.5, 30, .11, 1.2], [.9, 16, .09, 1.5], [.06, 14, .24, .5]]) {
    instanced(crumple(flat, flat * 37), skin, Math.round(area * each), (i, m) => {
      const [x, z, heap] = spot(), s = size * (.5 + r())
      at.position.set(x, yAt(x, z) + .012 + r() * r() * .2 * heap * rise, z)
      at.scale.setScalar(s)
      at.rotation.set((r() - .5) * .9, r() * 6.3, (r() - .5) * .9)
      m.setColorAt(i, new T.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(.72))
    })
  }
  // Rags and torn film caught in the wires and hanging below.
  const strip = new T.PlaneGeometry(1, 1, 3, 9)
  const p = strip.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) - .5, x = p.getX(i)
    p.setXYZ(i, x * (1 + y * .7) + (noise(y * 7, x * 3) - .5) * .5, y, (noise(y * 5 + 3, x * 4) - .5) * .35)
  }
  strip.computeVertexNormals()
  instanced(strip, skin, Math.round(area * 7), (i, m) => {
    const [x, z] = spot(), long_ = .07 + r() * r() * .5
    at.position.set(x, yAt(x, z), z)
    at.scale.set(.025 + r() * .09, long_, .1)
    at.rotation.y = r() * 6.3
    m.setColorAt(i, new T.Color(tints[Math.floor(r() * tints.length)]).multiplyScalar(.7))
  })
  // The bigger things: boards, tins, bottles.
  const wood = new T.MeshStandardMaterial({ color: '#5a3a24', roughness: .75 })
  for (let i = 0; i < Math.round(area * 1.2); i++) {
    const [x, z] = spot()
    const plank = box(g, [x, yAt(x, z) + .07 + r() * .08, z], [.25 + r() * .45, .02, .05 + r() * .14], wood)
    plank.rotation.set((r() - .5) * .25, r() * 6.3, (r() - .5) * .25)
  }
  for (let i = 0; i < Math.round(area * 3); i++) {
    const [x, z] = spot(), thing = scrap(i % 2 ? 'bottle' : 'can', seed * 7 + i)
    thing.position.set(x, yAt(x, z) + .04 + r() * .06, z); thing.rotation.y = r() * 6.3
    g.add(thing)
  }
  g.add(grilleFinds(area, seed, yAt, spot))
  return g
}
