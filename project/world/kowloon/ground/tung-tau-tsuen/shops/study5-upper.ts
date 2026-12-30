import * as T from 'three'
import { barredWindow } from '../../../../../components/architecture/barred-window'
import { plain } from '../../../../../components/household/cloth/print'
import { flatCage } from '../../../../../components/architecture/flat-cage'
import { renderPanel, streaks } from '../../../../../components/architecture/render-panel'
import { potPlant } from '../../../../../components/household/balcony-things'
import { shirtShape } from '../../../../../components/household/washing/garments'
import { leafBush } from '../../../../../components/props/leaf-bush'
import { box, random, rod } from '../../../../../../engine/objects'
import { tag } from '../../../../../../engine/tag'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { armSpacing, bracketX, bracketY, study5Wall, wallFace, wallX, wallY } from './study5-wall'
import { bayCenter, bayWidth, beamY } from './plan'

// The two lowest floors at the east end of the upper front, above the name boards, as
// public/references/study-5.jpg shows them. The floors beside and above are study5-front.ts's. Across the road an x
// is read off the photograph the way the boards under it are placed, and a height the same way, then eased so that
// neighbours stand clear of each other and of the floor bands. Sizes are what each thing measures in life.
// The photograph's left is the world's east: each thing is built facing +z and turned round, its right as in the photo.

// Floors composed here ('bay:floor'): no random cage, flat front or dressing is put on them.
export const study5UpperCells = new Set(['9:0', '9:1'])

// What colour the render of each of those floors shows in the photograph.
const renders: Record<string, string> = { '9:0': '#ad9a88', '9:1': '#b3a288' }

// The front of the wall in that bay.
const bay9 = .32

export function study5Upper(g: T.Group) {
  const put = (id: string, o: T.Object3D, x: number, y: number, wall: number) => {
    o.position.set(x, y, wall)
    o.rotation.y = Math.PI
    g.add(tag(o, 'road-photo-' + id))
    return o
  }
  const group = () => new T.Group()
  const cotton = (c: string) => plain(c)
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
    put('wall-' + key.replace(':', '-'), renderPanel(bayWidth - .03, 2.55, .007, tint, 90 + bay * 5 + level), bayCenter(bay), beamY(bay) + level * 2.72 + 1.395, bay9)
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
  put('wc-wall-lower', study5Wall(), wallX, wallY, bay9)
  const rags = group()
  for (const x of [-armSpacing, armSpacing]) {
    box(rags, [x, -.07, .003], [.042, .18, .006], iron)
    rod(rags, [x, 0, .007], [x, 0, .1805], .009, iron, 6)
    rod(rags, [x, -.14, .011], [x, -.015, .17], .007, iron, 6)
  }
  box(rags, [0, .006, .19], [.3, .014, .018], iron)
  hanging(rags, -.08, .008, .185, .1, .26, '#d8d5c8', 7)
  hanging(rags, .03, .008, .19, .12, .19, '#c9c6bc', 19)
  hanging(rags, .11, .008, .18, .06, .31, '#34332f', 23)
  const sprig = leafBush({ width: .18, height: .2, depth: .14, seed: 17, leaves: 40, size: .045 })
  sprig.position.set(-.05, .015, .08)
  rags.add(sprig)
  put('wc-hanging-bits', rags, bracketX, bracketY, bay9 - wallFace - .001)

  // bl-ladder-frame: a pale painted steel ladder stood off the wall on four stubs.
  const ladder = group(), pale = aged('#d3d1c6')
  for (const x of [-.1, .1]) {
    rod(ladder, [x, -.56, .085], [x, .56, .085], .014, pale, 8)
    for (const y of [-.46, .46]) {
      rod(ladder, [x, y, .024], [x, y, .0705], .009, iron, 6)
      box(ladder, [x, y, .017], [.04, .06, .012], iron)
    }
  }
  // Rungs spaced by eye, clear of the name boards' irons that run through between them.
  for (const y of [-.47, -.29, -.11, .07, .25, .41]) rod(ladder, [-.1, y, .085], [.1, y, .085], .009, pale, 7)
  put('bl-ladder-frame', ladder, 15.36, 5.32, bay9)

  put('jl-window-small-a', barredWindow({ width: .3, height: .41, seed: 63, frame: '#c3bfb0', bars: .09, rails: 1 }), 15.1, 7.45, bay9)
  put('jl-window-small-b', barredWindow({ width: .2, height: .38, seed: 64, frame: '#77705c', bars: .07, rails: 1 }), 15.24, 6.72, bay9)
  const red = group()
  box(red, [0, 0, .035], [.075, .4, .07], aged('#8e2a20'))
  box(red, [0, .21, .04], [.095, .016, .09], aged('#5c4234'))
  for (const y of [-.12, .12]) box(red, [0, y, .0715], [.05, .012, .004], aged('#b09a5a'))
  put('jl-red-strip', red, 14.83, 7.46, bay9)
}
