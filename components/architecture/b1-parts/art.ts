// Painted pictures laid over Building 1 parts (materials/art-wash.ts). Each row names a part, the materials on
// it that take the picture, and the wash.
import * as T from 'three'
import { artWash, type Wash } from '../../../materials/art-wash'

const rows: [part: RegExp, material: RegExp, wash: Wash][] = [
  [/^walls/, /wc-wall/, { name: 'wcwall', tile: [1.6, 2.3], from: [0, 2.9, 0], mean: [.333, .415, .34], amount: .55, grey: true }],
  [/^floor/, /wc-floor/, { name: 'wcfloor', tile: 1.1, mean: [.484, .484, .474], amount: .9, paint: .12 }],
  [/^ceiling/, /wc-ceil/, { name: 'wcceil', tile: 1.3, mean: [.506, .507, .491], amount: .8 }],
  [/^door/, /wc-door/, { name: 'wcdoor', tile: [1, 2.3], from: [0, 2.9, 0], mean: [.426, .562, .573], amount: .42 }],
  [/^basin/, /wc-enamel/, { name: 'wcbasin', tile: .5, mean: [.681, .68, .658], amount: .65 }],
  [/^pan/, /wc-pan/, { name: 'wcpan', tile: .55, mean: [.711, .709, .667], amount: .7 }],
  [/^cistern/, /wc-cistern|wc-flushpaint/, { name: 'wccistern', tile: .5, mean: [.715, .686, .644], amount: .75 }],
  [/^shower/, /wc-galv/, { name: 'wccistern', tile: .5, mean: [.715, .686, .644], amount: .6 }],
  [/^stair-peel/, /peel-paint/, { name: 'stsoffit', tile: 1.4, mean: [.678, .605, .421], amount: .6 }],
  [/^landing-frame/, /frame-paint/, { name: 'stframe', tile: 1.1, mean: [.415, .596, .339], amount: .65 }],
  [/^landing-pipes/, /pipe-iron|pipe-paint/, { name: 'stpipe', tile: .6, mean: [.695, .631, .594], amount: .75 }],
  [/^rail/, /rail-enamel/, { name: 'strail', tile: .5, mean: [.391, .17, .108], amount: .5 }],
  [/^treadskin/, /treadskin/, { name: 'sttread', tile: 1, mean: [.488, .485, .472], amount: .8 }],
]

export function washPart(part: T.Object3D) {
  for (const [name, material, wash] of rows) if (name.test(part.name)) part.traverse(o => {
    if (o instanceof T.Mesh) for (const m of [o.material].flat() as T.Material[]) if (material.test(m.name)) artWash(m, wash)
  })
}
