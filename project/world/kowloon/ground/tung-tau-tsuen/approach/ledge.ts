import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'

// Dirty water that has run off the ledge and down the render, in three pictures.
const runs: T.Material[] = []
function streaks(n: number) {
  return runs[n] ??= (() => {
    const r = random(733 + n * 37)
    const map = canvasMap(512, 128, c => {
      c.clearRect(0, 0, 512, 128)
      for (let i = 0; i < 150; i++) {
        const x = r() * 512, long = 10 + r() ** 2 * 118, fade = c.createLinearGradient(0, 0, 0, long)
        const tone = r() < .25 ? '70,82,52' : r() < .5 ? '108,66,36' : '12,11,9'
        fade.addColorStop(0, 'rgba(' + tone + ',' + (.3 + r() * .4) + ')')
        fade.addColorStop(1, 'rgba(' + tone + ',0)')
        c.fillStyle = fade
        c.fillRect(x, 0, 1 + r() * r() * 14, long)
      }
    })
    return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  })()
}

// A cast concrete ledge over the ground floor: uneven and chipped along its edge, with a drip nib
// beneath, a spall showing its rusted bars, and staining down the wall. `s` is the wall side.
export function passageLedge(g: T.Group, x: number, s: number, z: number, lip: number, width: number, wall: T.Material, seed: number) {
  const r = random(1777 + seed), bar = aged('#8a4a2a')
  const pieces = 9, piece = width / pieces, broken = 1 + Math.floor(r() * (pieces - 2))
  for (let i = 0; i < pieces; i++) {
    const at = z - width / 2 + (i + .5) * piece
    const out = i === broken ? lip * .55 : lip - r() * r() * .045
    box(g, [x - s * out / 2, 2.715, at], [out, .13 - r() * .008, piece + .001], wall)
    // The underside steps back, leaving a nib that throws the drips clear.
    box(g, [x - s * (out - .05) / 2, 2.625, at], [out - .05, .05, piece + .001], wall)
    box(g, [x - s * (out - .014), 2.588, at], [.026, .026, piece - (r() < .3 ? .05 : -.001)], wall)
    if (i === broken) {
      for (const [dy, dz] of [[.02, -.09], [-.01, .07]]) rod(g, [x - s * out, 2.71 + dy, at + dz], [x - s * (out + .07 + r() * .06), 2.69 + dy - r() * .05, at + dz * 1.3], .006, bar, 6)
      rod(g, [x - s * (out + .004), 2.7, at - piece / 2], [x - s * (out + .004), 2.695, at + piece / 2], .0065, bar, 6)
    } else if (r() < .35) {
      // A lump of the edge hanging on by its mortar.
      const lump = new T.Mesh(new T.DodecahedronGeometry(.022 + r() * .02), wall)
      lump.position.set(x - s * (out - .008), 2.77 + r() * .008, at + (r() - .5) * piece)
      lump.scale.set(.8, .55, 1.5)
      g.add(lump)
    }
  }
  const stain = new T.Mesh(new T.PlaneGeometry(width, .56), streaks(seed % 3))
  stain.position.set(x - s * .003, 2.32, z)
  stain.rotation.y = -s * Math.PI / 2
  g.add(stain)
}
