import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

// The snow pear tray: the scanned pears stacked so they rest on each other, each in a foam net.
// Everything is measured from the pear geometry, whose stalk points up and whose foot is at its origin.

type Shape = { low: number, high: number, wide: number, table: number[][] }
const ANGLES = 16, LEVELS = 13
const shapes = new Map<string, Shape>()

// The outline of one scan, found by casting rays at it from all round.
function shapeOf(geometry: T.BufferGeometry) {
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  const key = [geometry.attributes.position.count, ...min.toArray(), ...max.toArray()].join()
  let shape = shapes.get(key)
  if (shape) return shape
  const probe = new T.Mesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const ray = new T.Raycaster(), from = new T.Vector3(), way = new T.Vector3()
  const table = Array.from({ length: LEVELS }, (_, level) => Array.from({ length: ANGLES }, (_, i) => {
    const a = i / ANGLES * Math.PI * 2, t = .02 + .96 * level / (LEVELS - 1)
    from.set(Math.cos(a) * .3, min.y + (max.y - min.y) * t, Math.sin(a) * .3)
    ray.set(from, way.set(-Math.cos(a), 0, -Math.sin(a)))
    const hit = ray.intersectObject(probe)[0]
    return hit ? .3 - hit.distance : 0
  }))
  shape = { low: min.y, high: max.y, wide: Math.max(...table.flat()), table }
  shapes.set(key, shape)
  return shape
}

// Distance from the upright axis to the skin, at height share `t` and angle `a`.
function reach({ table }: Shape, t: number, a: number) {
  const level = T.MathUtils.clamp((t - .02) / .96 * (LEVELS - 1), 0, LEVELS - 1.001)
  const turn = T.MathUtils.euclideanModulo(a / (Math.PI * 2) * ANGLES, ANGLES)
  const l = Math.floor(level), i = Math.floor(turn), j = (i + 1) % ANGLES
  return T.MathUtils.lerp(T.MathUtils.lerp(table[l][i], table[l][j], turn - i),
    T.MathUtils.lerp(table[l + 1][i], table[l + 1][j], turn - i), level - l)
}

type Ball = { centre: T.Vector3, radius: number }
// A string of balls up the axis, each as wide as the pear at its height, stands in for it when it is set down.
function balls(piece: T.Mesh, { table, low, high }: Shape): Ball[] {
  return table.map((row, level) => ({
    centre: new T.Vector3(0, low + (high - low) * (.02 + .96 * level / (LEVELS - 1)), 0)
      .applyQuaternion(piece.quaternion).multiplyScalar(piece.scale.x),
    radius: Math.max(...row) * piece.scale.x,
  }))
}

// Set the heaped pears down again so that none passes through another or through the tray. `floor` is the middle
// of the tray floor. Inner half sizes and corner posts are those of the .398 by .325 m market tray.
// Pears that find no place are taken off. Returns those left, bottom layer first.
export function stackPears(g: T.Group, fruit: T.Object3D[], [x, floor, z]: [number, number, number]) {
  const pieces = fruit as T.Mesh[], r = random(4621)
  const halfX = .186, halfZ = .149, net = .004
  const wide = Math.max(...pieces.map(p => shapeOf(p.geometry).wide * p.scale.x)) + net
  const cols = Math.max(2, Math.floor(halfX / wide)), rows = Math.max(2, Math.floor(halfZ / wide))
  const stepX = 2 * (halfX - wide) / (cols - 1), stepZ = 2 * (halfZ - wide) / (rows - 1)
  const spots: [number, number, number][] = []
  for (let layer = 0; layer < 3; layer++) {
    const across = cols - layer, deep = rows - layer
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++)
      spots.push([(i - (across - 1) / 2) * stepX, (j - (deep - 1) / 2) * stepZ, layer])
  }
  // Only one on the very top, as a heap is left part way through the day's selling.
  if (cols > 2 && rows > 2) spots.length -= (cols - 2) * (rows - 2) - 1
  const down: Ball[] = [], placed: T.Mesh[] = [], v = new T.Vector3()
  pieces.forEach((piece, n) => {
    if (n >= spots.length) { g.remove(piece); return }
    const [dx, dz, layer] = spots[n], lean = layer ? .45 : .2
    piece.rotation.set((r() - .5) * lean, r() * 6.28, (r() - .5) * lean)
    const box = new T.Box3(), at = piece.geometry.attributes.position
    for (let i = 0; i < at.count; i++)
      box.expandByPoint(v.fromBufferAttribute(at, i).multiply(piece.scale).applyQuaternion(piece.quaternion))
    const own = balls(piece, shapeOf(piece.geometry))
    // Keep the widest part clear of the post in each corner.
    const belly = own.reduce((a, b) => b.radius > a.radius ? b : a)
    // Where it comes to rest if set down near (nx, nz): on the wool bed or on a pear already there.
    const rest = (nx: number, nz: number) => {
      let px = T.MathUtils.clamp(nx, -halfX - box.min.x + net, halfX - box.max.x - net)
      let pz = T.MathUtils.clamp(nz, -halfZ - box.min.z + net, halfZ - box.max.z - net)
      const cornerX = Math.abs(px + belly.centre.x), cornerZ = Math.abs(pz + belly.centre.z)
      const short = belly.radius + net - Math.hypot(Math.max(0, .164 - cornerX), Math.max(0, .128 - cornerZ))
      if (short > 0) { px -= Math.sign(px) * short * .72; pz -= Math.sign(pz) * short * .72 }
      let y = floor + .005 - box.min.y
      for (const mine of own) for (const other of down) {
        const apart = mine.radius + other.radius + net
        const side = Math.hypot(x + px + mine.centre.x - other.centre.x, z + pz + mine.centre.z - other.centre.z)
        if (side < apart) y = Math.max(y, other.centre.y + Math.sqrt(apart * apart - side * side) - mine.centre.y)
      }
      return { px, pz, y }
    }
    const nx = dx + (r() - .5) * .008, nz = dz + (r() - .5) * .008
    let spot = rest(nx, nz)
    // An upper pear rolls into the lowest hollow close by.
    if (layer) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
      const near = rest(nx + i * .008, nz + j * .008)
      if (near.y < spot.y - .002) spot = near
    }
    const { px, pz, y } = spot
    // One that would ride high enough to meet the tray above is left off.
    if (y - floor > .14) { g.remove(piece); return }
    piece.position.set(x + px, y, z + pz)
    for (const ball of own) down.push({ centre: ball.centre.add(piece.position), radius: ball.radius })
    placed.push(piece)
  })
  return placed
}

let skins: T.MeshStandardMaterial[] | undefined

// Snow pears are pale straw yellow, freckled with russet pores, some still green and some bruised.
function snowPear() {
  return skins ??= ['#dcc66e', '#cfc26a', '#d9b45c'].map((ground, n) => {
    const r = random(311 + n)
    const map = canvasMap(256, 256, c => {
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 256)
      // Soft patches and freckles, wrapped so the picture tiles.
      const spot = (x: number, y: number, size: number, colour: string, soft: boolean) => {
        for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
          if (soft) {
            const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size)
            g.addColorStop(0, colour); g.addColorStop(1, colour.slice(0, 7) + '00')
            c.fillStyle = g
          } else c.fillStyle = colour
          c.beginPath(); c.arc(x + dx, y + dy, size, 0, 7); c.fill()
        }
      }
      for (let i = 0; i < 14; i++) spot(r() * 256, r() * 256, 24 + r() * 40, ['#eede9080', '#a8b05060', '#c8904a50'][i % 3], true)
      for (let i = 0; i < 1500; i++) spot(r() * 256, r() * 256, .6 + r() * r() * 1.9, '#8a5a2ab0', false)
      for (let i = 0; i < 2; i++) spot(r() * 256, r() * 256, 7 + r() * 8, '#6a421ec0', true)
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, vertexColors: true, roughness: .5,
      envMapIntensity: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  })
}

// Wrap the picture round the pear, and darken the stalk, the russet hollow it stands in and the eye underneath.
function skinned(source: T.BufferGeometry, shape: Shape) {
  const geometry = source.index ? source.toNonIndexed() : source
  const at = geometry.attributes.position, uv = new Float32Array(at.count * 2), colour = new Float32Array(at.count * 3)
  const white = new T.Color('#ffffff'), russet = new T.Color('#85582c'), eye = new T.Color('#5a4024'), tint = new T.Color()
  // Whole turns of the picture round the belly, about .11 m to one.
  const turns = 2, clamp = T.MathUtils.clamp
  for (let i = 0; i < at.count; i += 3) {
    const u = [0, 1, 2].map(k => Math.atan2(at.getZ(i + k), at.getX(i + k)) / (Math.PI * 2))
    // A face across the back of the pear must not run the picture backwards.
    if (Math.max(...u) - Math.min(...u) > .5) u.forEach((value, k) => { if (value < 0) u[k] = value + 1 })
    for (let k = 0; k < 3; k++) {
      const x = at.getX(i + k), y = at.getY(i + k), z = at.getZ(i + k)
      uv.set([u[k] * turns, y / .11], (i + k) * 2)
      const t = (y - shape.low) / (shape.high - shape.low), out = Math.hypot(x, z) / shape.wide
      tint.copy(white).lerp(russet, clamp((t - .76) / .1, 0, 1) * clamp((.45 - out) / .22, 0, 1))
      tint.lerp(eye, clamp((.09 - t) / .06, 0, 1) * clamp((.3 - out) / .15, 0, 1))
      tint.toArray(colour, (i + k) * 3)
    }
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
  return geometry
}

// A foam net: two sets of slanting strands round the lower part of the pear, ending in a stretched lip.
function foamNet(shape: Shape, scale: number, top: number, r: () => number) {
  const strands = lightGraphics ? 9 : 14, steps = lightGraphics ? 6 : 10
  const out = .0018 / scale, thick = .001 / scale, turn = r() * 6.28
  const point = (t: number, a: number) => {
    const radius = reach(shape, t, a) + out
    return new T.Vector3(Math.cos(a) * radius, shape.low + (shape.high - shape.low) * t, Math.sin(a) * radius)
  }
  const run = (points: T.Vector3[], segments: number, closed = false) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points, closed), segments, thick, 3, closed)
  const parts: T.BufferGeometry[] = []
  for (let k = 0; k < strands; k++) for (const way of [1, -1]) {
    const start = turn + k / strands * Math.PI * 2
    parts.push(run(Array.from({ length: steps + 1 }, (_, s) =>
      point(.08 + (top - .08) * s / steps, start + way * 1.1 * s / steps)), steps))
  }
  // Both sets end where they cross on the rim.
  for (const t of [.08, top]) parts.push(run(Array.from({ length: strands * 2 }, (_, k) =>
    point(t, turn + 1.1 + k / strands * Math.PI)), strands * 4, true))
  const net = mergeGeometries(parts)
  parts.forEach(part => part.dispose())
  return net
}

let leaf: T.Material | undefined
// A pear leaf, dulled and going yellow at the edge after the journey south.
function leafFinish() {
  return leaf ??= new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(128, 64, c => {
    const r = random(5077)
    const ground = c.createLinearGradient(0, 0, 0, 64)
    for (const [at, colour] of [[0, '#8a7a30'], [.2, '#4e6228'], [.5, '#5c7030'], [.8, '#48582a'], [1, '#7a5a26']] as const) ground.addColorStop(at, colour)
    c.fillStyle = ground
    c.fillRect(0, 0, 128, 64)
    c.strokeStyle = '#a8ac68'
    c.lineWidth = 2
    c.beginPath(); c.moveTo(0, 32); c.lineTo(128, 32); c.stroke()
    c.lineWidth = .8
    for (let x = 6; x < 110; x += 13) for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(x, 32); c.quadraticCurveTo(x + 14, 32 + s * 8, x + 22, 32 + s * 28); c.stroke()
    }
    c.fillStyle = '#3a2410b0'
    for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(r() * 128, r() * 64, .5 + r() * r() * 3, 0, 7); c.fill() }
  }) })
}

// A leaf left on the stalk. It rises from the stalk's tip, so it lies clear of the fruit below.
function stalkLeaf(g: T.Group, tip: T.Vector3, turn: number) {
  const stem = .014, long = .056, along = new T.Vector3(Math.cos(turn), 0, Math.sin(turn))
  const end = tip.clone().addScaledVector(along, stem).setY(tip.y + .006)
  rod(g, tip.toArray(), end.toArray(), .0011, '#6a5428', 5)
  const blade = new T.PlaneGeometry(long, long * .56, 16, 4), at = blade.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / long + .5, v = at.getY(i) / (long * .56)
    // Broad near the stem, drawn to a point, finely toothed, folded along the midrib.
    const half = Math.sin(Math.PI * Math.pow(T.MathUtils.clamp(u, 0, 1), .75)) * (1 + (i % 2 ? .05 : -.02))
    const side = v * long * .56 * half
    at.setXYZ(i, u * long, Math.abs(side) * .4 + Math.sin(u * Math.PI) * .007 - u * u * .004, side)
  }
  blade.computeVertexNormals()
  blade.rotateY(-turn)
  blade.translate(end.x, end.y, end.z)
  g.add(new T.Mesh(blade, leafFinish()))
}

// Skins, nets and leaves for pears already set down by stackPears.
export function dressPears(g: T.Group, pears: T.Mesh[]) {
  const r = random(733), nets: T.BufferGeometry[] = [], tips: T.Vector3[] = []
  pears.forEach((piece, n) => {
    const shape = shapeOf(piece.geometry)
    piece.geometry = skinned(piece.geometry, shape)
    piece.material = snowPear()[Math.floor(r() * 3)]
    piece.updateMatrix()
    // The seller has pushed the net down on the last two, to show the skin.
    nets.push(foamNet(shape, piece.scale.x, n >= pears.length - 2 ? .34 : .55 + r() * .08, r).applyMatrix4(piece.matrix))
    const at = piece.geometry.attributes.position, tip = new T.Vector3(0, -Infinity, 0), v = new T.Vector3()
    for (let i = 0; i < at.count; i++) if (v.fromBufferAttribute(at, i).applyMatrix4(piece.matrix).y > tip.y) tip.copy(v)
    tips.push(tip)
  })
  g.add(new T.Mesh(mergeGeometries(nets), new T.MeshLambertMaterial({ color: '#e4d6c0', emissive: '#e4d6c0', emissiveIntensity: .05 })))
  nets.forEach(net => net.dispose())
  // Leaves on the two highest stalks only, turned to the walker's side.
  tips.sort((a, b) => b.y - a.y).slice(0, 2).forEach((tip, i) => stalkLeaf(g, tip, i ? -2.5 : -.7))
}
