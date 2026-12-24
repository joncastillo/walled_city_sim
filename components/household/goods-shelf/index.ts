// A high plank of stored things in a one-room home: a roped quilt, old suitcases, a cane basket and a biscuit
// tin on top, and pans, a strainer, cloth shoes, garlic and a carrier bag hung on hooks under it. Seen mostly
// from below, so the underside, brackets and hooks are modelled too. Back is -Z, the origin is on the floor at
// the middle of the wall, and the plank is at 'high'. Contents are inferred from study-6 and the panorama.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../engine/objects'
import { cloth, printed, solid, plain, worn, flower } from '../cloth/print'
import { bagShape } from '../hung-bags'
import { basket } from '../../street/market-stall/stock'

type XYZ = [number, number, number]

function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const slab = (g: T.Object3D, size: XYZ, at: XYZ, material: T.Material, round = .008) =>
  add(g, new RoundedBoxGeometry(...size, 2, Math.min(round, ...size.map(s => s * .45))), material, at)
const tube = (g: T.Object3D, points: XYZ[], radius: number, material: T.Material, tension = .5) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', tension), points.length * 8, radius, 7), material)
const turned = (profile: number[][], sides = 28) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)

const timber = () => printed('goods-plank', 512, 96, (c, r) => {
  c.fillStyle = '#6f5134'; c.fillRect(0, 0, 512, 96)
  for (let i = 0; i < 120; i++) {
    const y = r() * 96
    c.strokeStyle = i % 3 ? 'rgba(45,28,14,.35)' : 'rgba(190,160,115,.2)'; c.lineWidth = .5 + r() * 1.8
    c.beginPath(); c.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x * .013 + y * .11) * 4 + r())
    c.stroke()
  }
  worn(c, r, 512, 96, 2)
}, .75)
// Newspaper laid on the plank and left to curl over the front edge.
const newsprint = () => printed('goods-news', 512, 128, (c, r) => {
  c.fillStyle = '#b3a27a'; c.fillRect(0, 0, 512, 128)
  // Columns of small print, a headline here and there and a blurred picture.
  for (let x = 4; x < 508; x += 42) {
    for (let y = 4; y < 126; y += 4) for (let k = 0; k < 36; k += 4) if (r() < .8) { c.fillStyle = 'rgba(48,40,30,' + (.3 + r() * .5) + ')'; c.fillRect(x + k, y, 3, 2) }
    c.fillStyle = 'rgba(90,70,40,.4)'; c.fillRect(x + 38, 0, 1, 128)
  }
  c.fillStyle = '#2e281f'; c.font = 'bold 24px "Microsoft JhengHei","Noto Sans CJK TC",serif'
  for (const [i, word] of ['\u6e2f\u805e', '\u99ac\u7d93', '\u5a1b\u6a02'].entries()) { c.fillStyle = '#b3a27a'; c.fillRect(30 + i * 176, 36, 96, 28); c.fillStyle = '#2e281f'; c.fillText(word, 40 + i * 176, 60) }
  c.fillStyle = 'rgba(60,52,40,.55)'; c.fillRect(132, 72, 74, 44)
  worn(c, r, 512, 128, 1.5)
})
const vinyl = (key: string, colour: string) => printed('case-' + key, 256, 128, (c, r) => {
  c.fillStyle = colour; c.fillRect(0, 0, 256, 128)
  // Pebbled grain, scuffed pale at the corners.
  for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.2)' : 'rgba(255,240,210,.1)'; c.fillRect(r() * 256, r() * 128, 2, 2) }
  for (const x of [6, 250]) for (const y of [6, 122]) for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(225,205,165,.3)'; c.fillRect(x + (r() - .5) * 34, y + (r() - .5) * 22, 2 + r() * 6, 1 + r() * 2) }
  c.strokeStyle = 'rgba(230,214,170,.45)'; c.setLineDash([4, 4]); c.strokeRect(9, 9, 238, 110)
  worn(c, r, 256, 128, 1.5)
}, .55)
const quilt = () => cloth('goods-quilt', 256, 256, (c, r) => {
  c.fillStyle = '#9e4a52'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 40; i++) flower(c, r() * 256, r() * 256, 6 + r() * 7, i % 3 ? '#d9b9a4' : '#6e8062', '#c2954a')
  worn(c, r, 256, 256, 1.4)
}, .5)

// An S hook from the front rail; returns the height of its lower bend.
function hook(g: T.Object3D, x: number, high: number, z: number, long: number) {
  const iron = solid('#55524a', .45, .7), foot = high - long
  tube(g, [[x, high - .008, z - .02], [x, high + .002, z + .008], [x, high - .03, z + .014], [x, foot + .03, z], [x, foot, z + .012], [x, foot + .016, z + .026]], .0032, iron, .4)
  return foot
}

// A bulky thing on its side: a squashed, creased roll tied round in two places.
function bundle(g: T.Object3D, at: XYZ) {
  const roll = new T.CylinderGeometry(.11, .11, .46, 28, 30).rotateZ(Math.PI / 2), p = roll.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, y)
    const tie = 1 - .2 * Math.exp(-(((Math.abs(x) - .13) / .018) ** 2))
    const fold = 1 + .07 * Math.sin(x * 31 + a * 3) + .05 * Math.sin(a * 7 - x * 17)
    const k = tie * fold * (1 - .25 * Math.abs(x / .23) ** 6)
    p.setXYZ(i, x, Math.max(-.085, y * k * .9), z * k * 1.12)
  }
  roll.computeVertexNormals()
  add(g, roll, quilt(), at)
  const raffia = solid('#b8a26a', .9)
  for (const side of [-.13, .13])
    add(g, new T.TorusGeometry(.093, .0045, 6, 36).rotateY(Math.PI / 2), raffia, [at[0] + side, at[1] + .003, at[2]]).scale.set(1, .93, 1.14)
}

// A cheap cardboard-and-vinyl case with a taped corner, metal corners, two latches and a handle.
function suitcase(g: T.Object3D, at: XYZ, [w, h, d]: XYZ, skin: T.Material, turn: number) {
  const box = new T.Group()
  box.position.set(...at)
  box.rotation.y = turn
  g.add(box)
  const brass = solid('#a8915a', .35, .75), dark = solid('#2a2019', .6)
  slab(box, [w, h, d], [0, h / 2, 0], skin, .022)
  slab(box, [w + .004, .006, d + .004], [0, h * .68, 0], dark, .002)
  for (const x of [-1, 1]) for (const y of [0, 1]) slab(box, [.032, .032, .012], [x * (w / 2 - .016), .016 + y * (h - .032), d / 2 - .003], brass, .006)
  for (const x of [-.27, .27]) {
    slab(box, [.028, .036, .008], [x * w, h * .68, d / 2 + .003], brass, .003)
    add(box, new T.CylinderGeometry(.004, .004, .006, 8).rotateX(Math.PI / 2), dark, [x * w, h * .64, d / 2 + .008])
  }
  tube(box, [[-.055, h * .5, d / 2], [-.045, h * .5, d / 2 + .028], [.045, h * .5, d / 2 + .028], [.055, h * .5, d / 2]], .008, dark, .2)
}

export function goodsShelf(high = 2.08, seed = 7) {
  const g = new T.Group(), r = random(seed), width = 1.28, deep = .3, top = high + .014
  const iron = solid('#3c3b37', .55, .6)
  slab(g, [width, .028, deep], [0, high, deep / 2], timber(), .007)
  // The paper follows the plank and sags over its front in a wavy edge.
  const paper = new T.PlaneGeometry(width * .72, deep + .02, 36, 16).rotateX(-Math.PI / 2), at = paper.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i) + deep / 2 + .01, over = Math.max(0, z - deep)
    at.setXYZ(i, x, over ? top + .002 - over * (1 + .7 * Math.max(0, Math.sin(x * 7.3) * Math.sin(x * 17))) : top + .002, Math.min(z, deep + .004 + over * .1))
  }
  paper.computeVertexNormals()
  add(g, paper, newsprint(), [-.1, 0, 0])
  // Flat iron brackets, each with a diagonal strut and its screws.
  for (const x of [-.52, .52]) {
    slab(g, [.026, .26, .006], [x, high - .144, .003], iron, .002)
    slab(g, [.026, .006, .25], [x, high - .017, .13], iron, .002)
    tube(g, [[x, high - .25, .008], [x, high - .022, .235]], .006, iron)
    for (const y of [high - .06, high - .24]) add(g, new T.SphereGeometry(.007, 8, 6), solid('#7a6a58', .4, .7), [x, y, .007])
  }

  bundle(g, [-.4, top + .086, .15])
  suitcase(g, [.07, top, .148], [.4, .15, .26], vinyl('brown', '#6e3a2c'), .03)
  suitcase(g, [.05, top + .151, .14], [.33, .105, .23], vinyl('green', '#3f5348'), -.09)
  const cane = basket(.11, .14)
  cane.position.set(.44, top, .15)
  g.add(cane)
  // Folded cloths heaped in the basket.
  for (let i = 0; i < 3; i++) slab(g, [.14 - i * .012, .032, .11], [.44 + (r() - .5) * .02, top + .105 + i * .03, .15], plain(['#54708e', '#c8bfa8', '#8d3f3a'][i], .2), .015).rotation.y = (r() - .5) * .9
  // A round butter biscuit tin, kept for buttons and papers.
  const lid = printed('goods-biscuit', 256, 64, (c, random) => {
    c.fillStyle = '#27406e'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#c9a54a'; c.fillRect(0, 5, 256, 3); c.fillRect(0, 56, 256, 3)
    c.fillStyle = '#e7d8b4'; c.textAlign = 'center'; c.font = 'bold 19px Georgia,serif'
    for (const x of [64, 192]) { c.fillText('BUTTER COOKIES', x, 30, 116); c.font = '14px Georgia,serif'; c.fillText('DANISH STYLE', x, 47); c.font = 'bold 19px Georgia,serif' }
    worn(c, random, 256, 64, 2)
  }, .35)
  add(g, new T.CylinderGeometry(.085, .085, .075, 32, 1, true), lid, [.075, top + .294, .14]).rotation.y = -1.2
  add(g, new T.CylinderGeometry(.089, .089, .016, 32), solid('#2d4674', .3, .4), [.075, top + .338, .14])
  // A coil of washing line and a folded paper fan left on the bundle's side of the cases.
  for (let i = 0; i < 4; i++)
    add(g, new T.TorusGeometry(.062 - i * .003, .006, 6, 28).rotateX(Math.PI / 2 + (i - 1.5) * .06), solid('#b9a878', .9), [-.17, top + .008 + i * .011, .22])

  // Under the plank, on hooks from the front edge.
  const under = high - .014, front = deep - .04
  const alloy = solid('#b4b6ae', .32, .75), black = solid('#26211d', .5, .3)
  // A dented aluminium saucepan hung by its handle, its mouth to the wall.
  let y = hook(g, -.52, under, front, .07)
  add(g, new T.TorusGeometry(.012, .004, 6, 16), black, [-.52, y - .006, front + .012])
  slab(g, [.022, .13, .012], [-.52, y - .08, front + .012], black, .005)
  const pan = add(g, turned([[0, 0], [.085, 0], [.092, .006], [.095, .085], [.101, .09], [.094, .092], [.088, .083], [.086, .01], [0, .008]]), alloy, [-.52, y - .235, front + .045])
  pan.rotation.x = -Math.PI / 2
  // A wire skimmer on a bamboo handle.
  y = hook(g, -.32, under, front, .05)
  tube(g, [[-.32, y + .004, front + .01], [-.32, y - .2, front + .012]], .009, solid('#a58a52', .6))
  const bowl = new T.Group()
  bowl.position.set(-.32, y - .265, front + .012)
  g.add(bowl)
  for (const [radius, z] of [[.068, 0], [.05, -.014], [.028, -.024]]) add(bowl, new T.TorusGeometry(radius, z ? .0016 : .004, 5, 32), alloy, [0, 0, z])
  for (let i = -4; i <= 4; i++) {
    const c = i * .015, half = Math.sqrt(.068 ** 2 - c * c), dip = -.026 * (1 - (c / .068) ** 2)
    tube(bowl, [[c, -half, 0], [c, 0, dip], [c, half, 0]], .0009, alloy)
    tube(bowl, [[-half, c, 0], [0, c, dip], [half, c, 0]], .0009, alloy)
  }
  // Black cloth shoes, tied together by a string over the hook.
  y = hook(g, -.08, under, front, .045)
  for (const side of [-1, 1]) {
    const x = -.08 + side * .042, shoe = new T.Group()
    shoe.position.set(x, y - .2 - side * .014, front + .01 + side * .006)
    shoe.rotation.set(0, side * .35, side * .09)
    g.add(shoe)
    tube(g, [[-.08, y + .006, front + .012], [x, y - .1 - side * .014, front + .014]], .0016, solid('#c9bfa2', .9))
    add(shoe, new T.CapsuleGeometry(.036, .13, 6, 14), plain('#2b2a30', .15)).scale.set(1, 1, .6)
    add(shoe, new T.CapsuleGeometry(.038, .132, 6, 14), solid('#cfc6ac', .85), [0, 0, -.012]).scale.set(1.04, 1.01, .32)
    add(shoe, new T.TorusGeometry(.023, .005, 6, 20), solid('#8d877a', .9), [0, .032, .022]).scale.set(.85, 1.5, .6)
    add(shoe, new T.BoxGeometry(.05, .009, .006), plain('#2b2a30', .1), [0, .012, .025])
  }
  // Heads of garlic in a red net.
  y = hook(g, .16, under, front, .09)
  const skin = solid('#d8d0c0', .75), net = solid('#a8322a', .8)
  for (let i = 0; i < 6; i++) {
    const x = .16 + (i % 2 ? .022 : -.022) + (r() - .5) * .012, low = y - .11 - Math.floor(i / 2) * .045
    const head = add(g, turned([[0, 0], [.018, .004], [.029, .02], [.024, .036], [.007, .046], [.004, .062], [0, .063]], 10), skin, [x, low, front + .012 + (r() - .5) * .025])
    head.rotation.z = (r() - .5) * .9
  }
  for (const s of [-1, -.6, -.2, .2, .6, 1]) for (const lean of [-.025, .025])
    tube(g, [[.16, y, front + .012], [.16 + s * .05 + lean, y - .09, front + .012 + .042 * (1 - Math.abs(s) * .3)], [.16 + s * .048 - lean, y - .18, front + .045 - Math.abs(s) * .02], [.16, y - .228, front + .012]], .0009, net)
  // A thin red carrier bag, knotted at the handles.
  y = hook(g, .43, under, front, .04)
  const film = printed('goods-film', 128, 128, (c, random) => {
    c.fillStyle = '#b14a50'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      const x = random() * 128, top = random() * 128
      c.strokeStyle = i % 2 ? 'rgba(255,225,220,.4)' : 'rgba(80,14,20,.3)'; c.lineWidth = .6 + random() * 2
      c.beginPath(); c.moveTo(x, top); c.lineTo(x + random() * 16 - 8, top + 8 + random() * 26); c.stroke()
    }
  }, .42)
  Object.assign(film, { transparent: true, opacity: .9 })
  add(g, bagShape(2.3), film, [.43, y - .2, front + .02]).scale.set(.1, .14, .075)
  for (const side of [-1, 1]) tube(g, [[.43 + side * .018, y - .09, front + .02], [.43 + side * .028, y - .035, front + .018], [.43, y + .006, front + .012]], .006, film)
  return g
}
