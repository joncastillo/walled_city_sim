import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { scan } from '../../../../materials/scans'
import { basket, lampSmears, puddle, scrap, wad } from '../../../../components/props/ground'
import { bag } from '../../../../components/props/rubbish'
import { tag } from '../../../../engine/tag'
import { tier } from '../../../../engine/quality'
import { gate } from '../../tung-tau-tsuen/approach/plan'
import { roofScenery } from './roof-place'
import { bayWidth, gateHalfWidth, road } from '../../tung-tau-tsuen/shops/plan'

// Loose things studied from two rooftop photographs (a sunlounger and a water tank top with drying beans; a
// patched roof) on the tallest road front, and the rubbish heaped at the road kerb in the Girard Road view.
// The road front roofs are seen, not walked. Copies no pixels.

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .5 + noise(x * 2.1 + 7, z * 2.1 + 3) * .27 + noise(x * 4.7 + 1, z * 4.7 + 9) * .15 + noise(x * 13, z * 13) * .08

// A scanned surface at its true size: uv is in metres divided by the width the scan covers.
function scanned(name: 'concrete_floor_worn_001' | 'rusty_metal_02', color: string, roughness = 1) {
  return new T.MeshStandardMaterial({ ...scan(name), color, roughness })
}
function metres(geo: T.BufferGeometry, span: number) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i))
    uv.setXY(i, (ay >= ax && ay > .5 ? p.getX(i) : ax > .5 ? p.getZ(i) : p.getX(i)) / span, (ay > .5 && ay >= ax ? p.getZ(i) : p.getY(i)) / span)
  }
  return geo
}

// The roof skin: pale screed brushed unevenly over black tar and water stain, with ragged, streaked edges.
function skin(wide: number, long: number) {
  const all = new T.Group()
  const pale = new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2)
  metres(pale, 3)
  all.add(new T.Mesh(pale, scanned('concrete_floor_worn_001', '#cfccc4', .92)))
  const size = tier === 'low' ? 256 : 512
  const layer = (seed: number, cover: (x: number, z: number) => number) => canvasMap(size, size, c => {
    const img = c.createImageData(size, size)
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const x = i / size * wide + seed, z = j / size * long + seed
      // Warped and stretched, so the patches sweep like broom strokes.
      const u = x * .82 + z * .57 + fbm(x * .5, z * .5) * 1.8, v = z * .82 - x * .57 + Math.sin(x * 1.5 + seed) * .5 + fbm(x * .7 + 9, z * .7 + 4) * 1.3
      // Fine streaks drawn along the sweep, and speckle, break every edge.
      const v8 = 255 * T.MathUtils.clamp(cover(u, v) + (noise(u * 3, v * 26) - .5) * .4 + (noise(x * 55, z * 55) - .5) * .55, 0, 1)
      img.data.set([v8, v8, v8, 255], (j * size + i) * 4)
    }
    c.putImageData(img, 0, 0)
  })
  const veil = (alpha: T.CanvasTexture, color: string, y: number, roughness: number, opacity = 1) => {
    alpha.colorSpace = T.NoColorSpace
    alpha.channel = 1
    const geo = pale.clone()
    const uv = geo.attributes.position
    geo.setAttribute('uv1', new T.Float32BufferAttribute(Array.from({ length: uv.count }, (_, i) => [uv.getX(i) / wide + .5, .5 - uv.getZ(i) / long]).flat(), 2))
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ ...scan('concrete_floor_worn_001'), color, roughness, alphaMap: alpha, transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -1 }))
    m.position.y = y
    all.add(m)
  }
  const s = T.MathUtils.smoothstep
  veil(layer(3, (u, v) => s(fbm(u * .42, v * 1.5), .515, .54)), '#6e6c74', .001, .78, .95)
  veil(layer(17, (u, v) => s(fbm(u * .55, v * 2), .55, .59)), '#48464e', .002, .66, .85)
  veil(layer(29, (u, v) => s(fbm(u * 3, v * 5), .63, .68)), '#38363c', .003, .6, .6)
  return all
}

// A folding aluminium sunlounger: striped canvas slung between two side tubes, head raised, a red bib hung
// over the top rail. Length runs along +X from head to foot.
function lounger() {
  const all = new T.Group()
  const alloy = new T.MeshStandardMaterial({ color: '#dfe4e6', roughness: .14, metalness: .9, envMap: lampSmears(), envMapIntensity: 1.6 })
  const wood = new T.MeshStandardMaterial({ color: '#3a2016', roughness: .45 })
  const half = .29
  // Side profile of the canvas: head, seat hollow, knee, foot.
  const profile: [number, number][] = [[-.86, .72], [-.62, .52], [-.34, .3], [-.02, .31], [.3, .41], [.62, .42], [.86, .46]]
  const stripes = canvasMap(256, 256, c => {
    const r = random(88)
    c.fillStyle = '#9e2a1e'; c.fillRect(0, 0, 256, 256)
    for (const [at, wide, tone] of [[14, 14, '#e3dcc6'], [34, 4, '#35506a'], [104, 6, '#d9a23a'], [146, 6, '#d9a23a'], [218, 4, '#35506a'], [228, 14, '#e3dcc6']] as const) { c.fillStyle = tone; c.fillRect(0, at, 256, wide) }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(40,20,14,.16)' : 'rgba(255,240,220,.1)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 9, 1) }
  })
  const curve = new T.CatmullRomCurve3(profile.map(([x, y]) => new T.Vector3(x, y, 0)))
  const cloth = new T.PlaneGeometry(1, 1, 60, 10), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const along = p.getX(i) + .5, across = p.getY(i), at = curve.getPoint(along)
    p.setXYZ(i, at.x, at.y - .045 * (1 - (across * 2) ** 2) + Math.sin(along * 31 + across * 7) * .004, across * (half * 2 - .05))
  }
  cloth.computeVertexNormals()
  all.add(new T.Mesh(cloth, new T.MeshStandardMaterial({ map: stripes, color: '#b9aaa4', roughness: .9, side: T.DoubleSide })))
  for (const z of [-half, half]) {
    for (let i = 1; i < profile.length; i++) rod(all, [...profile[i - 1], z], [...profile[i], z], .013, alloy, 10)
    // The wide U legs under the seat and the smaller pair under the foot, and the crossing braces.
    rod(all, [-.5, .42, z], [-.34, .016, z * 1.06], .016, alloy, 10)
    rod(all, [-.34, .016, z * 1.06], [.12, .016, z * 1.06], .016, alloy, 10)
    rod(all, [.12, .016, z * 1.06], [-.04, .31, z], .016, alloy, 10)
    rod(all, [.62, .42, z], [.74, .016, z * 1.04], .014, alloy, 8)
    rod(all, [.74, .016, z * 1.04], [.44, .016, z * 1.04], .014, alloy, 8)
    rod(all, [.44, .016, z * 1.04], [.36, .41, z], .014, alloy, 8)
    rod(all, [-.5, .42, z], [.12, .14, z * 1.03], .009, alloy, 8)
    // Dark wooden arm, slanting up toward the head.
    rod(all, [-.56, .62, z * 1.1], [-.04, .43, z * 1.1], .026, wood, 8)
    rod(all, [-.04, .43, z * 1.1], [-.04, .31, z], .012, alloy, 8)
    rod(all, [-.56, .62, z * 1.1], [-.62, .52, z], .012, alloy, 8)
  }
  rod(all, [-.86, .72, -half - .05], [-.86, .72, half + .05], .018, alloy, 10)
  for (const x of [-.34, .74]) rod(all, [x, .016, -half * 1.05], [x, .016, half * 1.05], .014, alloy, 8)
  // The red cloth hung over the head rail.
  const bib = new T.PlaneGeometry(.3, .42, 8, 10), q = bib.attributes.position
  for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 34) * .012 * (.3 - q.getY(i)))
  bib.computeVertexNormals()
  const flag = new T.Mesh(bib, new T.MeshStandardMaterial({ color: '#b1241b', roughness: .85, side: T.DoubleSide }))
  flag.position.set(-.89, .51, half - .14)
  flag.rotation.y = -Math.PI / 2
  all.add(flag)
  return all
}

function slipper(tone: string) {
  const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: tone, roughness: .55 })
  const sole = new T.Mesh(new T.CapsuleGeometry(.05, .15, 4, 14).rotateX(Math.PI / 2).scale(1, .26, 1), skin)
  sole.position.y = .014
  g.add(sole)
  for (const z of [-.035, .025]) {
    const strap = new T.Mesh(new T.TorusGeometry(.046, .012, 6, 16, Math.PI), skin)
    strap.position.set(0, .017, z)
    g.add(strap)
  }
  return g
}

// A concrete tank top with a rusty lid plate, beans spread to dry, scraps of litter, a blue cord and pipes.
function tankTop() {
  const all = new T.Group(), r = random(515)
  const wide = 1.9, deep = 1.05, high = .55, front0 = deep / 2
  const block = metres(new T.BoxGeometry(wide, high, deep, 1, 1, 1), 2)
  const body = new T.Mesh(block, scanned('concrete_floor_worn_001', '#6e6a62', .85))
  body.position.y = high / 2
  const top = new T.Mesh(metres(new T.BoxGeometry(wide + .05, .05, deep + .05), 1.5), scanned('concrete_floor_worn_001', '#5b5853', .8))
  top.position.y = high + .02
  all.add(body, top)
  // Damp runs and black mould down the faces.
  const runs = canvasMap(512, 192, c => {
    const s = random(517)
    c.fillStyle = '#000'; c.fillRect(0, 0, 512, 192)
    for (let i = 0; i < 160; i++) {
      const x = s() * 512, long = 20 + s() * s() * 170, fall = c.createLinearGradient(0, 0, 0, long)
      fall.addColorStop(0, 'rgba(255,255,255,' + (.2 + s() * .5) + ')'); fall.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = fall; c.fillRect(x, 0, 2 + s() * s() * 22, long)
    }
  })
  runs.colorSpace = T.NoColorSpace
  const stain = new T.MeshStandardMaterial({ color: '#8d8a80', roughness: .8, alphaMap: runs, transparent: true, depthWrite: false, opacity: .2 })
  for (const side of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(wide, high), stain)
    face.position.set(0, high / 2, side * (deep / 2 + .003))
    face.rotation.y = side < 0 ? Math.PI : 0
    all.add(face)
  }
  const y = high + .046
  const line = new T.MeshStandardMaterial({ color: '#8a867c', roughness: .5 })
  wire(all, [[-wide / 2 - .1, y + .25, .2], [-.2, y + .02, .1], [.35, y + .03, front0 - .05], [.9, y + .2, .3]], .004, line)
  wire(all, [[-.4, y + .03, -deep / 2], [0, y + .015, 0], [.2, y - .2, deep / 2 + .02], [.45, .05, deep / 2 + .1]], .004, line)
  const plate = new T.Mesh(metres(new T.BoxGeometry(.52, .016, .4), 1), scanned('rusty_metal_02', '#c79a86', .8))
  plate.position.set(.48, y + .006, -.2)
  plate.rotation.y = .1
  all.add(plate)
  // Beans heaped thick in the middle and thinning to strays.
  const bean = new T.InstancedMesh(new T.IcosahedronGeometry(.011, 0).scale(1.2, .8, 1), new T.MeshStandardMaterial({ roughness: .55 }), 520)
  const at = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < 520; i++) {
    const a = r() * 6.3, far = i < 490 ? Math.sqrt(r()) : 1 + r() * .7
    at.position.set(.38 + Math.cos(a) * far * .2, y + .008 + Math.max(0, 1 - far) * r() * .026, .24 + Math.sin(a) * far * .13)
    at.rotation.set(r() * 3, r() * 3, r() * 3)
    at.updateMatrix()
    bean.setMatrixAt(i, at.matrix)
    bean.setColorAt(i, tint.set(['#c79b42', '#d8b35a', '#a87c30', '#e2c374'][i % 4]))
  }
  all.add(bean)
  const white = new T.MeshStandardMaterial({ color: '#cdccc4', roughness: .7, side: T.DoubleSide })
  for (let i = 0; i < 34; i++) {
    const bit = new T.Mesh(new T.CircleGeometry(.006 + r() * r() * .03, 5).rotateX(-Math.PI / 2), white)
    bit.position.set(-wide / 2 + r() * wide * .75, y + .001 + r() * .002, -deep / 2 + .05 + r() * (deep - .1))
    bit.rotation.y = r() * 6
    bit.scale.z = .4 + r() * .6
    all.add(bit)
  }
  for (const [kind, x, z, seed] of [['paper', -.5, .22, 3], ['wrapper', -.1, .34, 7], ['stick', -.05, -.3, 2], ['crumbs', .1, .05, 4], ['crumbs', -.55, -.2, 9]] as const) {
    const s = scrap(kind, 5100 + seed)
    s.position.set(x, y, z)
    s.rotation.y = seed
    all.add(s)
  }
  const blue = new T.MeshStandardMaterial({ color: '#2464a8', roughness: .4 })
  wire(all, [[-.3, y + .006, .0], [-.22, y + .006, -.06], [-.17, y + .006, .02], [-.25, y + .006, .05], [-.31, y + .006, -.02], [-.2, y + .006, -.02]], .006, blue)
  const pipe = new T.MeshStandardMaterial({ color: '#4b4d52', roughness: .4, metalness: .6 })
  const front = deep / 2 + .05
  wire(all, [[-wide / 2, y + .02, -.12], [-.25, y + .02, .05], [.0, y + .02, .33], [.3, y + .02, front], [wide / 2 + .06, y + .02, front]], .017, pipe)
  rod(all, [-.06, y + .016, .36], [.34, y + .016, .34], .008, new T.MeshStandardMaterial({ color: '#b8bab4', roughness: .3, metalness: .7 }))
  for (const x of [.0, .07]) rod(all, [x, 0, front], [x, y + .02, front - .02], .016, pipe)
  rod(all, [-.6, y + .012, -.42], [.15, y + .012, -.34], .012, new T.MeshStandardMaterial({ color: '#4a3020', roughness: .7 }))
  return all
}

// White film bags knotted and slumped on the road against the kerb, with sodden paper and card trailing along the
// gutter. +Z is toward the kerb, the heap is at the origin.
function kerbHeap() {
  const all = new T.Group(), r = random(611)
  for (let i = 0; i < 15; i++) {
    const made = bag(all, (['bag-0', 'bag-1', 'bag-2'] as const)[i % 3], ['#ffffff', '#ffffff', '#e8e2cc', '#ffffff', '#b0a890', '#ffffff'][i % 6])
    made.material = (made.material as T.MeshStandardMaterial).clone()
    ;(made.material as T.MeshStandardMaterial).emissive.set(i % 6 === 4 ? '#000000' : '#2a2a28')
    const near = i < 9, size = (near ? .85 : .4) + r() * .4
    made.scale.set(size * (.8 + r() * .5), size * (.55 + r() * .6), size * (.8 + r() * .4))
    const x = near ? (r() - .5) * .75 : (r() - .5) * 2.1
    made.position.set(x, near ? (i % 4 === 0 ? .1 : 0) : 0, .02 + (r() - .5) * .28)
    made.rotation.set((r() - .5) * .8, r() * 6.3, (r() - .5) * .8)
  }
  for (let i = 0; i < 46; i++) {
    const paper = wad(.018 + r() * r() * .06, ['#d8d6cc', '#c7bfa6', '#8b7a5c', '#d8d6cc', '#777468'][i % 5], 6100 + i, i % 9 === 0)
    paper.position.set((r() - .5) * (i < 20 ? 1 : 2.8), .006, .1 - r() * r() * .5)
    paper.rotation.y = r() * 6
    all.add(paper)
  }
  for (let i = 0; i < 130; i++) {
    const s = scrap((['paper', 'paper', 'crumbs', 'wrapper', 'card', 'crumbs', 'stick', 'film'] as const)[i % 8], 6200 + i)
    const x = (r() - .5) * (i < 50 ? 1.6 : 4.4)
    s.position.set(x, .004, .12 - r() ** 2 * .65)
    s.rotation.y = r() * 6
    all.add(s)
  }
  // A split cane basket tipped among the bags, as in the middle of the photographed heap.
  const cane = basket(.11, .18)
  cane.position.set(.14, .1, -.22)
  cane.rotation.set(-1.45, .2, .9)
  all.add(cane)
  const wet = puddle(2.6, .42, 613, .6)
  wet.position.set(.2, .002, .08)
  wet.rotation.y = Math.PI / 2
  all.add(wet)
  return all
}

// The roof of the eastern front's second bay, thirteen storeys up (see the road frontage for these numbers).
export const studyRoof = { x: gate.x + gateHalfWidth + 1.5 * bayWidth, y: 3.37 + 13 * 2.72 - .008, z: gate.z, front: .5, back: 5.3 }

export function roofClutter(put: (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void) {
  const { x, y, z, front, back } = studyRoof, id = 'road-roof-shed'
  const deck = skin(bayWidth - .06, back - front)
  deck.userData.live = true
  put(deck, id, x, y, z + (front + back) / 2)
  put(lounger(), id, x + .1, y, z + 2.65, Math.PI + .3)
  for (const [i, [dx, dz, yaw]] of [[-1.05, 2.55, 1.9], [-1.2, 2.66, 2.2]].entries())
    put(slipper('#3d2418'), id, x + dx + i * .12, y, z + dz + i * .14, yaw)
  const tank = tankTop()
  // Instanced beans are left out of batching.
  tank.userData.live = true
  put(tank, id, x + .55, y, z + 4.3, Math.PI - .2)
  // Grit and paper blown toward the edges.
  const blown = new T.Group(), r = random(531)
  for (let i = 0; i < 70; i++) {
    const s = scrap((['crumbs', 'crumbs', 'paper', 'stick', 'crumbs', 'wrapper'] as const)[i % 6], 5300 + i)
    const side = i % 3, off = r() * r() * .3
    s.position.set(side === 0 ? (r() - .5) * 2.9 : (side === 1 ? -1 : 1) * (1.45 - off), 0, side === 0 ? back - .1 - off : front + 1 + r() * (back - front - 1.1))
    s.rotation.y = r() * 6
    s.scale.setScalar(.7)
    blown.add(tag(s, id))
  }
  put(blown, id, x, y, z)
  put(kerbHeap(), 'lane-litter', gate.x - 2.3, .001, gate.z + road.curb - .3)
  roofScenery(put)
}
