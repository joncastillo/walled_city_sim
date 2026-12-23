import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// A knob broken off to sell small, its pale cut face up, a paring knife and dried earth on the sieve.
export function cutGinger(g: T.Group, x: number, y: number, z: number) {
  const r = random(901)
  const skin = new T.MeshLambertMaterial({ color: '#b99660' }), cut = new T.MeshLambertMaterial({ color: '#f0dc8a', emissive: '#2a2408' })
  for (const [dx, dz, turn] of [[.052, -.055, .4], [.018, -.068, -.9], [.066, -.022, 1.8]] as const) {
    const knob = new T.Mesh(new T.CylinderGeometry(.013, .017, .03, 9), [skin, cut, skin])
    knob.position.set(x + dx, y + .022, z + dz)
    knob.rotation.set(.3, turn, .2)
    g.add(knob)
  }
  rod(g, [x - .02, y + .014, z - .07], [x + .025, y + .02, z - .088], .0065, '#5a3a22', 8)
  box(g, [x + .048, y + .022, z - .097], [.055, .002, .012], '#c4c8c0').rotation.y = .38
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .088
    box(g, [x + Math.cos(a) * d, y + .007 + r() * .004, z + Math.sin(a) * d], [.004, .003, .004], i % 3 ? '#4a3420' : '#7a5c36')
  }
}
