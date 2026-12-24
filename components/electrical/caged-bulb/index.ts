import * as T from 'three'
import { box, rod, wire } from '../../../engine/objects'

// A bare bulb under a small enamel shade, inside a wire guard. Origin at the middle of the glass.
// `reach` is the length of the bracket back to the wall along +x.
export function cagedBulb(reach = .2) {
  const g = new T.Group(), iron = '#2b2723', radius = .105
  const glass = new T.Mesh(new T.LatheGeometry([[0, -.062], [.03, -.054], [.048, -.028], [.047, -.004], [.032, .022], [.022, .04]]
    .map(([x, y]) => new T.Vector2(x, y)), 18), new T.MeshBasicMaterial({ color: '#ffe0a6' }))
  g.add(glass)
  rod(g, [0, .038, 0], [0, .092, 0], .027, '#5a4a32', 14)
  const shade = new T.Mesh(new T.LatheGeometry([[.03, .088], [.06, .082], [.125, .048], [.132, .04]].map(([x, y]) => new T.Vector2(x, y)), 24),
    new T.MeshStandardMaterial({ color: '#3e5a4c', roughness: .4, metalness: .35, side: T.DoubleSide, emissive: '#5a4018', emissiveIntensity: .5 }))
  g.add(shade)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    wire(g, [[c * radius, .055, s * radius], [c * radius * .96, -.02, s * radius * .96], [c * radius * .66, -.082, s * radius * .66], [0, -.105, 0]], .0032, iron)
  }
  for (const [y, r] of [[.05, radius], [-.03, radius * .92], [-.083, radius * .63]] as const) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .0035, 6, 32), new T.MeshLambertMaterial({ color: iron }))
    ring.rotation.x = Math.PI / 2
    ring.position.y = y
    g.add(ring)
  }
  // Conduit arm, back plate and the slack flex.
  wire(g, [[0, .09, 0], [0, .15, 0], [.06, .17, 0], [reach, .17, 0]], .011, '#4a443c')
  box(g, [reach, .15, 0], [.02, .13, .1], '#6a5a44')
  for (const y of [.105, .195]) rod(g, [reach - .008, y, .03], [reach - .02, y, .03], .007, iron, 8)
  wire(g, [[0, .1, .012], [.07, .12, .02], [reach - .02, .06, .03], [reach - .012, -.3, .035]], .0045, '#161412')
  // Cobweb slung between the arm and the guard, and moths that settled on the shade and stayed.
  for (let i = 0; i < 6; i++) wire(g, [[.012 + i * .012, .165, 0], [.04 + i * .009, .11 - i * .004, (i % 2 ? .02 : -.02)], [radius * .9, .056, (i - 3) * .016]], .0006, '#8f8a7c')
  for (const [a, r] of [[.6, .085], [2.4, .1], [4.1, .07]]) box(g, [Math.cos(a) * r, .088 - (r - .06) * .56, Math.sin(a) * r], [.017, .003, .009], '#7a6a50').rotation.y = a * 2
  return g
}
