import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { basket, puddle, scrap, wad } from '../ground'
import { contact } from './contact'
import { filmBag, type Obstacle } from './film-bag'
import { loosePage } from './scraps'

// Gutter silt and grit under the heap: a damp skin of fine dirt over the road and loose stones standing in it.
let silt: T.Material | undefined, stones: T.Material | undefined
function gutterGrit(r: () => number) {
  const g = new T.Group()
  silt ??= new T.MeshStandardMaterial({ roughness: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(1024, 256, c => {
      const s = random(631)
      for (let i = 0; i < 26000; i++) {
        // Thickest along the middle and toward the kerb, thinning to separate specks.
        const x = 512 + (s() + s() - 1) * 510, y = 150 + (s() + s() + s() - 1.5) * 90
        c.fillStyle = ['#15120d', '#2b251a', '#4a4030', '#1d1c17', '#77705e', '#35302a'][Math.floor(s() * 6)]
        c.globalAlpha = .25 + s() * .6
        c.beginPath(); c.ellipse(x, y, .5 + s() * s() * 3.5, .5 + s() * 2, s() * 6.3, 0, 7); c.fill()
      }
    }) })
  const skin = new T.Mesh(new T.PlaneGeometry(3.9, .72).rotateX(-Math.PI / 2), silt)
  skin.position.set(0, .0046, -.075)
  g.add(skin)
  const chip = new T.TetrahedronGeometry(1), chips: T.BufferGeometry[] = [], at = new T.Object3D()
  for (let i = 0; i < 900; i++) {
    const size = .0016 + r() ** 3 * .0065
    at.position.set((r() + r() - 1) * 1.9, .0046 + size * .2, .26 - r() ** 1.6 * .6)
    at.rotation.set(r() * 6, r() * 6, r() * 6)
    at.scale.set(size * (1 + r() * .7), size * .55, size)
    at.updateMatrix()
    chips.push(chip.clone().applyMatrix4(at.matrix))
  }
  stones ??= new T.MeshStandardMaterial({ color: '#4d483d', roughness: .55, flatShading: true })
  g.add(new T.Mesh(mergeGeometries(chips), stones))
  return g
}

// White film bags knotted and slumped on the road against the kerb, with sodden paper and card trailing along the
// gutter. +Z is toward the kerb, whose face is about z .3; the heap is at the origin on the road surface.
export function kerbHeap() {
  const all = new T.Group(), r = random(611)
  // The gutter runs wet along the kerb: a long sheet of dark water under everything, breaking into pools.
  // Soaked asphalt spreads a hand or two beyond the standing water.
  for (const [x, z, wide, long, y] of [[.1, .02, 3.6, .9, .011], [-1.9, .14, 2, .5, .0106], [2.2, .1, 2.2, .55, .0114]]) {
    const soaked = contact(all, wide, long, y)
    soaked.position.set(x, y, z)
  }
  for (const [x, z, wide, long, seed] of [[.15, .09, 3.1, .42, 613], [-1.95, .17, 1.5, .24, 617], [2.1, .14, 1.7, .3, 619], [.05, -.16, 1.3, .55, 623]]) {
    const wet = puddle(wide, long, seed, 2.2)
    wet.position.set(x, .012 + (seed - 613) * .0001, z)
    all.add(wet)
  }
  contact(all, 1.5, .5, .0185).position.set(-.02, .0185, .02)
  all.add(gutterGrit(r))
  // The bags lean on each other: the big ones at the back against the kerb, smaller ones spilled in front,
  // two riding on top. x, y lift, z, size, squash, tint and whether still knotted (two have burst).
  const tints = ['#eeeee8', '#e4e0d0', '#e8ebea', '#bdbaae'], contents = ['#8a8f68', '#9c7450', '#6d7488', '#a8564a']
  const lie: [number, number, number, number, number, number, boolean][] = [
    [-.34, 0, .1, 1.05, .8, 0, true], [.04, 0, .13, 1.15, .95, 1, true], [.39, 0, .07, .9, .75, 2, true], [-.13, 0, -.13, .8, .6, 2, false],
    [-.19, .3, .08, .76, .8, 0, true], [.23, .3, .09, .66, .85, 3, true], [-.63, 0, .04, .7, .55, 1, true], [.68, 0, .1, .62, .6, 0, false],
    [-1.12, 0, .12, .52, .5, 3, true], [1.18, 0, .08, .48, .5, 2, true],
  ]
  // The cane basket lies clear in front; the bags keep out of it.
  const cane = basket(.105, .17)
  cane.position.set(.3, 0, -.25)
  cane.rotation.set(-.35, 0, 1.42)
  cane.position.y = .014 - new T.Box3().setFromObject(cane).min.y
  cane.updateMatrixWorld()
  // Its woven foot, just above the ground end of the stakes.
  const foot = new T.Mesh(new T.CylinderGeometry(.07, .07, .006, 22), new T.MeshStandardMaterial({ color: '#4e3619', roughness: .6 }))
  foot.position.y = .012
  cane.add(foot)
  cane.updateMatrixWorld()
  const reed = new T.Vector3()
  const taken: Obstacle[] = [p => {
    cane.worldToLocal(reed.copy(p))
    return reed.y > -.02 && reed.y < .19 && Math.hypot(reed.x, reed.z) < .125
  }]
  const feet: [number, number, number][] = []
  for (const [i, [x, lift, z, size, squash, tint, tied]] of lie.entries()) {
    const half: [number, number, number] = [size * (.16 + r() * .04), size * squash * .16, size * (.14 + r() * .03)]
    const floor = .019 + i * .0003
    taken.push(filmBag(all, {
      at: new T.Vector3(x, floor + lift + half[1] * .78, z), half, tint: tints[tint], inside: contents[(i * 3 + 1) % 4], tied, floor,
      turn: new T.Euler((r() - .5) * (lift ? .9 : .35), r() * 6.3, (r() - .5) * (lift ? .9 : .35)), dropped: lift > 0,
      bare: !lift && lie.some(([a, up, b, s]) => up > 0 && Math.hypot(x - a, z - b) < (size + s) * .13),
    }, taken, r))
    if (!lift) feet.push([x, z, Math.max(half[0], half[2]) * 1.2])
    if (!lift) contact(all, half[0] * 2.7, half[2] * 2.7, .0122 + i * .00025).position.set(x, .0122 + i * .00025, z)
  }
  // Litter lies round the bags and basket, never through them.
  const clear = (x: number, z: number, wide: number) =>
    !feet.some(([a, b, far]) => Math.hypot(x - a, z - b) < far + wide) && Math.hypot(x - .22, z + .25) > .15 + wide
  for (let i = 0; i < 46; i++) {
    const size = .018 + r() * r() * .05
    const paper = wad(size, ['#d8d6cc', '#c7bfa6', '#8b7a5c', '#d8d6cc', '#777468'][i % 5], 6100 + i, i % 9 === 0)
    paper.position.set((r() - .5) * (i < 20 ? 1 : 2.8), .006, .1 - r() * r() * .5)
    paper.rotation.y = r() * 6
    if (clear(paper.position.x, paper.position.z, size * 1.6)) all.add(paper)
  }
  // Newspaper sheets plastered down in the wet in front of and between the bags.
  for (const [x, z, turn] of [[-.82, -.24, .5], [.88, -.2, 2.4], [1.55, .08, 4.1], [-1.55, .06, 1.3], [-.2, -.46, .2]]) {
    const page = new T.Group()
    loosePage(page, r)
    page.position.set(x, .012, z)
    page.rotation.y = turn
    all.add(page)
  }
  for (let i = 0; i < 130; i++) {
    const s = scrap((['paper', 'paper', 'crumbs', 'wrapper', 'card', 'crumbs', 'stick', 'film'] as const)[i % 8], 6200 + i)
    const x = (r() - .5) * (i < 50 ? 1.6 : 4.4)
    s.position.set(x, .006, .12 - r() ** 2 * .65)
    s.rotation.y = r() * 6
    if (clear(s.position.x, s.position.z, .09)) all.add(s)
  }
  // A split cane basket tipped on its side at the foot of the bags, as in the middle of the photographed heap.
  all.add(cane)
  return all
}
