import * as T from 'three'
import { rod, wire, type XYZ } from '../../../../engine/objects'

// Loose electrical cable: rubber and cloth jackets, and the copper showing where one has been torn off.
const finish = (color: string, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
export const jackets = [
  finish('#1b1a18', .45), finish('#2b2822', .55), finish('#48352b', .6), finish('#6e6a5e', .7),
  finish('#7a3026', .55), finish('#1c2b2a', .5), finish('#8a8470', .75),
]
const copper = finish('#b8743c', .38, .85)

// A torn end at `at`, pointing along `towards`: a stub of inner insulation and fanned strands. Metres.
export function torn(group: T.Object3D, at: XYZ, towards: XYZ, radius: number, random: () => number, floor = -Infinity) {
  const along = new T.Vector3(...towards).normalize(), from = new T.Vector3(...at)
  const point = (v: T.Vector3): XYZ => [v.x, Math.max(floor, v.y), v.z]
  const stub = from.clone().addScaledVector(along, .025)
  rod(group, at, point(stub), radius * .62, jackets[random() < .5 ? 4 : 6], 6)
  for (let i = 0; i < 5; i++) {
    const tip = stub.clone().addScaledVector(along, .018 + random() * .034)
    tip.x += (random() - .5) * .034; tip.y += (random() - .5) * .034; tip.z += (random() - .5) * .034
    const mid = stub.clone().lerp(tip, .5).addScaledVector(along, .006)
    wire(group, [point(stub), point(mid), point(tip)], .0011, copper)
  }
}
