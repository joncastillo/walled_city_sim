import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// A knob broken off to sell small, its pale cut face up, a paring knife and dried earth on the sieve.
export function cutGinger(g: T.Group, x: number, y: number, z: number) {
  const r = random(901)
  const skin = new T.MeshLambertMaterial({ color: '#b99660' }), cut = new T.MeshLambertMaterial({ color: '#f0dc8a', emissive: '#2a2408' })
  // One material to a mesh: the street's merging passes drop a mesh that carries several.
  for (const [dx, dz, turn] of [[.052, -.055, .4], [.018, -.068, -.9], [.066, -.022, 1.8]] as const) {
    const knob = new T.Group()
    knob.position.set(x + dx, y + .018, z + dz)
    knob.rotation.set(.3, turn, .2)
    knob.add(new T.Mesh(new T.CylinderGeometry(.012, .016, .026, 9, 3), skin))
    const face = new T.Mesh(new T.CircleGeometry(.0115, 9).rotateX(-Math.PI / 2), cut)
    face.position.y = .0133
    knob.add(face)
    g.add(knob)
  }
  rod(g, [x - .02, y + .012, z - .07], [x + .025, y + .013, z - .088], .0065, '#5a3a22', 8)
  box(g, [x + .048, y + .013, z - .097], [.055, .002, .012], '#c4c8c0').rotation.y = .38
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .088
    box(g, [x + Math.cos(a) * d, y + .007 + r() * .004, z + Math.sin(a) * d], [.004, .003, .004], i % 3 ? '#4a3420' : '#7a5c36')
  }
}
