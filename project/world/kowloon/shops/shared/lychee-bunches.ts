import * as T from 'three'
import { fallenShell, fallenStalk, lycheeStone } from './lychee-scraps'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { tier } from '../../../../../engine/quality'
import { random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Lychees are modelled here, not taken from the scan: every scale stands up from the rind, so the outline is knobbly
// and each groove catches shade. One fruit is one unit wide, deep and high, with its base at y 0.

// Rind tones: groove, scale and the point of the scale. The last two are fruit a few days old, browning in the heat.
const ripe: [string, string, string][] = [
  ['#641019', '#ac2230', '#d2505a'], ['#741a1c', '#c23630', '#e0705a'], ['#70201c', '#c04c32', '#dc8458'],
  ['#5c0e20', '#98203a', '#bc4a5e'], ['#741a1c', '#bc3434', '#d86a5c'], ['#4a1a14', '#843426', '#a45a40'],
  ['#3c1c10', '#6c3a20', '#8c5a34'],
]

// Scales stand on the corners of a geodesic ball, with a groove along every edge and in every hollow.
function knobbed(detail: number, n: number) {
  const r = random(881 + n * 37), ball = new T.IcosahedronGeometry(1, detail)
  ball.deleteAttribute('uv'); ball.deleteAttribute('normal')
  const base = mergeVertices(ball), at = base.attributes.position, index = base.index!
  const [groove, scale, point] = ripe[n].map(tone => new T.Color(tone))
  // One side of some fruit keeps the green of the unripe shoulder; old fruit has a brown scorch instead.
  const patch = new T.Vector3(r() - .5, r() * .8, r() - .5).normalize()
  const stain = n === 2 ? new T.Color('#9a9438') : n > 4 ? new T.Color('#4a2a14') : null
  const points: number[] = [], colours: number[] = [], faces: number[] = []
  const add = (dir: T.Vector3, out: number, tone: T.Color) => {
    // Broad at the stem end, a little drawn in below, with the dimple the stalk left.
    const d = dir.clone().normalize(), dimple = Math.max(0, d.y - .86) * .9
    const wide = out * (1 + .07 * d.y)
    points.push(d.x * wide, d.y * (out - dimple), d.z * wide)
    const c = tone.clone()
    if (stain) c.lerp(stain, T.MathUtils.smoothstep(d.dot(patch), .35, .95) * .65)
    c.multiplyScalar(.92 + r() * .16)
    colours.push(c.r, c.g, c.b)
    return points.length / 3 - 1
  }
  const corners: T.Vector3[] = [], apex: number[] = []
  for (let i = 0; i < at.count; i++) {
    const dir = new T.Vector3().fromBufferAttribute(at, i)
    dir.x += (r() - .5) * .09; dir.y += (r() - .5) * .09; dir.z += (r() - .5) * .09
    corners.push(dir.normalize())
    apex.push(add(dir, 1.035 + r() * .045, point))
  }
  const edges = new Map<string, number>()
  const edge = (a: number, b: number) => {
    const key = Math.min(a, b) + ',' + Math.max(a, b)
    if (!edges.has(key)) edges.set(key, add(corners[a].clone().add(corners[b]), .968, scale))
    return edges.get(key)!
  }
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const middle = add(corners[a].clone().add(corners[b]).add(corners[c]), .945, groove)
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const half = edge(u, v)
      faces.push(apex[u], half, middle, half, apex[v], middle)
    }
  }
  base.dispose(); ball.dispose()
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  g.setIndex(faces)
  g.computeBoundingBox()
  const box = g.boundingBox!, size = box.getSize(new T.Vector3())
  g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  g.scale(1 / size.x, 1 / size.y, 1 / size.z)
  g.computeVertexNormals()
  return g
}

// The fruit on top carries about twice as many scales as the fruit underneath, and phones use the coarser one.
const shapes = new Map<number, T.BufferGeometry[]>()
function shaped(upper: boolean) {
  const detail = upper && tier !== 'low' ? 2 : 1
  if (!shapes.has(detail)) shapes.set(detail, ripe.map((_, n) => knobbed(detail, n)))
  return shapes.get(detail)!
}

// The colour and grain come from the shape itself; the skin is dull and leathery.
let skin: T.MeshStandardMaterial | undefined
function rind() {
  return skin ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .52, envMapIntensity: .35,
    emissive: '#5c1016', emissiveIntensity: .16 })
}

// A unit fruit for instancing. The caller owns the transform, the cached rind stays unchanged.
function lycheeGeometry(upper: boolean, pick: number) {
  const index = pick > .92 ? 5 + (pick > .96 ? 1 : 0) : Math.floor(pick / .92 * 5)
  return shaped(upper)[index]
}

export function lycheeModel(upper: boolean, pick: number) {
  return new T.Mesh(lycheeGeometry(upper, pick), rind())
}

// Puts a modelled lychee in the place of each scanned one, at the same size and lie, with stalk stubs on the upper fruit.
export function lycheeSkins(fruit: T.Object3D[]) {
  const r = random(2903), meshes = fruit.filter((piece): piece is T.Mesh => piece instanceof T.Mesh)
  if (!meshes.length) return
  const floor = Math.min(...meshes.map(piece => piece.position.y)), stubs: T.BufferGeometry[] = []
  for (const piece of meshes) {
    piece.geometry.computeBoundingBox()
    const size = piece.geometry.boundingBox!.getSize(new T.Vector3())
    const upper = piece.position.y > floor + .012, pick = r()
    piece.geometry.dispose()
    // Most are red; one in a dozen has browned.
    piece.geometry = lycheeGeometry(upper, pick)
    piece.material = rind()
    piece.scale.multiply(size)
    if (upper) {
      const high = piece.scale.y
      const stub = new T.CylinderGeometry(.0013, .0018, .006, 5)
      stub.translate(0, high * .955, 0)
      stub.applyQuaternion(piece.quaternion)
      stub.translate(piece.position.x, piece.position.y, piece.position.z)
      stubs.push(stub)
    }
  }
  if (stubs.length) {
    meshes[0].parent!.add(new T.Mesh(mergeGeometries(stubs), twig()))
    stubs.forEach(stub => stub.dispose())
  }
}

let wood: T.MeshStandardMaterial | undefined
function twig() {
  return wood ??= new T.MeshStandardMaterial({ color: '#6a5030', roughness: .9 })
}

// An opened shell: the rind with a torn mouth, pale and damp inside. Base at its origin, about 36 mm across.
function tornRind(n: number, seed: number, detail = 2) {
  const r = random(seed), outer = knobbed(tier === 'low' ? 1 : detail, n), at = outer.attributes.position, index = outer.index!
  const phase = r() * 6.3, kept: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    let x = 0, y = 0, z = 0
    for (let k = 0; k < 3; k++) { const v = index.getX(i + k); x += at.getX(v) / 3; y += at.getY(v) / 3; z += at.getZ(v) / 3 }
    const a = Math.atan2(z, x)
    if (y < .56 + .13 * Math.sin(a * 3 + phase) + .07 * Math.sin(a * 7 + phase * 2)) kept.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }
  outer.setIndex(kept)
  return outer
}

function husk(n: number, seed: number) {
  const outer = tornRind(n, seed)
  const g = new T.Group(), shell = new T.Mesh(outer, rind())
  const lining = new T.Mesh(outer.clone(), new T.MeshStandardMaterial({ color: '#b49482', roughness: .5, side: T.BackSide }))
  lining.geometry.scale(.91, .93, .91).translate(0, .035, 0)
  g.add(shell, lining)
  g.scale.set(.035, .036, .035)
  return g
}

// Lychee leaves are narrow, smooth and glossy, folded a little along a thin midrib.
let leafSkins: T.MeshStandardMaterial[] | undefined
function leafFinish() {
  return leafSkins ??= ['#3c5a24', '#2c4a20', '#6a6a2c'].map(ground => {
    const map = canvasMap(128, 48, c => {
      const r = random(ground.charCodeAt(2) * 31)
      c.fillStyle = ground; c.fillRect(0, 0, 128, 48)
      c.strokeStyle = '#9aa45a90'; c.lineWidth = 1.5
      c.beginPath(); c.moveTo(0, 24); c.lineTo(128, 24); c.stroke()
      for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? '#1c2a1050' : '#8a6a2a60'; c.fillRect(r() * 128, r() * 48, 1 + r() * 3, 1 + r() * 2) }
      // Some tips have dried brown.
      const tip = c.createLinearGradient(100, 0, 128, 0)
      tip.addColorStop(0, '#6a421c00'); tip.addColorStop(1, '#6a421cc0')
      c.fillStyle = tip; c.fillRect(100, 0, 28, 48)
    })
    return new T.MeshStandardMaterial({ map, roughness: .42, envMapIntensity: .4, side: T.DoubleSide })
  })
}

// Brown stalks joining fruit into bunches, and one peeled to show it is sweet. Everything rests on the heap itself.
export function lycheeStalks(g: T.Group, fruit: T.Object3D[], x: number, y: number, z: number) {
  const r = random(6011)
  const balls = fruit.map(piece => ({ at: new T.Vector3(0, piece.scale.y / 2, 0).applyQuaternion(piece.quaternion).add(piece.position),
    radius: (piece.scale.x + piece.scale.z) / 4 }))
  // Height of the heap under a point. A gap between fruit counts no lower than the fruit beside it can hold a stalk or leaf.
  const top = (px: number, pz: number) => balls.reduce((high, { at, radius }) => {
    const d = (px - at.x) ** 2 + (pz - at.z) ** 2
    return d < radius * radius ? Math.max(high, at.y + Math.sqrt(radius * radius - d)) : high
  }, y + .056)
  // The highest fruit close by, so that a leaf bridges the hollows and no scale comes up through it.
  const over = (px: number, pz: number) => Math.max(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, -.7], [.7, -.7], [-.7, .7]]
    .map(([u, v]) => top(px + u * .007, pz + v * .007)))
  const bark = twig()
  for (let n = 0; n < 9; n++) {
    // A forked sprig: the cut end lifts, the fruit stems run down into the heap.
    const cx = x + (r() - .5) * .24, cz = z + (r() - .5) * .18, turn = r() * 6.3
    const at = (along: number, side: number, up: number): [number, number, number] => {
      const px = cx + Math.cos(turn) * along - Math.sin(turn) * side, pz = cz + Math.sin(turn) * along + Math.cos(turn) * side
      return [px, top(px, pz) + up, pz]
    }
    const fork = at(0, 0, .003)
    wire(g, [at(-.038, .004, .012 + r() * .012), at(-.018, -.003, .006), fork], .0022, bark)
    for (const [along, side] of [[.026, .012], [.03, -.014], [.012, .022]])
      wire(g, [fork, at(along * .5, side * .6, .003), at(along, side, -.003)], .0012, bark)
    // One or two leaves still on it, lying over the fruit and following the heap's humps.
    if (n % 3 === 2) continue
    for (let k = 0; k <= n % 2; k++) {
      const long = .058 + r() * .026, way = turn + 2.3 + k * 1.7 + r() * .5, lift = .0035 + k * .002
      const leaf = new T.PlaneGeometry(long, long * .27, 14, 4), q = leaf.attributes.position
      for (let i = 0; i < q.count; i++) {
        const along = q.getX(i) + long / 2, u = along / long, across = q.getY(i) * Math.max(.05, Math.sin(Math.PI * Math.min(.96, u * .9 + .05)))
        // Kept inside the tray's walls.
        const px = T.MathUtils.clamp(fork[0] + Math.cos(way) * along - Math.sin(way) * across, x - .178, x + .178)
        const pz = T.MathUtils.clamp(fork[2] + Math.sin(way) * along + Math.cos(way) * across, z - .14, z + .14)
        q.setXYZ(i, px, over(px, pz) + lift + Math.abs(across) * .3, pz)
      }
      leaf.computeVertexNormals()
      g.add(new T.Mesh(leaf, leafFinish()[(n + k) % 7 === 0 ? 2 : (n + k) % 2]))
    }
  }
  // The one opened: white flesh standing out of its torn shell.
  const px = x - .105, pz = z - .082, seat = top(px, pz) - .004
  const shell = husk(1, 41)
  shell.position.set(px, seat, pz)
  shell.rotation.set(-.22, .8, .1)
  g.add(shell)
  const flesh = new T.SphereGeometry(.0138, 24, 18), p = flesh.attributes.position
  for (let i = 0; i < p.count; i++) {
    const swell = 1 + .025 * Math.sin(p.getX(i) * 520) * Math.sin(p.getZ(i) * 470 + p.getY(i) * 310)
    p.setXYZ(i, p.getX(i) * swell, p.getY(i) * swell * 1.12, p.getZ(i) * swell)
  }
  flesh.computeVertexNormals()
  const meat = new T.Mesh(flesh, new T.MeshPhysicalMaterial({ color: '#c9c0ac', roughness: .2, clearcoat: .6, emissive: '#2a241c' }))
  meat.position.set(px, seat + .0175, pz - .001)
  g.add(meat)
}

// Where the litter lies, from the tray's middle and the stall's front: [x, z, lean, turn] for shells, [x, z, turn] for the rest.
const SPOTS_HUSK = [[-.073, -.041, .35, .4], [.046, -.027, 3.082, 2.2], [-.041, .033, -1.25, 4.1], [.141, -.039, .2, 5.3]]
const SPOTS_STONE = [[.086, .011, .7], [.048, .035, 2.4], [.168, -.007, 4.4]]
const SPOT_LOST = [.057, -.089]
const SPOTS_TWIG = [[-.015, -.026, .5], [.037, .094, 2.6], [-.168, -.071, 4.9]]

// What gets dropped under the tray: torn shells, spat-out stones, one lost fruit and bits of stalk, on the shop floor
// (y 0). The spots keep clear of the trodden leaves and the stall's posts.
export function lycheeLitter(g: T.Group, x: number, z: number) {
  // Centre both the piece and its shadow on the footprint after tipping it over.
  const rest = (piece: T.Mesh, dx: number, dz: number, lift: number) => {
    const bounds = new T.Box3().setFromObject(piece, true)
    const centre = bounds.getCenter(new T.Vector3()), size = bounds.getSize(new T.Vector3())
    const patch = contactShadow(size.x * 1.18, size.z * 1.18, lift)
    patch.position.set(x + dx, lift, z + dz)
    piece.position.set(x + dx - centre.x, .00022 - bounds.min.y, z + dz - centre.z)
    g.add(piece, patch)
  }
  SPOTS_HUSK.forEach(([dx, dz, lean, turn], i) => {
    const shell = fallenShell(tornRind([5, 0, 6, 3][i], 51 + i, 4), i)
    shell.scale.multiplyScalar(i === 2 ? .85 : .95)
    // The overturned shell needs three points on its torn lip. The coarse rim has different peaks.
    if (i === 1) {
      const coarse = tier === 'low'
      shell.rotation.set(coarse ? 3.019 : lean, turn, coarse ? -.008 : -.041, 'YXZ')
    } else shell.rotation.set(lean, turn, lean * .3, 'YXZ')
    rest(shell, dx, dz, .00006 + i * .000015)
  })
  SPOTS_STONE.forEach(([dx, dz, turn], i) => {
    const seed = lycheeStone(i)
    seed.rotation.y = turn
    rest(seed, dx, dz, .00012 + i * .000015)
  })
  const lost = new T.Mesh(tier === 'low' ? shaped(true)[1] : knobbed(4, 1), rind())
  lost.scale.set(.033, .035, .033)
  lost.rotation.set(1.35, 2.1, 0)
  rest(lost, SPOT_LOST[0], SPOT_LOST[1], .00017)
  SPOTS_TWIG.forEach(([dx, dz, turn], i) => {
    const stalk = fallenStalk(i)
    stalk.rotation.y = -turn
    stalk.position.set(x + dx, 0, z + dz)
    const bounds = new T.Box3().setFromObject(stalk, true)
    stalk.position.y = .00022 - bounds.min.y
    g.add(stalk)
  })
}
