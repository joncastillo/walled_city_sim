import * as T from 'three'
import { parts } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { superCub } from './kerb-bikes-cub'
import { roadster, roadsterLean } from './kerb-bikes-roadster'

// Three machines parked in the road against the city kerb (the kerb is on +z), all nose to the west (-x): two
// black roadster bicycles leaning toward the kerb on their prop stands, and behind them a Honda Super Cub delivery
// motorbike upright on its centre stand, its front wheel nosed in between the bicycles' rear wheels.
// Brief: ../plan.ts. They fill x -1.6 to 1.6 and z -0.45 to 0.45. Nothing here is copied from a photograph of
// this kerb: which machines stood here, their colours, loads and lettering are invented.
// Preview: ?preview=fable&object=kerb-bikes&view=front.

// Front toward -x at (x, z), leaning by lean radians toward the kerb.
const parked = (x: number, z: number, lean: number) => new T.Matrix4().makeTranslation(x, 0, z).multiply(new T.Matrix4().makeRotationY(Math.PI)).multiply(new T.Matrix4().makeRotationX(-lean))

export function build(): T.Object3D {
  const k = parts()
  // The road-side bicycle carries a lamp and a rolled cape; the kerb-side one is the shop's, with the big carrier.
  // The strip is narrow: the first has its bars turned toward the road and the second a little toward the kerb, so
  // that neither bars nor carrier reach past it and the grips of the two do not meet.
  roadster(k, parked(-.76, -.295, roadsterLean), { carrier: false, steer: -.3, crank: 2.5, cape: true })
  roadster(k, parked(-.56, .115, roadsterLean), { carrier: true, steer: .12, crank: -.7, cape: false })
  // On its centre stand the motorbike rests on the stand and the front wheel, the rear wheel just clear of the road.
  const tip = new T.Matrix4().makeTranslation(.59, 0, 0).multiply(new T.Matrix4().makeRotationZ(-.02)).multiply(new T.Matrix4().makeTranslation(-.59, 0, 0))
  superCub(k, parked(.67, -.027, 0).multiply(tip), 0)
  const g = k.finish('kerb-bikes')
  // Soft shade on the road under each machine.
  for (const [x, z, w, d] of [[-.76, -.265, 1.9, .5], [-.56, .145, 1.9, .5], [.67, -.027, 2, .62]]) {
    const shade = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), groundShade())
    shade.position.set(x, .012, z)
    shade.name = 'kerb-bikes-shade'
    g.add(shade)
  }
  return g
}
