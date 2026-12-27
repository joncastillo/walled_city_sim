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

export function slabEdgeStrip(from: number, to: number, seed: number, { out, spall }: SlabEdgeOptions) {
  const r = random(seed)
  const count = Math.max(2, Math.ceil((to - from) / .06))
  const xs = Array.from({ length: count + 1 }, (_, i) => from + (to - from) * i / count)
  // Jagged ends to the break, a centimetre or so across.
  for (const x of spall ?? []) xs.push(x - .007, x + .007)
  xs.sort((a, b) => a - b)
  const phase = r() * 6.3, tone = .86 + r() * .22
  let stain = 1, bite = 0
  const rings = xs.map(x => {
    const broken = !!spall && x > spall[0] && x < spall[1]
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
      if (broken && j > 0 && j < section.length - 1) {
        z = Math.min(z, .006 + r() * .006)
        up += (r() - .5) * .006
        colour.set('#5c5447').multiplyScalar(.65 + r() * .7)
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
