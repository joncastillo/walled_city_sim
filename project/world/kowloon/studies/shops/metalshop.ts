import { T, box, rod, shell, plaster, place, tube, light, random, wire, drum, type Shop } from './kit'
import { grimy } from './flour-wear'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { person, loadPeople, loadCrowd, mixShapes, HAND_SHAPES } from '../../../../components/characters/people'
import { ball, clasp, idle, lay } from '../../../../components/characters/people/holds'
import { shopFloor } from '../../../../components/props/ground'
import { ceilingFan } from '../../../../components/household/ceiling-fan'
import { fuseBox } from '../../../../components/electrical/fuse-box'
import { shirtShape } from '../../../../components/household/crowded-wall'
import { weave } from '../../../../components/household/cloth'
import { offcutTub, nestedPails, hungTool, sHook, bail } from './metalshop-parts'

// Half the thickness of the hauling rope.
const ROPE = .012

// A sheet metal shop with a timber loft, after the ground floor drawn beside Kwong Ming Street in the panorama
// (P65). The drawing gives the arrangement: drive wheels on the wall with men on stools below them, a rope over
// a high pulley, a rack of spun bowls, tubs of offcuts and sheet stock on the loft. Sizes are not drawn to scale.
export async function metalFigures() {
  await loadPeople()
  await loadCrowd()
}

export function metalShop(): Shop {
  const g = new T.Group(), r = random(651)
  const W = 5.2, D = 2.4, H = 3.0
  shell(g, W, D, H, plaster('#6c6a5e', 301, 2.6))
  // Trodden concrete, black with cutting oil and dust.
  place(g, shopFloor(W, D, 651, '#4c4438', 0, .35), 0, 0, -D / 2)
  const fixed = g.children.length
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
  box(g, [.57, 1.82, back + .72], [3.4, .06, 1.44], wood)
  box(g, [.57, 1.76, back + 1.44], [3.4, .1, .07], wood)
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
    wheel(x, 1.24, back + .09, .42)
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
  wheel(-1.3, 2.4, back + .7, .45)
  box(g, [-1.3, 2.82, back + .7], [.1, .5, .08], iron)
  rod(g, [-1.3, 2.4, back + .72], [-1.3, 1.5, back + .72], .02, iron, 8)
  box(g, [-1.3, 1.45, back + .72], [.2, .34, .14], iron)
  for (const y of [1.35, 1.55]) box(g, [-1.3, y, back + .72], [.215, .025, .155], black)
  wire(g, [[-1.55, 2.45, back + .16], [-1.55, 1.1, back + .2]], .007, '#6a5838')
  wire(g, [[-1.08, 2.58, back + .16], [-1.11, 2.1, back + .8], [-1.13, 1.52, -1.14]], ROPE, '#6a5838')
  // Below the pulley's run it hangs straight through the hauler's hands, with a tail to the floor.
  rod(g, [-1.13, 1.53, -1.14], [-1.13, .92, -1.14], ROPE, '#6a5838', 10)
  wire(g, [[-1.13, .93, -1.14], [-1.14, .5, -1.13], [-1.17, .03, -1.1], [-1.3, .012, -1.04]], ROPE, '#6a5838')
  box(g, [-1.55, .96, back + .2], [.16, .3, .14], iron)
  box(g, [-1.66, 1.62, back + .06], [.34, .46, .1], grimy('#4c4636', 303, { dirt: 1, flour: 0, rust: true }))
  for (let i = 0; i < 9; i++) drum(g, -1.76 + (i % 3) * .1, 1.5 + Math.floor(i / 3) * .12, back + .13, .025, .03, black, zinc)
  for (let i = 0; i < 4; i++) wire(g, [[-1.72 + i * .05, 1.86, back + .1], [-1.8 + i * .09, 2.4, back + .07], [-1.4 + i * .3, 2.92, back + .08]], .008, '#14120e')

  // Tubs of offcuts, nested pails, rolled stock and a folding horse along the floor.
  for (const [i, [x, z]] of ([[-1.55, -1.5], [-1.1, -1.95], [1.62, -.95]] as const).entries()) offcutTub(g, x, z, i + 1, .2, .3)
  const pailStacks = nestedPails(g, r)
  for (let i = 0; i < 6; i++) rod(g, [1.66 + r() * .16, 0, back + .2 + i * .09], [1.8, 1.0 + r() * .5, back + .2 + i * .09], .02 + r() * .025, i % 2 ? zinc : dull, 14)
  for (const s of [-1, 1]) for (const e of [-.17, .17]) rod(g, [-.96 + e + s * .03, 0, -1.55 + s * .12], [-.96 + e, .52, -1.55], .018, iron, 6)
  for (let i = 0; i < 4; i++) box(g, [-.96, .54 + i * .03, -1.55], [.46 - i * .05, .022, .22], i % 2 ? zinc : wood)
  for (let i = 0; i < 90; i++) {
    const x = -1.8 + r() * 3.6, z = back + .3 + r() * 2
    const width = .01 + r() * .08, depth = .006 + r() * .03, yaw = r() * 3
    // Leave the two pail feet clear, including the longest scrap's half diagonal.
    if (x < -1.27 && z > -.37) continue
    box(g, [x, .005, z], [width, .003, depth], i % 4 ? dull : zinc).rotation.y = yaw
  }
  // Goods hung for sale from the loft edge.
  for (let i = 0; i < 9; i++) {
    const x = .05 + i * .2, y = 1.58 - r() * .09, z = back + 1.49
    if (i % 3) {
      // A bowl hung by the eye on its foot, mouth outwards.
      spun(x, y, z, .62).rotation.set(Math.PI / 2 + .1, 0, 0)
      sHook(g, x, 1.72, y + .055, z)
    } else {
      spun(x, y - .1, z, .55, pail)
      bail(g, x, y + .034, z, .078)
      sHook(g, x, 1.72, y + .09, z)
    }
  }

  // Two men on stools at the benches and one hauling on the rope.
  for (const [i, x] of [.36, 1.36].entries()) {
    drum(g, x, 0, back + 1.04, .14, .42, wood as T.Material, wood as T.Material)
    const man = person(i ? 'clerk' : 'porter', { top: i ? '#8a8a7c' : '#c4bca4', bottom: '#33332f' })
    man.model.position.set(x, -.4, back + 1.04)
    man.model.rotation.y = i ? .7 : .35
    g.add(man.model)
    const { bones } = man
    bones.hipL.rotation.x = 1.5; bones.hipR.rotation.x = 1.45
    bones.kneeL.rotation.x = -1.5; bones.kneeR.rotation.x = -1.35
    bones.torso.rotation.x = -.28
    bones.head.rotation.x = -.2
    man.model.updateMatrixWorld(true)
    man.update(0, .5)
    // The left hand holds the iron stock on the anvil, the right steadies the spun dome.
    const bench = i ? 1.38 : .34, at = (px: number, y: number, z: number) => g.localToWorld(new T.Vector3(px, y, z))
    clasp(man, 'L', at(bench - .135, .73, back + .5), new T.Vector3(1, 0, 0), .035, { palm: new T.Vector3(0, -1, 0), most: mixShapes(HAND_SHAPES.wrapThick, HAND_SHAPES.wrapThin, .6) })
    const crown = at(bench + .14, .6, back + .54), up = new T.Vector3(.1, 1, .45).normalize()
    lay(man, 'R', crown.clone().addScaledVector(up, .125), up, new T.Vector3(-.35, -.2, -1),
      { solid: ball(crown, .125), shape: mixShapes(HAND_SHAPES.flat, HAND_SHAPES.bowl, .4) })
  }
  const hauler = person('elder', { top: '#b9b09a', bottom: '#2c3038' })
  hauler.model.position.set(-.82, 0, -.98)
  hauler.model.rotation.y = 1.15
  g.add(hauler.model)
  hauler.bones.torso.rotation.x = -.35
  hauler.bones.hipL.rotation.x = .45; hauler.bones.kneeL.rotation.x = -.5; hauler.bones.hipR.rotation.x = -.25
  hauler.bones.head.rotation.x = .2
  hauler.model.updateMatrixWorld(true)
  hauler.update(0, .5)
  // Hand over hand on the rope where it comes down straight.
  for (const [side, y] of [['L', 1.24], ['R', 1.05]] as const) {
    const elbow = new T.Vector3(side === 'L' ? -.5 : .5, -1, .2)
    clasp(hauler, side, g.localToWorld(new T.Vector3(-1.13, y, -1.14)), new T.Vector3(0, 1, 0), ROPE, { elbow })
  }

  // The upper floor of the drawing: a clerk at a desk and a man standing among the stacked goods.
  const up = (who: ReturnType<typeof person>, x: number, y: number, yaw: number) => {
    who.model.position.set(x, y, back + .7)
    who.model.rotation.y = yaw
    who.model.scale.setScalar(.66)
    g.add(who.model)
  }
  const stander = person('porter', { top: '#c47a4a', bottom: '#6a4632' })
  up(stander, .12, 1.85, 1.3)
  stander.update(0, .5)
  for (const side of ['L', 'R'] as const) idle(stander, side, 3)
  const clerk = person('clerk', { top: '#c47a4a', bottom: '#6a4632' })
  up(clerk, 1.5, 1.66, 1.57)
  clerk.bones.hipL.rotation.x = clerk.bones.hipR.rotation.x = 1.5
  clerk.bones.kneeL.rotation.x = clerk.bones.kneeR.rotation.x = -1.45
  clerk.bones.armL.rotation.x = clerk.bones.armR.rotation.x = .7
  clerk.update(0, .5)
  for (const side of ['L', 'R'] as const) idle(clerk, side, 8)
  box(g, [1.5, 2.04, back + .7], [.3, .03, .32], wood)
  box(g, [1.37, 2.22, back + .7], [.03, .34, .3], iron)
  box(g, [1.93, 2.12, back + .7], [.36, .5, .4], wood)
  for (let i = 0; i < 14; i++) box(g, [-.1 + (i % 2) * .26 + .28, 1.89 + Math.floor(i / 2) * .07, back + .5], [.22, .06, .3], [wood, dull, zinc][i % 3] as T.Material)
  // Hand tools, patterns and small fittings cover the walls, hung in two loose rows from nails.
  for (let i = 0; i < 24; i++) hungTool(g, -1.86 + (i % 12) * .335 + (r() - .5) * .08, (i < 12 ? 2.34 : 1.56) + (r() - .5) * .14, back + .034, i * 5 + Math.floor(r() * 3), (r() - .5) * .16)
  for (let i = 0; i < 30; i++) {
    const x = -1.9 + r() * 3.8, y = 2.45 + r() * .4
    box(g, [x, y, back + .03], [.14 + r() * .2, .03 + r() * .06, .04], i % 4 ? iron : dull).rotation.z = (r() - .5) * .5
  }
  // A trestle of flat stock at the left, with the second rope running down to it.
  for (const s of [-1, 1]) rod(g, [-1.5 + s * .34, 0, -.55], [-1.5, .86, -.6], .024, wood, 8)
  rod(g, [-1.75, .34, -.56], [-1.25, .34, -.56], .016, wood, 6)
  for (let i = 0; i < 4; i++) box(g, [-1.5, .06 + i * .045, -.52], [.8 - i * .06, .035, .3], i % 2 ? zinc : dull)
  wire(g, [[-1.5, .86, -.6], [-.86, 1.5, -1.0]], .007, '#6a5838')
  wire(g, [[-1.5, .86, -.6], [-1.3, 2.45, back + .16]], .007, '#6a5838')
  // Tubs heaped with curled offcuts stand along the front.
  for (const [i, x] of [-.95, .25, 1.55].entries()) offcutTub(g, x, -.32, i + 4)
  // The wide rack of bowls beside the ladder, and shirts on a long rail left of it.
  const rack = place(g, new T.Group(), -.56, 0, back + .42)
  for (const x of [-.36, .36]) box(rack, [x, .6, 0], [.04, 1.2, .3], wood)
  for (const y of [.12, .48, .84, 1.18]) {
    box(rack, [0, y, 0], [.74, .03, .32], wood)
    for (let i = 0; i < 4; i++) {
      const made = place(rack, new T.Mesh(bowl, i % 2 ? zinc : dull), -.26 + i * .173, y + .02, .03)
      made.scale.set(.8, 1.25, .8)
    }
  }
  rod(g, [-1.35, 1.72, back + .3], [-.2, 1.72, back + .3], .012, iron, 8)
  for (let i = 0; i < 7; i++) {
    const x = -1.2 + i * .15, z = back + .28 + (i % 2) * .035, c = ['#cfcab8', '#7f7c6c', '#b7ad92', '#34404e', '#d6d1c0'][i % 5]
    const cloth = weave(grimy(c, 320 + i % 5, { grain: true, flour: 0, dirt: 1.3 }).clone(), 3, 3)
    const shirt = place(g, new T.Mesh(shirtShape((r() - .5) * .1), cloth), x, 1.65, z, (r() - .5) * .3)
    shirt.scale.set(.92, 1.05 + r() * .2, 1)
    wire(g, [[x - .09, 1.63, z + .01], [x, 1.69, z + .01], [x + .09, 1.63, z + .01]], .004, '#6e5030')
    wire(g, [[x, 1.69, z + .01], [x, 1.74, z + .01], [x, 1.735, back + .3]], .0025, '#3a362c')
  }
  for (const [x, y] of [[-1.1, 2.1], [-.6, 2.32], [-.45, 2.05]] as const) for (let i = 0; i < 4; i++) box(g, [x, y + i * .045, back + .14], [.34 - i * .02, .032, .22], i % 2 ? dull : wood)
  // Pipes and boxed fittings crowd the ceiling and upper wall; the wheels carry pale discs off centre.
  const pale = grimy('#b8b09a', 304, { dirt: 1, flour: 0, rust: true })
  for (let i = 0; i < 7; i++) rod(g, [-1.85, 2.93 - i * .045, back + .1 + i * .11], [1.85, 2.9 - i * .04, back + .08 + i * .1], .014 + (i % 3) * .009, i % 2 ? iron : dull, 8)
  for (const x of [.42, 1.36]) {
    place(g, new T.Mesh(new T.CircleGeometry(.29, 36), pale), x - .05, 1.2, back + .055)
    rod(g, [x, 1.66, back + .08], [x - .17, 1.02, back + .1], .022, iron, 8)
    for (const y of [1.7, 1.66]) rod(g, [x - .14, y, back + .2], [x + .14, y, back + .2], .03, dull, 10)
  }
  for (const [i, [x, y, w, h]] of ([[-.8, 2.45, .3, .26], [-1.05, 1.98, .2, .34], [-.45, 2.62, .22, .18], [.2, 2.55, .2, .3], [-1.82, 2.3, .14, .4], [-1.9, 1.2, .12, .3]] as const).entries())
    place(g, fuseBox(w, h, i + 2, i === 1), x, y, back + .037)
  for (let i = 0; i < 16; i++) {
    const x = -.95 + r() * 2.7, y = 2.55 + r() * .3
    wire(g, [[x, 2.95, back + .5 + r() * .5], [x, y, back + .5]], .004, '#22201a')
    box(g, [x, y - .08, back + .5], [.03 + r() * .1, .1 + r() * .14, .03], i % 2 ? iron : dull)
  }
  for (let i = 0; i < 16; i++) hungTool(g, -.1 + (i % 8) * .26 + (r() - .5) * .07, (i < 8 ? 1.68 : 1.12) + (r() - .5) * .08, back + .05, i * 7 + 1, (r() - .5) * .3)
  // The drawing is much wider than it is tall: open the two halves out.
  for (const part of g.children.slice(fixed)) {
    const x = new T.Box3().setFromObject(part).getCenter(new T.Vector3()).x
    if (x < -.62) part.position.x -= .55
    else if (x > .02) part.position.x += .5
  }

  // The drawing's ceiling fan hangs between the pulley and the loft.
  place(g, ceilingFan(.3, .7), -.9, H, back + 1.25)
  tube(g, .8, 1.72, back + .9, .8, 1.6, '#e8f0dc')
  light(g, [-1.0, 2.4, -.6], '#ffd8a8', 2.2, 4)
  light(g, [.2, 1.6, .5], '#ffe6c8', 1.4, 3.5)
  light(g, [1.0, 2.6, -1.4], '#d8e0d0', .9, 2.5)
  const solids: Shop['solids'] = [[-1.82, -.9, -2.2, -.35], [-.6, 1.9, -2.4, -1.1]]
  for (const stack of pailStacks) {
    const { min, max } = new T.Box3().setFromObject(stack, true)
    solids.push([min.x, max.x, min.z, max.z])
  }
  return { group: g, footprint: { width: 4.04, depth: 2.52 }, solids }
}
