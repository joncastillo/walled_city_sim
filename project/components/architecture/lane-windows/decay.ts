import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { hewnStone, noise } from './hewn'

// A broken lump of stone or plaster: a small solid with every corner pushed about, faceted where it snapped.
export function lump(o: T.Object3D, at: readonly [number, number, number], size: readonly [number, number, number], material: T.Material, r: () => number) {
  const g = new T.DodecahedronGeometry(.5, 0), p = g.attributes.position, pushed = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join()
    let k = pushed.get(key)
    if (k === undefined) pushed.set(key, k = .55 + r() * .9)
    p.setXYZ(i, p.getX(i) * k * size[0], p.getY(i) * k * size[1], p.getZ(i) * k * size[2])
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  m.rotation.set((r() - .5) * .8, (r() - .5) * .8, r() * 3)
  o.add(m)
  return m
}

type Point = { p: number[], c: T.Color }

// A finish for broken render: its own middle tone, with each corner's colour given as a share of it. selfLight
// lifts a finish by its colour, so a white one under vertex colours would turn chalky in the shade.
const BASE = new T.Color('#7a634a')
const share = (c: T.Color) => [c.r / BASE.r, c.g / BASE.g, c.b / BASE.b]

const coarseRender = () => new T.MeshStandardMaterial({ color: BASE, vertexColors: true, bumpMap: gritMap(), bumpScale: 2.2, roughness: .96, side: T.DoubleSide })

// Noise from -.5 to .5 that runs on smoothly from point to point, so a break wanders instead of zigzagging.
const sway = (x: number, y: number, scale: number, seed: number) => noise(x * scale + seed, y * scale, seed * .37) - .5

// Grain laid down a slope round a hole w by h at true size: depth is added across the jamb, or up the head and
// sill, so it is not drawn out into combed streaks. 'way' is 1 where the slope falls inward, -1 outward.
const sloped = (w: number, h: number, way: number) => (p: T.Vector3): [number, number] => Math.abs(p.x) / w > Math.abs(p.y) / h
  ? [(p.x + way * Math.sign(p.x) * p.z) * 7, p.y * 7] : [p.x * 7, (p.y + way * Math.sign(p.y) * p.z) * 7]

// The broken thickness of a knocked-through hole w by h: it slopes in unevenly from the face at 'front' to the
// back at 'deep', pale plaster at the arris, then brown bedding, lost in the dark.
// Returns the torn arris, anticlockwise from the lower left, for brokenMargin to start from.
export function reveal(o: T.Object3D, w: number, h: number, front: number, deep: number, seed: number) {
  const loop: [number, number, number, number][] = []
  for (const [ax, ay, bx, by, nx, ny] of [[-1, -1, 1, -1, 0, 1], [1, -1, 1, 1, -1, 0], [1, 1, -1, 1, 0, -1], [-1, 1, -1, -1, 1, 0]]) {
    const n = Math.ceil((nx ? h : w) / .016)
    for (let i = 0; i < n; i++) loop.push([(ax + (bx - ax) * i / n) * w / 2, (ay + (by - ay) * i / n) * h / 2, i ? nx : (nx || (ax < 0 ? 1 : -1)), i ? ny : (ny || (ay < 0 ? 1 : -1))])
  }
  const rings = [[-.006, front, '#9a896f'], [.014, front * .75, '#6a5038'], [.026, front * .45, '#4a2c1e'], [.046, deep, '#120c08']] as const
  const at: Point[][] = rings.map(([inset, z, tone], j) => loop.map(([x, y, nx, ny]) => {
    // Broad bites with small nicks in them. The deeper rings follow them less.
    const k = inset + (sway(x, y, 11, seed) * .048 + sway(x, y, 42, seed + 7) * .014) * (1 - j * .2)
    const shade = 1 + sway(x, y + j * .1, 30, seed + 3) * .7 + sway(x, y, 120, seed + 5) * .4
    return { p: [x + nx * k, y + ny * k, z + sway(x + j, y, 34, seed + 11) * (j ? .012 : .005)], c: new T.Color(tone).multiplyScalar(shade) }
  }))
  o.add(new T.Mesh(bands(at.map(ring => ring.map(v => new T.Vector3(...v.p as [number, number, number]))),
    sloped(w, h, 1), at.map(ring => ring.map(v => v.c))), coarseRender()))
  return at[0].map(v => new T.Vector3(...v.p as [number, number, number]))
}

// Bands of surface joining closed rings of points, each ring further from the hole than the one before.
function bands(rings: T.Vector3[][], uv: (p: T.Vector3) => [number, number], colors?: T.Color[][]) {
  const n = rings[0].length, index: number[] = []
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n
    index.push(a, a + n, b + n, a, b + n, b)
  }
  const g = new T.BufferGeometry().setFromPoints(rings.flat())
  g.setAttribute('uv', new T.Float32BufferAttribute(rings.flat().flatMap(uv), 2))
  if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors.flat().flatMap(share), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// The face of an old brick: unevenly fired, mortar still smeared on it, pitted and sooted.
// The colour is painted in: selfLight lifts a mapped finish by its map alone.
function firedMap(base: string) {
  return canvasMap(256, 256, c => {
    const r = random(67)
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (const [count, most, tone] of [[60, 34, 'rgba(34,20,14,.28)'], [45, 24, 'rgba(160,136,104,.2)'], [900, 3.5, 'rgba(24,16,12,.45)'], [700, 2.5, 'rgba(176,160,136,.3)']] as const) {
      c.fillStyle = tone
      for (let i = 0; i < count; i++) { c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() * r() * most, 0, 7); c.fill() }
    }
  })
}

// Sand and grit in old lime render, as relief.
let grit: T.Texture | undefined
function gritMap() {
  return grit ??= canvasMap(256, 256, c => {
    const r = random(61)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5000; i++) {
      const tone = r() < .55 ? 30 + r() * 60 | 0 : 150 + r() * 90 | 0
      c.fillStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')'
      c.beginPath(); c.arc(r() * 256, r() * 256, .4 + r() * r() * 3, 0, 7); c.fill()
    }
  })
}

// The face of the wall broken back round a hole, from the arris that reveal() returns: bedding mortar with the
// bricks standing in it, then the snapped edge of the plaster coat, whose face falls away into the wall in the
// wall's own finish. 'skinZ' is where that finish ends: just clear of the wall's face.
export function brokenMargin(o: T.Object3D, arris: T.Vector3[], w: number, h: number, wall: T.Material, seed: number, skinZ = -.0025) {
  const r = random(seed)
  const inner = arris, count = inner.length
  // Straight out from the sides, fanning round the corners.
  const out = inner.map(p => new T.Vector3(
    p.x - T.MathUtils.clamp(p.x, .06 - w / 2, w / 2 - .06), p.y - T.MathUtils.clamp(p.y, .06 - h / 2, h / 2 - .06), 0).normalize())
  // Plaster falls in plates, so the break has broad bays and a few deep ones. Damp has taken most from the lower left.
  const bare = inner.map(p => T.MathUtils.clamp(.03 + sway(p.x, p.y, 7, seed) * .11 + sway(p.x, p.y, 31, seed + 2) * .022 +
    .024 * T.MathUtils.smoothstep(-p.y / h - p.x / w, 0, .6), .006, .072))
  // How far out the coat's face has fallen away. It drifts slowly and ignores the small nicks of the break,
  // so no second outline or ripple runs round the hole.
  const reach = inner.map((p, i) => Math.max(bare[i] + .045, T.MathUtils.clamp(.125 + sway(p.x, p.y, 6, seed + 4) * .09, .09, .15)))
  const ring = (d: (i: number) => number, z: (i: number) => number) => inner.map((p, i) => new T.Vector3(p.x + out[i].x * d(i), p.y + out[i].y * d(i), z(i)))
  const foot = inner.map(p => .008 + sway(p.x, p.y, 24, seed + 8) * .006)
  const rough = (p: T.Vector3, far: number) => sway(p.x + far, p.y, 55, seed + 10) * .012

  const bed = [inner, ...[.25, .5, .75].map(far =>
    ring(i => bare[i] * far, i => T.MathUtils.lerp(inner[i].z, foot[i], far) + rough(inner[i], far))), ring(i => bare[i], i => foot[i])]
  const mottle = (p: T.Vector3, tone: string) => new T.Color(tone).multiplyScalar(1 + sway(p.x, p.y, 26, seed + 12) * .6 + sway(p.x, p.y, 140, seed + 13) * .5)
  const grain = sloped(w, h, -1)
  const coarse = coarseRender()
  o.add(new T.Mesh(bands(bed, grain, bed.map((points, j) => points.map(p => mottle(p, ['#9a896f', '#7d6b54', '#857259', '#6c5a45', '#3f3125'][j])))), coarse))

  // The coat's snapped edge is a surface of its own, so its arris stays crisp.
  const face = inner.map(p => .019 + sway(p.x, p.y, 9, seed + 14) * .005)
  const lip = ring(i => bare[i] - .002 + sway(inner[i].x, inner[i].y, 110, seed + 15) * .004, i => face[i] - .003)
  const shoulder = ring(i => bare[i] + .005, i => face[i])
  o.add(new T.Mesh(bands([bed[4], lip, shoulder], grain, [
    bed[4].map(p => mottle(p, '#3a2d21')), lip.map(p => mottle(p, '#b4a48a')), shoulder.map(p => mottle(p, '#a3937b'))]), coarse))

  // Its face, and the feathered end of old limewash on the wall. The wall's finish reads its edge wear from the
  // uvs, so these are laid as for the middle of a panel four metres across.
  const skin = ([[0, 1], [.2, .84], [.4, .63], [.6, .4], [.8, .18], [1, 0]] as const).map(([far, up]) => far === 0 ? shoulder :
    ring(i => T.MathUtils.lerp(bare[i] + .005, reach[i], far), i => T.MathUtils.lerp(skinZ, face[i], up)))
  // The wall's finish also picks where to sample from each point's normal, so tilted ones smear it into contour
  // bands. The face is nearly flat: give every point the wall's own normal.
  const face_ = bands(skin, p => [.5 + p.x / 4, .5 + p.y / 4]), facing = face_.attributes.normal
  for (let i = 0; i < facing.count; i++) facing.setXYZ(i, 0, 0, 1)
  o.add(new T.Mesh(face_, wall))

  // Grey-red bricks in courses, bedded in the slope where the mortar has come away from their faces.
  const bricks = ['#6e4a3c', '#62544a', '#76503f'].map(color => new T.MeshStandardMaterial({ map: firedMap(color), bumpMap: gritMap(), bumpScale: 4, roughness: .95 }))
  let course = NaN, side = 0, stone = 0
  inner.forEach((p, i) => {
    const upright = Math.abs(out[i].x) > .97, level = Math.abs(out[i].y) > .97
    if (!upright && !level) return
    const next = Math.floor(upright ? p.y / .062 : p.x / .112), edge = upright ? Math.sign(out[i].x) : 2 * Math.sign(out[i].y)
    if (next === course && edge === side) return
    course = next; side = edge
    // Each is set in the middle of its course, at the sample nearest it.
    const middle = (next + .5) * (upright ? .062 : .112)
    let at = i
    for (let k = i; k < count && Math.abs(out[k].x - out[i].x) < .03; k++)
      if (Math.abs((upright ? inner[k].y : inner[k].x) - middle) < Math.abs((upright ? inner[at].y : inner[at].x) - middle)) at = k
    const drop = inner[at].z - foot[at], run = bare[at], slope = Math.hypot(run, drop), tilt = Math.atan2(drop, run)
    if (run < .024 || r() < .34) return
    const across = slope * (.4 + r() * .38), long = upright ? .036 + r() * .022 : .07 + r() * .045
    const m = new T.Mesh(hewnStone(upright ? across : long, upright ? long : across, .016, seed + ++stone, .7), bricks[stone % 3])
    const lean = .4 + r() * .25, sunk = .0022 + r() * .002
    m.position.set(inner[at].x + out[at].x * (run * lean - Math.sin(tilt) * sunk), inner[at].y + out[at].y * (run * lean - Math.sin(tilt) * sunk),
      inner[at].z - drop * lean - Math.cos(tilt) * sunk)
    if (upright) m.rotation.y = Math.sign(out[at].x) * tilt
    else m.rotation.x = -Math.sign(out[at].y) * tilt
    m.rotation.z = (r() - .5) * .22
    o.add(m)
  })

  // Hairline cracks run from the break across the coat and on into the wall.
  const crack = new T.MeshStandardMaterial({ color: '#241c15', roughness: 1, side: T.DoubleSide })
  for (const part of [.07, .38, .57, .93]) {
    const i = Math.floor((part + r() * .04) * count) % count, across = new T.Vector3(-out[i].y, out[i].x, 0)
    const path = skin.map(points => points[i].clone())
    for (let k = 1, far = reach[i]; k < 6; k++) {
      far += .009 + r() * .012
      path.push(new T.Vector3(inner[i].x + out[i].x * far, inner[i].y + out[i].y * far, skinZ))
    }
    let drift = 0
    const sides: T.Vector3[][] = path.map((p, k) => {
      if (k) drift += (r() - .5) * .016
      const wide = .0012 * (1 - k / (path.length - 1)) + .0001
      return [-wide, wide].map(s => p.clone().addScaledVector(across, drift + s).setZ(p.z + .0012))
    })
    const corners = sides.slice(1).flatMap(([c, d], k) => { const [a, b] = sides[k]; return [a, b, c, b, d, c] })
    const g = new T.BufferGeometry().setFromPoints(corners)
    g.computeVertexNormals()
    o.add(new T.Mesh(g, crack))
  }

  // Broken mortar still caught in the angle under the coat.
  const crumb = new T.MeshStandardMaterial({ color: '#7d6a51', bumpMap: gritMap(), bumpScale: 3, roughness: .97 })
  for (let k = 0; k < 44; k++) {
    const i = Math.floor(r() * count), size = .005 + r() * r() * .01
    const at = bed[r() < .7 ? 3 : 2][i]
    const m = new T.Mesh(hewnStone(size * 1.4, size, size * .8, seed + k), crumb)
    m.position.set(at.x, at.y, at.z + size * .2); m.rotation.z = r() * 3
    o.add(m)
  }
  return crumb
}

// A splinter torn up from a broken board: a thin flat spike from 'at', leaning 'turn' from straight up.
export function splinter(o: T.Object3D, at: readonly [number, number, number], long: number, turn: number, material: T.Material) {
  const g = new T.ConeGeometry(long * .09, long, 3)
  g.translate(0, long / 2, 0).scale(1, 1, .4)
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  m.rotation.z = turn
  o.add(m)
}
