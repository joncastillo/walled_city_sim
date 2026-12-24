import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, type XYZ } from '../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { birdCage } from '../../household/bird-cage'
import { bambooPole } from '../bamboo-pole'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'
import { dyes } from './garments'

// Blue cotton tied round a cage to quiet the bird, lifted off the front so it gets the sun.
function cageCover(g: T.Group, x: number, top: number, z: number) {
  const cloth = dyes.navy().clone()
  cloth.side = T.DoubleSide
  const hem = top - .19
  const geometry = new T.LatheGeometry([[.146, hem], [.143, top - .1], [.138, top - .055], [.11, top - .012], [.05, top + .012], [.022, top + .022]]
    .map(([px, py]) => new T.Vector2(px, py)), 40, Math.PI * .42, Math.PI * 1.5)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), pz = at.getZ(i), a = Math.atan2(px, pz), low = Math.max(0, Math.min(1, (top - at.getY(i)) / .19))
    const pleat = 1 + .055 * Math.sin(a * 17) * low
    at.setXYZ(i, px * pleat, at.getY(i) + .012 * Math.sin(a * 5) * low, pz * pleat)
  }
  geometry.computeVertexNormals()
  const cover = new T.Mesh(geometry, cloth)
  cover.position.set(x, 0, z)
  g.add(cover)
}

// P66: small bird cages set out on a roof rack for the sun, with their keeper's things on a bench below.
export function cageRack() {
  const g = new T.Group(), r = random(66)
  const iron = paintedSteel('#56584f', 1.8, 71), foot = oldConcrete('#8f897b', 72), timber = oldTimber('#7c5f3c', 73)
  const posts = [-1.08, .42, 1.08]
  for (const x of posts) {
    rod(g, [x, 0, 0], [x, 1.52, 0], .022, iron, 12)
    const cap = new T.Mesh(new T.SphereGeometry(.026, 10, 8), iron)
    cap.position.set(x, 1.52, 0)
    g.add(cap)
    const pad = new T.Mesh(new RoundedBoxGeometry(.2, .07, .26, 2, .016), foot)
    pad.position.set(x, .035, 0)
    g.add(pad)
    const stain = floorMark(.36, .42, '92,56,28', .4, 72)
    stain.position.set(x, .002, 0)
    const shade = contactShadow(.3, .38)
    shade.position.x = x
    g.add(stain, shade)
  }
  // A bamboo rail for the cages, lashed with wire where it crosses the posts, and a short iron one beside it.
  bambooPole(g, [-1.2, 1.45, 0], [.56, 1.452, 0], .013, { seed: 66, lash: [.066, .92] })
  rod(g, [.42, 1.12, 0], [1.1, 1.12, 0], .011, iron, 10)
  rod(g, [-1.08, .3, 0], [.42, .3, 0], .011, iron, 8)
  // [x, rail height, length of the hook, depth, turn]
  const hung = [[-.86, 1.45, .06, .01, .2], [-.575, 1.45, .12, -.01, -.3], [-.29, 1.45, .06, .01, .1], [-.005, 1.45, .12, 0, -.15], [.255, 1.45, .07, .01, .35],
    [-.73, 1.45, .6, -.02, -.1], [-.43, 1.45, .64, .03, .25], [-.13, 1.45, .6, -.02, -.35], [.2, 1.45, .63, .02, .15], [.74, 1.12, .07, 0, -.2]]
  for (const [i, [x, y, drop, z, turn]] of hung.entries()) {
    const cage = birdCage(drop)
    // The hook rides over the rail.
    cage.position.set(x, y + .02, z)
    cage.rotation.y = turn
    g.add(cage)
    if (i === 4 || i === 6) cageCover(g, x, y + .02 - drop - .02, z)
  }
  // A spare cover thrown over the end of the iron rail.
  const spare = new T.PlaneGeometry(.17, .62, 8, 30), at = spare.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), s = at.getY(i) + .06, over = Math.max(-1, Math.min(1, s / .03))
    const down = Math.max(0, Math.abs(s) - .03)
    at.setXYZ(i, u + .99, 1.12 + (down ? -down : .016 * Math.cos(over * Math.PI / 2)), (down ? Math.sign(s) * (.017 + .006 * Math.sin(u * 60)) : .017 * Math.sin(over * Math.PI / 2)))
  }
  spare.computeVertexNormals()
  const thrown = dyes.stripe().clone()
  g.add(new T.Mesh(spare, thrown))
  // The bench: two planks on trestle legs, with seed tin, water jar, a brush and old newspaper.
  for (const z of [-.065, .065]) {
    const plank = new T.Mesh(new RoundedBoxGeometry(.66, .028, .12, 1, .008), timber)
    plank.position.set(.74, .3, z)
    g.add(plank)
  }
  for (const x of [.47, 1.01]) {
    for (const s of [-1, 1]) rod(g, [x, .29, s * .07], [x + (x < .7 ? -.025 : .025), 0, s * .12], .018, timber, 7)
    rod(g, [x, .13, -.095], [x, .13, .095], .012, timber, 6)
  }
  const tin = paintedSteel('#9a3a2c', 1.2, 74), china = paintedSteel('#cfd2c8', .5, 75)
  const vessel = (x: number, z: number, radius: number, high: number, material: T.Material, lid: T.Material) => {
    rod(g, [x, .314, z], [x, .314 + high, z], radius, material, 22)
    rod(g, [x, .314 + high, z], [x, .326 + high, z], radius * 1.06, lid, 22)
  }
  vessel(.55, -.02, .052, .12, tin, paintedSteel('#8f918a', 1, 76))
  vessel(.69, .03, .038, .085, china, timber)
  vessel(.8, -.05, .026, .045, china, china)
  const paper = new T.Mesh(new T.BoxGeometry(.2, .012, .15), oldConcrete('#c9c2ac', 77))
  paper.position.set(.95, .32, .01)
  paper.rotation.y = .25
  g.add(paper)
  const stock = new T.Mesh(new T.BoxGeometry(.1, .02, .035), timber)
  stock.position.set(.82, .34, .075)
  g.add(stock)
  for (let i = 0; i < 24; i++) {
    const x = .787 + (i % 8) * .0095, z = .063 + Math.floor(i / 8) * .012
    rod(g, [x, .33, z], [x + (r() - .5) * .008, .314, z + (r() - .5) * .008], .0016, oldTimber('#b59a62', 78), 3)
  }
  const bench = contactShadow(.72, .34)
  bench.position.x = .74
  g.add(bench)
  // Husks and droppings on the slab under the cages.
  const husk = oldTimber('#c2a668', 79), lime = oldConcrete('#d8d6c8', 80)
  for (let i = 0; i < 260; i++) {
    const x = -1 + r() * 1.35, z = (r() - .5) * .34
    const bit: XYZ = [.004 + r() * .006, .0012, .003 + r() * .003]
    const mesh = new T.Mesh(new T.BoxGeometry(...bit), i % 7 ? husk : lime)
    mesh.position.set(x, .0045, z)
    mesh.rotation.y = r() * 6
    g.add(mesh)
  }
  const soiled = floorMark(1.5, .5, '96,86,62', .28, 66)
  soiled.position.set(-.35, .0025, 0)
  g.add(soiled)
  return joined(g)
}
