// A high plank of stored things in a one-room home: a roped quilt, old suitcases, a cane basket and a biscuit
// tin on top, and pans, a strainer, cloth shoes, garlic and a carrier bag hung on hooks under it. Seen mostly
// from below, so the underside is modelled too: three boards on two cleats, brackets, and a hook rail held by
// screw eyes. Back is -Z, the origin is on the floor at the middle of the wall, and the plank is at 'high'. Contents are inferred from study-6 and the panorama.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { cloth, printed, solid, plain, worn, flower } from '../cloth/print'
import { carrierBag } from '../carrier-bag'
import { contactShadow } from '../../vehicles/contact-shadow'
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
// A round bar or cord through the points, its two ends closed.
function tube(g: T.Object3D, points: XYZ[], radius: number, material: T.Material, tension = .5) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', tension)
  const end = new T.SphereGeometry(radius, 7, 5)
  for (const at of [points[0], points[points.length - 1]]) add(g, end, material, at)
  return add(g, new T.TubeGeometry(curve, points.length * 8, radius, 7), material)
}
const turned = (profile: number[][], sides = 28) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)

// Unpainted softwood. The room's lamps hardly reach the face a walker looks up at, so the wood gives back a little
// of its own colour, standing in for the light thrown up from the floor.
function timber() {
  const made = printed('goods-plank', 512, 96, (c, r) => {
  c.fillStyle = '#8c6a46'; c.fillRect(0, 0, 512, 96)
  for (let i = 0; i < 120; i++) {
    const y = r() * 96
    c.strokeStyle = i % 3 ? 'rgba(45,28,14,.35)' : 'rgba(190,160,115,.2)'; c.lineWidth = .5 + r() * 1.8
    c.beginPath(); c.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x * .013 + y * .11) * 4 + r())
    c.stroke()
  }
  // Two knots, the kitchen's grease and soot gathered in patches, and old nail holes.
  for (const [x, y] of [[118, 34], [371, 66]]) for (let k = 5; k > 0; k--) {
    c.fillStyle = k % 2 ? 'rgba(58,34,16,.55)' : 'rgba(150,112,72,.5)'
    c.beginPath(); c.ellipse(x, y, k * 2.6, k * 1.4, .1, 0, Math.PI * 2); c.fill()
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * 512, y = r() * 96, s = 14 + r() * 30, soot = c.createRadialGradient(x, y, 0, x, y, s)
    soot.addColorStop(0, 'rgba(36,24,12,.3)'); soot.addColorStop(1, 'rgba(36,24,12,0)')
    c.fillStyle = soot; c.fillRect(x - s, y - s, s * 2, s * 2)
  }
  for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(30,18,10,.7)'; c.beginPath(); c.arc(r() * 512, r() * 96, 1.2 + r(), 0, Math.PI * 2); c.fill() }
  worn(c, r, 512, 96, 2)
  }, .75)
  Object.assign(made, { emissive: new T.Color('#ffead0'), emissiveMap: made.map, emissiveIntensity: .14, bumpMap: made.map, bumpScale: .6 })
  return made
}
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

// An S hook looped over the rail at (rail, z); returns the height of its lower bend, `long` under the plank's face.
function hook(g: T.Object3D, x: number, under: number, rail: number, z: number, long: number) {
  const iron = solid('#77736a', .42, .55), foot = under - long
  tube(g, [[x, rail - .006, z - .009], [x, rail + .0085, z], [x, rail - .002, z + .01], [x, foot + .028, z + .002], [x, foot, z + .012], [x, foot + .016, z + .026]], .0032, iron, .4)
  return foot
}

// A bulky thing on its side: a squashed, creased roll tied round in two places.
function bundle(g: T.Object3D, at: XYZ) {
  const roll = new T.CylinderGeometry(.11, .11, .46, 48, 46).rotateZ(Math.PI / 2), p = roll.attributes.position
  const press = (x: number, y: number, z: number): XYZ => {
    const a = Math.atan2(z, y)
    const tie = 1 - .2 * Math.exp(-(((Math.abs(x) - .13) / .018) ** 2))
    const fold = 1 + .07 * Math.sin(x * 31 + a * 3) + .05 * Math.sin(a * 7 - x * 17)
    const k = tie * fold * (1 - .25 * Math.abs(x / .23) ** 6)
    return [x, Math.max(-.085, y * k * .9), z * k * 1.12]
  }
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...press(p.getX(i), p.getY(i), p.getZ(i)))
  roll.computeVertexNormals()
  add(g, roll, quilt(), at)
  // The rolled layers show at both ends.
  for (const side of [-1, 1]) {
    const spiral = Array.from({ length: 34 }, (_, i): XYZ => {
      const a = i * .5, k = .008 + i * .0018
      return [at[0] + side * .231, at[1] + Math.sin(a) * k * .9, at[2] + Math.cos(a) * k * 1.1]
    })
    tube(g, spiral, .0018, solid('#4a2229', .95))
  }
  const raffia = solid('#b8a26a', .9)
  for (const side of [-.13, .13]) {
    const round = Array.from({ length: 49 }, (_, i): XYZ => {
      const a = i / 48 * Math.PI * 2, [x, y, z] = press(side, Math.cos(a) * .113, Math.sin(a) * .113)
      return [at[0] + x, at[1] + y, at[2] + z]
    })
    tube(g, round, .0045, raffia)
    // The knot on top and its two loose ends.
    const [, high, out] = press(side, .1, .05), knot: XYZ = [at[0] + side, at[1] + high, at[2] + out]
    add(g, new T.SphereGeometry(.009, 10, 8), raffia, knot)
    for (const lean of [-1, 1]) tube(g, [knot, [knot[0] + lean * .018, knot[1] + .006, knot[2] + .018], [knot[0] + lean * .03, knot[1] - .02, knot[2] + .036]], .003, raffia)
  }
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
  // A strip of yellowed tape over one split corner, turned over onto the end.
  const tape = solid('#bfa66e', .5)
  slab(box, [.058, .022, .0016], [w / 2 - .042, h - .032, d / 2 + .0038], tape, .0006).rotation.z = -.72
  slab(box, [.0016, .022, .055], [w / 2 + .0006, h - .044, d / 2 - .048], tape, .0006).rotation.x = .2
  tube(box, [[-.055, h * .5, d / 2], [-.045, h * .5, d / 2 + .028], [.045, h * .5, d / 2 + .028], [.055, h * .5, d / 2]], .008, dark, .2)
}

// A cloth shoe hung sole to the wall, toe down: a stitched cotton sole, a black upper with a bound mouth and the
// pale lining showing inside. Its middle is the origin and its upper faces +Z.
const LAST: [number, number][] = [[0, 0], [.015, .018], [.05, .029], [.14, .037], [.3, .041], [.48, .034], [.62, .031], [.8, .033], [.93, .027], [.98, .018], [1, 0]]
function shoe() {
  const g = new T.Group(), long = .2
  const along = (t: number) => (t - .5) * long
  const wide = (t: number) => {
    const i = Math.max(1, LAST.findIndex(([at]) => at >= t)), [a, p] = LAST[i - 1], [b, q] = LAST[i]
    return p + (q - p) * Math.min(1, Math.max(0, (t - a) / (b - a)))
  }
  // Height of the upper over the sole: full at the toes, lower at the waist, a stiff back at the heel.
  const tall = (t: number) => (.012 + .021 * Math.sin(Math.PI * Math.min(1, t * 1.6)) + .014 * t ** 4) * Math.min(1, .25 + t * 7, .3 + (1 - t) * 9)
  const skin = (t: number, a: number, sink = 1): XYZ => {
    const c = Math.cos(a)
    return [Math.sign(c) * Math.abs(c) ** .7 * wide(t) * .96, along(t), Math.sin(a) ** .8 * tall(t) * sink]
  }
  const outline = [...LAST.map(([t, w]) => new T.Vector2(w, along(t))), ...LAST.slice(1, -1).reverse().map(([t, w]) => new T.Vector2(-w, along(t)))]
  const sole = new T.ExtrudeGeometry(new T.Shape().splineThru([...outline, outline[0]]), { depth: .014, bevelEnabled: true, bevelThickness: .002, bevelSize: .0015, bevelSegments: 2 })
  add(g, sole, solid('#cfc4a4', .9), [0, 0, -.016])
  // Rows of hemp stitching round the edge of the layered sole.
  for (const z of [-.012, -.006]) tube(g, [...outline, outline[0]].map((p): XYZ => [p.x * 1.05, p.y * 1.008, z]), .0009, solid('#8a7a58', .95))
  // The mouth is an ellipse in (along, round) from just past the vamp to near the heel.
  const mouth = { t: .72, dt: .22, da: 1.05 }
  const inside = (t: number, a: number) => ((t - mouth.t) / mouth.dt) ** 2 + ((a - Math.PI / 2) / mouth.da) ** 2 < 1
  const rows = 40, columns = 28
  const shell = (open: boolean, sink: number, material: T.Material) => {
    const points: number[] = [], uvs: number[] = [], index: number[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) {
      let t = j / rows, a = i / columns * Math.PI
      // Vertices just inside the mouth are drawn out to its rim, so the edge is smooth.
      if (open && inside(t, a)) {
        const k = 1 / Math.max(.001, Math.hypot((t - mouth.t) / mouth.dt, (a - Math.PI / 2) / mouth.da))
        t = mouth.t + (t - mouth.t) * k
        a = Math.PI / 2 + (a - Math.PI / 2) * k
      }
      points.push(...skin(t, a, sink))
      uvs.push(i / columns, t)
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
      if (open && inside((j + .5) / rows, (i + .5) / columns * Math.PI)) continue
      const a = j * (columns + 1) + i, b = a + columns + 1
      index.push(a, a + 1, b, b, a + 1, b + 1)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    add(g, geometry, material)
  }
  shell(true, 1, plain('#34323a', .12))
  shell(false, .22, plain('#8f877a', .1))
  tube(g, Array.from({ length: 29 }, (_, i): XYZ => {
    const a = i / 28 * Math.PI * 2
    return skin(mouth.t + Math.cos(a) * mouth.dt, Math.PI / 2 + Math.sin(a) * mouth.da)
  }), .0024, plain('#1d1c21', .08))
  return g
}

export function goodsShelf(high = 2.08, seed = 7) {
  const g = new T.Group(), r = random(seed), width = 1.28, deep = .3, top = high + .014
  const iron = solid('#5a564d', .55, .45), wood = timber()
  // Three boards with dark joints between them, sawn a little unequal, on two cleats.
  const boards = [[.098, .004], [.094, -.006], [.1, .002]]
  let edge = 0
  for (const [board, shift] of boards) {
    slab(g, [width + shift, .028, board], [shift / 2, high, edge + board / 2], wood, .005)
    edge += board + .004
  }
  for (const x of [-.24, .27]) {
    slab(g, [.045, .016, .232], [x, high - .022, .124], wood, .003)
    for (const z of [.045, .145, .23]) add(g, new T.SphereGeometry(.0055, 8, 5), solid('#6b5a48', .6, .5), [x, high - .0295, Math.min(z, .222)]).scale.y = .4
  }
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

  // The shade the loaded plank throws down the wall, forward of the painted face.
  const shade = contactShadow(width * 1.22, .34)
  shade.rotation.x = 0
  shade.position.set(.02, high - .12, .0065)
  g.add(shade)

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
  // Rolled edges on the lid and the foot.
  for (const [y, radius] of [[top + .345, .087], [top + .33, .089], [top + .26, .085]])
    add(g, new T.TorusGeometry(radius, .0028, 6, 40).rotateX(Math.PI / 2), solid('#9a8a5a', .4, .6), [.075, y, .14])
  // A coil of washing line and a folded paper fan left on the bundle's side of the cases.
  for (let i = 0; i < 4; i++)
    add(g, new T.TorusGeometry(.062 - i * .003, .006, 6, 28).rotateX(Math.PI / 2 + (i - 1.5) * .06), solid('#b9a878', .9), [-.17, top + .008 + i * .011, .22])

  // Under the plank, on hooks from the front edge.
  const under = high - .014, front = deep - .04, rail = under - .016
  // The hooks ride on a rod run through screw eyes under the front board.
  tube(g, [[-.58, rail, front], [.55, rail, front]], .005, iron)
  for (const x of [-.56, -.2, .29, .53]) {
    add(g, new T.TorusGeometry(.0075, .0028, 6, 16).rotateY(Math.PI / 2), iron, [x, rail, front])
    add(g, new T.CylinderGeometry(.0028, .0028, .01, 8), iron, [x, under - .004, front])
  }
  const alloy = solid('#b4b6ae', .32, .75), black = solid('#26211d', .5, .3)
  // A dented aluminium saucepan hung by its handle, its mouth to the wall.
  let y = hook(g, -.52, under, rail, front, .09)
  add(g, new T.TorusGeometry(.012, .004, 6, 16), black, [-.52, y - .006, front + .012])
  slab(g, [.022, .13, .012], [-.52, y - .08, front + .012], black, .005)
  const pan = add(g, turned([[0, 0], [.085, 0], [.092, .006], [.095, .085], [.101, .09], [.094, .092], [.088, .083], [.086, .01], [0, .008]], 48), alloy, [-.52, y - .235, front + .045])
  pan.rotation.x = -Math.PI / 2
  // Its base, the side a walker sees: blacked by the stove in an uneven round, with the pressed rings showing.
  const scorch = printed('goods-pan-soot', 128, 128, (c, random) => {
    c.fillStyle = '#9a9b93'; c.fillRect(0, 0, 128, 128)
    const soot = c.createRadialGradient(68, 70, 8, 64, 64, 62)
    soot.addColorStop(0, 'rgba(30,24,18,.55)'); soot.addColorStop(.55, 'rgba(22,17,12,.85)'); soot.addColorStop(1, 'rgba(60,48,30,.1)')
    c.fillStyle = soot; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) {
      const x = random() * 128, y = random() * 128
      c.strokeStyle = 'rgba(215,215,205,.3)'; c.lineWidth = .7
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + random() * 18 - 9, y + random() * 8 - 4); c.stroke()
    }
  }, .45)
  Object.assign(scorch, { metalness: .5 })
  add(g, new T.CircleGeometry(.086, 40), scorch, [-.52, y - .235, front + .0465])
  for (const radius of [.03, .055, .078]) add(g, new T.TorusGeometry(radius, .0012, 5, 48), solid('#6e6c64', .4, .7), [-.52, y - .235, front + .047])
  // Two rivets hold the handle's strap to the side.
  for (const x of [-.008, .008]) add(g, new T.SphereGeometry(.0035, 8, 6), alloy, [-.52 + x, y - .134, front + .02])
  // A wire skimmer on a bamboo handle.
  y = hook(g, -.32, under, rail, front, .08)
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
  y = hook(g, -.08, under, rail, front, .075)
  for (const side of [-1, 1]) {
    const x = -.08 + side * .044, low = y - .185 - side * .014, one = shoe()
    one.position.set(x, low, front + .016 + side * .006)
    one.rotation.set(0, side * .4, side * .09)
    g.add(one)
    tube(g, [[-.08, y + .004, front + .012], [x - side * .012, y - .05, front + .012], [x - side * .009, low + .096, front + .012 + side * .006]], .0016, solid('#c9bfa2', .9))
  }
  // Heads of garlic in a red net.
  y = hook(g, .16, under, rail, front, .11)
  const skin = solid('#d8d0c0', .75), net = solid('#a8322a', .8)
  for (let i = 0; i < 6; i++) {
    const x = .16 + (i % 2 ? .022 : -.022) + (r() - .5) * .012, low = y - .11 - Math.floor(i / 2) * .045
    // Each head swells into cloves round a dry neck, with a tuft of root under it.
    const bulb = turned([[0, .002], [.012, 0], [.022, .007], [.029, .02], [.024, .034], [.01, .044], [.004, .05], [.004, .062], [0, .063]], 36), p = bulb.attributes.position
    for (let k = 0; k < p.count; k++) {
      const clove = .84 + .2 * Math.abs(Math.sin(Math.atan2(p.getZ(k), p.getX(k)) * 3.5)) ** .5
      p.setX(k, p.getX(k) * clove); p.setZ(k, p.getZ(k) * clove)
    }
    bulb.computeVertexNormals()
    const head = add(g, bulb, skin, [x, low, front + .012 + (r() - .5) * .025])
    head.rotation.set(0, r() * 6, (r() - .5) * .9)
    for (let k = 0; k < 5; k++) tube(head, [[0, .002, 0], [Math.cos(k * 1.26) * .007, -.006 - r() * .004, Math.sin(k * 1.26) * .007]], .0006, solid('#9c8766', .95))
  }
  for (const s of [-1, -.6, -.2, .2, .6, 1]) for (const lean of [-.025, .025])
    tube(g, [[.16, y, front + .012], [.16 + s * .044 + lean * .6, y - .1, front + .012 + .042 * (1 - Math.abs(s) * .3)], [.16 + s * .046 - lean * .6, y - .19, front + .046 - Math.abs(s) * .02], [.16, y - .226, front + .012]], .0009, net)
  // A thin red carrier bag of odds and ends, its two handles looped over the hook.
  y = hook(g, .43, under, rail, front, .07)
  const bag = carrierBag({ color: '#b14a50', size: .66, seed, depth: .12, nail: false })
  bag.position.set(.43, y + .004, front + .012)
  bag.rotation.y = -.25
  g.add(bag)
  return g
}
