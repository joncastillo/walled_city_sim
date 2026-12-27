import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { rod, wire } from '../../../../../engine/objects'
import { clipper, comb, combFinish, handMirror, razor, scissors, strop } from '../../../../components/props/barber-tools'

// The barber's own kit, left where the last customer finished. All small, all loose.
export function barberTools(room: T.Group, x: number, top: number, r: () => number) {
  const said = sections(room)
  const steel = new T.MeshStandardMaterial({ color: '#b9bcb6', roughness: .28, metalness: .9, envMapIntensity: .8 })
  const put = (g: T.Object3D, at: [number, number, number], yaw: number) => { g.position.set(...at); g.rotation.y = yaw; room.add(g); return g }

  // Scissors lying half open, clear of the roller tray.
  put(scissors(), [x + .035, top, -.972], .12)

  said('shop-scissors')
  // Two combs and a clipper with its cord.
  for (const [i, z] of [[0, .52], [1, .585]] as const) {
    const one = comb(combFinish(i ? 'tortoise' : 'black'), .175 - i * .02, .032 + i * .006, .004, i ? 0 : 5)
    if (!i) one.name = 'salon-comb'
    put(one, [x + .02 - i * .02, top, z], .12 - i * .3)
  }
  said('shop-combs')
  // It lies between the radio and the scissors, its flex hanging over the front edge.
  put(clipper(), [x + .09, top, -1.068], 3.25)
  wire(room, [[x + .179, top + .02, -1.078], [x + .19, top - .03, -1.08], [x + .178, top - .2, -1.072], [x + .172, top - .32, -1.04]], .0038, '#1c1b19')

  said('shop-clippers')
  // A hand mirror face down and a cut-throat razor beside its strop.
  put(handMirror(), [x - .035, top, .79], Math.PI / 2 - .25)
  said('shop-hand-mirror')
  put(razor(), [x + .08, top, -.37], 1.25 + r() * .1)
  const hung = strop(.4)
  put(hung, [x - .075, 1.44, 1.6], 0)
  rod(room, [x - .165, 1.44, 1.6], [x - .075, 1.44, 1.6], .0045, steel, 8)
  said('shop-razor')
}
