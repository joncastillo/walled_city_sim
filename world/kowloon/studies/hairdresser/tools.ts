import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { clipper } from '../../../../components/props/barber-tools'

// The barber's own kit, left where the last customer finished. All small, all loose.
export function barberTools(room: T.Group, x: number, top: number, r: () => number) {
  const said = sections(room)
  const steel = new T.MeshStandardMaterial({ color: '#b9bcb6', roughness: .28, metalness: .9, envMapIntensity: .8 })
  const black = new T.MeshStandardMaterial({ color: '#1c1b19', roughness: .45, metalness: 0 })
  const red = new T.MeshStandardMaterial({ color: '#9b2a22', roughness: .45, metalness: 0 })
  const wood = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: .6, metalness: 0 })
  const put = (g: T.Object3D, at: [number, number, number], yaw: number) => { g.position.set(...at); g.rotation.y = yaw; room.add(g); return g }

  // Scissors lying half open, one ring red and one black.
  const scissors = new T.Group()
  for (const s of [-1, 1]) {
    const blade = box(scissors, [.055, 0, s * .004], [.11, .0035, .011], steel)
    blade.rotation.y = s * .11
    const shank = box(scissors, [-.02, 0, s * .012], [.06, .004, .008], steel)
    shank.rotation.y = -s * .16
    const ring = new T.Mesh(new T.TorusGeometry(.017, .0045, 6, 18), s > 0 ? red : black)
    ring.rotation.x = Math.PI / 2
    ring.position.set(-.075, 0, s * .026)
    scissors.add(ring)
  }
  rod(scissors, [.0, -.003, 0], [.0, .004, 0], .005, steel, 10)
  put(scissors, [x + .02, top + .005, -.945], .55)

  said('shop-scissors')
  // Two combs and a clipper with its cord.
  for (const [i, z] of [[0, .24], [1, .29]] as const) {
    const comb = new T.Group()
    box(comb, [0, 0, 0], [.14, .004, .03], black)
    for (let k = 0; k < 24; k++) box(comb, [-.066 + k * .0056, 0, -.0225], [.0016, .003, .014], black)
    if (!i) comb.name = 'salon-comb'
    put(comb, [x + .03 - i * .03, top + .003, z], .3 + i * .5)
  }
  said('shop-combs')
  // It lies between the radio and the scissors, its flex hanging over the front edge.
  put(clipper(), [x + .09, top, -1.068], 3.25)
  wire(room, [[x + .179, top + .02, -1.078], [x + .19, top - .03, -1.08], [x + .178, top - .2, -1.072], [x + .172, top - .32, -1.04]], .0038, '#1c1b19')

  said('shop-clippers')
  // A hand mirror face down and a cut-throat razor beside its strop.
  const hand = new T.Group()
  rod(hand, [0, 0, 0], [0, .007, 0], .062, steel, 28)
  rod(hand, [0, .007, 0], [0, .0085, 0], .056, black, 28)
  box(hand, [0, .003, .105], [.022, .008, .09], wood)
  put(hand, [x + .02, .606 + .004, .46], -.3)
  said('shop-hand-mirror')
  const razor = new T.Group()
  box(razor, [0, .006, 0], [.085, .012, .012], wood)
  const blade = box(razor, [.063, .012, .004], [.06, .002, .012], steel)
  blade.rotation.y = .5
  put(razor, [x + .01, top + .006, 1.06], 1.1 + r() * .3)
  const strop = box(room, [x - .08, 1.12, 1.6], [.04, .5, .004], wood)
  strop.rotation.z = .02
  rod(room, [x - .08, 1.38, 1.6], [x - .08, 1.44, 1.6], .012, steel, 8)
  said('shop-razor')
}
