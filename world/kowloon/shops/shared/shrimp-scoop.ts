import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

// A tin scoop left in the middle bin, brown paper bags beside it and shrimps spilt on the shelf lip.
export function shrimpScoop(g: T.Group, y: number) {
  const r = random(7717), tin = new T.MeshStandardMaterial({ color: '#b9bbb2', roughness: .32, metalness: .85, side: T.DoubleSide })
  const scoop = new T.Group()
  const bowl = new T.Mesh(new T.CylinderGeometry(.033, .028, .085, 18, 1, true, 0, Math.PI), tin)
  bowl.rotation.set(0, 0, Math.PI / 2)
  scoop.add(bowl, new T.Mesh(new T.CircleGeometry(.033, 16, Math.PI, Math.PI), tin))
  scoop.children[1].position.set(.042, 0, 0)
  scoop.children[1].rotation.y = Math.PI / 2
  rod(scoop, [.042, -.008, 0], [.105, .012, 0], .008, '#8c6a3e', 10)
  scoop.position.set(-.075, y + .2, .04)
  scoop.rotation.set(0, .35, .3)
  g.add(scoop)
  const shrimp = ['#c4623a', '#d98a52', '#a94a2a'].map(color => new T.MeshLambertMaterial({ color }))
  for (let i = 0; i < 46; i++) {
    const piece = new T.Mesh(new T.TorusGeometry(.0075, .0032, 5, 7, 3.6), shrimp[i % 3])
    piece.position.set(-.178 - r() * .01, y + .004, (r() < .6 ? -.12 : .14) + (r() - .5) * .12)
    piece.rotation.set(-Math.PI / 2 + (r() - .5) * .4, 0, r() * 6.3)
    g.add(piece)
  }
  for (let i = 0; i < 4; i++) box(g, [-.172, y + .003 + i * .0025, .322], [.075, .002, .095], i % 2 ? '#a88457' : '#bc9b6c').rotation.y = (r() - .5) * .3
}
