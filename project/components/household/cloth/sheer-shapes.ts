// Shapes for the see-through cloths of sheer.ts, with their UVs in metres of cloth.
import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { wire } from '../../../../engine/objects'
import { sheer, type Weave } from './sheer'

type Place = (u: number, v: number) => [number, number, number]

// A surface from a function of u (across, 0 to 1) and v (down, 0 to 1). 'long' and 'deep' are the cloth's own
// size, so its pattern keeps its scale however much it is gathered.
export function sheet(place: Place, long: number, deep: number, material: T.Material, cols = 48, rows = 12) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows
    position.push(...place(u, v))
    uv.push(u * long, (1 - v) * deep)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = j * (cols + 1) + i, q = p + cols + 1
    index.push(p, q, p + 1, p + 1, q, q + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  // A net throws next to no shade, and a shadow edge through its own holes only crawls.
  mesh.castShadow = false
  mesh.userData.excludeFromBake = true
  return mesh
}

// The scalloped edge below a sheet, following the same folds. The hem picture is one scallop band tall.
export function edging(place: Place, long: number, colour: string, { glow = 0, cols = 48, deep = .05 } = {}) {
  return sheet((u, v) => {
    const [x, y, z] = place(u, 1)
    return [x, y - v * deep, z]
  }, long, .05, sheer('hem', colour, { glow }), cols, 1)
}

// A net half curtain gathered on a wire. It hangs from y = 0, centred on x, its folds about z = 0.
export function netCurtain(wide: number, drop: number, colour = '#e6e1cf', { glow = .16, seed = 1, sway = true } = {}) {
  const g = new T.Group(), long = wide * 1.6, folds = Math.max(3, Math.round(wide * 13))
  const place: Place = (u, v) => {
    const phase = u * folds * Math.PI * 2 + 1.2 * Math.sin(u * 7 + seed)
    // Shallow on the wire, fuller below, and never quite even.
    const depth = (.004 + .007 * v) * (.75 + .25 * Math.sin(u * 17 + seed * 3))
    const sag = .006 * Math.sin(u * Math.PI) * (1 - v) + .004 * Math.sin(phase * .5) * v
    return [(u - .5) * wide, -v * (drop - .045) - sag, Math.sin(phase) * depth]
  }
  const cloth = new T.Group()
  cloth.add(sheet(place, long, drop - .045, sheer('lace', colour, { glow }), folds * 10, 10), edging(place, long, colour, { glow, cols: folds * 10 }))
  g.add(cloth)
  wire(g, [[-wide / 2 - .025, .006, 0], [0, -.004, 0], [wide / 2 + .025, .006, 0]], .0022, '#7d776a')
  if (sway) suspend(cloth, wide, drop, .02, .006)
  return g
}

// A crocheted runner over the top of a box, such as a television: a short flap in front, a longer one behind.
// The origin is the middle of the box's top face and the front faces +z.
export function runner(wide: number, deep: number, front: number, back: number, colour = '#e9e3cf') {
  const half = deep / 2, turn = .012, lift = .004
  // The path from the back hem, over the top, to the front hem, as [z, y]. Walked this way the faces look out.
  const path: [number, number][] = [[-half - .008, -back], [-half - .006, -turn], [-half - .002, 0], [-half + turn, lift],
    [0, lift], [half - turn, lift], [half + .002, 0], [half + .006, -turn], [half + .009, -front]]
  const walked = [0]
  for (let i = 1; i < path.length; i++) walked.push(walked[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
  const long = walked[walked.length - 1]
  const place: Place = (u, v) => {
    const at = v * long, i = Math.max(1, walked.findIndex(d => d >= at - 1e-9)), t = (at - walked[i - 1]) / (walked[i] - walked[i - 1])
    const z = T.MathUtils.lerp(path[i - 1][0], path[i][0], t), y = T.MathUtils.lerp(path[i - 1][1], path[i][1], t)
    // The flaps ripple a little where they hang free.
    const free = Math.max(0, -y - turn) / Math.max(front, back)
    return [(u - .5) * wide + .003 * Math.sin(at * 40), y, z + Math.sign(z) * free * .004 * (1 + Math.sin(u * wide * 90))]
  }
  const g = new T.Group()
  g.add(sheet(place, wide, long, sheer('crochet', colour), 24, 64))
  // A scalloped edge below each flap, narrower than a curtain's.
  for (const v of [0, 1]) g.add(edging(u => place(u, v), wide, colour, { cols: 24, deep: .026 }))
  return g
}

// A round crocheted doily lying on a table or cabinet top, with a few soft lifts where it never lies flat.
export function doily(radius: number, colour = '#e9e3cf') {
  const mesh = sheet((u, v) => {
    const x = (u - .5) * 2 * radius, z = (v - .5) * 2 * radius
    return [x, .0015 + .0016 * Math.max(0, Math.sin(x * 61 + z * 23) * Math.sin(z * 47)), z]
  }, 1, 1, sheer('doily', colour), 16, 16)
  return mesh
}

// A strip of net hanging between two points of the top, gathered at a tie part way down.
function drawn(from: number, to: number, top: number, foot: number, z: number, weave: Weave, colour: string) {
  const wide = Math.abs(to - from), end = from, way = Math.sign(to - from), waist = .52
  const place: Place = (u, v) => {
    // Open at the top, pinched at the tie, spreading again below.
    const pinch = v < waist ? 1 - .82 * (v / waist) ** 1.6 : .18 + .3 * ((v - waist) / (1 - waist)) ** .7
    const phase = u * Math.PI * 14
    return [end + way * u * wide * pinch, top - v * (top - foot), z + Math.sin(phase) * (.006 + .014 * (1 - Math.abs(pinch - .5)))]
  }
  return sheet(place, wide * 1.5, top - foot, sheer(weave, colour), 72, 28)
}

// A mosquito net inside a bed frame: the back and both ends let down, the front drawn to the ends and tied for
// the day. x runs along the bed, the front faces +z; 'top' and 'foot' are the heights of its two edges.
export function bedNet(long: number, deep: number, top: number, foot: number, colour = '#d5dccb') {
  const g = new T.Group(), cloth = new T.Group(), x = long / 2, z = deep / 2, weave = 'gauze'
  const wall = (ax: number, az: number, bx: number, bz: number, seed: number) => {
    const wide = Math.hypot(bx - ax, bz - az), nx = (bz - az) / wide, nz = (ax - bx) / wide
    return sheet((u, v) => {
      // Creases from being folded away, and slack that gathers toward the tucked foot.
      const out = .009 * Math.sin(u * wide * 38 + seed) * Math.sin(Math.PI * u) * (.3 + .7 * v) + .005 * Math.sin(u * wide * 91 + v * 4)
      const sag = .014 * Math.sin(Math.PI * u) * (1 - v)
      return [ax + (bx - ax) * u + nx * out * Math.sin(Math.PI * u), top - v * (top - foot) - sag, az + (bz - az) * u + nz * out * Math.sin(Math.PI * u)]
    }, wide * 1.12, top - foot, sheer(weave, colour), Math.round(wide * 45), 16)
  }
  cloth.add(wall(-x, -z, x, -z, 1), wall(-x, z, -x, -z, 2), wall(x, -z, x, z, 3))
  for (const s of [-1, 1]) cloth.add(drawn(s * (x - .005), s * (x - .36), top, foot, z, weave, colour))
  g.add(cloth)
  suspend(cloth, long, top - foot, .03, .004)
  // The tapes that hold the front back, and the cord it is threaded on.
  const tie = top - (top - foot) * .52
  for (const s of [-1, 1]) {
    const at = s * (x - .035)
    wire(g, [[s * x, tie + .012, z - .02], [at, tie, z + .026], [at - s * .034, tie - .004, z], [at, tie + .006, z - .026], [s * x, tie + .016, z - .02]], .0045, '#a8473c')
    wire(g, [[at, tie, z + .028], [at - s * .012, tie - .085, z + .031]], .0032, '#a8473c')
  }
  wire(g, [[-x, top + .004, z], [0, top - .008, z], [x, top + .004, z]], .0025, '#cfc6ac')
  return g
}
