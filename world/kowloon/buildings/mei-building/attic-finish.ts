// The attic a household has dug out above the 8/F operating room, a sleeping loft of 2.3 by 2 m: flowered linoleum
// round the ladder hole, a lime ceiling, and by the bed what a loft keeps. All of it is inferred. The walls are in
// attic-walls.ts.
import * as T from 'three'
import { box, rod, wire, random, type XYZ } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { bareBulb, enamelMug, flask, hungSmock } from '../../../../components/household/rest-corner'
import { mirror, quilt, trunk } from './corner-goods'
import { floorPlan, ladder, rect } from './layout'
import { floorY } from './plan'
import { flatSheet, picture, worn } from './worn-paint'

const e = .004

// The loft's inside, shared with its walls.
export function atticBox() {
  const a = rect(floorPlan(8).find(p => p.name === 'Attic')!)
  return { ...a, y: floorY(8), tall: floorY(9) - .2 - floorY(8) }
}
// Where its bulb hangs: the room's follow lamp stands there while the viewer is up here.
export const atticBulb = (): XYZ => { const a = atticBox(); return [a.west + 1.3, a.y + 2.08, a.north + 1.05] }

// Printed linoleum laid over the slab: a faded red flower in a buff diaper, 24 cm to a repeat, worn through along
// the way from the ladder to the bed and split at the seams.
function lino(wide: number, deep: number) {
  return picture(wide, deep, 8921, b => {
    const { r } = b, cell = .24
    b.rect(0, 0, wide, deep, '#a89468', .55, .5)
    for (let i = -1; i * cell < wide; i++) for (let j = -1; j * cell < deep; j++) {
      const x = i * cell, y = j * cell
      for (let k = -5; k <= 5; k++) for (const s of [-1, 1]) b.flake(x + k * cell / 12, y + s * (cell / 2 - Math.abs(k) * cell / 12), .011, '#6f7f5c')
      for (let k = 0; k < 8; k++) b.flake(x + Math.cos(k * .785) * .038, y + Math.sin(k * .785) * .038, .03, '#97493a')
      b.flake(x, y, .03, '#caa84e')
      for (let k = 0; k < 4; k++) b.flake(x + cell / 2 + Math.cos(k * 1.571) * .014, y + cell / 2 + Math.sin(k * 1.571) * .014, .018, '#8a6a42')
    }
    // Worn to the brown backing where feet and knees go, and to the bare slab at the worst.
    for (let i = 0; i < 260; i++) {
      const t = r(), x = .85 + t * .45 + (r() - .5) * .35, z = 1.2 - t * .5 + (r() - .5) * .5
      b.soft(x, deep - z, .06 + r() * .2, .05 + r() * .16, '122,96,66', .22)
      if (i < 26) b.flake(x, deep - z, .02 + r() * .06, i % 3 ? '#7a6244' : '#7d776a', .3, .9)
    }
    for (let i = 0; i < 90; i++) b.soft(r() * wide, r() * deep, .08 + r() * .35, .06 + r() * .25, '48,30,14', .1 + r() * .18)
    b.crack(.82, deep - .1, 1.5, -1.52, 'rgba(50,34,20,.8)')
    for (let k = 0; k < 3; k++) for (const [x, y, w, h] of [[wide / 2, 0, wide * 1.3, .34], [wide / 2, deep, wide * 1.3, .34], [0, deep / 2, .34, deep * 1.3], [wide, deep / 2, .34, deep * 1.3]])
      b.soft(x, y, w, h * (1 - k * .25), '14,8,4', .28)
    for (let i = 0; i < 500; i++) b.flake(r() < .5 ? r() * r() * .2 : wide - r() * r() * .2, r() * deep, .002 + r() * .008, i % 2 ? '#3a3026' : '#b8ac92', .6, .95)
    b.grain(Math.round(wide * deep * 9000), .18, .08)
  })
}

// Lime brushed straight on the slab, yellowed, ringed by leaks and black with mould in the outer corners.
function lime(wide: number, deep: number) {
  return picture(wide, deep, 8922, b => {
    const { r } = b
    b.rect(0, 0, wide, deep, '#bdb092', .5, .95)
    for (let i = 0; i < 90; i++) b.soft(r() * wide, r() * deep, .15 + r() * .6, .1 + r() * .4, r() < .6 ? '112,84,44' : '232,224,196', .12 + r() * .18)
    for (const [x, y, size] of [[.35, 1.6, .28], [1.75, .5, .17], [1.1, 1.75, .1]]) {
      b.soft(x, y, size * 2.4, size * 1.9, '146,100,40', .42)
      for (let k = 0; k < 110; k++) { const a = k / 110 * Math.PI * 2; b.flake(x + Math.cos(a) * size * (1 + .2 * Math.sin(a * 4)), y + Math.sin(a) * size * .75, .012, 'rgba(112,72,28,.55)') }
    }
    for (const [cx, cy] of [[0, deep], [wide, deep], [0, 0]]) for (let k = 0; k < 130; k++)
      b.flake(cx + (r() - .5) * .6 * r(), cy + (r() - .5) * .6 * r(), .004 + r() * .02, `rgba(34,36,26,${.3 + r() * .5})`)
    for (let i = 0; i < 7; i++) {
      const x = r() * wide, y = r() * deep
      for (let k = 0; k < 32; k++) b.flake(x + (r() - .5) * .18, y + (r() - .5) * .12, .012 + r() * .04, ['#77706a', '#8f8672', '#d0c4a2'][k % 3], k % 3 === 2 ? .7 : .22, .97)
    }
    b.soft(1.3, deep - 1.05, .8, .8, '60,40,16', .45)
    for (let i = 0; i < 6; i++) b.crack(r() * wide, r() * deep, .4 + r() * .8, r() * 6.3, 'rgba(48,34,18,.7)')
    b.grain(Math.round(wide * deep * 8000), .2, .1)
  })
}

export function atticFinish(parent: T.Object3D) {
  const a = atticBox(), { y, tall } = a, wide = a.east - a.west, deep = a.south - a.north
  const g = new T.Group()
  const floor = lino(wide, deep), ceiling = lime(wide, deep)
  // The floor goes round the ladder hole; a timber lip edges it.
  for (const part of [[a.west, ladder.east, a.north, ladder.top], [a.west, ladder.east, ladder.bottom, a.south], [ladder.east, a.east, a.north, a.south]])
    flatSheet(g, true, y + e, part, worn(floor, .08, 1.2), floor, a.west, a.north)
  flatSheet(g, false, y + tall - e, [a.west, a.east, a.north, a.south], worn(ceiling, .1, 1.8), ceiling, a.west, a.north)
  const wood = reclaimed(1)
  box(g, [ladder.east + .022, y + .016, (ladder.top + ladder.bottom) / 2], [.05, .032, ladder.bottom - ladder.top + .09], wood)
  for (const z of [ladder.top - .022, ladder.bottom + .022]) box(g, [(a.west + ladder.east - .006) / 2, y + .016, z], [ladder.east - .006 - a.west, .032, .05], wood) // stops short of the long lip

  const m = (color: string, roughness: number, more: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness, ...more })
  const black = m('#1c1916', .4), china = m('#d8d3c2', .3), iron = m('#48423a', .6, { metalness: .6 }), flex = '#8a7d66'

  // The bulb, visible on its flex, with a porcelain rose and the flex stapled across to the wall.
  const [bx, by, bz] = atticBulb()
  const bulb = bareBulb(y + tall - by)
  bulb.position.set(bx, y + tall, bz)
  g.add(bulb)
  const rose = new T.Mesh(new T.CylinderGeometry(.038, .042, .022, 18), china)
  rose.position.set(bx, y + tall - .011, bz)
  g.add(rose)
  wire(g, [[bx, y + tall - .012, bz], [bx + .35, y + tall - .014, bz + .06], [a.east - .012, y + tall - .014, bz + .12], [a.east - .012, y + 1.6, bz + .12], [a.east - .012, y + 1.3, bz + .12]], .004, flex)
  box(g, [a.east - .018, y + 1.28, bz + .12], [.026, .085, .065], china)
  box(g, [a.east - .035, y + 1.28, bz + .12], [.009, .03, .016], black)

  // A pillow on the mat, and a flask and mug within reach of its sleeper.
  const place = (o: T.Object3D, x: number, high: number, z: number, turn = 0) => {
    o.position.set(a.west + x, y + high, a.north + z)
    o.rotation.y = turn
    g.add(o)
    return o
  }
  place(quilt('#8d3b35', '#d9c592', .44, .3), 1.9, .1, .46, .03)
  place(flask(), 1.38, .006, .56, 1)
  place(enamelMug(), 1.4, .006, .72, 2.4)

  // Against the south wall: two tin cases, the winter quilt on top of them.
  place(trunk(.62, .25, .34, '#6d2b22'), 1.08, 0, 1.8, Math.PI)
  place(trunk(.55, .2, .3, '#38493f'), 1.06, .25, 1.81, Math.PI + .06)
  place(quilt('#3f5570', '#c9c3ae', .48, .26), 1.06, .452, 1.82)
  // Clothes on wire hangers from a rail along the south wall, and a small mirror by the ladder.
  rod(g, [a.west + .1, y + 1.82, a.south - .09], [a.west + .84, y + 1.82, a.south - .09], .009, iron, 8)
  for (const x of [.1, .84]) rod(g, [a.west + x, y + 1.82, a.south - .09], [a.west + x, y + 1.84, a.south], .006, iron, 6)
  for (const [i, x] of [.27, .48, .68].entries()) {
    const shirt = hungSmock(['#8d8f86', '#54707c', '#a07a58'][i], 71 + i * 7)
    place(shirt, x, 1.82, deep - .09, Math.PI + (i - 1) * .12)
    shirt.scale.set(.62, .82, .8)
  }
  // On the outer wall above the ladder, clear of the hung bags.
  place(mirror(), .012, 1.5, 1.0, Math.PI / 2)

  // A transistor radio and a tin of odds and ends on top of the drawers under the window.
  const top = 1.02
  const shell = m('#6c6a62', .45, { metalness: .4 }), dial = m('#d5c58a', .35)
  box(g, [a.west + 1.2, y + top + .055, a.north + .2], [.2, .11, .065], m('#7c2a1f', .4))
  box(g, [a.west + 1.165, y + top + .055, a.north + .235], [.11, .085, .006], shell)
  for (let i = 0; i < 6; i++) box(g, [a.west + 1.165, y + top + .024 + i * .012, a.north + .239], [.1, .003, .002], black)
  box(g, [a.west + 1.263, y + top + .075, a.north + .235], [.055, .025, .006], dial)
  for (const h of [.035]) rod(g, [a.west + 1.263, y + top + h, a.north + .23], [a.west + 1.263, y + top + h, a.north + .245], .012, shell, 12)
  rod(g, [a.west + 1.29, y + top + .11, a.north + .185], [a.west + 1.52, y + top + .36, a.north + .06], .0025, shell, 6)

  // A woven fan and a canvas satchel on nails over the bed.
  const fan = new T.Mesh(new T.CircleGeometry(.11, 26), m('#b39a63', .9, { side: T.DoubleSide }))
  fan.position.set(a.east - .02, y + 1.05, a.south - .42); fan.rotation.y = -Math.PI / 2
  g.add(fan)
  const rim = new T.Mesh(new T.TorusGeometry(.11, .005, 6, 30), m('#6a4c28', .7))
  rim.position.copy(fan.position); rim.rotation.y = -Math.PI / 2
  g.add(rim)
  rod(g, [a.east - .022, y + .82, a.south - .42], [a.east - .022, y + .95, a.south - .42], .009, m('#8a6a3c', .7), 8)
  rod(g, [a.east, y + 1.16, a.south - .42], [a.east - .03, y + 1.165, a.south - .42], .004, iron, 6)

  // Fluff and crumbs along the walls, and soft shade under what stands.
  const r = random(93), crumbs = [m('#8d8474', 1), m('#4a3a28', 1), m('#c2b69c', 1)]
  for (let i = 0; i < 90; i++) {
    const x = .85 + r() * (wide - .9), z = r() < .5 ? r() * r() * .12 : deep - r() * r() * .12
    box(g, [a.west + x, y + e + .002, a.north + z], [.004 + r() * .012, .002, .003 + r() * .008], crumbs[i % 3]).rotation.y = r() * 3
  }
  for (const [x, z, w, d] of [[1.08, 1.8, .82, .5], [1.38, .56, .24, .24], [1.9, .95, 1.0, 1.9]]) {
    const shade = contactShadow(w, Math.min(d, 1.95), .006)
    shade.position.set(a.west + x, y + .009, a.north + Math.min(z, deep - Math.min(d, 1.95) / 2))
    g.add(shade)
  }

  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}
