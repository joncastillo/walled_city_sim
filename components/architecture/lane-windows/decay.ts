import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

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

// A roughly squared stone as it is laid: corners knocked off and every face hewn unevenly.
export function block(o: T.Object3D, at: readonly [number, number, number], size: readonly [number, number, number], material: T.Material, r: () => number) {
  const g = new T.BoxGeometry(...size, 3, 3, 2), p = g.attributes.position, moved = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], key = v.map(n => n.toFixed(4)).join()
    let to = moved.get(key)
    if (!to) {
      // The more faces meet at a point, the further it has been knocked back.
      const edges = v.filter((n, k) => Math.abs(n) > size[k] * .49).length
      moved.set(key, to = v.map((n, k) => n * (1 - Math.max(0, edges - 1) * .1 * r()) + (r() - .5) * size[k] * .11))
    }
    p.setXYZ(i, to[0], to[1], to[2])
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  o.add(m)
}

type Point = { p: number[], c: T.Color }

// A finish for broken render: its own middle tone, with each corner's colour given as a share of it. selfLight
// lifts a finish by its colour, so a white one under vertex colours would turn chalky in the shade.
const BASE = new T.Color('#7a634a')
const share = (c: T.Color) => [c.r / BASE.r, c.g / BASE.g, c.b / BASE.b]

const coarseRender = () => new T.MeshStandardMaterial({ color: BASE, vertexColors: true, bumpMap: gritMap(), bumpScale: 3.5, roughness: .96, side: T.DoubleSide })

// The broken thickness of a knocked-through hole w by h: it slopes in unevenly from the face at 'front' to the
// back at 'deep', pale plaster at the arris, then brown bedding and brick, lost in the dark.
// Returns the torn arris, anticlockwise from the lower left, for brokenMargin to start from.
export function reveal(o: T.Object3D, w: number, h: number, front: number, deep: number, seed: number) {
  const r = random(seed)
  const loop: [number, number, number, number][] = []
  for (const [ax, ay, bx, by, nx, ny] of [[-1, -1, 1, -1, 0, 1], [1, -1, 1, 1, -1, 0], [1, 1, -1, 1, 0, -1], [-1, 1, -1, -1, 1, 0]]) {
    const n = Math.ceil((nx ? h : w) / .045)
    for (let i = 0; i < n; i++) loop.push([(ax + (bx - ax) * i / n) * w / 2, (ay + (by - ay) * i / n) * h / 2, i ? nx : (nx || (ax < 0 ? 1 : -1)), i ? ny : (ny || (ay < 0 ? 1 : -1))])
  }
  const rings = [[-.008, front, '#a8957a'], [.016, front * .75, '#6a5038'], [.026, front * .45, '#54301f'], [.048, deep, '#140d09']] as const
  const at: Point[][] = rings.map(([inset, z, tone], j) => loop.map(([x, y, nx, ny]) => {
    // The arris stays nearer its depth than the rest, so what is wedged against it still touches.
    const k = inset + (r() - .5) * .022
    return { p: [x + nx * k, y + ny * k, z + (r() - .5) * (j ? .012 : .006)], c: new T.Color(tone).multiplyScalar(.6 + r() * .75) }
  }))
  o.add(new T.Mesh(bands(at.map(ring => ring.map(v => new T.Vector3(...v.p as [number, number, number]))),
    p => [p.x * 7, (p.y + p.z) * 7], at.map(ring => ring.map(v => v.c))), coarseRender()))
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

// The face of the wall broken back round a hole, from the arris that reveal() returns: coarse bedding render and
// brick stepping down and out, then the broken edge of the plaster coat, whose skin runs out into the wall in the
// wall's own finish. It stands on a wall at z = 0 and keeps clear of a shade sheet at z = .003.
export function brokenMargin(o: T.Object3D, arris: T.Vector3[], w: number, h: number, wall: T.Material, seed: number) {
  const r = random(seed)
  // An uneven value round the loop, closed on itself: broad bays with smaller nicks in them, none evenly spaced.
  const wander = (n: number) => {
    const sum = new Array<number>(n).fill(0)
    for (const [span, strength] of [[26, .65], [9, .35], [3, .2]]) {
      const knots: [number, number][] = []
      for (let i = 0; i < n - span / 2; i += Math.max(1, Math.round(span * (.4 + r() * 1.2)))) knots.push([i, r() * 2 - 1])
      knots.forEach(([from, a], k) => {
        const [to, b] = k + 1 < knots.length ? knots[k + 1] : [n, knots[0][1]]
        for (let i = from; i < to; i++) sum[i] += T.MathUtils.lerp(a, b, (i - from) / (to - from)) * strength
      })
    }
    return sum
  }
  const steps = 4, count = arris.length * steps
  const inner = Array.from({ length: count }, (_, i) =>
    arris[i / steps | 0].clone().lerp(arris[((i / steps | 0) + 1) % arris.length], i % steps / steps))
  // Straight out from the sides, fanning round the corners.
  const out = inner.map(p => new T.Vector3(
    p.x - T.MathUtils.clamp(p.x, .06 - w / 2, w / 2 - .06), p.y - T.MathUtils.clamp(p.y, .06 - h / 2, h / 2 - .06), 0).normalize())
  const broad = wander(count), coat = wander(count)
  // Damp has taken most from the lower left.
  const bare = inner.map((p, i) => Math.max(.012, .032 + broad[i] * .026 + (p.y < -h * .2 && p.x < 0 ? .014 : 0) + (r() - .5) * .007))
  const skin = coat.map(v => Math.max(.028, .056 + v * .028))
  const ring = (d: (i: number) => number, z: (i: number) => number) => inner.map((p, i) => new T.Vector3(p.x + out[i].x * d(i), p.y + out[i].y * d(i), z(i)))
  const foot = bare.map(() => .017 + (r() - .5) * .006)

  const render = [inner, ...([[.22, .25], [.48, .5], [.74, .74]] as const).map(([far, fallen]) =>
    ring(i => bare[i] * far + (r() - .5) * .005, i => T.MathUtils.lerp(inner[i].z, foot[i], fallen) + (r() - .5) * .011)), ring(i => bare[i], i => foot[i])]
  // Courses of thin grey-red brick show where the bedding has come away.
  const tones = render.map((points, j) => points.map(p => {
    const course = Math.floor(p.y / .065), along = Math.floor((p.x + p.y * .15) / .11 + course * .5)
    const brick = j > 0 && j < 4 && Math.abs(Math.sin(course * 12.9 + along * 78.2)) > .5
    const mortar = (p.y / .065 - course) < .2
    const tone = new T.Color(j === 0 ? '#a8957a' : brick ? (mortar ? '#948570' : '#74432f') : j === 4 ? '#4a3a2b' : '#83705a')
    return tone.multiplyScalar(.72 + r() * .5)
  }))
  const grain = (p: T.Vector3): [number, number] => [p.x * 7, p.y * 7]
  const coarse = coarseRender()
  o.add(new T.Mesh(bands(render, grain, tones), coarse))

  // The coat's broken edge, undercut a little: dark at its root and pale where the lime has freshly snapped.
  const edge = ring(i => bare[i] - .002, i => foot[i] + .01 + (r() - .5) * .003)
  o.add(new T.Mesh(bands([render[4], edge], grain, [
    render[4].map(() => new T.Color('#33271d')), edge.map(() => new T.Color('#b3a28a').multiplyScalar(.8 + r() * .35))]), coarse))

  // The skin beyond it, swelling where it has parted from the brick. The wall's finish reads its edge wear from
  // the uvs, so these are laid as for the middle of a panel four metres across.
  const swell = ([[0, 0], [.25, .3], [.6, .74], [1, 1]] as const).map(([far, down]) => down === 0 ? edge :
    ring(i => bare[i] - .002 + skin[i] * far, i => down === 1 ? .0045 : T.MathUtils.lerp(edge[i].z, .0045, down) + (r() - .5) * .002))
  o.add(new T.Mesh(bands(swell, p => [.5 + p.x / 4, .5 + p.y / 4]), wall))

  // Hairline cracks run from the break across the skin and on into the wall.
  const crack = new T.MeshStandardMaterial({ color: '#241c15', roughness: 1, side: T.DoubleSide })
  for (const share of [.07, .38, .57, .93]) {
    const i = Math.floor((share + r() * .04) * count) % count, across = new T.Vector3(-out[i].y, out[i].x, 0)
    const path = swell.map(points => points[i].clone())
    for (let k = 1, far = bare[i] + skin[i]; k < 5; k++) {
      far += .009 + r() * .012
      path.push(new T.Vector3(inner[i].x + out[i].x * far, inner[i].y + out[i].y * far, .0042))
    }
    let drift = 0
    const sides: T.Vector3[][] = path.map((p, k) => {
      if (k) drift += (r() - .5) * .014
      const wide = .0011 * (1 - k / (path.length - 1)) + .0001
      return [-wide, wide].map(s => p.clone().addScaledVector(across, drift + s).setZ(p.z + .0012))
    })
    const corners = sides.slice(1).flatMap(([c, d], k) => { const [a, b] = sides[k]; return [a, b, c, b, d, c] })
    const g = new T.BufferGeometry().setFromPoints(corners)
    g.computeVertexNormals()
    o.add(new T.Mesh(g, crack))
  }

  // Grit and broken mortar still caught in the angle under the coat.
  const crumb = new T.MeshStandardMaterial({ color: '#7d6a51', bumpMap: gritMap(), bumpScale: 3, roughness: .97, flatShading: true })
  for (let k = 0; k < 60; k++) {
    const i = Math.floor(r() * count), size = .003 + r() * r() * .009
    const at = render[r() < .7 ? 3 : 2][i]
    lump(o, [at.x, at.y, at.z + size * .2], [size * 1.3, size, size * .7], crumb, r)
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
