import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { jarLid } from '../../retail/jar-lid'

// A shouldered glass jar of twist-wrapped sweets under a red tin lid. Metres. The pivot is the middle of the base.
const radius = .072, height = .19

function glass() {
  const profile = [[0, .004], [radius * .9, .004], [radius * .9, 0], [radius * .98, .004], [radius, .014], [radius, height * .72],
    [radius * .97, height * .8], [radius * .78, height * .88], [radius * .72, height * .91], [radius * .74, height * .93], [radius * .72, height]]
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40)
  const finish = new T.MeshStandardMaterial({ color: '#cfe4da', transparent: true, opacity: .2, depthWrite: false,
    roughness: .04, metalness: 0, envMapIntensity: 2.2 })
  return new T.Mesh(geometry, finish)
}

// A boiled sweet in its wrapper: a plump middle and a flared twist at each end.
function sweet() {
  const middle = new T.SphereGeometry(.0105, 10, 7).scale(1.35, .9, .9).toNonIndexed()
  const ends = [-1, 1].map(side => new T.ConeGeometry(.0085, .012, 7, 1, true).scale(1, 1, .35)
    .rotateZ(side * Math.PI / 2).translate(side * .019, 0, 0).toNonIndexed())
  return mergeGeometries([middle, ...ends])
}

export function sweetJar(seed = 5) {
  const g = new T.Group(), r = random(seed), one = sweet()
  const tints = ['#d8402c', '#f0c040', '#4a9a58', '#f4efe2'], heaps: T.BufferGeometry[][] = tints.map(() => [])
  const turn = new T.Matrix4(), angle = new T.Euler()
  // Layers of sweets, dropped in at every angle.
  for (let layer = 0; layer < 7; layer++) for (let i = 0; i < 15; i++) {
    const ring = i < 10 ? radius - .022 : radius * .35, a = i * (i < 10 ? .628 : 1.256) + layer * .9 + r() * .3
    turn.makeRotationFromEuler(angle.set((r() - .5) * 1.2, -a + Math.PI / 2 + (r() - .5), (r() - .5) * 1.1))
    turn.setPosition(Math.cos(a) * ring, .016 + layer * .0168 + (r() - .5) * .008, Math.sin(a) * ring)
    heaps[Math.floor(r() * 4)].push(one.clone().applyMatrix4(turn))
  }
  for (const [i, list] of heaps.entries())
    g.add(new T.Mesh(mergeGeometries(list), shopFinish('sweetwrap', .28, .15, tints[i], 1)))
  g.add(glass())
  const lid = jarLid(radius * .75, .026)
  lid.position.y = height - .006
  g.add(lid)
  return g
}
