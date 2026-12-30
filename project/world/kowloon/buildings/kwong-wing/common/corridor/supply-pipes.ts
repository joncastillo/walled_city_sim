import * as T from 'three'
import { wire } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'
import { hash } from '../../../../../../materials/lattice-noise'
import { lot } from '../../plan'
import { pipeMetal } from './pipe-metal'

// Offset from the inside of the tapered rear wall, height, radius and finish.
export const pipeRuns = [
  [.05, 2.42, .03, '#6c6f68'],
  [.1, 2.34, .022, '#7a5a46'],
  [.04, 2.26, .014, '#2f2f2c'],
  [.06, .2, .025, '#6c6f68'],
] as const

type Ring = [along: number, radius: number, colour: string]
const iron = '#61584b', lip = '#aa845d', seam = '#392f27', zinc = '#91948a'

// Turn the pipe and its fittings as a single skin. Measure UV distance
// over the shoulders too, so a narrow bevel still catches broken light.
function turn(g: T.Group, rings: Ring[], phase: number, sides = tier === 'low' ? 12 : 24) {
  const geometry = new T.LatheGeometry(rings.map(([y, r]) => new T.Vector2(r, y)), sides)
  const { uv } = geometry.attributes
  const colors = new Float32Array(uv.count * 3)
  const oxide = new T.Color('#713d23'), worn = new T.Color()
  let length = phase
  rings.forEach(([y, radius, tint], j) => {
    if (j) length += Math.hypot(y - rings[j - 1][0], radius - rings[j - 1][1])
    const color = new T.Color(tint)
    for (let i = 0; i <= sides; i++) {
      const k = i * rings.length + j
      uv.setXY(k, i / sides + phase, length / .78)
      // Wear breaks up the bright edges. Keep the two sides of the UV seam identical.
      const flake = hash(i % sides, Math.floor(y * 100), Math.round(phase * 100))
      const loss = tint === lip ? .74 : tint === iron ? .42 : .08
      worn.copy(color).lerp(oxide, loss * flake ** 2).toArray(colors, k * 3)
    }
  })
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  const mesh = new T.Mesh(geometry, pipeMetal())
  g.add(mesh)
  return mesh
}

// Inferred cast sockets with rolled rims, a dark joint and exposed threads.
function coupling(rings: Ring[], mid: number, r: number) {
  const half: Ring[] = [
    [.057, r, zinc], [.041, r, iron], [.04, r, seam],
    [.039, r + .001, lip], [.038, r, seam], [.037, r + .001, lip], [.036, r, seam],
    [.034, r, seam], [.0335, r + .009, iron], [.032, r + .011, lip],
    [.028, r + .011, lip], [.026, r + .008, iron], [.023, r + .008, iron],
  ]
  // A short streak below each riser joint fades into the zinc.
  if (r === .028) rings.push([mid - .105, r, zinc], [mid - .074, r, '#948476'])
  for (const [d, radius, tint] of half) rings.push([mid - d, radius, tint === zinc && r === .028 ? '#956a49' : tint])
  for (const [d, radius, tint] of half.reverse()) rings.push([mid + d, radius, tint])
}

function wallMount(g: T.Group, y: number, z: number) {
  function across(profile: Ring[], offset = 0, sides?: number) {
    const part = turn(g, profile, z + offset, sides)
    part.rotation.z = -Math.PI / 2
    part.position.set(lot.west, y + offset, z)
  }
  across([
    [.0006, 0, seam], [.0006, .044, seam], [.003, .045, iron], [.008, .045, iron],
    [.01, .042, zinc], [.011, .021, iron], [.015, .016, iron], [.021, .015, lip],
    [.022, .009, seam], [.029, .009, iron], [.1436, .009, iron], [.1436, 0, seam],
  ])
  for (const dy of [-.031, .031]) {
    across([[.0113, 0, seam], [.0113, .009, seam], [.013, .009, iron], [.013, 0, iron]], dy, 12)
    across([[.0132, .007, iron], [.018, .007, lip], [.019, .006, iron], [.019, 0, iron]], dy, 6)
  }
}

function riser(g: T.Group, z: number, top: number) {
  const rings: Ring[] = [
    [.0006, .054, seam], [.005, .054, iron], [.008, .052, lip], [.009, .04, iron],
    [.022, .035, iron], [.025, .033, lip], [.026, .028, seam], [.067, .028, '#786349'], [.14, .028, zinc],
  ]
  for (const mid of [.482, 1.872]) {
    coupling(rings, mid, .028)
    wallMount(g, mid, z)
  }
  rings.push([top - .06, .028, zinc], [top - .03, .028, seam], [top - .028, .035, iron],
    [top - .012, .038, iron], [top - .008, .046, lip], [top - .0006, .046, seam])
  turn(g, rings, z).position.set(lot.west + .18, 0, z)
}

// Local metres above the 1/F mosaic, before the rear wall skew.
export function supplyPipes(height: number) {
  const g = new T.Group()
  g.name = 'Supply pipes'
  for (const [x, y, r, color] of pipeRuns) {
    const base = y === .2 ? zinc : color
    const rings: Ring[] = [[lot.north + .0006, r, seam], [lot.north + .065, r, y === .2 ? '#976644' : base]]
    for (let station = 0; ; station++) {
      const z = lot.north + .6 + station * 1.4
      if (z >= lot.south - .5) break
      const socket = y === .2 && station % 3 === 0
      if (socket) coupling(rings, z, r)
      else {
        rings.push([z - .026, r, base], [z - .012, r, seam], [z - .011, r + .003, iron],
          [z - .009, r + .004, iron], [z + .009, r + .004, iron], [z + .011, r + .003, lip],
          [z + .012, r, seam], [z + .026, r, base])
      }
      const reach = x - r - (socket ? .008 : .004)
      const stem = turn(g, [[.0006, .009, seam], [.004, .009, iron], [.005, .005, iron],
        [reach - .0003, .005, iron], [reach - .0003, 0, iron]], z, 8)
      stem.rotation.z = -Math.PI / 2
      stem.position.set(lot.west, y, z)
    }
    rings.push([lot.south - .06, r, base], [lot.south - .0006, r, seam])
    const run = turn(g, rings, y)
    run.rotation.x = Math.PI / 2
    run.position.set(lot.west + x, y, 0)
  }
  for (const z of [-16.4, -13.1, -9.26]) {
    riser(g, z, height)
    // Keep the loose leads below the supply and behind the cable pair.
    const x = lot.west
    wire(g, [[x + .009, 2.175, z + .2], [x + .042, 2.083, z + .5], [x + .009, 2.175, z + .9]], .008, '#232321')
  }
  return g
}
