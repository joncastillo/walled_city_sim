import * as T from 'three'
import { bambooBlind } from '../../../../../components/architecture/bamboo-blind'
import { barredWindow } from '../../../../../components/architecture/barred-window'
import { flatCage } from '../../../../../components/architecture/flat-cage'
import { renderPanel, streaks } from '../../../../../components/architecture/render-panel'
import { sheetAwning } from '../../../../../components/architecture/sheet-awning'
import { potPlant } from '../../../../../components/household/balcony-things'
import { shirtShape } from '../../../../../components/household/washing/garments'
import { windowAircons } from '../../../../../components/household/window-aircon'
import { leafBush } from '../../../../../components/props/leaf-bush'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { sceneImage } from '../../../../../engine/scene-image'
import { tag } from '../../../../../engine/tag'
import { tier, textureURL } from '../../../../../engine/quality'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { hold } from '../../../../../materials/painted'
import { bayCenter, bayWidth, beamY } from './plan'
import { city4Place } from '../../../north-block/road-city4-boards'
import greyBox from '../../../../../components/signs/grey-box/study5-grey-box.webp?url'

// The upper front that public/references/study-5.jpg shows above its wall of name boards. Across the road an x is read
// off the photograph the way the boards under it are placed (road-city4-boards.ts), and a height the same way, then
// eased so that neighbours stand clear of each other and of the floor bands. Sizes are what each thing measures in life.
// The photograph's left is the world's east: each thing is built facing +z and turned round, its right as in the photo.

// Floors of the front composed here: no random window or cage is put on them. A span leaves room for one welded cage.
export const photoFloors = new Map<string, [number, number] | null>([
  ['7:3', [7.62, 8.9]], ['8:1', null], ['8:2', null], ['9:0', null], ['9:1', null], ['9:2', [15.75, 17.1]],
])

// What colour the render of each of those floors shows in the photograph.
const renders: Record<string, string> = { '7:3': '#b9b6a6', '8:1': '#bcae90', '8:2': '#c4b28a', '9:0': '#ad9a88', '9:1': '#b3a288', '9:2': '#b0a692' }

// The front of the wall in the three bays, and of the set-back storeys from the third floor up.
const bay7Back = .53, bay8 = .18, bay9 = .32

export function study5Upper(g: T.Group) {
  const low = tier === 'low'
  const put = (id: string, o: T.Object3D, x: number, y: number, wall: number) => {
    o.position.set(x, y, wall)
    o.rotation.y = Math.PI
    g.add(tag(o, 'road-photo-' + id))
    return o
  }
  const group = () => new T.Group()
  const cloth = new Map<string, T.Material>()
  const cotton = (c: string) => cloth.get(c) ?? cloth.set(c, new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide })).get(c)!
  const shirt = shirtShape()
  const garment = (o: T.Object3D, x: number, y: number, z: number, w: number, h: number, c: string, turn = 0) => {
    const m = new T.Mesh(shirt, cotton(c))
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.rotation.y = turn
    o.add(m)
  }
  // A length of cloth hanging in folds from its top edge.
  const hanging = (o: T.Object3D, x: number, top: number, z: number, w: number, h: number, c: string, seed: number) => {
    const geo = new T.PlaneGeometry(w, h, 14, 8), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + .5, v = .5 - p.getY(i) / h
      p.setZ(i, Math.sin(u * 17 + seed) * .016 * (.3 + v) + Math.sin(u * 7 + v * 5 + seed) * .006)
      p.setY(i, p.getY(i) + Math.sin(u * 9 + seed) * .012 * v)
    }
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, cotton(c))
    m.position.set(x, top - h / 2, z + .022)
    o.add(m)
  }
  const bits = (o: T.Object3D, seed: number, width: number, z: number, y = 0) => {
    const r = random(seed)
    for (let x = -width / 2 + .07; x < width / 2 - .05; x += .13 + r() * .05) {
      const kind = Math.floor(r() * 4)
      if (kind === 0) {
        const plant = potPlant((['leafy', 'onions', 'aloe'] as const)[Math.floor(r() * 3)], seed + Math.floor(x * 50))
        plant.position.set(x, y, z); plant.scale.setScalar(.62)
        o.add(plant)
      } else if (kind === 1) rod(o, [x, y, z], [x, y + .1 + r() * .08, z], .036 + r() * .012, aged(r() < .5 ? '#8b8f88' : '#7a3a2c'), 14)
      else if (kind === 2) {
        const h = .06 + r() * .08
        box(o, [x, y + h / 2, z], [.09 + r() * .02, h, .1], aged(['#a89a74', '#4f6270', '#8f8a7c'][Math.floor(r() * 3)]))
      } else {
        rod(o, [x, y, z], [x, y + .05, z], .055, aged('#b9b6a8'), 16)
        rod(o, [x, y + .05, z], [x, y + .058, z], .062, aged('#4a5a6a'), 16)
      }
    }
  }

  // The render of the composed floors, a skin between their floor bands.
  for (const [key, tint] of Object.entries(renders)) {
    const [bay, level] = key.split(':').map(Number)
    const wall = bay === 7 ? bay7Back : bay === 8 ? bay8 : bay9
    put('wall-' + key.replace(':', '-'), renderPanel(bayWidth - .03, 2.55, .007, tint, 90 + bay * 5 + level), bayCenter(bay), beamY(bay) + level * 2.72 + 1.395, wall)
  }

  // Left tower: the barred fifth floor with washing behind its bars.
  const cage = flatCage({ width: 1.05, height: 1.05, depth: .42, seed: 51, paint: '#6a5a4c', bars: .058 })
  garment(cage, .31, .63, .2, .2, .34, '#1f1f22')
  garment(cage, .18, .7, .13, .17, .22, '#d9d6ca', .3)
  hanging(cage, -.2, .96, .1, .26, .44, '#8a8478', 3)
  box(cage, [0, .965, .1], [1.02, .012, .012], aged('#8a7a58'))
  bits(cage, 511, .9, .27, .002)
  put('bl-balcony5-cage', cage, 16.38, 6.36, bay9)

  // The sixth floor shown: a shaded recess with its shutters pushed aside and curtains across it.
  const recess = group(), iron = aged('#4c4438'), tin = aged('#5e5a4e')
  box(recess, [0, 0, .006], [1.08, 1.2, .012], '#17140f')
  for (const s of [-1, 1]) box(recess, [s * .558, 0, .06], [.036, 1.22, .12], iron)
  box(recess, [0, .63, .07], [1.18, .05, .14], iron)
  for (const [from, n] of [[-.53, 6], [.21, 5]]) for (let i = 0; i < n; i++)
    box(recess, [from + i * .064 + .02, -.02 - (i % 3) * .006, .048 + (i % 2) * .022], [.058, 1.13, .012], i % 4 === 3 ? iron : tin)
  rod(recess, [-.53, .53, .085], [.53, .545, .085], .009, iron, 8)
  hanging(recess, -.06, .53, .06, .25, .86, '#5d4f42', 11)
  hanging(recess, .15, .53, .064, .14, .62, '#6f6a5e', 29)
  streaks(recess, 1.06, 1.15, .122, 12)
  put('bl-dark-shopfront', recess, 16.12, 5.32, bay9)

  const board = group()
  const faint = new T.MeshStandardMaterial({ roughness: .75, map: canvasMap(64, 256, c => {
    const r = random(64)
    c.fillStyle = '#c9c6b8'; c.fillRect(0, 0, 64, 256)
    // Lettering worn past reading: the strokes of five characters.
    c.strokeStyle = 'rgba(72,60,46,.5)'; c.lineWidth = 3
    for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) {
      const x = 14 + r() * 30, y = 16 + k * 46 + r() * 28
      c.beginPath(); c.moveTo(x, y)
      c.lineTo(x + (i % 2 ? 6 + r() * 16 : r() * 5 - 2), y + (i % 2 ? r() * 5 - 2 : 6 + r() * 14)); c.stroke()
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(80,62,40,.2)' : 'rgba(235,232,220,.3)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 7, 1 + r() * 9) }
  }) })
  box(board, [0, 0, .006], [.12, .47, .02], aged('#6a6458'))
  const face = new T.Mesh(new T.PlaneGeometry(.108, .455), faint)
  face.position.z = .019
  board.add(face)
  for (const y of [-.2, .2]) rod(board, [0, y, -.12], [0, y, .0], .007, iron, 6)
  put('bl-white-board', board, 16.79, 5.69, bay9 - .125)

  const ledge = group()
  box(ledge, [0, -.035, .12], [1.12, .07, .24], aged('#77736a'))
  for (const x of [-.46, 0, .46]) rod(ledge, [x, -.24, .008], [x, -.07, .19], .012, iron, 6)
  bits(ledge, 617, 1.08, .13, .002)
  put('bl-ledge-items', ledge, 16.12, 4.62, bay9)

  const shelf = group()
  box(shelf, [0, -.02, .13], [.27, .04, .26], aged('#6e6a5c'))
  rod(shelf, [0, -.2, .008], [0, -.04, .2], .011, iron, 6)
  rod(shelf, [0, 0, .14], [0, .14, .14], .075, aged('#8a4f36'), 16)
  const trailing = leafBush({ width: .25, height: .34, depth: .2, seed: 5, leaves: 90, size: .06 })
  trailing.position.set(0, .13, .1)
  shelf.add(trailing)
  put('bl-plant-ledge', shelf, 16.88, 4.98, bay9)

  // The projecting canopy over the shop floor, and what has been laid flat on it.
  const canopy = group()
  box(canopy, [0, 0, .275], [1.07, .12, .55], aged('#5f5d55'))
  box(canopy, [0, -.05, .565], [1.09, .06, .03], aged('#4a463c'))
  streaks(canopy, 1.05, .11, .5835, 33)
  for (const x of [-.42, .42]) rod(canopy, [x, -.42, .008], [x, -.066, .4], .016, iron, 6)
  put('bl-slab-bottom', canopy, 16.29, 4.2, bay9)
  const stack = group()
  for (let i = 0, y = 0; i < 4; i++) {
    const h = .02 + (i % 2) * .012, w = .46 - i * .045
    const plank = box(stack, [(i % 2 ? .02 : -.015), y + h / 2, .3 + (i % 3) * .012], [w, h, .3 - i * .02], aged(['#a9a698', '#8f8778', '#b7b2a2', '#77705f'][i]))
    plank.rotation.y = (i % 2 ? 1 : -1) * .05 * i
    y += h + .001
  }
  put('bl-boxes-bottom', stack, 16.12, 4.262, bay9)

  // Centre block: the streaked pink-beige wall with rags on a bracket.
  put('wc-wall-lower', renderPanel(.9, 2.38, .075, '#b39a8a', 41), 14.95, 4.7, bay9)
  const rags = group()
  for (const x of [-.11, .11]) { rod(rags, [x, 0, .004], [x, 0, .2], .009, iron, 6); rod(rags, [x, -.14, .004], [x, -.004, .17], .007, iron, 6) }
  box(rags, [0, .006, .19], [.3, .014, .018], iron)
  hanging(rags, -.08, .008, .185, .1, .26, '#d8d5c8', 7)
  hanging(rags, .03, .008, .19, .12, .19, '#c9c6bc', 19)
  hanging(rags, .11, .008, .18, .06, .31, '#34332f', 23)
  const sprig = leafBush({ width: .18, height: .2, depth: .14, seed: 17, leaves: 40, size: .045 })
  sprig.position.set(-.05, .015, .08)
  rags.add(sprig)
  put('wc-hanging-bits', rags, 14.86, 5.35, bay9 - .077)

  // The fifth floor wall: the air conditioner over its barred window, two small windows and a red tin box.
  put('cm-dark-window', barredWindow({ width: .5, height: .46, seed: 61, frame: '#4a463c', bars: .07 }), 15.23, 9.36, bay9)
  const ac = group(), unit = windowAircons(low)(2207, 'dirty')
  unit.scale.set(.68, .68, .68); unit.position.z = .15
  ac.add(unit)
  for (const x of [-.21, .21]) {
    box(ac, [x, -.184, .14], [.028, .024, .28], aged('#4a3426'))
    rod(ac, [x, -.34, .008], [x, -.19, .24], .01, aged('#4a3426'), 6)
  }
  streaks(ac, .4, .5, .0115, 62).position.y = -.44
  put('cm-ac-upper', ac, 15.24, 9.9, bay9)
  put('jl-window-small-a', barredWindow({ width: .3, height: .41, seed: 63, frame: '#c3bfb0', bars: .09, rails: 1 }), 15.1, 7.45, bay9)
  put('jl-window-small-b', barredWindow({ width: .2, height: .38, seed: 64, frame: '#77705c', bars: .07, rails: 1 }), 15.24, 6.72, bay9)
  const red = group()
  box(red, [0, 0, .035], [.075, .4, .07], aged('#8e2a20'))
  box(red, [0, .21, .04], [.095, .016, .09], aged('#5c4234'))
  for (const y of [-.12, .12]) box(red, [0, y, .0715], [.05, .012, .004], aged('#b09a5a'))
  put('jl-red-strip', red, 14.83, 7.46, bay9)

  // The gap between the blocks: a shaded slot braced with timber, a lattice high in it and a white pipe across.
  const gap = group(), timber = aged('#4e3b2a')
  box(gap, [0, 0, .006], [.4, 1.68, .012], '#1c1712')
  for (const s of [-1, 1]) box(gap, [s * .217, 0, .045], [.034, 1.7, .09], aged('#57504a'))
  for (let i = 0; i < 4; i++) rod(gap, [-.19, -.82 + i * .38, .03 + (i % 2) * .016], [.19, -.5 + i * .38, .03 + (i % 2) * .016], .014, timber, 6)
  put('gp-dark-recess', gap, 13.65, 10.04, bay8)
  const trellis = group()
  for (const lean of [-1, 1]) for (let c = -.42; c < .43; c += .12) {
    const from = Math.max(-.27, -.17 - c), to = Math.min(.27, .17 - c)
    if (to - from > .04) rod(trellis, [lean * (c + from), from, lean * .006], [lean * (c + to), to, lean * .006], .0075, timber, 5)
  }
  for (const y of [-.28, .28]) box(trellis, [0, y, 0], [.36, .026, .03], timber)
  for (const x of [-.175, .175]) box(trellis, [x, 0, 0], [.022, .534, .026], timber)
  put('gp-lattice', trellis, 13.65, 10.52, bay8 - .11)
  const white = aged('#cfccbe'), pipe = group()
  rod(pipe, [.3, -.42, 0], [-.27, .34, 0], .032, white, 14)
  rod(pipe, [-.27, .34, 0], [-.29, .365, -.17], .032, white, 14)
  for (const t of [.2, .75]) {
    const x = .3 - .57 * t, y = -.42 + .76 * t
    rod(pipe, [x, y, 0], [x, y, -.198], .009, iron, 6)
    rod(pipe, [x - .018, y - .024, 0], [x + .018, y + .024, 0], .04, aged('#6a4a36'), 14)
  }
  put('gp-diagonal-pole', pipe, 13.65, 9.93, bay8 - .2)

  // Right block: the green wall, the potted tree before it and the striped awning.
  put('rm-white-wall-piece', renderPanel(.26, .92, .08, '#d8ceb0', 44), 13.67, 8.35, bay8)
  put('rb-green-wall-lower', renderPanel(.42, .8, .07, '#8ea58c', 45), 13.14, 9.52, bay8)
  const tree = group()
  box(tree, [0, -.025, .14], [.32, .05, .28], aged('#6e6a5c'))
  for (const x of [-.12, .12]) rod(tree, [x, -.17, .008], [x, -.05, .24], .01, iron, 6)
  rod(tree, [0, 0, .13], [0, .15, .13], .085, aged('#8a4f36'), 16)
  const crown = leafBush({ width: .36, height: .46, depth: .27, seed: 45, leaves: 170, size: .06 })
  crown.position.set(0, .15, .05)
  tree.add(crown)
  put('rb-bush-bottom', tree, 13.16, 9.14, bay8 - .072)
  put('rb-lower-awning', sheetAwning({ width: .6, reach: .42, fall: .22, seed: 4, sheet: '#3b3a36', stripes: ['#d5cdb4', '#2f2d29'] }), 12.99, 10.14, bay8 - .08)

  // Corner block, upper floors: the cream pier with its green slot window, the cloth wall under it.
  put('ct-cream-pier', renderPanel(.56, 1.48, .1, '#cfbd8e', 47), 12.43, 10.55, bay8)
  put('ct-mid-wall', renderPanel(.54, .72, .075, '#c6b493', 48), 12.4, 9.42, bay8)
  put('ct-top-window-slot', barredWindow({ width: .15, height: .76, seed: 65, frame: '#3f6a52', bars: .05, rails: 3, proud: .04 }), 12.41, 10.76, bay8 - .1)
  const flag = group()
  box(flag, [0, 0, 0], [.085, .12, .008], cotton('#b0322a'))
  box(flag, [0, -.085, .001], [.085, .045, .01], cotton('#ddd8ca'))
  put('ct-red-item', flag, 12.42, 11.0, bay8 - .1 - .032)
  put('ct-window-left-edge', barredWindow({ width: .05, height: .42, seed: 66, frame: '#b9b5a4', bars: .025, rails: 2, proud: .03 }), 12.65, 11.03, bay8 - .1)
  const strip = group()
  rod(strip, [-.05, .012, .02], [.05, .012, .02], .007, iron, 6)
  hanging(strip, 0, 0, 0, .068, .76, '#c99a94', 31)
  put('ct-pink-strip', strip, 12.24, 11.14, bay8 - .1)
  put('ct-casement-open', barredWindow({ width: .26, height: .74, seed: 67, frame: '#2e241c', bars: 0, open: true }), 11.98, 10.82, bay8)
  const front = renderPanel(.54, .8, .3, '#a8948e', 49)
  box(front, [0, .425, .17], [.58, .05, .36], aged('#6e665c'))
  box(front, [0, -.43, .16], [.56, .055, .34], aged('#57524a'))
  // A drying rail on two arms, a cloth over it, and the spout that drains the floor behind.
  for (const x of [-.22, .22]) rod(front, [x, -.12, .3], [x, -.12, .43], .009, iron, 6)
  rod(front, [-.25, -.12, .43], [.25, -.12, .43], .008, aged('#8a7a58'), 6)
  hanging(front, -.08, -.112, .418, .17, .24, '#b9b4a4', 53)
  rod(front, [.17, -.33, .27], [.17, -.36, .37], .016, aged('#6a4a36'), 10)
  streaks(front, .07, .24, .304, 54).position.set(.17, -.27, .304)
  put('ct-balcony-wall-r', front, 11.55, 10.36, bay8)
  const grey = renderPanel(.3, .44, .09, '#8b8a82', 50)
  // A vent hole with its rusted slats.
  box(grey, [.02, .06, .096], [.15, .13, .006], '#15130f')
  for (let i = 0; i < 4; i++) box(grey, [.02, .013 + i * .032, .104], [.16, .012, .008], aged('#6a4a36'))
  put('ct-lower-wall', grey, 11.5, 9.32, bay8)
  const under = group()
  box(under, [0, 0, .006], [.38, .3, .012], '#110f0c')
  for (const s of [-1, 1]) box(under, [s * .2, 0, .03], [.024, .32, .06], iron)
  box(under, [0, -.158, .045], [.44, .024, .09], iron)
  box(under, [0, .185, .13], [.46, .035, .26], aged('#6a675c'))
  put('ct-dark-under', under, 11.92, 9.23, bay8)

  // Right tower, fourth floor: the box window on its bracket balcony, standing clear of the pipes behind.
  const glassBox = group(), cream = aged('#c9c6b6'), blue = new T.MeshStandardMaterial({ color: '#5d7078', roughness: .12, metalness: .55 })
  box(glassBox, [0, 0, .29], [.32, .42, .16], cream)
  box(glassBox, [0, .012, .373], [.27, .33, .004], blue)
  for (const x of [-.138, 0, .138]) box(glassBox, [x, .012, .381], [.018, .34, .01], cream)
  for (const y of [-.155, .06, .178]) box(glassBox, [0, y, .3825], [.28, .016, .011], cream)
  box(glassBox, [0, .228, .3], [.38, .024, .22], aged('#6f6a5c'))
  rod(glassBox, [-.17, -.06, .4], [.17, -.06, .4], .009, iron, 6)
  for (const x of [-.17, .17]) rod(glassBox, [x, -.06, .37], [x, -.06, .406], .007, iron, 6)
  for (const x of [-.12, .12]) rod(glassBox, [x, -.19, .004], [x, -.19, .24], .012, iron, 6)
  put('rt-blue-glass-box', glassBox, 11.02, 8.73, bay8)
  const balcony = group(), trim = aged('#d0cdbf')
  box(balcony, [0, -.035, .34], [.38, .07, .28], aged('#8a3f2e'))
  for (const x of [-.175, .175]) rod(balcony, [x, -.24, .008], [x, -.072, .42], .012, iron, 6)
  for (const x of [-.175, -.06, .06, .175]) box(balcony, [x, .062, .468], [.016, .122, .012], trim)
  box(balcony, [0, .13, .468], [.38, .018, .018], trim)
  for (const x of [-.175, .175]) box(balcony, [x, .13, .33], [.014, .014, .26], trim)
  put('sg-top-balcony', balcony, 11.02, 8.38, bay8)
  const clutter = group()
  box(clutter, [0, -.02, .11], [.36, .04, .22], aged('#5f5a50'))
  for (const x of [-.14, .14]) rod(clutter, [x, -.16, .008], [x, -.04, .18], .01, iron, 6)
  // Rags thrown down in heaps: a ball pressed flat and creased all over.
  for (const [x, w, h, c, seed] of [[-.11, .14, .07, '#2a2825', 3], [.0, .17, .045, '#cfccc0', 5], [.11, .12, .085, '#45413a', 8]] as const) {
    const geo = new T.SphereGeometry(.5, 24, 16), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const [u, v, t] = [p.getX(i), p.getY(i), p.getZ(i)]
      const fold = 1 + .2 * Math.sin(u * 23 + seed) * Math.sin(t * 19 - seed) + .12 * Math.sin((u + v) * 37 + seed)
      p.setXYZ(i, u * fold, Math.max(v, -.12) * fold, t * fold)
    }
    geo.computeVertexNormals()
    const rag = new T.Mesh(geo, cotton(c))
    rag.position.set(x, h * .24, .11); rag.scale.set(w, h * 2, .16); rag.rotation.y = x * 9
    clutter.add(rag)
  }
  hanging(clutter, .05, .002, .205, .14, .11, '#c9c5b6', 37)
  put('sg-top-clutter', clutter, 11.42, 8.26, bay8)

  // The green sheet-metal balcony box of the second floor shown.
  const tank = flatCage({ width: .3, height: 1.42, depth: .3, seed: 71, paint: '#4d7a5c', slab: '#4a6a52', stand: .2, bars: .06, sheet: true })
  box(tank, [0, 1.47, .35], [.36, .024, .34], aged('#3f5f4a'))
  put('rt-green-balcony', tank, 11.05, 9.7, bay8)

  // Fifth floor of the corner and right towers: the hooded white window, the bush, the blind and the grey screens.
  put('mr-white-window', barredWindow({ width: .4, height: .6, seed: 68, frame: '#d2cfc1', bars: .08 }), 12.52, 7.24, bay8)
  put('mr-small-awning', sheetAwning({ width: .56, reach: .34, fall: .15, seed: 9, sheet: '#3e3c38' }), 12.5, 8.04, bay8)
  const bush = group()
  box(bush, [0, -.03, .16], [.4, .06, .32], aged('#77736a'))
  for (const x of [-.15, .15]) rod(bush, [x, -.22, .008], [x, -.06, .27], .012, iron, 6)
  rod(bush, [0, 0, .15], [0, .17, .15], .11, aged('#77492f'), 18)
  const green = leafBush({ width: .42, height: .84, depth: .38, seed: 9, leaves: 420, size: .07, blooms: 12 })
  green.position.set(0, .16, .03)
  bush.add(green)
  put('mr-green-plant', bush, 12.05, 6.77, bay8)
  put('mr-bamboo-blind', barredWindow({ width: .34, height: .98, seed: 69, frame: '#4a463c', bars: 0, proud: .045 }), 11.56, 7.45, bay8)
  put('mr-bamboo-blind', bambooBlind(.4, 1.42, 5, .15), 11.56, 8.11, bay8)
  const dark = group()
  box(dark, [0, 0, .006], [.34, .28, .012], '#0d0c0a')
  for (const y of [-.06, .09]) rod(dark, [-.17, y, .05], [.17, y, .05], .009, iron, 6)
  for (const x of [-.17, .17]) box(dark, [x, 0, .03], [.02, .3, .06], iron)
  box(dark, [0, -.155, .045], [.38, .026, .09], aged('#6e6a60'))
  put('mr-dark-lower', dark, 11.72, 6.45, bay8)
  put('dark-bay-lower-r', barredWindow({ width: .17, height: .26, seed: 70, frame: '#35312a', bars: .05, rails: 2, proud: .03 }), 11.38, 6.46, bay8)
  const screen = group()
  rod(screen, [-.11, 0, .02], [.11, 0, .02], .008, iron, 6)
  for (const x of [-.09, .09]) rod(screen, [x, 0, -.21], [x, 0, .02], .007, iron, 6)
  hanging(screen, 0, -.004, 0, .18, .84, '#6f7c86', 43)
  put('sg-grey-screen', screen, 11.22, 7.68, bay8 - .212)
  const panel = group()
  box(panel, [0, 0, 0], [.262, .822, .13], aged('#73766f'))
  const skin = new T.MeshStandardMaterial({ roughness: .55, metalness: .3 })
  const picture = new T.Texture()
  picture.colorSpace = T.SRGBColorSpace
  picture.anisotropy = 4
  skin.map = picture
  hold(sceneImage(textureURL('study5-grey-box.webp', greyBox)).then(image => { picture.image = image; picture.needsUpdate = true }))
  const painted = new T.Mesh(new T.PlaneGeometry(.256, .816), skin)
  painted.position.z = .0675
  panel.add(painted)
  for (const y of [-.3, .3]) for (const x of [-.09, .09]) rod(panel, [x, y, -.262], [x, y, -.06], .01, iron, 6)
  put('sg-grey-box', panel, 10.99, 7.28, bay8 - .265)

  // The third floor of the next block. The clinic board already hangs here (road-city4-boards.ts): its rod, its strut,
  // the white pier with its cords behind it, the barred bay to its east and the tall cage to its west.
  const sign = city4Place(794, 80), pierX = sign.x + .05
  put('nx-white-pier', renderPanel(.3, 2.5, .1, '#d2cec0', 53), pierX, 12.66, bay7Back)
  const cords = group(), r = random(5309)
  for (let i = 0; i < 5; i++) {
    const x = -.11 + i * .052, end = -.45 - r() * .65
    wire(cords, [[x, .62, .02], [x + (r() - .5) * .06, .2, .025 + r() * .02], [x + (r() - .5) * .08, -.2, .024], [x + (r() - .5) * .05, end, .016]], .0035 + (i % 2) * .002, i % 3 ? '#23231f' : '#8a8a84')
  }
  for (const y of [.55, -.1]) box(cords, [0, y, .012], [.27, .018, .016], aged('#4a3a2e'))
  put('nx-pier-cables', cords, pierX, 13.2, bay7Back - .103)
  // The clinic board's irons, in the road's own axes: they run from the pier and its wall out to the board.
  const rodY = sign.y + sign.h / 2 + .07, board7 = sign.z + .05, wall7 = bay7Back - .1
  const holder = group(), strut = group()
  rod(holder, [sign.x - sign.w / 2 - .05, rodY, board7], [sign.x + sign.w / 2 + .05, rodY, board7], .014, iron, 8)
  rod(holder, [sign.x, rodY, board7], [sign.x, rodY, wall7], .013, iron, 8)
  for (const s of [-1, 1]) rod(holder, [sign.x + s * sign.w * .4, rodY, board7], [sign.x + s * sign.w * .4, sign.y + sign.h / 2 - .004, board7 - .03], .006, iron, 6)
  box(holder, [sign.x, rodY, wall7 - .006], [.08, .1, .012], iron)
  const under7 = sign.y - sign.h / 2 - .05
  rod(strut, [sign.x, under7, wall7], [sign.x, under7, board7], .014, iron, 6)
  rod(strut, [sign.x, under7 - .62, wall7], [sign.x, under7 - .012, wall7 - .9], .012, iron, 6)
  rod(strut, [sign.x, under7 - .62, wall7 - .006], [sign.x, under7, wall7 - .006], .012, iron, 6)
  for (const y of [under7, under7 - .62]) box(strut, [sign.x, y, wall7 - .006], [.08, .08, .012], iron)
  box(strut, [sign.x, under7 + .022, board7], [.05, .056, .05], iron)
  g.add(tag(holder, 'road-photo-nx-sign-zhongxi-rod'), tag(strut, 'road-photo-nx-strut'))
  put('nx-dark-windows-l', barredWindow({ width: .38, height: 1.2, seed: 72, frame: '#2f2c26', bars: .075, rails: 3 }), sign.x + .38, 12.55, bay7Back)
  const tall = flatCage({ width: .52, height: 1.86, depth: .4, seed: 73, paint: '#3a3934', slab: '#4f4c44', bars: .065 })
  hanging(tall, .06, 1.32, .14, .2, .5, '#c3c0b2', 47)
  box(tall, [0, 1.33, .15], [.5, .012, .012], aged('#8a7a58'))
  bits(tall, 731, .46, .24, .002)
  put('nr-caged-tall', tall, sign.x - .6, 11.62, bay7Back)
}
