import * as T from 'three'
import { rod, wire, random, type XYZ } from '../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { bagShape } from '../hung-bags'
import { cloth, printed, worn } from '../cloth/print'
import { chipped, plain, softBox } from '../worn-kit'
import { pad } from './pad'
import { print } from './cloth'
import { hungBed } from './index'

// A tube-frame bed with a second one slung over it from the ceiling, as the section drawing shows them, with what a
// family keeps under, on and round the two. Runs along X with its back to -Z; origin on the floor under its middle.
// 'variant' changes the cloth, so two flats do not sleep under the same things.
const ceiling = 2.52, slung = 1.55, half = .9, side = .38

const check = (key: string, ground: string, band: string, fine: string) => cloth('overbed-' + key, 256, 256, (c, r) => {
  c.fillStyle = ground; c.fillRect(0, 0, 256, 256)
  for (let at = 0; at < 256; at += 64) {
    c.fillStyle = band; c.globalAlpha = .55; c.fillRect(at, 0, 20, 256); c.fillRect(0, at, 256, 20)
    c.fillStyle = fine; c.globalAlpha = .7; c.fillRect(at + 32, 0, 3, 256); c.fillRect(0, at + 32, 256, 3)
  }
  c.globalAlpha = 1
  worn(c, r, 256, 256, .8)
}, .8)

// Terry towel with the two woven bands near each end.
const towel = (ground: string) => cloth('overbed-towel' + ground, 128, 512, (c, r) => {
  c.fillStyle = ground; c.fillRect(0, 0, 128, 512)
  c.fillStyle = 'rgba(150,56,44,.8)'
  for (const y of [34, 58, 446, 470]) c.fillRect(0, y, 128, 9)
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(255,250,232,.4)' : 'rgba(92,76,54,.28)'; c.fillRect(r() * 128, r() * 512, 2, 2) }
  worn(c, r, 128, 512)
}, .25)

const card = () => printed('overbed-carton', 256, 256, (c, r) => {
  c.fillStyle = '#9c7a4e'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(190,160,108,.85)'; c.fillRect(100, 0, 56, 256)
  c.strokeStyle = 'rgba(96,40,30,.75)'; c.lineWidth = 6; c.strokeRect(20, 150, 70, 60)
  c.fillStyle = 'rgba(96,40,30,.75)'; c.font = 'bold 40px "Noto Serif CJK TC", serif'; c.fillText('\u5bb9\u6613', 164, 190)
  worn(c, r, 256, 256, 1.4)
}, .92)

// A hung cloth: a sheet from (x0, top) to (x1, bottom) in pleats that open towards the hem. Named so it can sway.
function hanging(g: T.Object3D, x0: number, x1: number, top: number, bottom: number, z: number, deep: number, material: T.MeshStandardMaterial) {
  const geometry = new T.PlaneGeometry(x1 - x0, top - bottom, 48, 18), at = geometry.attributes.position
  const folds = Math.max(2, Math.round((x1 - x0) / .1))
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = .5 - at.getY(i) / (top - bottom), a = (x / (x1 - x0) + .5) * folds * Math.PI * 2
    at.setXYZ(i, x * (1 + .03 * down), at.getY(i) + (down > .98 ? .008 * Math.sin(a * .5 + 1) : 0),
      deep * (.3 + .7 * down) * (Math.sin(a) + .2 * Math.sin(a * 2.7 + 1)))
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, material)
  material.name = 'hung-cloth'
  sheet.position.set((x0 + x1) / 2, (top + bottom) / 2, z)
  g.add(sheet)
}

// One post-and-arch end of the lower bed.
function endFrame(g: T.Object3D, x: number, paint: T.Material) {
  const rubber = plain('#1e1c19', .9), foot = .034
  for (const z of [-side, side]) {
    rod(g, [x, foot, z], [x, .72, z], .019, paint, 14)
    rod(g, [x, .002, z], [x, foot + .004, z], .025, rubber, 14)
  }
  wire(g, [[x, .71, -side], [x, .775, -side * .86], [x, .8, -side * .45], [x, .802, 0], [x, .8, side * .45], [x, .775, side * .86], [x, .71, side]], .019, paint)
  for (const y of [.3, .52]) rod(g, [x, y, -side], [x, y, side], .012, paint, 10)
  for (const z of [-.19, 0, .19]) rod(g, [x, .52, z], [x, .795, z], .008, paint, 8)
}

function lowerBed(g: T.Object3D, variant: number) {
  const paint = chipped(variant ? '#5a5f66' : '#566a60'), wood = reclaimed(3)
  for (const x of [-half, half]) endFrame(g, x, paint)
  for (const z of [-side, side]) rod(g, [-half, .34, z], [half, .34, z], .02, paint, 14)
  for (let i = 0; i < 5; i++) softBox(g, [0, .362, -.3 + i * .15], [1.76, .022, .142], wood, .003, 1.2)
  pad(g, [0, .43, 0], [1.74, .11, .72], print('ticking'), .035, .003, 2)
  // A sheet drawn over the mattress, its front edge hanging short of the rail.
  const sheet = check(variant ? 'sheet-b' : 'sheet-a', '#cdc6b0', '#8f9c9a', '#7a6a5a')
  pad(g, [.1, .491, 0], [1.46, .016, .73], sheet, .007, .003, 5)
  pad(g, [.1, .442, .366], [1.42, .1, .008], sheet, .003, 0, 6)
  pad(g, [-.66, .535, -.02], [.3, .085, .5], print('pillow'), .04, .006, 3)
  // The quilt, folded in three at the foot.
  const quilt = variant ? check('quilt-b', '#6f4a66', '#32263e', '#c9b07a') : check('quilt-a', '#8a3a30', '#33405a', '#d8c090')
  for (const [i, w] of [.6, .57, .53].entries())
    pad(g, [.52 - i * .012, .522 + i * .047, -.01 + i * .008], [w, .05, .66 - i * .025], quilt, .024, .004, 11 + i)
}

// A leatherette case with its lid seam, capped corners, two latches and a strap handle.
function suitcase(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, hide: T.Material) {
  const brass = chipped('#8a7448'), dark = plain('#241c16', .7)
  softBox(g, [x, y + h / 2, z], [w, h, d], hide, .022)
  softBox(g, [x, y + h * .66, z + d / 2], [w - .04, .008, .008], dark, .002)
  for (const s of [-1, 1]) {
    softBox(g, [x + s * w * .3, y + h * .66, z + d / 2 + .006], [.032, .04, .008], brass, .003)
    for (const up of [.026, h - .022]) softBox(g, [x + s * (w / 2 - .02), y + up, z + d / 2 - .016], [.048, .048, .04], brass, .012)
  }
  wire(g, [[x - .06, y + h * .48, z + d / 2], [x - .045, y + h * .42, z + d / 2 + .026], [x + .045, y + h * .42, z + d / 2 + .026], [x + .06, y + h * .48, z + d / 2]], .007, dark)
}

function basin(g: T.Object3D, at: XYZ, r: number, body: string, rim: string) {
  const bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [r * .68, 0], [r * .74, .01], [r * .95, .062], [r, .072], [r * .97, .074], [r * .9, .064], [r * .68, .012], [0, .01]].map(([a, b]) => new T.Vector2(a, b)), 36), chipped(body))
  bowl.position.set(...at)
  g.add(bowl)
  const lip = new T.Mesh(new T.TorusGeometry(r * .985, .006, 8, 48).rotateX(Math.PI / 2), chipped(rim))
  lip.position.set(at[0], at[1] + .074, at[2])
  g.add(lip)
}

// Plastic slippers left where they were stepped out of: a sole with rounded ends and a crossed strap.
function slippers(g: T.Object3D, x: number, z: number, turn: number, color: string) {
  const sole = plain(color, .6), bed = plain('#b9ae98', .8), strap = plain(color, .4)
  for (const s of [-1, 1]) {
    const one = new T.Group()
    for (const [material, y, shrink, high] of [[sole, .011, 1, .018], [bed, .0222, .86, .004]] as const) {
      const shape = new T.Mesh(new T.CapsuleGeometry(.04 * shrink, .13 * shrink, 5, 20).rotateX(Math.PI / 2).scale(1, high / (.08 * shrink), 1), material)
      shape.position.y = y
      one.add(shape)
    }
    wire(one, [[-.04, .02, .015], [-.022, .05, .032], [0, .058, .038], [.022, .05, .032], [.04, .02, .015]], .009, strap)
    one.position.set(x + s * .052, 0, z + s * .012)
    one.rotation.y = turn + s * .06
    g.add(one)
  }
}

function underTheBed(g: T.Object3D, variant: number) {
  suitcase(g, -.5, .002, -.04, .52, .19, .52, plain(variant ? '#3f4a58' : '#6a3a2a', .55))
  suitcase(g, -.52, .197, -.05, .42, .11, .46, plain(variant ? '#6a4a30' : '#3e5448', .55))
  basin(g, [.02, .002, .06], .175, '#d9d6ca', '#2f4a72')
  basin(g, [.025, .022, .06], .155, '#9c3a2c', '#5a241c')
  softBox(g, [.52, .114, -.1], [.36, .224, .4], card(), .008, .36)
  slippers(g, -.14, .27, .12, '#2f5d74')
  slippers(g, .3, .3, -.3, '#8a2a24')
}

// A bundle in thin plastic, knotted at the neck and tied to a nail with string.
function bundle(g: T.Object3D, x: number, hook: number, z: number, r: number, color: string, seed: number) {
  const film = plain(color, .45), cord = plain('#5a4c36', .95), y = hook - r * 2.3
  const body = new T.Mesh(bagShape(seed), film)
  body.scale.set(r, r * 1.3, r * .7)
  body.position.set(x, y, z + r * .55)
  g.add(body)
  for (const s of [-1, 1]) wire(g, [[x + s * r * .14, y + r * 1.15, z + r * .55], [x + s * r * .34, y + r * 1.6, z + r * .4], [x, hook, z + .006]], .0035, cord)
  rod(g, [x, hook, z - .02], [x, hook, z + .012], .006, chipped('#5a564c'), 8)
}

export function hungOverBed(variant = 0) {
  const g = new T.Group(), r = random(61 + variant)
  lowerBed(g, variant)
  underTheBed(g, variant)

  // The slung bed, turned to run along the wall, its pillow over the lower bed's foot.
  const upper = hungBed(reclaimed(1), .72, 1.74, ceiling - slung - .002)
  upper.position.y = slung
  upper.rotation.y = Math.PI / 2
  g.add(upper)

  // A bamboo pole lashed to the two front hangers keeps the sleeper in.
  const bamboo = chipped('#a8894e'), twine = plain('#6a5434', 1), rail = slung + .34, proud = .391
  rod(g, [-.86, rail, proud], [.86, rail, proud], .012, bamboo, 14)
  for (const x of [-.53, -.12, .31, .66]) {
    const node = new T.Mesh(new T.TorusGeometry(.0125, .0028, 6, 16), bamboo)
    node.rotation.y = Math.PI / 2
    node.position.set(x + r() * .03, rail, proud)
    g.add(node)
  }
  for (const x of [-.77, .77]) for (let i = 0; i < 5; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(.02, .0024, 5, 16), twine)
    turn.position.set(x, rail - .012 + i * .006, proud - .008)
    turn.rotation.set(Math.PI / 2 + (i % 2 ? .3 : -.3), 0, 0)
    g.add(turn)
  }

  // A towel thrown over the pole: the long side outside, the short one inside.
  const linen = towel(variant ? '#b7c4bc' : '#d8cdb0')
  hanging(g, .14, .38, rail + .012, 1.56, proud + .034, .006, linen)
  hanging(g, .14, .38, rail + .012, rail - .14, proud - .02, .003, linen)
  softBox(g, [.26, rail + .0145, proud + .007], [.244, .006, .06], linen, .003)

  // The ladder, leaning on the slung bed's front rail and hooked over it.
  const stile = reclaimed(2), foot = .5, head = .404
  const depth = (y: number) => foot - (foot - head) * y / 1.66
  for (const x of [-.6, -.34]) {
    rod(g, [x, .002, foot], [x, 1.66, head], .016, stile, 10)
    wire(g, [[x, 1.64, head], [x, 1.668, head - .014], [x, 1.664, .366], [x, 1.63, .352]], .0045, chipped('#5a564c'))
  }
  for (let i = 0; i < 5; i++) {
    const y = .25 + i * .29
    rod(g, [-.6, y, depth(y)], [-.34, y, depth(y)], .012, stile, 10)
  }

  // A short printed curtain on a wire hooked under the slung bed, screening the pillow end of the lower one.
  const wireAt = 1.522, out = .414
  wire(g, [[.29, wireAt, out], [.59, wireAt - .006, out], [.89, wireAt, out]], .0028, chipped('#8a867a'))
  for (const x of [.29, .89]) rod(g, [x, slung + .006, .386], [x, wireAt, out], .0035, chipped('#5a564c'), 6)
  const print2 = variant ? check('screen-b', '#9a8a5e', '#5a6a4a', '#e0d4b0') : check('screen-a', '#5f7f8c', '#2f4a62', '#d8d4c0')
  hanging(g, .31, .87, wireAt - .018, .44, out, .02, print2)
  for (let x = .335; x < .87; x += .07) {
    const ring = new T.Mesh(new T.TorusGeometry(.011, .0022, 5, 14), chipped('#8a867a'))
    ring.position.set(x, wireAt - .01, out)
    ring.rotation.y = Math.PI / 2
    g.add(ring)
  }

  bundle(g, -.82, 1.3, side + .03, .075, variant ? '#8a9a72' : '#a8884a', 2.1 + variant)
  bundle(g, .93, 1.1, side + .014, .06, variant ? '#a06a62' : '#54708c', 5.3 + variant)
  return g
}
