// The upper wall of the right block in public/references/study-5.jpg: sheet awnings, a small tree on a ledge, a red
// planter, a tall white glazed balcony, white and wire cages with washing, a slatted rack and clothes hung low.
// Outward is +z, x runs to the viewer's right, y = 0 is the storey's floor. Depths and backs are inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { cloth, solid } from '../../household/cloth/print'
import { shirtShape, trousersShape } from '../../household/washing/garments'
import { foliage, pot } from './plants'

let glassMat: T.Material | undefined
function glass() {
  return glassMat ??= new T.MeshStandardMaterial({ roughness: .22, metalness: .25, map: canvasMap(128, 256, c => {
    const r = random(881), sky = c.createLinearGradient(0, 0, 128, 256)
    sky.addColorStop(0, '#8d9f96'); sky.addColorStop(.5, '#5f7168'); sky.addColorStop(1, '#46554c')
    c.fillStyle = sky; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,46,32,.22)' : 'rgba(206,208,190,.14)'
      c.fillRect(r() * 128, 256 - r() * r() * 256, 1 + r() * 4, 1 + r() * 9)
    }
  }) })
}
const hung = (color: string) => {
  const m = cloth('photo-hung-' + color, 64, 128, (c, r) => {
    c.fillStyle = color; c.fillRect(0, 0, 64, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(70,58,40,.14)'; c.fillRect(r() * 64, r() * 128, 2, 1 + r() * 6) }
  }, .4)
  m.side = T.DoubleSide
  return m
}

// A corrugated sheet on two struts, pitched down and out from its wall edge at (x, y).
function awning(g: T.Group, x: number, y: number, w: number, deep: number, color: string) {
  const sheet = new T.Group(), tin = aged(color)
  sheet.position.set(x, y, .012)
  sheet.rotation.x = .3
  box(sheet, [0, 0, deep / 2], [w, .008, deep], tin)
  for (let dx = -w / 2 + .03; dx < w / 2; dx += .085) rod(sheet, [dx, .008, .004], [dx, .008, deep - .004], .009, tin, 6)
  box(sheet, [0, -.018, deep - .03], [w + .012, .024, .02], aged('#6a6458'))
  g.add(sheet)
  for (const s of [-.4, .4]) rod(g, [x + s * w, y - .26, .012], [x + s * w, y - Math.sin(.3) * deep * .8 - .02, deep * .76], .009, aged('#77736a'), 6)
}

// A barred box on the wall: uprights on the front and sides, rails, and a floor of slats.
function cage(g: T.Group, x: number, y: number, w: number, h: number, deep: number, material: T.Material, gap: number, rails: number, back = .006) {
  const n = Math.round(w / gap)
  for (let i = 0; i <= n; i++) rod(g, [x - w / 2 + i * w / n, y, deep], [x - w / 2 + i * w / n, y + h, deep], .008, material, 6)
  for (let i = 0; i <= rails; i++) {
    const at = y + i * h / rails
    box(g, [x, at, deep + .012], [w + .02, .022, .01], material)
    for (const s of [-1, 1]) box(g, [x + s * w / 2, at, (deep + back) / 2], [.018, .02, deep - back], material)
  }
  for (const s of [-1, 1]) for (let z = back + .08; z < deep - .05; z += .11) rod(g, [x + s * w / 2, y, z], [x + s * w / 2, y + h, z], .007, material, 5)
  for (let z = back + .05; z < deep - .03; z += .1) box(g, [x, y - .002, z], [w - .02, .014, .05], material)
}

export function whiteFront() {
  const g = new T.Group(), r = random(3371)
  const white = aged('#c7c6b8'), iron = aged('#6f6d62'), stone = solid('#9a9284', .95)

  awning(g, -1.17, 2.34, .72, .42, '#b9b5a4')
  awning(g, .02, 2.56, .68, .38, '#cdc8b6')

  // The ledge with the small tree in its brown pot.
  box(g, [-.64, .9, .185], [.56, .055, .36], stone)
  for (const x of [-.86, -.42]) rod(g, [x, .58, .012], [x, .87, .31], .014, iron, 6)
  pot(g, -.68, .928, .2, .125, '#6e4630')
  rod(g, [-.68, 1.1, .2], [-.65, 1.55, .21], .018, solid('#4a3826', .95), 7)
  rod(g, [-.66, 1.36, .2], [-.78, 1.66, .24], .009, solid('#4a3826', .95), 5)
  foliage(g, [-.66, 1.72, .23], [.32, .36, .2], 340, 57, .095)

  // The red planter box standing on its own rack, with a few stems.
  const red = solid('#8a3428', .75)
  box(g, [-.3, .56, .4], [.42, .014, .24], iron)
  for (const x of [-.48, -.12]) { rod(g, [x, .3, .012], [x, .55, .5], .012, iron, 6); box(g, [x, .555, .2], [.022, .022, .4], iron) }
  box(g, [-.3, .66, .4], [.4, .18, .2], red)
  box(g, [-.3, .755, .4], [.43, .024, .23], red)
  box(g, [-.3, .771, .4], [.37, .006, .17], solid('#33251a', 1))
  foliage(g, [-.33, .9, .4], [.19, .12, .1], 90, 61, .065)

  // The tall glazed balcony: a white frame of panes with a guard over its lower part.
  const gx = .22, gw = .66, deep = .5, foot = .13, top = 2.3
  box(g, [gx, foot - .05, deep / 2 + .034], [gw + .06, .09, deep - .06], stone)
  for (const s of [-1, 1]) {
    const x = gx + s * gw / 2
    const side = new T.Mesh(new T.PlaneGeometry(deep - .02, top - foot), glass())
    side.position.set(x, (foot + top) / 2, deep / 2)
    side.rotation.y = s * Math.PI / 2
    g.add(side)
    box(g, [x + s * .006, (foot + top) / 2, deep], [.05, top - foot, .05], white)
  }
  const front = new T.Mesh(new T.PlaneGeometry(gw, top - foot), glass())
  front.position.set(gx, (foot + top) / 2, deep - .004)
  g.add(front)
  for (const dx of [-.11, .11]) box(g, [gx + dx, (foot + top) / 2, deep + .008], [.026, top - foot, .022], white)
  for (const y of [foot + .015, .8, 1.42, 1.98, top - .015]) box(g, [gx, y, deep + .016], [gw + .02, .038, .014], white)
  for (let i = 0; i <= 7; i++) rod(g, [gx - gw / 2 + .02 + i * (gw - .04) / 7, foot, deep + .06], [gx - gw / 2 + .02 + i * (gw - .04) / 7, .98, deep + .06], .007, white, 6)
  for (const y of [.42, .98]) {
    box(g, [gx, y, deep + .071], [gw, .022, .008], white)
    for (const s of [-1, 1]) box(g, [gx + s * (gw / 2 - .02), y, deep + .045], [.016, .018, .05], white)
  }
  box(g, [gx, top + .04, deep / 2 + .05], [gw + .14, .022, deep + .08], aged('#a9a595')).rotation.x = .09

  // The white cage with a striped shirt, a pale tube leaning across it.
  cage(g, .86, .92, .68, 1.62, .52, white, .115, 3)
  for (const x of [.57, 1.15]) rod(g, [x, .6, .012], [x, .9, .44], .012, white, 6)
  rod(g, [.55, 2.3, .28], [1.17, 2.3, .28], .011, white, 6)
  const stripes = cloth('photo-stripe-white', 128, 128, (c) => {
    c.fillStyle = '#d9d6c9'; c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#9aa0a4'; for (let x = 6; x < 128; x += 16) c.fillRect(x, 0, 4, 128)
  }, .3)
  stripes.side = T.DoubleSide
  const shirt = new T.Mesh(shirtShape(), stripes)
  shirt.position.set(.81, 1.88, .28)
  shirt.scale.set(.46, .82, 1)
  g.add(shirt)
  wire(g, [[.7, 2.27, .28], [.81, 2.34, .28], [.92, 2.27, .28]], .006, '#4a4a44')
  rod(g, [.67, 1.1, .565], [1.15, 1.72, .6], .024, solid('#d6d4c8', .5), 10)
  for (const [x, y, z] of [[.708, 1.149, .555], [1.11, 1.668, .562]]) box(g, [x, y, z], [.05, .03, .06], iron)

  // The wire cage at the right edge: close mesh and a few stouter bars, carried out clear of the drain stack.
  cage(g, 1.36, .9, .24, 1.2, .56, iron, .1, 3, .27)
  for (let y = .96; y < 2.08; y += .075) wire(g, [[1.24, y, .568], [1.48, y, .568]], .0028, iron)
  for (let x = 1.27; x < 1.47; x += .05) wire(g, [[x, .9, .571], [x, 2.1, .571]], .0028, iron)
  box(g, [1.36, 1.25, .39], [.18, .66, .2], solid('#5f625a', .9))
  for (const y of [.88, 2.12]) box(g, [1.2, y, .27], [.08, .022, .022], iron)

  // The white slatted rack below the tree.
  cage(g, -.57, .14, .56, .34, .3, white, .08, 1)
  for (const x of [-.8, -.34]) rod(g, [x, -.04, .012], [x, .13, .26], .01, white, 6)

  // Clothes hung low at the left from a pole on two arms.
  for (const x of [-1.5, -.9]) rod(g, [x, .95, .008], [x, .86, .46], .011, iron, 6)
  rod(g, [-1.55, .86, .42], [-.86, .86, .42], .012, solid('#9a8254', .7), 6)
  const things: [number, number, number, string, boolean][] = [[-1.4, .26, .56, '#dedbd0', false], [-1.16, .22, .66, '#2c3858', true], [-.98, .2, .4, '#e6e3d8', false]]
  for (const [x, w, h, color, long] of things) {
    const item = new T.Mesh(long ? trousersShape() : shirtShape(), hung(color))
    item.position.set(x, .845 - h / 2, .42)
    item.scale.set(w, h, 1)
    item.rotation.y = (r() - .5) * .35
    g.add(item)
    for (const s of [-.2, .2]) box(g, [x + s * w, .85, .42], [.016, .05, .022], solid('#b59860', .8))
  }
  return g
}
