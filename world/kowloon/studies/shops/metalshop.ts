import { T, box, rod, shell, plaster, place, tube, light, random, wire, drum, type Shop } from './kit'
import { grimy } from './flour-wear'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { person, loadPeople, loadCrowd } from '../../../../components/characters/people'

// A sheet metal shop with a timber loft, after the ground floor drawn beside Kwong Ming Street in the panorama
// (P65). The drawing gives the arrangement: drive wheels on the wall with men on stools below them, a rope over
// a high pulley, a rack of spun bowls, tubs of offcuts and sheet stock on the loft. Sizes are not drawn to scale.
export async function metalFigures() {
  await loadPeople()
  await loadCrowd()
}

export function metalShop(): Shop {
  const g = new T.Group(), r = random(651)
  const W = 3.8, D = 2.4, H = 3.0
  shell(g, W, D, H, plaster('#6c6a5e', 301, 2.6))
  const wood = reclaimed(1), iron = aged('#3b3830'), back = -D
  const zinc = new T.MeshStandardMaterial({ color: '#a7aaa2', metalness: .75, roughness: .38, side: T.DoubleSide })
  const dull = new T.MeshStandardMaterial({ map: grimy('#85877e', 302, { dirt: 1, flour: 0, rust: true }).map, metalness: .55, roughness: .55, side: T.DoubleSide })
  const black = new T.MeshStandardMaterial({ color: '#1c1b18', metalness: .5, roughness: .55 })
  const profile = (points: number[][]) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 24)
  const bowl = profile([[0, .09], [.05, .085], [.085, .06], [.1, 0], [.108, 0]])
  const pail = profile([[0, 0], [.11, 0], [.14, .24], [.148, .245], [.14, .25]])
  const spun = (x: number, y: number, z: number, scale: number, shape: T.BufferGeometry = bowl) => {
    const made = place(g, new T.Mesh(shape, r() < .6 ? zinc : dull), x, y, z, r() * 6)
    made.scale.setScalar(scale)
    return made
  }

  // The loft over the right of the shop, its posts and the ladder up to it.
  box(g, [.82, 1.82, back + .72], [2.16, .06, 1.44], wood)
  box(g, [.82, 1.76, back + 1.44], [2.16, .1, .07], wood)
  for (const x of [-.24, 1.86]) box(g, [x, .9, back + 1.44], [.07, 1.8, .07], wood)
  for (const x of [-.52, -.29]) rod(g, [x, 0, -.55], [x + .02, 2.05, -.99], .022, wood, 8)
  for (let i = 1; i < 8; i++) rod(g, [-.52 + i * .003, i * .24, -.55 - i * .052], [-.29 + i * .003, i * .24, -.55 - i * .052], .014, wood, 6)
  // Corrugated sheets and flat stock leaning on the loft.
  for (let i = 0; i < 14; i++) {
    const sheet = new T.PlaneGeometry(.5, .95, 48, 1), at = sheet.attributes.position
    for (let k = 0; k < at.count; k++) at.setZ(k, i % 3 ? .011 * Math.sin(at.getX(k) * 110) : .002 * Math.sin(at.getX(k) * 9))
    sheet.computeVertexNormals()
    const leaf = place(g, new T.Mesh(sheet, i % 4 ? dull : zinc), .25 + i * .075 + r() * .03, 2.28, back + .28 + r() * .25, (r() - .5) * .25)
    leaf.rotation.z = -.42 + (r() - .5) * .12
    leaf.rotation.x = -.14
  }
  for (let i = 0; i < 9; i++) box(g, [-.02 + r() * .2, 1.87 + i * .035, back + .75 + r() * .15], [.34 + r() * .12, .025, .42], i % 2 ? dull : wood)
  drum(g, 1.68, 1.85, back + 1.05, .13, .2, dull, black)

  // Two drive wheels on the back wall, their shafts, belts and grinding heads.
  const wheel = (x: number, y: number, z: number, radius: number) => {
    const rim = place(g, new T.Mesh(new T.TorusGeometry(radius, radius * .09, 10, 48), black), x, y, z)
    place(g, new T.Mesh(new T.TorusGeometry(radius * .8, radius * .025, 6, 40), black), x, y, z)
    for (let i = 0; i < 4; i++) rod(rim, [0, 0, 0], [Math.cos(i * Math.PI / 2 + .5) * radius, Math.sin(i * Math.PI / 2 + .5) * radius, 0], radius * .06, iron, 8)
    rod(g, [x, y, z - .06], [x, y, z + .1], radius * .14, iron, 16)
  }
  for (const [x, spin] of [[.42, 1], [1.36, -1]] as const) {
    wheel(x, 1.18, back + .09, .31)
    const head = x + spin * .3
    rod(g, [head, .86, back + .1], [head, .86, back + .42], .022, iron, 8)
    drum(g, head, .8, back + .42, .1, .035, zinc, zinc)
    wire(g, [[x - .3, 1.2, back + .1], [head - .03, .84, back + .12], [x + .31, 1.14, back + .1]], .008, '#2a2018')
  }

  // Benches with their anvils and part made goods, under the wheels.
  for (const x of [.34, 1.38]) {
    box(g, [x, .6, back + .52], [.82, .07, .46], wood)
    for (const e of [-.35, .35]) box(g, [x + e, .29, back + .52], [.07, .58, .4], wood)
    box(g, [x - .22, .69, back + .5], [.2, .11, .12], iron)
    rod(g, [x - .34, .73, back + .5], [x - .1, .73, back + .5], .035, iron, 10)
    spun(x + .14, .635, back + .54, 1)
    spun(x + .3, .635, back + .46, .7, pail)
    rod(g, [x - .05, .65, back + .68], [x + .18, .65, back + .66], .012, wood, 6)
    for (let i = 0; i < 22; i++) box(g, [x - .38 + r() * .76, .642 + r() * .004, back + .34 + r() * .36], [.015 + r() * .09, .003, .008 + r() * .04], i % 3 ? zinc : iron).rotation.y = r() * 3
  }

  // A rack of spun bowls and tins between the ladder and the benches.
  for (const x of [-.56, -.08]) box(g, [x, .85, back + .2], [.035, 1.7, .3], wood)
  for (const [row, y] of [.12, .46, .8, 1.14, 1.48].entries()) {
    box(g, [-.32, y, back + .2], [.5, .025, .3], wood)
    for (let i = 0; i < 3; i++) {
      if ((row + i) % 3) spun(-.47 + i * .155, y + .013, back + .2, .72)
      else for (let k = 0; k < 3; k++) drum(g, -.47 + i * .155, y + .013 + k * .07, back + .2, .06, .065, dull, zinc)
    }
  }

  // The high pulley with its rope and weight, the switch board and cloths on a rail.
  wheel(-1.3, 2.45, back + .12, .27)
  box(g, [-1.3, 2.78, back + .1], [.09, .44, .08], iron)
  wire(g, [[-1.55, 2.45, back + .16], [-1.55, 1.1, back + .2]], .007, '#6a5838')
  wire(g, [[-1.08, 2.58, back + .16], [-.86, 1.9, back + .5], [-.78, 1.18, -1.2]], .007, '#6a5838')
  box(g, [-1.55, .96, back + .2], [.16, .3, .14], iron)
  box(g, [-1.66, 1.62, back + .06], [.34, .46, .1], grimy('#8a866e', 303, { dirt: 1, flour: 0, rust: true }))
  for (let i = 0; i < 9; i++) drum(g, -1.76 + (i % 3) * .1, 1.5 + Math.floor(i / 3) * .12, back + .13, .025, .03, black, zinc)
  for (let i = 0; i < 4; i++) wire(g, [[-1.72 + i * .05, 1.86, back + .1], [-1.8 + i * .09, 2.4, back + .07], [-1.4 + i * .3, 2.92, back + .08]], .008, '#14120e')
  rod(g, [-1.1, 1.62, back + .1], [-.66, 1.62, back + .1], .01, iron, 8)
  for (const [x, c] of [[-1.03, '#8a8674'], [-.89, '#3a4656'], [-.75, '#a49a80']] as const) box(g, [x, 1.36, back + .11], [.1, .48, .025], c).rotation.z = (r() - .5) * .14

  // Tubs of offcuts, nested pails, rolled stock and a folding horse along the floor.
  for (const [x, z] of [[-1.55, -1.5], [-1.1, -1.95], [1.62, -.95]] as const) {
    drum(g, x, 0, z, .2, .3, dull, black)
    for (let i = 0; i < 26; i++) {
      const bit = box(g, [x + (r() - .5) * .28, .31 + r() * .08, z + (r() - .5) * .28], [.03 + r() * .13, .004, .02 + r() * .07], i % 3 ? zinc : dull)
      bit.rotation.set(r() - .5, r() * 3, r() - .5)
    }
  }
  for (let i = 0; i < 6; i++) spun(-1.66, i * .07, -.75, 1.25, pail)
  for (let i = 0; i < 4; i++) spun(-1.34, i * .055, -.5, 1, pail)
  for (let i = 0; i < 6; i++) rod(g, [1.66 + r() * .16, 0, back + .2 + i * .09], [1.8, 1.0 + r() * .5, back + .2 + i * .09], .02 + r() * .025, i % 2 ? zinc : dull, 14)
  for (const s of [-1, 1]) rod(g, [-.98 + s * .16, 0, -.85], [-.98, .52, -.95], .018, iron, 6)
  for (let i = 0; i < 4; i++) box(g, [-.98, .54 + i * .03, -.95], [.5 - i * .05, .022, .22], i % 2 ? zinc : wood)
  for (let i = 0; i < 90; i++) box(g, [-1.8 + r() * 3.6, .005, back + .3 + r() * 2.0], [.01 + r() * .08, .003, .006 + r() * .03], i % 4 ? dull : zinc).rotation.y = r() * 3
  // Goods hung for sale from the loft edge.
  for (let i = 0; i < 9; i++) {
    const x = .05 + i * .2, y = 1.66 - r() * .06
    wire(g, [[x, 1.72, back + 1.46], [x, y + .08, back + 1.46]], .002, '#26221a')
    if (i % 3) spun(x, y, back + 1.46, .62).rotation.x = Math.PI / 2
    else spun(x, y - .1, back + 1.46, .55, pail)
  }

  // Two men on stools at the benches and one hauling on the rope.
  for (const [i, x] of [.36, 1.36].entries()) {
    drum(g, x, 0, back + 1.04, .14, .42, wood as T.Material, wood as T.Material)
    const man = person(i ? 'clerk' : 'porter', { top: i ? '#8a8a7c' : '#c4bca4', bottom: '#33332f' })
    man.model.position.set(x, -.4, back + 1.04)
    man.model.rotation.y = 0
    g.add(man.model)
    const { bones } = man
    bones.hipL.rotation.x = 1.5; bones.hipR.rotation.x = 1.45
    bones.kneeL.rotation.x = -1.5; bones.kneeR.rotation.x = -1.35
    bones.torso.rotation.x = -.28
    bones.head.rotation.x = -.2
    man.model.updateMatrixWorld(true)
    for (const side of ['L', 'R'] as const) {
      man.reach(side, g.localToWorld(new T.Vector3(x + (side === 'L' ? .14 : -.14), .72, back + .62)))
      man.close(side, .7)
    }
    man.update(0, .5)
  }
  const hauler = person('elder', { top: '#b9b09a', bottom: '#2c3038' })
  hauler.model.position.set(-.82, 0, -.98)
  hauler.model.rotation.y = .5
  g.add(hauler.model)
  hauler.bones.torso.rotation.x = -.12
  hauler.bones.head.rotation.x = .2
  hauler.model.updateMatrixWorld(true)
  for (const [side, y] of [['L', 1.42], ['R', 1.2]] as const) {
    hauler.reach(side, g.localToWorld(new T.Vector3(-.79, y, -1.2)))
    hauler.close(side, .9)
  }
  hauler.update(0, .5)

  tube(g, .8, 1.72, back + .9, .8, 1.6, '#e8f0dc')
  light(g, [-1.0, 2.4, -.6], '#ffd8a8', 2.2, 4)
  light(g, [.2, 1.6, .5], '#ffe6c8', 1.4, 3.5)
  light(g, [1.0, 2.6, -1.4], '#d8e0d0', .9, 2.5)
  return { group: g, footprint: { width: 4.04, depth: 2.52 }, solids: [[-1.82, -.9, -2.2, -.35], [-.6, 1.9, -2.4, -1.1]] }
}
