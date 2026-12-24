import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'
import { banyan, crown, cypress, hibiscus, privet } from './foliage'

// Cut oil drum with rolled hoops and a lip, filled with soil, standing on two bricks so it can drain.
function drum(g: T.Group, x: number, z: number, radius: number, tall: number, paint: T.Material, seed: number) {
  const r = random(seed), soil = oldConcrete('#4a3a29', 41), brick = oldConcrete('#96583c', 42), lift = .045
  const profile = [[radius * .94, 0], [radius, .012]]
  for (const h of [.34, .68]) profile.push([radius, tall * h - .022], [radius * 1.045, tall * h], [radius, tall * h + .022])
  profile.push([radius, tall - .014], [radius * 1.04, tall - .006], [radius * 1.03, tall], [radius * .95, tall - .004], [radius * .94, tall - .07])
  const shell = new T.Mesh(new T.LatheGeometry(profile.map(([px, py]) => new T.Vector2(px, py)), 32), paint)
  shell.position.set(x, lift, z)
  g.add(shell)
  const earth = new T.Mesh(new T.CircleGeometry(radius * .95, 24).rotateX(-Math.PI / 2), soil)
  earth.position.set(x, lift + tall - .045, z)
  g.add(earth)
  for (let i = 0; i < 22; i++) {
    const a = r() * 6.3, far = Math.sqrt(r()) * radius * .82
    const clod = new T.Mesh(new T.IcosahedronGeometry(.007 + r() * .014, 0), i % 4 ? soil : brick)
    clod.position.set(x + Math.cos(a) * far, lift + tall - .042, z + Math.sin(a) * far)
    g.add(clod)
  }
  for (const s of [-1, 1]) {
    const block = new T.Mesh(new RoundedBoxGeometry(.07, lift, .15, 1, .006), brick)
    block.position.set(x + s * radius * .6, lift / 2, z)
    block.rotation.y = (r() - .5) * .5
    g.add(block)
  }
  const stain = floorMark(radius * 3.2, radius * 3, '70,52,30', .5, seed)
  stain.position.set(x, .002, z + radius * .25)
  const shade = contactShadow(radius * 2.7, radius * 2.7)
  shade.position.set(x, .004, z)
  g.add(stain, shade)
  return lift + tall - .045
}

// P62: the roof garden, shrubs on thin trunks in oil drums and a trough, an aerial among them and a low rail.
export function roofGarden() {
  const g = new T.Group(), r = random(62)
  const bark = oldConcrete('#5c4a36', 51), iron = paintedSteel('#4d4a42', 1.6, 17), mast = paintedSteel('#8d908c', .8, 18)
  const trunk = (from: XYZ, to: XYZ, thick: number) => {
    const bend: XYZ = [(from[0] + to[0]) / 2 + .035, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2 + .015]
    rod(g, from, bend, thick, bark, 9)
    rod(g, bend, to, thick * .74, bark, 9)
    const knot = new T.Mesh(new T.SphereGeometry(thick * .98, 8, 6), bark)
    knot.position.set(...bend)
    g.add(knot)
    // Roots showing at the foot.
    for (let i = 0; i < 4; i++) rod(g, [from[0], from[1] + .045, from[2]], [from[0] + Math.cos(i * 1.7) * .07, from[1], from[2] + Math.sin(i * 1.7) * .07], thick * .3, bark, 5)
  }
  // Left to right: a bushy hibiscus, a tall round banyan and a narrow cypress.
  const green = paintedSteel('#5d7a6a', 2, 13), blue = paintedSteel('#4f6c82', 2.4, 14), red = paintedSteel('#8a4a38', 1.6, 15)
  let soil = drum(g, -1.08, -.02, .17, .34, green, 5)
  trunk([-1.08, soil, -.02], [-1.1, .76, 0], .026)
  crown(g, hibiscus, bark, [-1.1, .72, 0], [-1.1, .94, 0], .3, .32, 92, 621)
  soil = drum(g, -.52, -.05, .19, .42, blue, 6)
  trunk([-.52, soil, -.05], [-.54, 1.2, -.02], .033)
  crown(g, banyan, bark, [-.54, 1.14, -.02], [-.54, 1.48, -.02], .38, .37, 130, 622)
  soil = drum(g, 1.04, -.04, .18, .36, red, 7)
  trunk([1.04, soil, -.04], [1.04, .55, -.04], .024)
  rod(g, [1.04, .55, -.04], [1.04, 1.45, -.04], .012, bark, 6)
  // The cypress is a spire of short tiers, each narrower than the one below.
  for (let i = 0; i < 7; i++) {
    const y = .62 + i * .135
    crown(g, cypress, bark, [1.04, y - .08, -.04], [1.04, y, -.04], .19 - i * .022, .13, 40 - i * 3, 630 + i)
  }
  // A cast trough of low shrubs across the front.
  const cast = oldConcrete('#918672', 43)
  const trough = new T.Mesh(new RoundedBoxGeometry(1.3, .2, .28, 2, .016), cast)
  trough.position.set(.14, .13, .04)
  g.add(trough)
  const bed = new T.Mesh(new T.PlaneGeometry(1.22, .21).rotateX(-Math.PI / 2), oldConcrete('#4a3a29', 41))
  bed.position.set(.14, .232, .04)
  g.add(bed)
  for (const x of [-.4, .68]) {
    const foot = new T.Mesh(new RoundedBoxGeometry(.1, .03, .28, 1, .006), cast)
    foot.position.set(x, .015, .04)
    g.add(foot)
  }
  const shade = contactShadow(1.5, .44)
  shade.position.set(.14, .004, .04)
  g.add(shade)
  for (let i = 0; i < 6; i++) {
    const x = -.38 + i * .21, high = .4 + r() * .24
    crown(g, i % 3 === 1 ? hibiscus : privet, bark, [x, .22, .04], [x + (r() - .5) * .06, high, .04], .11 + r() * .04, .1 + r() * .07, 26, 640 + i)
  }
  // Fallen leaves round the foot of it all.
  for (let i = 0; i < 70; i++) {
    const leaf = new T.Mesh(new T.CircleGeometry(.018 + r() * .016, 5).scale(1, .55, 1), oldTimber(i % 2 ? '#8c7234' : '#6e5a30', 52 + i % 2))
    leaf.rotation.set(-Math.PI / 2 + (r() - .5) * .3, 0, r() * 6)
    leaf.position.set(-1.35 + r() * 2.7, .006 + r() * .004, -.2 + r() * .55)
    g.add(leaf)
  }
  // Two aerials lashed up among the branches.
  for (const [x, h, z] of [[-.16, 1.42, -.24], [.56, 1.14, -.22]]) {
    rod(g, [x, 0, z], [x, h, z], .011, mast, 7)
    rod(g, [x, h - .34, z + .012], [x, h - .02, z + .012], .006, mast, 5)
    for (let i = 0; i < 5; i++) rod(g, [x - .15 + i * .008, h - .03 - i * .07, z + .02], [x + .15 - i * .008, h - .03 - i * .07, z + .02], .0048, mast, 6)
    wire(g, [[x, h - .2, z], [x + .05, h * .5, z + .02], [x + .02, .2, z + .04], [x + .22, .008, z + .12]], .004, '#1c1b19')
    const foot = new T.Mesh(new RoundedBoxGeometry(.11, .06, .11, 1, .008), cast)
    foot.position.set(x, .03, z)
    g.add(foot)
  }
  // The rail: posts on bolted feet, two bars, thin uprights, tied where it has broken.
  for (const x of [-1.32, -.44, .44, 1.32]) {
    rod(g, [x, 0, .27], [x, .525, .27], .014, iron, 8)
    const plate = new T.Mesh(new T.BoxGeometry(.07, .008, .07), iron)
    plate.position.set(x, .004, .27)
    g.add(plate)
  }
  for (const y of [.14, .5]) rod(g, [-1.335, y, .27], [1.335, y, .27], .01, iron, 8)
  for (let x = -1.21; x < 1.25; x += .11) rod(g, [x, .14, .27], [x + (Math.abs(x - .2) < .05 ? .05 : 0), .5, .27], .0055, iron, 6)
  wire(g, [[.18, .44, .28], [.23, .47, .262], [.2, .5, .28], [.17, .48, .262]], .0032, '#7a6a52')
  return joined(g)
}
