import * as T from 'three'
import { random } from '../../../../engine/objects'
import { scan } from '../../../materials/scans'

// The edge of a cast roof or floor slab showing through the render: a knocked-about top arris, the line between two
// shutter boards, honeycombed stone low down and a groove underneath that throws rain clear.
// It runs along +X from `from` to `to` with the wall face at z = 0, facing -Z, centred on y = 0, .082 high.

// The section as [out from the wall, up, shade], from the wall over the top, down the face and back underneath.
const section: [number, number, string][] = [
  [0, .042, '#8b8779'], [.88, .04, '#a9a391'], [1, .03, '#b3ac99'], [.995, .007, '#9d9785'], [.965, .002, '#8a8373'],
  [.99, -.003, '#958e7d'], [.97, -.031, '#837c6c'], [.8, -.04, '#625d51'], [.62, -.034, '#3d392f'],
  [.45, -.04, '#575248'], [0, -.04, '#514c42'],
]

let cement: T.MeshStandardMaterial | undefined
const finish = () => cement ??= new T.MeshStandardMaterial({
  ...scan('concrete_floor_worn_001'), color: '#b9b4a6', vertexColors: true, roughness: .97,
  normalScale: new T.Vector2(1, 1),
})

export type SlabEdgeOptions = {
  // How far the face stands off the wall.
  out: number,
  // A stretch where the cover has burst off: the core is left rough and set well back.
  spall?: [number, number],
}

// Depths in metres at the two ends of each 20 mm bevel.
const shoulder = .026, core = .009, bevel = .01

// A single sagging length of corroded steel. Shear its open ends to match
// the concrete bevels above and below the bar, leaving 0.2 mm clearance.
export function exposedBar([a, b]: [number, number], seed: number) {
  const r = random(seed), sides = 12, steps = Math.ceil((b - a) / .004)
  const geometry = new T.CylinderGeometry(1, 1, 1, sides, steps, true)
  const { position, uv } = geometry.attributes
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, sag = 4 * t * (1 - t)
    const radius = .0051 + r() * .0007
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      const scale = radius + (j % sides ? (r() - .5) * .00065 : 0)
      const endDepth = (shoulder + core) / 2 - position.getZ(k) * scale
      const trim = .0002 + bevel * (1 - 2 * (endDepth - core) / (shoulder - core))
      const x = T.MathUtils.lerp(a + trim, b - trim, t)
      const y = -.014 - sag * .005 + position.getX(k) * scale
      position.setXYZ(k, x, y, -endDepth - sag * .006)
      uv.setXY(k, x / .28, j / sides * .12 + seed % 13 / 13)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

export function slabEdgeStrip(from: number, to: number, seed: number, { out, spall }: SlabEdgeOptions) {
  const r = random(seed)
  const count = Math.max(2, Math.ceil((to - from) / .06))
  const xs = Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count)
  // Sample the fracture more closely. Keep a clear bevel at either end for the bar.
  if (spall) {
    const [a, b] = spall
    for (let i = xs.length - 2; i > 0; i--) {
      if (xs[i] > a - .025 && xs[i] < b + .025) xs.splice(i, 1)
    }
    const span = b - a - 2 * bevel, steps = Math.max(1, Math.ceil(span / .014))
    xs.push(a - bevel, b + bevel)
    for (let i = 0; i <= steps; i++) xs.push(a + bevel + span * i / steps)
  }
  xs.sort((a, b) => a - b)
  const phase = r() * 6.3, tone = .86 + r() * .22
  const chips = random(seed + 1721)
  let stain = 1, bite = 0
  const rings = xs.map(x => {
    const inset = spall ? Math.min(x - spall[0], spall[1] - x) : -1
    const broken = inset > 0
    const fracture = .012 + chips() * .011
    // Small chips along both arrises, now and then a corner knocked right off.
    // A break runs on past one station and dies away, so no chip is a lone tooth.
    bite = r() < .06 ? .006 + r() * .008 : bite * .55
    const top = r() < .09 ? .006 + r() * .01 : r() * .0025, low = bite + r() * .0015
    // Shutter boards bellied between their ties.
    const belly = Math.sin(x * 4.3 + phase) * .0022
    stain += (.78 + r() * .4 - stain) * .35
    return section.map(([share, y, shade], j) => {
      let z = share ? share * out + belly : .001, up = y
      // The line between the two boards wanders, and closes up where grout ran over it.
      if (j >= 3 && j <= 5) {
        up += Math.sin(x * 7.1 + phase * 2) * .004 + Math.sin(x * 19 + phase) * .0015
        if (j === 4) z += Math.max(0, Math.sin(x * 3.1 + phase)) * out * .03
      }
      if (j === 1 || j === 2) { z -= top * .8; if (j === 2) up -= top }
      if (j === 6 || j === 7) { z -= low * .6; up += low * (j === 6 ? .9 : .4) }
      const colour = new T.Color(shade).multiplyScalar(tone * (share ? stain : 1) * (.93 + r() * .14))
      // The crack follows the steel low on the face. Keep the top arris and
      // a ragged lip of cover above it. Depth increases out towards the lane.
      if (inset >= -bevel - 1e-6 && j >= 2) {
        const seat = inset <= bevel + 1e-6
        if (j === 2) up = Math.max(up, fracture + .002)
        if (j === 3) up = fracture
        if (!broken && j === 7) { up = -.038; z = out * .8 + belly }
        if (j === 4) up = broken ? fracture - .003 - chips() * .005 : .006
        if (j === 5 || j === 6) {
          up = j === 5 ? -.003 : -.027
          if (seat) z = broken ? core : shoulder
        }
        if (broken && j >= 3 && j < 10) {
          if (j === 3) z = out * (.76 + chips() * .21)
          if (j === 4) z = .013 + chips() * .007
          if (!seat && (j === 5 || j === 6)) z = core + (chips() - .5) * .005
          if (j === 7) { up = -.031 - chips() * .004; z = .009 + chips() * .007 }
          if (j === 8) { up = -.036 - chips() * .002; z = .007 + chips() * .002 }
          if (j === 9) z = .004
          const stone = j === 3 || j === 7 ? '#c1ae91' : j === 4 ? '#95795b' : '#68432f'
          colour.set(stone).multiplyScalar(.55 + chips() * .85)
        }
      }
      return { at: [x, up, -z], uv: [x / 2.8, (j * .025 + seed % 5) / 2.8], colour }
    })
  })
  const position: number[] = [], uv: number[] = [], color: number[] = []
  const triangle = (...corners: (typeof rings)[number]) => {
    for (const c of corners) {
      position.push(...c.at)
      uv.push(...c.uv)
      color.push(c.colour.r, c.colour.g, c.colour.b)
    }
  }
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < section.length; j++) {
    const k = (j + 1) % section.length, p = rings[i - 1], q = rings[i]
    triangle(p[j], q[j], q[k])
    triangle(p[j], q[k], p[k])
  }
  const outline = section.map(([share, y]) => new T.Vector2(share * out, y))
  for (const [ring, last] of [[rings[0], false], [rings[rings.length - 1], true]] as const)
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(outline, [])) {
      // Wind each end to face away from the length, whichever way the triangulator ran.
      const turn = T.ShapeUtils.area([outline[i], outline[j], outline[k]]) > 0
      if (turn !== last) triangle(ring[i], ring[k], ring[j])
      else triangle(ring[i], ring[j], ring[k])
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, finish())
}
