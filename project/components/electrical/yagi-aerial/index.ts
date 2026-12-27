import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A rooftop television aerial: guyed mast, a Yagi with folded dipole and a second smaller array below.
// Metres. Origin at the foot of the mast, the booms point along -Z.
export function yagiAerial(height = 1.7, seed = 1) {
  const g = new T.Group(), r = random(seed * 719 + 31)
  const mast = aged('#77756b'), alloy = aged('#a5a59c'), black = '#1c1b18'
  box(g, [0, .03, 0], [.24, .06, .24], aged('#6b665a'))
  rod(g, [0, 0, 0], [0, height * .62, 0], .026, mast, 8)
  rod(g, [0, height * .55, 0], [0, height, 0], .018, alloy, 8)
  rod(g, [0, height * .55, 0], [0, height * .62, 0], .036, mast, 8)
  const array = (y: number, length: number, count: number, span: number, yaw: number) => {
    const head = new T.Group()
    head.position.y = y
    head.rotation.y = yaw
    g.add(head)
    rod(head, [0, 0, length * .35], [0, 0, -length * .65], .013, alloy, 6)
    box(head, [0, 0, 0], [.055, .075, .055], mast)
    for (let i = 0; i < count; i++) {
      const z = length * .35 - i * length / (count - 1), half = span / 2 * (1 - i * .055) + (r() - .5) * .02
      const sag = (r() - .5) * .025
      rod(head, [-half, sag, z], [0, 0, z], .006, alloy, 5)
      rod(head, [0, 0, z], [half, -sag + (r() - .5) * .02, z], .006, alloy, 5)
      // The second element is the folded dipole with its junction box.
      if (i === 1) {
        wire(head, [[-half, sag, z], [-half - .015, .022, z], [-half, .044, z], [0, .044, z], [half, .044, z], [half + .015, .022, z], [half, -sag, z]], .006, alloy)
        box(head, [0, .022, z], [.07, .065, .035], black)
      }
    }
  }
  const yaw = (r() - .5) * .5
  array(height - .06, .95, 7, .66, yaw)
  array(height * .7, .5, 4, .9, yaw + (r() - .5) * .9)
  // Pigeons from the next roof's loft rest along the upper boom and under the mast.
  if (seed % 2) for (const [along, turn] of [[-.42, 1.4], [-.14, -1.7], [.2, 1.6]].slice(0, 2 + seed % 3)) {
    const bird = pigeon(r() < .25 ? '#b9b4aa' : '#565c66')
    bird.position.set(Math.sin(yaw) * along, height - .052, Math.cos(yaw) * along)
    bird.rotation.y = yaw + turn + (r() - .5) * .5
    g.add(bird)
  }
  // A concrete block holds each guy down.
  for (const [x, z] of [[-.55, -.3], [.55, -.2], [.05, .55]]) box(g, [x, .03, z], [.13, .06, .09], '#8a867a')
  const guys: XYZ[] = [[-.55, .02, -.3], [.55, .02, -.2], [.05, .02, .55]]
  for (const at of guys) {
    rod(g, [0, height * .6, 0], at, .0028, mast, 4)
    box(g, at, [.05, .035, .05], mast)
  }
  wire(g, [[0, height - .04, -.02], [.04, height * .8, .02], [.03, height * .4, .035], [.06, .05, .08], [.3, .015, .1], [.45, -.12, -.05]], .006, black)
  return g
}

// A perched feral pigeon, about 0.2 m long, facing +X, feet at the origin.
function pigeon(tone: string) {
  const g = new T.Group()
  const feathers = new T.MeshStandardMaterial({ color: tone, roughness: .75 }), neck = new T.MeshStandardMaterial({ color: '#3f5f56', roughness: .35, metalness: .4 })
  const part = (finish: T.Material, at: XYZ, size: XYZ, tilt = 0) => {
    const m = new T.Mesh(new T.SphereGeometry(1, 10, 8), finish)
    m.position.set(...at); m.scale.set(...size); m.rotation.z = tilt
    g.add(m)
  }
  part(feathers, [0, .065, 0], [.072, .046, .042], .35)
  part(neck, [.052, .1, 0], [.028, .042, .026], -.4)
  part(feathers, [.066, .136, 0], [.024, .022, .021])
  part(feathers, [-.083, .043, 0], [.062, .012, .026], .3)
  for (const s of [-1, 1]) {
    part(feathers, [-.02, .072, s * .034], [.062, .027, .012], .28)
    rod(g, [.004, 0, s * .014], [-.004, .03, s * .014], .003, '#a8574a', 5)
  }
  rod(g, [.086, .135, 0], [.106, .128, 0], .004, '#2c2a26', 5)
  return g
}
