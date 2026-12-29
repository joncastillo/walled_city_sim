import * as T from 'three'
import { wornHoop } from './worn-hoop'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { reclaimed } from '../../../materials/reclaimed'
import { random } from '../../../../engine/objects'

// A coopered wooden tub, open at the top: curved staves with a narrow V joint between them, a rim worn pale
// and rounded over, and round iron hoops lapped and riveted at the front (+Z). Base at the origin.
const STAVES = 18, HALF = .0085, CHAMFER = .0022, BEVEL = .003

let woods: { body: T.Material, rim: T.Material } | undefined, hoopIron: T.MeshStandardMaterial | undefined

// Vertex colours carry the grime, rust runs and hand wear over the shared plank scan.
function timber() {
  if (woods) return woods
  const body = reclaimed(3).clone()
  body.vertexColors = true
  // The rim has lost its grey weathered skin to the scoop and to sleeves.
  const rim = body.clone()
  rim.color.set('#f2d9b0')
  rim.roughness = .82
  return woods = { body, rim }
}

// Black iron strip: mill scale, brown rust in patches and along both edges, a line rubbed bright.
function iron() {
  return hoopIron ??= new T.MeshStandardMaterial({ metalness: .45, roughness: .52, envMapIntensity: .7, map: canvasMap(1024, 64, c => {
    const r = random(419)
    c.fillStyle = '#514a43'
    c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 2600; i++) {
      const edge = i % 3 === 0, x = r() * 1024, y = edge ? (r() < .5 ? r() * 12 : 64 - r() * 12) : r() * 64
      c.fillStyle = ['#6e3f2250', '#8a532a38', '#35231848', '#7b776f30'][Math.floor(r() * 4)]
      c.beginPath(); c.ellipse(x, y, 1 + r() * (edge ? 11 : 6), 1 + r() * 3, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(196,190,176,${.15 + r() * .35})`
      c.fillRect(r() * 1024, 28 + r() * 8, 3 + r() * 30, 1 + r())
    }
  }) })
}

type Point = [angle: number, radius: number]

export function tub(radius: number, height: number, seed: number, worn = false) {
  const g = new T.Group(), r = random(seed)
  const belly = (y: number) => radius * (.93 + .085 * Math.sin(Math.PI * y / height * .84 + .2))
  const hoops = [.09, height - .08]
  const sector = Math.PI * 2 / STAVES, half = sector / 2 - .0002 / radius, bevelled = half - .0025 / radius
  const talls: number[] = [], bodies: T.BufferGeometry[] = [], rims: T.BufferGeometry[] = []
  const shade = new T.Color(), grime = new T.Color('#5a4c3c'), rust = new T.Color('#8a4a28')

  for (let i = 0; i < STAVES; i++) {
    // No two staves stand quite level at the rim, or have weathered alike.
    const tall = height - r() * .009, middle = i * sector, tone = .82 + r() * .3, run = r(), foot = .5 + r() * .5
    talls.push(tall)
    // A stretched grid from one profile point to the next; `rows` gives each row's height and radial inset.
    const strip = (points: Point[], rows: [y: number, inset: number][], dim: number) => {
      const at: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
      for (const [y, inset] of rows) for (const [a, off] of points) {
        const d = belly(y) + off - Math.sign(off) * inset
        at.push(Math.cos(middle + a) * d, y, Math.sin(middle + a) * d)
        // The grain runs up the stave, each cut from a different part of the board.
        uv.push(y / height * .5 + i * .137, (a / half + 1) * .045 + off * 2 + i * .071)
        shade.setScalar(tone * dim)
        if (worn && off > 0) {
          // Clean wood around the mouth, dark dirt trapped tight against the iron.
          const rub = Math.max(0, 1 - (tall - y) / .052)
          shade.multiplyScalar(1.12 + rub * .48)
          for (const hoop of hoops) {
            const gap = Math.max(0, Math.abs(y - hoop) - .012)
            shade.multiplyScalar(1 - .48 * Math.max(0, 1 - gap / .007))
          }
        }
        // Damp and floor dirt climb from the foot; rust weeps down the wood below each hoop.
        shade.lerp(grime, Math.max(0, 1 - y / (.11 * foot + .02)) * .85)
        for (const hoop of hoops) {
          const under = hoop - .012 - y
          if (under > -.004 && under < .07 * run + .012) shade.lerp(rust, (1 - Math.max(0, under) / (.07 * run + .012)) * .55)
        }
        colour.push(shade.r, shade.g, shade.b)
      }
      const n = points.length
      for (let row = 0; row < rows.length - 1; row++) for (let k = 0; k < n - 1; k++) {
        const p = row * n + k, q = p + n
        index.push(p, q, p + 1, p + 1, q, q + 1)
      }
      const made = new T.BufferGeometry()
      made.setAttribute('position', new T.Float32BufferAttribute(at, 3))
      made.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      made.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
      made.setIndex(index)
      made.computeVertexNormals()
      return made
    }
    const arc = (from: number, to: number, off: number): Point[] => [0, 1, 2, 3].map(k => [from + (to - from) * k / 3, off])
    const up: [number, number][] = Array.from({ length: 29 }, (_, k) => [(tall - BEVEL) * k / 28, 0])
    if (worn) {
      for (const hoop of hoops) for (const dy of [-.019, -.012, .012, .019]) up.push([hoop + dy, 0])
      up.sort(([a], [b]) => a - b)
    }
    const outer = arc(-bevelled, bevelled, HALF), inner = arc(half, -half, -HALF)
    const faces: [Point[], number][] = [
      [outer, 1],
      [[[bevelled, HALF], [half, HALF - CHAMFER]], .7],
      [[[half, HALF - CHAMFER], [half, -HALF]], .35],
      [inner, .62],
      [[[-half, -HALF], [-half, HALF - CHAMFER]], .35],
      [[[-half, HALF - CHAMFER], [-bevelled, HALF]], .7],
    ]
    for (const [points, dim] of faces) bodies.push(strip(points, up, dim))
    // The rim: every face turns in under the flat end grain, so the arrises are rounded over with no pinholes.
    const top: [number, number][] = [[tall - BEVEL, 0], [tall, BEVEL]]
    const scuffed = .85 + r() * .2
    for (const [points, dim] of faces) rims.push(strip(points, top, scuffed * Math.max(dim, .7)))
    rims.push(endGrain(middle, half, belly(tall), tall, scuffed * .78, worn ? bevelled : half))
  }
  for (const [parts, material] of [[bodies, timber().body], [rims, timber().rim]] as const) {
    g.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach(part => part.dispose())
  }

  for (const y of hoops) {
    if (worn) {
      g.add(wornHoop(h => belly(h) + HALF, y, y === hoops[0] ? -.32 : .08, iron()))
      continue
    }
    // The hoop follows the belly and clears the staves by a hair; its two edges stand proud and catch the light.
    const ring = (proud: number, edge: number) => [[-.012, edge], [-.0105, proud], [0, proud + .0002], [.0105, proud], [.012, edge]]
      .map(([dy, off]) => new T.Vector2(belly(y + dy) + HALF + off, y + dy))
    g.add(new T.Mesh(new T.LatheGeometry(ring(.0026, .0004), 96), iron()))
    const lap = new T.LatheGeometry(ring(.0042, .0028), 8, -.17, .34), uv = lap.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * .34 / (Math.PI * 2) + .3)
    g.add(new T.Mesh(lap, iron()))
    for (const a of [-.11, .1]) {
      const rivet = new T.Mesh(new T.SphereGeometry(.0048, 12, 8), iron()), d = belly(y) + HALF + .0044
      rivet.scale.z = .5
      rivet.position.set(Math.sin(a) * d, y, Math.cos(a) * d)
      rivet.rotation.y = a
      g.add(rivet)
    }
  }

  // A resting place on the rim nearest an angle round the tub (from +X toward +Z), for something small lying on it.
  // It is kept in from the joints, where the next stave may stand higher.
  const rimAt = (a: number) => {
    const at = Math.round(a / sector), tall = talls[((at % STAVES) + STAVES) % STAVES], room = sector / 2 - .025
    return { angle: at * sector + Math.max(-room, Math.min(room, a - at * sector)), y: tall, radius: belly(tall) }
  }
  return { model: g, belly, rimAt }
}

// The flat top of one stave, an arc of end grain between the two bevels.
function endGrain(middle: number, half: number, centre: number, y: number, tone: number, outerHalf: number) {
  const at: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  for (let k = 0; k <= 3; k++) {
    for (const side of [-1, 1]) {
      const span = side === 1 ? outerHalf : half
      const a = middle - span + span * 2 * k / 3
      const d = centre + side * (HALF - BEVEL)
      at.push(Math.cos(a) * d, y, Math.sin(a) * d)
      uv.push(side * .006 + middle, k * .03)
      colour.push(tone, tone, tone)
    }
  }
  // Follow the two clipped corners of the outer face right up to the stave joint.
  if (outerHalf < half) {
    for (const side of [-1, 1]) {
      const a = middle + side * half, d = centre + HALF - BEVEL - CHAMFER
      at.push(Math.cos(a) * d, y, Math.sin(a) * d)
      uv.push(middle + .006 - CHAMFER, side < 0 ? 0 : .09)
      colour.push(tone, tone, tone)
    }
    index.push(0, 1, 8, 6, 9, 7)
  }
  for (let k = 0; k < 3; k++) index.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3)
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  made.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  made.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}
