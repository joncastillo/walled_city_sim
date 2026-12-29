import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { castHeap, castMaterial, jawCast, toothCard, type CastMarks } from '../../../../components/props/dental-casts'
import { blackCloth, brassBrush, caseRail, foil, foldedCloth, knottedBag, sandBoard, waxStick } from '../../../../components/props/dental-casts/fittings'
import cardFaces from '../../../../components/props/dental-casts/pictures/tooth-cards.webp'
import { tag } from '../../../../../engine/tag'

// The clinic's left show window after photo moma98: an aluminium-railed case on the window shelf, cards of porcelain
// teeth standing in its track and plaster casts heaped behind on black cloth. The photograph's view fills the pane
// right of the window's centre post, at about life size; the other pane carries the heap on. Positions are in the
// clinic model's frame: x along the window, z towards the lane, the glass at z 5.115.

const shelf = .847, deck = .945, front = 4.975
// The photograph is 630 x 407. PX is the size of one of its pixels in the window.
const PX = .00081
const atX = (u: number) => 13.13 + u * PX
// Its card feet run down to the right; a thing's height above that line is read as partly up, partly back.
const above = (u: number, v: number) => 205 + .29 * u - v
const atY = (u: number, v: number) => deck + .025 + Math.max(0, above(u, v) - 45) * PX * .66
const atZ = (u: number, v: number) => 4.882 - Math.max(0, above(u, v) - 45) * PX * 1.25

const mint = '#addbcb', pale = '#c9eadc', sea = '#8cbdae', cream = '#f3eedb', buff = '#aca893', brown = '#8d8069', lilac = '#c3a5a8', grey = '#b9bdb2'

// The photo list's casts: id, centre in photo pixels, width in pixels, tone, tip forward, turn, roll, marks.
type Cast = [string, number, number, number, string, number, number, number, CastMarks?]
const casts: Cast[] = [
  ['cast-back-top', 170, 35, 128, mint, .22, .1, .05],
  ['cast-back-left', 46, 61, 65, pale, .3, .5, .12],
  ['cast-grey-long', 101, 54, 82, buff, .75, -.5, -.55, { blue: true }],
  ['cast-grey-slab', 158, 62, 112, grey, .85, .16, -.14, { form: 'slab' }],
  ['cast-pink-bit', 115, 43, 26, lilac, .5, .8, .3, { form: 'piece' }],
  ['cast-blue-line', 62, 88, 126, grey, .3, -.25, .08, { blue: true }],
  ['cast-front-left', 85, 120, 108, mint, .28, 2.75, .08],
  ['cast-left-edge', 20, 124, 46, mint, .4, .9, -.2],
  ['cast-middle-left', 180, 108, 82, mint, .2, .2, .05],
  ['cast-dark-teeth', 139, 152, 88, sea, .15, -.15, -.06, { stain: .55 }],
  ['cast-old-brown', 225, 170, 92, brown, .42, -.3, .12, { sockets: true, stain: .7 }],
  ['cast-pink-base', 260, 163, 70, lilac, .2, .35, -.12, { form: 'slab' }],
  ['cast-top-front', 322, 41, 122, mint, .24, -.08, .03],
  ['cast-arch-large', 271, 81, 100, mint, 1.3, .25, .9, { form: 'arch' }],
  ['cast-under-top', 305, 79, 58, sea, .3, .1, .1],
  ['cast-center-right', 372, 102, 132, pale, .3, -.2, -.1, { sockets: true }],
  ['cast-center-lower', 265, 140, 128, mint, .22, .25, .06],
  ['cast-blue-marked', 391, 145, 126, mint, .25, -.05, -.03, { blue: true, wax: false }],
  ['cast-white-front', 371, 192, 154, cream, .12, -.12, .09, { blue: true }],
  ['cast-small-green-bottom', 285, 204, 32, mint, .2, .6, .3, { form: 'piece' }],
  ['cast-small-green-bits', 224, 207, 36, mint, .5, -.9, -.4, { form: 'piece' }],
  ['cast-fragment-behind-card4', 426, 240, 36, mint, .3, .4, -.2, { form: 'piece' }],
  ['cast-grey-blue-lines', 444, 100, 74, buff, .4, .3, .14, { blue: true, stain: .25 }],
  ['cast-back-mint-tip', 471, 76, 40, mint, 1.2, -.4, 1.3, { form: 'piece', blue: true }],
  ['cast-row-mid', 462, 136, 72, mint, .14, -.3, -.04],
  ['cast-right-mid', 488, 188, 70, mint, .18, -.5, .1, { blue: true, wax: false }],
  ['cast-right-front', 505, 228, 112, mint, .18, .08, -.05, { stumps: true, blue: true, wax: true }],
  ['cast-right-upper', 546, 146, 130, mint, .24, .1, .06],
  ['cast-right-top-edge', 586, 113, 68, mint, .2, -.3, -.1],
  ['cast-far-right', 610, 222, 56, sea, .35, -1.1, .2],
  ['cast-far-right-slivers', 616, 160, 30, mint, .6, -.8, .9, { form: 'piece' }],
  ['cast-under-card4', 593, 312, 64, mint, .9, -.6, .4, { form: 'piece' }],
]

function heap(low: boolean) {
  const detail = low ? 0 : 1, parts: T.BufferGeometry[] = []
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler()
  casts.forEach(([, u, v, wide, tone, pitch, yaw, roll, marks], i) => {
    const s = wide * PX * 1.06
    q.setFromEuler(e.set(pitch, yaw, roll, 'ZXY'))
    const geo = jawCast(31 + i, tone, detail, marks)
    // The last few lie out of the pile at the front right, beside and under the end card.
    const at = new T.Vector3(atX(u), atY(u, v), atZ(u, v))
    if (u > 570 && v > 200) at.set(Math.min(13.6, at.x), deck + .02, 4.868)
    geo.applyMatrix4(m.compose(at, q, new T.Vector3(s, s, s)))
    // Those deeper in the heap stand in the shade of those in front.
    // The daylight comes from the lane and above: faces turned from it go dim, and so do those deep in the pile.
    const color = geo.attributes.color, pos = geo.attributes.position, normal = geo.attributes.normal
    for (let k = 0; k < pos.count; k++) {
      const facing = T.MathUtils.clamp(.55 + normal.getY(k) * .5 + normal.getZ(k) * .3 - normal.getX(k) * .15, .34, 1.15)
      const lit = facing * T.MathUtils.clamp(.92 + (pos.getY(k) - deck - .02) * 2.4 + (pos.getZ(k) - 4.76) * .7, .6, 1.12)
      color.setXYZ(k, color.getX(k) * lit, color.getY(k) * lit, color.getZ(k) * lit)
    }
    parts.push(geo)
  })
  const merged = new T.Mesh(mergeGeometries(parts)!, castMaterial(.17))
  for (const p of parts) p.dispose()
  merged.castShadow = merged.receiveShadow = true
  return merged
}

// The four cards of the photograph, then two more in the far pane: x, painted face.
const cards: [number, number][] = [[13.145, 0], [13.269, 1], [13.393, 2], [13.517, 3], [12.72, 1], [12.94, 0]]

function toothCards(low: boolean) {
  const g = new T.Group(), wide = .118, tall = .062
  cards.forEach(([x, n], i) => {
    const face = new T.TextureLoader().load(cardFaces)
    face.colorSpace = T.SRGBColorSpace
    face.anisotropy = 8
    face.repeat.set(.5, .5)
    face.offset.set(n % 2 * .5, n < 2 ? .5 : 0)
    const card = toothCard({ width: wide, height: tall, teeth: 8, seed: i, back: true, face, detail: low ? 0 : 1 })
    // Feet in the track, leaning back on the casts, none quite square to its neighbour.
    const lean = .3 + [.02, -.03, 0, .04, .01, -.02][i]
    card.rotation.set(-lean, [0, .02, -.015, -.03, .02, 0][i], [.012, -.02, .006, -.014, .018, -.008][i])
    // Seat the lowest corner above the tarnished slips, including the roll and backing thickness.
    const foot = new T.Box3().setFromObject(card, true).min.y
    card.position.set(x, deck + .0046 - foot, 4.928 - tall / 2 * Math.sin(lean))
    if (i === 1) {
      const edge = new T.Mesh(new T.BoxGeometry(wide - .003, .0024, .0056), new T.MeshStandardMaterial({ color: '#b49a72', roughness: .8 }))
      edge.position.set(0, tall / 2 + .0013, -.002)
      card.add(edge)
    }
    if (i === 3) {
      const scrap = foil(.016)
      scrap.rotation.z = .35
      const bounds = new T.Box3().setFromObject(scrap, true)
      scrap.position.set(-wide / 2 + .007, tall / 2 - .003, .0001 - bounds.min.z)
      card.add(scrap)
    }
    g.add(card)
  })
  return g
}

export function windowDisplay(low: boolean) {
  const g = new T.Group(), detail = low ? 0 : 1
  const add = <O extends T.Object3D>(o: O, x: number, y: number, z: number, rz = 0) => {
    o.position.set(x, y, z)
    o.rotation.z = rz
    g.add(o)
    return o
  }
  // The case: dark boards under the casts, the metal front with its track, grey cloth below and black cloth behind.
  const boards = new T.Mesh(new T.BoxGeometry(1.07, .008, .455), new T.MeshStandardMaterial({ color: '#17140f', roughness: .9 }))
  add(boards, 13.1, deck - .0045, 4.6855)
  add(caseRail(1.058), 13.099, deck + .003, front)
  add(foldedCloth(1.058, deck - .042 - shelf - .006), 13.099, deck - .039, 4.94)
  add(blackCloth(1.074, .36), 13.1, shelf, 4.452)
  for (const x of [12.557, 13.646]) add(blackCloth(.27, .22), x, shelf, 4.585).rotation.y = Math.PI / 2
  add(new T.Mesh(new T.BoxGeometry(.01, .13, .022), new T.MeshStandardMaterial({ color: '#2c2d2b', roughness: .45, metalness: .5 })), 13.635, shelf + .065, 4.962)

  g.add(heap(low))
  // More of the heap under and behind, so that nothing hangs in the air, and on into the far pane.
  add(castHeap({ width: .47, depth: .3, height: low ? .12 : .165, size: .09, seed: 98, detail, lift: .09 }), 13.38, deck - .014, 4.62)
  add(castHeap({ width: .58, depth: .36, height: low ? .14 : .19, size: .098, seed: 19, detail, lift: .12 }), 12.858, deck - .016, 4.68)
  g.add(tag(toothCards(low), 'shop-false-teeth-card'))

  add(brassBrush(), atX(62), deck + .14, 4.6, -.2)
  const stick = add(waxStick(.115, .0085, '#f0e8e2', 1), atX(443), deck + .15, 4.625, -.6)
  stick.rotation.x = -.2
  add(waxStick(.052, .009, '#f0e6e0', 2), atX(605), deck + .03, 4.9, .45)
  add(new T.Mesh(new T.BoxGeometry(.028, .006, .012), new T.MeshStandardMaterial({ color: '#e8c6c4', roughness: .5 })), atX(340), atY(340, 72) + .012, atZ(340, 72) + .035, -.25)
  add(knottedBag(.11, detail), atX(560), deck + .132, 4.6)
  add(sandBoard(.046, .05), 13.6045, deck + .004, 4.887)
  return g
}
