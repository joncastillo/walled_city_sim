import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { floorMark, joined, oldConcrete, paintedSteel } from './finish'
import { banyan, crown, cypress, fallenLeaf, hibiscus, privet } from './foliage'

type Height = (x: number, z: number) => number
// Small lumps of dug-over soil.
const lumps: Height = (x, z) => Math.sin(x * 131 + z * 57) * Math.sin(z * 97 - x * 43)

// Soil with a broken surface: a flat shape lifted point by point, with crumbs and bits of brick lying on it.
function soilBed(g: T.Group, flat: T.BufferGeometry, x: number, z: number, height: Height, soil: T.Material) {
  flat.rotateX(-Math.PI / 2)
  const at = flat.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, height(at.getX(i), at.getZ(i)))
  flat.computeVertexNormals()
  const bed = new T.Mesh(flat, soil)
  bed.position.set(x, 0, z)
  g.add(bed)
}
function crumbs(g: T.Group, count: number, spot: () => [number, number], x: number, z: number, height: Height, r: () => number, soil: T.Material, grit: T.Material) {
  for (let i = 0; i < count; i++) {
    const [dx, dz] = spot(), clod = new T.Mesh(new T.IcosahedronGeometry(.004 + r() * r() * .014, 0), i % 6 ? soil : grit)
    clod.position.set(x + dx, height(dx, dz) + .002, z + dz)
    clod.rotation.set(r() * 3, r() * 3, r() * 3)
    clod.scale.y = .6
    g.add(clod)
  }
}

// A crooked, ridged stem, thick at the foot and thinning upward.
function stem(g: T.Group, points: XYZ[], foot: number, tip: number, bark: T.Material, seed: number) {
  const r = random(seed), curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), steps = 18, sides = 9
  const tube = new T.TubeGeometry(curve, steps, 1, sides, false), at = tube.attributes.position
  const ridge = Array.from({ length: sides }, () => .82 + r() * .36), centre = new T.Vector3(), v = new T.Vector3()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    curve.getPointAt(t, centre)
    // A flare where it leaves the soil, and a swelling here and there where a branch was cut.
    const thick = (foot + (tip - foot) * t) * (1 + .5 * Math.max(0, 1 - t * 7)) * (i % 5 === 3 ? 1.18 : 1)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      v.fromBufferAttribute(at, k).sub(centre).multiplyScalar(thick * ridge[j % sides]).add(centre)
      at.setXYZ(k, v.x, v.y, v.z)
    }
  }
  tube.computeVertexNormals()
  g.add(new T.Mesh(tube, bark))
}

// Cut oil drum with rolled hoops and a lip, filled with soil, standing on two bricks so it can drain.
function drum(g: T.Group, x: number, z: number, radius: number, tall: number, paint: T.Material, seed: number) {
  const r = random(seed), soil = oldConcrete('#4a3a29', 41), brick = oldConcrete('#96583c', 42), lift = .045
  const profile = [[radius * .94, 0], [radius, .012]]
  for (const h of [.34, .68]) profile.push([radius, tall * h - .022], [radius * 1.045, tall * h], [radius, tall * h + .022])
  profile.push([radius, tall - .014], [radius * 1.04, tall - .006], [radius * 1.03, tall], [radius * .95, tall - .004], [radius * .94, tall - .07])
  const shell = new T.Mesh(new T.LatheGeometry(profile.map(([px, py]) => new T.Vector2(px, py)), 32), paint)
  shell.position.set(x, lift, z)
  g.add(shell)
  // Heaped a little round the stem, meeting the drum's wall at its edge.
  const wall = radius * .95, level = lift + tall - .045
  const heap: Height = (dx, dz) => {
    const inside = Math.max(0, 1 - (dx * dx + dz * dz) / (wall * wall))
    return level + (.016 + .006 * lumps(dx, dz)) * inside
  }
  soilBed(g, new T.RingGeometry(.001, wall, 32, 7), x, z, heap, soil)
  crumbs(g, 44, () => {
    const a = r() * 6.3, far = Math.sqrt(r()) * radius * .84
    return [Math.cos(a) * far, Math.sin(a) * far]
  }, x, z, heap, r, soil, brick)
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
    const part = (t: number, dx: number, dz: number): XYZ => [from[0] + (to[0] - from[0]) * t + dx, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + dz]
    stem(g, [from, part(.3, .03, -.008), part(.62, .012, .024), to], thick, thick * .66, bark, Math.round(thick * 9000))
    // A second, thinner shoot from the same stool.
    stem(g, [[from[0] - .012, from[1], from[2] + .01], part(.35, -.05, .03), part(.8, -.07, .015)], thick * .5, thick * .24, bark, Math.round(thick * 7000))
    // Roots showing at the foot, diving back into the soil.
    for (let i = 0; i < 5; i++) {
      const a = i * 1.31 + thick * 90, reach = .055 + (i % 3) * .018
      stem(g, [[from[0], from[1] + .05, from[2]], [from[0] + Math.cos(a) * reach * .55, from[1] + .022, from[2] + Math.sin(a) * reach * .55],
        [from[0] + Math.cos(a + .25) * reach, from[1] + .004, from[2] + Math.sin(a + .25) * reach]], thick * .36, thick * .12, bark, 70 + i)
    }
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
  // Hollow, with a thick rim standing above the soil. The bevel adds .006 round the walls and .004 at both ends.
  const outline = (w: number, d: number) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, y]) => new T.Vector2(x / 2, y / 2))
  const section = new T.Shape(outline(1.288, .268))
  section.holes.push(new T.Path(outline(1.232, .222).reverse()))
  const shell = new T.ExtrudeGeometry(section, { depth: .192, bevelSize: .006, bevelThickness: .004, bevelSegments: 2 })
  const trough = new T.Mesh(shell.rotateX(-Math.PI / 2), cast)
  trough.position.set(.14, .034, .04)
  g.add(trough)
  const earth = oldConcrete('#4a3a29', 41), level: Height = (x, z) => .214 + .008 * lumps(x, z)
  soilBed(g, new T.PlaneGeometry(1.222, .212, 60, 10), .14, .04, level, earth)
  crumbs(g, 90, () => [(r() - .5) * 1.18, (r() - .5) * .18], .14, .04, level, r, earth, oldConcrete('#96583c', 42))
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
  // Fallen leaves round the foot of it all, thickest under the pots, none inside a brick, foot or post.
  const dry: [string, string][] = [['#8c7234', '#c0a464'], ['#6a4c28', '#9c7c4c'], ['#7a7430', '#aca45c']]
  // Bricks, trough feet and aerial feet, as [x, z, half width, half depth].
  const blocks = [[-1.182, -.02, .08, .09], [-.978, -.02, .08, .09], [-.634, -.05, .08, .09], [-.406, -.05, .08, .09], [.932, -.04, .08, .09], [1.148, -.04, .08, .09],
    [-.4, .04, .08, .17], [.68, .04, .08, .17], [-.16, -.24, .085, .085], [.56, -.22, .085, .085], [-1.32, .27, .06, .06], [-.44, .27, .06, .06], [.44, .27, .06, .06], [1.32, .27, .06, .06]]
  for (let i = 0; i < 150; i++) {
    const x = -1.35 + r() * 2.7, z = -.2 + r() * r() * .58, yaw = r() * 6.3, long = .035 + r() * .035, over = r() < .4
    if (blocks.some(([bx, bz, w, d]) => Math.abs(x - bx) < w && Math.abs(z - bz) < d)) continue
    fallenLeaf(g, i % 3 ? banyan : hibiscus, dry[i % 3], x, z, yaw, long, .0045 + r() * .005, over)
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
