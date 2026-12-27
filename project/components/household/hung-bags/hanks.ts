import * as T from 'three'
import { rod, wire, random } from '../../../../engine/objects'
import { plain } from '../worn-kit'

// Twisted hanks of cord and yarn hung in loops, as the panorama drawing shows them beside the bags. Each is three
// plies of fine cord laid round one another, tied at the neck and banded with red paper.
export function hank(colour: string, drop: number) {
  const g = new T.Group(), cord = plain(colour, .95), shade = plain('#' + new T.Color(colour).multiplyScalar(.78).getHexString(), .95)
  for (let ply = 0; ply < 3; ply++) for (let strand = 0; strand < 5; strand++) {
    const a = strand / 5 * Math.PI * 2
    const points = Array.from({ length: 22 }, (_, k) => {
      const t = k / 21, turn = t * Math.PI * 3.2 + ply * Math.PI * 2 / 3, fat = .25 + .75 * Math.sin(Math.PI * (.08 + t * .84)) ** .5
      const lie = a + t * 7
      return new T.Vector3(
        Math.cos(turn) * .027 * fat + Math.cos(lie) * .014 * fat, -.06 - t * drop + Math.sin(lie) * .004,
        .07 + Math.sin(turn) * .022 * fat + Math.sin(lie) * .014 * fat)
    })
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 44, .0072, 5), strand % 3 ? cord : shade))
  }
  for (const y of [-.062, -.06 - drop]) {
    const tie = new T.Mesh(new T.TorusGeometry(.02, .007, 8, 18), shade)
    tie.rotation.x = Math.PI / 2
    tie.position.set(0, y, .07)
    g.add(tie)
  }
  const band = new T.Mesh(new T.CylinderGeometry(.05, .05, .055, 24, 1, true).scale(1, 1, .88), plain('#9c2b22', .75))
  band.position.set(0, -.06 - drop * .5, .07)
  band.material.side = T.DoubleSide
  g.add(band)
  wire(g, [[-.012, -.062, .07], [-.006, -.02, .048], [0, .006, .033], [.006, -.02, .048], [.012, -.062, .07]], .0048, cord)
  return g
}

export function hungHanks(count = 3, seed = 5) {
  const g = new T.Group(), r = random(seed), span = count * .2
  rod(g, [-span / 2, 0, .012], [span / 2, 0, .012], .014, '#6a4a2a', 8)
  for (let i = 0; i < count; i++) {
    const one = hank(['#cdbf98', '#9a7a48', '#b8a478', '#8a8a76'][(i + seed) % 4], .4 + r() * .1)
    one.position.x = -span / 2 + .1 + i * .2
    g.add(one)
    rod(g, [one.position.x, 0, 0], [one.position.x, .006, .04], .004, '#55524a', 6)
  }
  return g
}
