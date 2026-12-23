import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// The tea is weighed out loose: rolled rims and a domed lid on the tin, a bamboo scoop and dry leaves on a paper.
export function teaScoop(g: T.Group, top: number) {
  const r = random(4127), gold = new T.MeshStandardMaterial({ color: '#b89a52', roughness: .34, metalness: .8 })
  for (const y of [.006, .206]) for (const s of [-1, 1]) {
    box(g, [2.83, top + y, 1.58 + s * .071], [.148, .008, .008], gold)
    box(g, [2.83 + s * .071, top + y, 1.58], [.008, .008, .148], gold)
  }
  rod(g, [2.83, top + .21, 1.58], [2.83, top + .228, 1.58], .052, gold, 24)
  const knob = new T.Mesh(new T.SphereGeometry(.014, 12, 8), gold)
  knob.position.set(2.83, top + .236, 1.58)
  g.add(knob)
  box(g, [2.94, top + .001, 1.525], [.11, .002, .085], '#d8ccaa').rotation.y = .3
  rod(g, [2.93, top + .012, 1.54], [2.985, top + .014, 1.49], .0105, '#b79456', 10)
  rod(g, [2.985, top + .014, 1.49], [3.02, top + .02, 1.46], .0045, '#9a7a40', 8)
  const leaf = ['#4f6a2c', '#6a7a34', '#394a20'].map(color => new T.MeshLambertMaterial({ color }))
  for (let i = 0; i < 130; i++) {
    const piece = new T.Mesh(new T.BoxGeometry(.012, .0022, .0028), leaf[i % 3])
    const a = r() * 6.3, d = r() ** 1.4 * .04
    piece.position.set(2.93 + Math.cos(a) * d, top + .004 + (.04 - d) * .25 * r(), 1.53 + Math.sin(a) * d * .7)
    piece.rotation.set(r() - .5, r() * 3, r() - .5)
    g.add(piece)
  }
}
