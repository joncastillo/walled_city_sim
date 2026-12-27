import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { foldGate } from '../ground/kwong-ming/fold-gate'

// The two alley mouths on the road: alley A between lots 14 and 12, alley B (the plan origin) between lots 2 and 1.
// Each gets a worn stone step, a gully from inside the passage to the kerb, a damp stain, a beam and pipe across the
// opening with slung cables and a bare tube. Widths and lines are the traced lot edges; the fittings are inferred.
const mouths = [
  { west: -20.02, east: -18.72, z: 2.2, gate: true },
  { west: -1.29, east: .69, z: .72, gate: false },
]
const kerb = -2.55, pave = .09

let stain: T.Material | undefined
function dampMark() {
  return stain ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(256, 512, c => {
      const r = random(61)
      for (let i = 0; i < 120; i++) {
        const y = r() * 512, x = 128 + (r() - .5) * (40 + y * .24), size = 8 + r() * r() * 46
        const fade = c.createRadialGradient(x, y, 0, x, y, size)
        fade.addColorStop(0, 'rgba(12,11,8,.3)'); fade.addColorStop(1, 'rgba(12,11,8,0)')
        c.fillStyle = fade
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
    }) })
}

export function alleyMouths(low: boolean) {
  const g = new T.Group(), r = random(3121)
  const stone = wallFinish('cement', 17, '#8d887a'), iron = new T.MeshStandardMaterial({ color: '#3b3833', roughness: .6, metalness: .6 })
  const pipe = new T.MeshStandardMaterial({ color: '#5c5348', roughness: .7, metalness: .35 })
  const tube = new T.MeshBasicMaterial({ color: '#dcebe0' })
  for (const [n, m] of mouths.entries()) {
    const x = (m.west + m.east) / 2, w = m.east - m.west, z = m.z
    const part = new T.Group()
    // The step is three stones of uneven length, worn and proud of the paving.
    let from = m.west
    for (let i = 0; i < 3; i++) {
      const long = i === 2 ? m.east - from : w / 3 + (r() - .5) * .14
      box(part, [from + long / 2, pave + .022 - i % 2 * .004, z - .12], [long - .012, .044, .3], stone)
      from += long
    }
    // The gully: a dark slot with its two stone edges, under iron bars where people step over it.
    const gx = x + w * .22, run = z - .28 - kerb
    box(part, [gx, pave + .001, kerb + run / 2], [.09, .003, run], '#14130f')
    for (const s of [-1, 1]) box(part, [gx + s * .058, pave + .008, kerb + run / 2], [.028, .016, run], stone)
    for (let k = 0; k < 9; k++) box(part, [gx, pave + .014, z - .34 - k * .045], [.14, .008, .016], iron)
    const mark = new T.Mesh(new T.PlaneGeometry(1.5, run + .5), dampMark())
    mark.rotation.x = -Math.PI / 2
    mark.position.set(gx - .1, pave + .004, kerb + run / 2 + .2)
    part.add(mark)
    // Across the opening: a concrete beam, a drain pipe clipped under it and the lines slung from wall to wall.
    box(part, [x, 3.24, z + .2], [w + .04, .22, .18], stone)
    rod(part, [m.west, 3.06, z + .12], [m.east, 3.0, z + .12], .045, pipe, 10)
    for (const at of [m.west + .08, x, m.east - .08]) box(part, [at, 3.07, z + .12], [.035, .13, .1], iron)
    for (let i = 0; i < (low ? 5 : 14); i++) {
      const y = 2.95 + r() * 1.5, dz = z + .06 + r() * .7, sag = .08 + r() * (y < 3.3 ? .14 : .4), skew = (r() - .5) * .5
      wire(part, [[m.west - .02, y, dz], [x + (r() - .5) * w * .4, y - sag + skew * .3, dz + (r() - .5) * .2], [m.east + .02, y + skew, dz + (r() - .5) * .3]],
        .006 + r() * .011, r() < .2 ? '#52504a' : '#121210')
    }
    // A bare batten on two short arms under the beam.
    const long = Math.min(.9, w - .2)
    box(part, [x, 2.93, z + .02], [long + .08, .05, .08], iron)
    box(part, [x, 2.89, z + .02], [long, .032, .032], tube)
    for (const s of [-1, 1]) rod(part, [x + s * long * .4, 2.95, z + .02], [x + s * long * .4, 3.13, z + .14], .008, iron, 6)
    // The meter runs and conduits that climb the corner.
    for (let k = 0; k < 3; k++) {
      const at = m.west - .07 - k * .065, top = 3.4 + k * .5
      rod(part, [at, pave, z - .03], [at, top, z - .03], .016 + k * .004, pipe, 8)
      for (let y = .5; y < top; y += .9) box(part, [at, y, z - .02], [.06, .03, .03], iron)
      rod(part, [at, top, z - .03], [m.west + .02, top + .12, z + .1], .016 + k * .004, pipe, 8)
    }
    if (m.gate) {
      // Alley A is shut at night by a folding gate, left pushed most of the way back.
      const gate = new T.Group()
      foldGate(gate, -1, 0, 2.5, w, .72, '#5d6259')
      gate.position.set(x, pave, z + .14 - 1.43)
      gate.rotation.y = Math.PI / 2
      part.add(gate)
      box(part, [x, 2.66, z + .12], [w + .06, .07, .08], iron)
    }
    g.add(tag(part, 'ttt-alley-mouth-' + 'ab'[n]))
  }
  return g
}
