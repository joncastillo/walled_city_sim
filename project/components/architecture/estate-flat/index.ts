// The parts of a Hong Kong housing estate flat as seen from the street: steel casements set back in the wall,
// glass, a curtain of each household's own, window coolers, balcony fronts, things left on the sill and the stains
// under it. A front is made by calling these for every flat and then build(), which merges everything into one mesh
// per material, so hundreds of flats cost a handful of draw calls. All parts face +z, with the wall's face at the
// z given. Metres.
import * as T from 'three'
import { curtain } from './curtain'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { subdivide, type Point } from '../../household/rooftop-washing/cloth'
import { clothCut, topCut, trousersCut } from '../../household/rooftop-washing/garments'

/** An opening in a wall: x0 to x1 along it, y0 to y1 up it, and z of the wall's face. */
export type Opening = { x0: number, x1: number, y0: number, y1: number, z: number }

/** How far the window frames stand behind the face of the wall. */
const SET_BACK = .2
const paints = ['#8b9d8a', '#b9b8ab', '#b9b8ab', '#7d9089', '#a9a595', '#77594a']
const rooms = ['#14130f', '#1c1a15', '#221d16', '#171b1a', '#2b2318', '#101112']
const dyes = ['#e9e6dc', '#e9e6dc', '#dcd8cc', '#b4c6dc', '#d89c8c', '#667a94', '#dcc97e', '#8fac74', '#565063', '#a8362c', '#33588a', '#33363f']

// The curtains, eight to a sheet, four by two.
let curtainSheet: T.CanvasTexture | undefined
const curtains = () => curtainSheet ??= canvasMap(1024, 512, c => {
  const r = random(8812)
  const grounds = ['#b9a27e', '#7d93a3', '#a8584a', '#d8d2c0', '#6f8566', '#c49a5c', '#8a7f92', '#c9c5b6']
  for (let i = 0; i < 8; i++) {
    const x = (i % 4) * 256, y = Math.floor(i / 4) * 256
    c.fillStyle = grounds[i]; c.fillRect(x, y, 256, 256)
    if (i === 0 || i === 2) for (let n = 0; n < 90; n++) {
      c.fillStyle = ['#8d4b3c', '#e7dcc2', '#54684a'][n % 3]
      c.beginPath(); c.arc(x + 8 + r() * 240, y + 8 + r() * 240, 4 + r() * 7, 0, 7); c.fill()
    }
    if (i === 1) for (let s = 0; s < 256; s += 22) { c.fillStyle = '#d6d8d2'; c.fillRect(x + s, y, 5, 256) }
    if (i === 4) for (let s = 0; s < 256; s += 32) { c.fillStyle = 'rgba(232,226,200,.45)'; c.fillRect(x + s, y, 10, 256); c.fillRect(x, y + s, 256, 10) }
    // A slatted blind, and newspaper pasted over the panes.
    if (i === 3) for (let s = 0; s < 256; s += 14) { c.fillStyle = '#8d8a7d'; c.fillRect(x, y + s + 10, 256, 4) }
    if (i === 7) {
      for (let s = 14; s < 240; s += 8) for (let t = 10; t < 236; t += 62) { c.fillStyle = 'rgba(48,46,42,.55)'; c.fillRect(x + t, y + s, 30 + r() * 24, 2.4) }
      c.fillStyle = '#4a4842'; c.fillRect(x + 12, y + 20, 130, 16); c.fillRect(x + 150, y + 120, 84, 60)
    }
    // The stitched hem and sun bleaching follow the cloth as it folds.
    if (i !== 3 && i !== 7) {
      c.fillStyle = 'rgba(50,38,24,.18)'
      c.fillRect(x, y + 243, 256, 6)
      c.fillStyle = 'rgba(255,248,224,.45)'
      for (let t = 0; t < 256; t += 4) c.fillRect(x + t, y + 244, 2, 1)
      const fade = c.createLinearGradient(0, y, 0, y + 256)
      fade.addColorStop(0, 'rgba(226,214,190,0)')
      fade.addColorStop(1, 'rgba(226,214,190,.2)')
      c.fillStyle = fade
      c.fillRect(x, y, 256, 256)
    }
  }
})

// Marks laid on a wall, four to a sheet: rain dirt, rust, the shade under a ledge, and the drip below a cooler.
export type Mark = 'dirt' | 'rust' | 'shade' | 'drip'
const marks: Mark[] = ['dirt', 'rust', 'shade', 'drip']
let markSheet: T.CanvasTexture | undefined
const stains = () => markSheet ??= canvasMap(512, 256, c => {
  const r = random(8813)
  const run = (cell: number, colour: string, n: number, from: number, spread: number, wide: number, alpha: number) => {
    for (let i = 0; i < n; i++) {
      const x = cell * 128 + from + r() * spread, long = 20 + r() * r() * r() * 230, w = 1 + r() * r() * wide
      const g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, `rgba(${colour},${alpha * (.5 + r() * .5)})`); g.addColorStop(1, `rgba(${colour},0)`)
      c.fillStyle = g; c.fillRect(x, 0, w, long)
    }
  }
  run(0, '58,52,38', 34, 14, 88, 12, .34)
  for (let i = 0; i < 16; i++) {
    const x = 30 + r() * 68, y = r() * r() * 40, s = 8 + r() * 24, blot = c.createRadialGradient(x, y, 0, x, y, s)
    blot.addColorStop(0, 'rgba(66,60,42,.2)'); blot.addColorStop(1, 'rgba(66,60,42,0)')
    c.fillStyle = blot; c.fillRect(x - s, y - s, s * 2, s * 2)
  }
  run(1, '112,62,28', 9, 40, 46, 5, .7); run(1, '112,62,28', 5, 50, 24, 12, .35)
  const under = c.createLinearGradient(0, 0, 0, 256)
  under.addColorStop(0, 'rgba(14,12,8,.55)'); under.addColorStop(.4, 'rgba(14,12,8,.2)'); under.addColorStop(1, 'rgba(14,12,8,0)')
  c.fillStyle = under; c.fillRect(256, 0, 128, 256)
  run(3, '38,42,34', 12, 48, 30, 8, .6)
})

// Cut each instance from one outline so the sleeves and waist stay joined at every angle.
// Only width and height are scaled. The top stays straight against the pole.
function washingShape(outline: Point[]) {
  const cut = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const shape = subdivide(new T.ShapeGeometry(cut), 2)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), drop = -position.getY(i)
    const fold = Math.sin(x * 18 + drop * 1.4) + .4 * Math.sin(x * 31 - drop)
    position.setZ(i, .027 * fold * Math.max(0, drop - .1))
    uv.setXY(i, .5 + x, 1 - drop)
  }
  shape.computeVertexNormals()
  return shape
}

export function estateFlats(seed = 1) {
  const r = random(seed), pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const painted: T.BufferGeometry[] = [], concrete: T.BufferGeometry[] = [], glass: T.BufferGeometry[] = []
  const cloth: T.BufferGeometry[] = [], dark: T.BufferGeometry[] = [], mark: T.BufferGeometry[] = []
  const shirts: [T.Matrix4, string][] = [], trousers: [T.Matrix4, string][] = [], towels: [T.Matrix4, string][] = []
  const tint = new T.Color(), q = new T.Quaternion()

  function colour(g: T.BufferGeometry, paint: string, shade = 1) {
    tint.set(paint).multiplyScalar(shade)
    const n = g.attributes.position.count, a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) tint.toArray(a, i * 3)
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    return g
  }
  const solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  /** A painted block: joinery, iron and enamel. */
  const paint = (hue: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, shade = .9 + r() * .1) =>
    painted.push(colour(solid(x0, x1, y0, y1, z0, z1), hue, shade))
  const stone = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => concrete.push(solid(x0, x1, y0, y1, z0, z1))
  const pane = (list: T.BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z: number) =>
    list.push(new T.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z))

  // A pane of glass, each catching its own part of the sky so that no two in a row shine alike.
  function glaze(w: number, h: number) {
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, from = r(), across = .25 + r() * .3
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * across)
    return g
  }

  /** A mark on the wall, hanging from y. */
  function stain(kind: Mark, x: number, y: number, wide: number, tall: number, z: number) {
    const g = new T.PlaneGeometry(wide, tall).translate(x, y - tall / 2, z + .004 + r() * .002), uv = g.attributes.uv
    const cell = marks.indexOf(kind)
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell + .02 + uv.getX(i) * .96) / 4, uv.getY(i))
    mark.push(g)
  }

  // Glass, curtain and the dark of the room behind a frame whose face is at depth z.
  function behind(x0: number, x1: number, y0: number, y1: number, z: number, deep: number) {
    dark.push(colour(new T.PlaneGeometry(x1 - x0 + .2, y1 - y0 + .2).translate((x0 + x1) / 2, (y0 + y1) / 2, z - deep), pick(rooms)))
    // What shows of the room: the tops of a cupboard or shelves, a calendar, clothes on a hook, a tube under the ceiling.
    const thing = (a: number, b: number, c: number, d: number, hue: string, step = 0) => { pane(dark, a, b, c, d, z - deep + .006 + step); colour(dark[dark.length - 1], hue) }
    for (let x = x0 + r() * .3; x < x1 - .2; x += .45 + r() * .7) {
      const kind = r(), wide = Math.min(.25 + r() * .5, x1 - x - .02), tall = (y1 - y0) * (.25 + r() * .5)
      if (kind < .25) { thing(x, x + wide, y0, y0 + tall, pick(['#3a291b', '#2f3430', '#43382a'])); thing(x + wide / 2 - .006, x + wide / 2 + .006, y0, y0 + tall, '#171310', .004) }
      else if (kind < .4) for (let y = y0 + .2; y < y0 + tall; y += .24) { thing(x, x + wide, y, y + .022, '#4c3f2e'); thing(x + .03, x + .03 + wide * r() * .8, y + .022, y + .1 + r() * .08, pick(['#54504a', '#4b2b24', '#2c3b47', '#5a5138']), .004) }
      else if (kind < .5) thing(x, x + .22, y1 - .5, y1 - .2, pick(['#77706a', '#6e3128', '#6f6a52']))
      else if (kind < .6) thing(x, x + .28, y1 - .75, y1 - .15, pick(['#2a3340', '#3d2a28', '#4a4a44']))
    }
    if (r() < .12) thing(x0 + .2, x0 + .8, y1 - .1, y1 - .06, '#cfe0d4', .008)
    const w = x1 - x0, style = Math.floor(r() * 8), kind = r()
    const top = y1 - .03
    const drape = (left: number, right: number, lift = 0) =>
      cloth.push(curtain(left, right, y0 + .03 + lift, top, z - .1, style, w))
    if (style === 7) {
      if (kind < .25) drape(x0, x0 + w / 2)
      else if (kind < .5) drape(x0 + w / 2, x1)
    } else if (style === 3) drape(x0, x1, r() * (y1 - y0) * .6)
    else if (kind < .3) {
      if (w < 1) drape(x0, x1)
      else {
        const split = x0 + w * (.46 + kind * .25)
        drape(x0, split - .004)
        drape(split + .004, x1)
      }
    } else if (kind < .82) {
      const left = w * (.14 + r() * .3), right = w * (.14 + r() * .3)
      if (kind < .72) drape(x0, x0 + left)
      if (kind > .4) drape(x1 - right, x1)
    }
  }

  /**
   * A side hung steel casement window filling an opening: outer frame, lights with a glazing bar, and now and then
   * a light pushed open. shut keeps them all closed where something stands on the sill.
   */
  function casement(o: Opening, lights: number, shut = false, depth = SET_BACK) {
    const { x0, x1, y0, y1 } = o, z = o.z - depth, hue = pick(paints), w = (x1 - x0 - .08) / lights, bar = .026
    paint(hue, x0, x1, y0, y0 + .04, z - .05, z + .012); paint(hue, x0, x1, y1 - .04, y1, z - .05, z + .012)
    for (const x of [x0, x1 - .04]) paint(hue, x, x + .04, y0 + .04, y1 - .04, z - .048, z + .01)
    const open = !shut && r() < .3 ? Math.floor(r() * lights) : -1
    for (let i = 0; i < lights; i++) {
      const a = x0 + .04 + i * w, low = y0 + .042, high = y1 - .042
      // The light's own frame, turned about its hinge when open.
      const own: T.BufferGeometry[] = []
      const piece = (p0: number, p1: number, q0: number, q1: number) => own.push(colour(solid(p0, p1, q0, q1, -.014, .014), hue, .86 + r() * .1))
      piece(.004, w - .004, low, low + bar); piece(.004, w - .004, high - bar, high)
      piece(.004, .004 + bar, low + bar, high - bar); piece(w - .004 - bar, w - .004, low + bar, high - bar)
      piece(.004 + bar, w - .004 - bar, low + (high - low) * .66, low + (high - low) * .66 + .018)
      const sheet = glaze(w - .05, high - low - .05).translate(w / 2, (low + high) / 2, 0)
      const angle = i === open ? -(.35 + r() * .55) : 0
      for (const g of own) painted.push(g.rotateY(angle).translate(a, 0, z))
      glass.push(sheet.rotateY(angle).translate(a, 0, z))
      if (i) paint(hue, a - .012, a + .012, low, high, z - .045, z - .016)
    }
    behind(x0, x1, y0, y1, z, .3)
    // The shade the wall's thickness throws down over the head of the window.
    stain('shade', (x0 + x1) / 2, y1, x1 - x0, Math.min(.5, (y1 - y0) * .4), z + .02)
  }

  /** A small window of glass louvres, their blades tilted. */
  function louvres(o: Opening) {
    const { x0, x1, y0, y1 } = o, z = o.z - SET_BACK, hue = pick(paints)
    paint(hue, x0, x1, y0, y0 + .035, z - .05, z + .012); paint(hue, x0, x1, y1 - .035, y1, z - .05, z + .012)
    for (const x of [x0, x1 - .035]) paint(hue, x, x + .035, y0 + .035, y1 - .035, z - .048, z + .01)
    const tilt = -.25 - r() * .5, n = Math.floor((y1 - y0 - .07) / .13)
    for (let i = 0; i < n; i++) {
      const y = y0 + .035 + (i + .5) * (y1 - y0 - .07) / n
      glass.push(glaze(x1 - x0 - .08, .13).rotateX(tilt).translate((x0 + x1) / 2, y, z))
      painted.push(colour(new T.BoxGeometry(x1 - x0 - .07, .012, .02).translate((x0 + x1) / 2, y - .062 * Math.cos(tilt), z - .062 * Math.sin(tilt)), '#c2c4bc', .8 + r() * .2))
    }
    behind(x0, x1, y0, y1, z, .26)
    stain('shade', (x0 + x1) / 2, y1, x1 - x0, (y1 - y0) * .4, z + .09)
  }

  /** A door to a balcony: a painted leaf with a glazed upper half, in the wall face at z. */
  function door(x: number, y: number, z: number) {
    const hue = pick(['#5f7a68', '#7a6a55', '#8b8a7c', '#4f6872', '#6c3f34']), w = .78, h = 2.08
    paint(hue, x, x + w, y, y + .95, z, z + .035)
    paint(hue, x, x + .09, y + .95, y + h, z, z + .035); paint(hue, x + w - .09, x + w, y + .95, y + h, z, z + .035)
    paint(hue, x + .09, x + w - .09, y + h - .09, y + h, z, z + .033)
    paint(hue, x + .09, x + w - .09, y + 1.45, y + 1.49, z, z + .032)
    for (const [a, b] of [[.1, .44], [.52, .86]]) paint(hue, x + .12, x + w - .12, y + a, y + b, z + .036, z + .046, .72)
    pane(dark, x + .09, x + w - .09, y + .95, y + h - .09, z + .004)
    colour(dark[dark.length - 1], pick(rooms))
    glass.push(glaze(w - .18, h - 1.04).translate(x + w / 2, y + (.95 + h - .09) / 2, z + .016))
    paint('#2e2a24', x + w - .14, x + w - .11, y + 1.0, y + 1.1, z + .036, z + .07)
  }

  /** A window cooler on two iron brackets, its grille to the street and the drip it has run down the wall. */
  function cooler(x: number, y: number, z: number, deep = .34, brackets = true) {
    const hue = pick(['#c3c2b6', '#aeb0a8', '#c9bfa6', '#989c97']), w = .6, h = .4
    paint(hue, x, x + w, y, y + h, z - .05, z + deep)
    paint('#3a3d39', x + .05, x + w - .05, y + .05, y + h - .05, z + deep + .001, z + deep + .008)
    for (let k = 0; k < 6; k++) paint(hue, x + .055, x + w - .055, y + .07 + k * .048, y + .088 + k * .048, z + deep + .01, z + deep + .018, .8)
    for (let k = 0; k < 5; k++) paint('#4a4d47', x - .004, x - .001, y + .08 + k * .055, y + .1 + k * .055, z + .05, z + deep - .04)
    for (const u of brackets ? [.06, w - .09] : []) {
      paint('#4a3a2c', x + u, x + u + .03, y - .03, y - .002, z, z + deep - .03)
      paint('#4a3a2c', x + u, x + u + .03, y - .26, y - .032, z + .002, z + .026)
    }
    stain('drip', x + .1 + r() * .4, y - .03, .2, .5 + r() * .7, z)
    if (brackets) stain('rust', x + w / 2, y - .24, w, .5, z)
  }

  /** What a household keeps on a ledge at height y, between x0 and x1, centred on depth z. */
  function clutter(x0: number, x1: number, y: number, z: number) {
    for (let x = x0 + .1; x < x1 - .1; x += .24 + r() * .5) {
      const kind = r()
      if (kind < .3) {
        const high = .1 + r() * .08
        painted.push(colour(new T.CylinderGeometry(.075, .055, high, 8).translate(x, y + high / 2, z), pick(['#8a5238', '#6b5848', '#3f5f66', '#b7b2a2'])))
        for (let i = 0; i < 5; i++) painted.push(colour(new T.IcosahedronGeometry(.035 + r() * .04, 0).translate(x + (r() - .5) * .1, y + high + .03 + r() * .09, z + (r() - .5) * .07), pick(['#4d6b34', '#39552f', '#63794a']), .7 + r() * .5))
      } else if (kind < .45) paint(pick(['#8a7350', '#70583c', '#9a9284']), x - .1, x + .1, y, y + .1 + r() * .12, z - .07, z + .07)
      else if (kind < .55) for (let i = 0; i < 3; i++) painted.push(colour(new T.CylinderGeometry(.018, .032, .2 + r() * .08, 7).translate(x + i * .07 - .07, y + .11, z), pick(['#2f4a36', '#6a4a24', '#c9c9bd'])))
      else if (kind < .63) painted.push(colour(new T.CylinderGeometry(.11, .09, .09, 10, 1, true).translate(x, y + .045, z), pick(['#b9433a', '#2f66a0', '#d8d3c4'])))
    }
  }

  /** A bamboo or iron rod from a to b. */
  function rod(a: T.Vector3, b: T.Vector3, radius: number, hue: string) {
    const along = b.clone().sub(a), long = along.length()
    const g = new T.CylinderGeometry(radius, radius, long, 6).applyQuaternion(q.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    painted.push(colour(g, hue))
  }

  /** Washing threaded or pegged along a level line from x0 to x1 at height y and depth z. */
  function hang(x0: number, x1: number, y: number, z: number, longest = .75) {
    for (let x = x0 + r() * .2; x < x1 - .18;) {
      const kind = r(), wood = r() < .5 ? '#977142' : '#b9945c'
      const [list, w, h] = kind < .5 ? [shirts, .4 + r() * .2, .45 + r() * .25]
        : kind < .72 ? [trousers, .32 + r() * .1, .6 + r() * .3]
        : [towels, .22 + r() * .28, .3 + r() * .4]
      const wide = Math.min(w, x1 - x), tall = Math.min(h, longest)
      if (wide < .18) break
      const centre = x + wide / 2, shade = .75 + r() * .25
      const matrix = new T.Matrix4().makeScale(wide, tall, 1).setPosition(centre, y, z + .018)
      list.push([matrix, pick(dyes)])
      const grip = wide * (kind < .5 ? .13 : kind < .72 ? .24 : .35)
      for (const u of [centre - grip, centre + grip]) {
        // Two jaws clear the bamboo and meet over its crown.
        paint(wood, u - .007, u + .007, y - .022, y + .04, z + .022, z + .031, shade)
        paint(wood, u - .007, u + .007, y - .022, y + .04, z - .028, z - .019, shade)
        paint(wood, u - .007, u + .007, y + .02, y + .032, z - .018, z + .021, kind >= .72 ? undefined : shade)
      }
      x += wide + .03 + r() * .16
    }
  }

  /**
   * A balcony on an opening recessed into the wall: a slab out from the face, its iron rail with a panel below that
   * the household has painted or patched, a door and window at the back, washing under the floor above and things
   * stood about.
   */
  function balcony(o: Opening, recess: number) {
    const { x0, x1, y0, z } = o, out = .52, rail = y0 + 1.04, hue = pick(['#3f443e', '#5e6f62', '#7c7a6c', '#4a3f36'])
    const back = z - recess
    stone(x0 - .08, x1 + .08, y0 - .11, y0 + .006, z - .012, z + out)
    stain('shade', (x0 + x1) / 2, y0 - .11, x1 - x0 + .16, .42, z)
    for (let x = x0; x <= x1; x += .42) stain('dirt', x + r() * .2, y0 - .11, .2 + r() * .3, .3 + r() * .5, z + .001)
    // The back wall, painted by the tenant, with its door and window.
    const wall = pick(['#b9ad8c', '#a7b0a0', '#c3bba6', '#9fa8ac', '#bda58e'])
    const flip = r() < .5, doorAt = flip ? x0 + .12 : x1 - .9, wx0 = flip ? x0 + 1.12 : x0 + .14, wx1 = flip ? x1 - .14 : x1 - 1.12
    const sill = y0 + .95, head = y0 + 2.12
    const plaster = (a: number, b: number, c: number, d: number) => { pane(painted, a, b, c, d, back); colour(painted[painted.length - 1], wall, .55) }
    plaster(x0 - .02, wx0, y0, o.y1 + .02); plaster(wx1, x1 + .02, y0, o.y1 + .02); plaster(wx0, wx1, y0, sill); plaster(wx0, wx1, head, o.y1 + .02)
    // The floor above shades the upper wall.
    stain('shade', (x0 + x1) / 2, o.y1, x1 - x0, 1.3, back + .045)
    stain('shade', (x0 + x1) / 2, o.y1, x1 - x0, .55, back + .055)
    casement({ x0: wx0, x1: wx1, y0: sill, y1: head, z: back }, 3, true, -.014)
    door(doorAt, y0 + .006, back + .004)
    // Rail: posts, a top bar, uprights, and a panel on the outer side.
    const zr = z + out - .05
    paint(hue, x0 - .06, x1 + .06, rail, rail + .045, zr - .02, zr + .025)
    for (const x of [x0 - .05, x1 + .005]) {
      paint(hue, x, x + .045, y0 + .008, rail, zr - .015, zr + .02)
      paint(hue, x + .006, x + .036, rail - .002, rail + .035, z + .012, zr - .022)
      for (let d = z + .12; d < zr - .08; d += .13) paint(hue, x + .014, x + .028, y0 + .008, rail - .004, d, d + .012)
    }
    for (let x = x0 + .1; x < x1 - .05; x += .125) paint(hue, x, x + .016, y0 + .008, rail, zr - .006, zr + .008)
    for (const y of [y0 + .1, y0 + .52]) paint(hue, x0 - .004, x1 + .004, y, y + .022, zr + .01, zr + .022)
    const cover = r()
    if (cover < .55) paint(pick(['#8c8a7a', '#6f8578', '#a89c7c', '#c2bca8', '#76808a']), x0 + .02, x1 - .02, y0 + .12, y0 + .5, zr + .024, zr + .036)
    else if (cover < .75) {
      // Corrugated sheet wired on where the wind gets in.
      const a = x0 + r() * 1.2, hue2 = pick(['#77756a', '#86705a', '#6d7a80'])
      for (let x = a; x < a + 1.3; x += .09) paint(hue2, x, x + .08, y0 + .09, y0 + .88, zr + .026, zr + .034 + (Math.round(x * 100) % 2) * .012, .9 + r() * .2)
    }
    // Washing on a pole held out from the wall under the floor above.
    const washed = r() < .8
    if (washed || r() < .5) {
      const y = y0 + 2.14 + r() * .1, zp = z + .2 + r() * .14
      for (const x of [x0 + .06, x1 - .06]) {
        rod(new T.Vector3(x, y, z - recess + .01), new T.Vector3(x, y, zp + .03), .012, '#4a3f36')
      }
      const pole = y + .012 + .016 + .001
      rod(new T.Vector3(x0 + .02, pole, zp), new T.Vector3(x1 - .02, pole, zp), .016, '#a88c52')
      if (washed) hang(x0 + .1, x1 - .1, pole, zp, .78)
    }
    clutter(x0 + .12, x1 - .12, y0 + .006, z + .2)
    if (r() < .35) { const x = x0 + .2 + r() * 2; rod(new T.Vector3(x, y0 + .01, z + .36), new T.Vector3(x + .08, y0 + 1.6, z - recess + .06), .013, '#8a7442') }
    if (!washed && r() < .6) {
      // A bird cage hung by the door.
      const x = x0 + .4 + r() * (x1 - x0 - .8), y = y0 + 1.62, zc = z + .36
      for (let k = 0; k < 10; k++) rod(new T.Vector3(x + Math.cos(k * .628) * .11, y, zc + Math.sin(k * .628) * .11), new T.Vector3(x + Math.cos(k * .628) * .11, y + .2, zc + Math.sin(k * .628) * .11), .004, '#a98c55')
      for (const h of [0, .2]) painted.push(colour(new T.TorusGeometry(.11, .008, 4, 12).rotateX(Math.PI / 2).translate(x, y + h, zc), '#8a6c3e'))
      rod(new T.Vector3(x, y + .2, zc), new T.Vector3(x, o.y1, zc), .004, '#2e2a24')
    }
  }

  /** The dark behind a whole stretch of openings, for whatever a slanting look gets past each room's own. */
  const backstop = (x0: number, x1: number, y0: number, y1: number, z: number) => { pane(dark, x0, x1, y0, y1, z); colour(dark[dark.length - 1], rooms[0]) }

  /** One mesh for each material, and instances for the washing. */
  function build(stoneMaterial: T.Material) {
    const g = new T.Group()
    const add = (list: T.BufferGeometry[], material: T.Material) => {
      if (!list.length) return
      // Boxes are indexed and the leaf shapes are not; they merge only when all are alike.
      const flat = list.map(x => x.index ? x.toNonIndexed() : x)
      const mesh = new T.Mesh(mergeGeometries(flat)!, material)
      // Only solid fittings project shade. Keep sky reflections and stain sheets clear.
      mesh.castShadow = list === painted || list === concrete
      mesh.receiveShadow = mesh.castShadow || list === cloth
      g.add(mesh)
    }
    add(painted, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
    add(concrete, stoneMaterial)
    add(dark, new T.MeshBasicMaterial({ vertexColors: true }))
    add(cloth, new T.MeshLambertMaterial({
      map: curtains(), side: T.DoubleSide, vertexColors: true,
      emissive: '#ffffff', emissiveMap: curtains(), emissiveIntensity: .03,
    }))
    // The sky caught in the panes: paler toward the head, with the slanting bands of old, uneven sheet glass.
    const sky = canvasMap(128, 128, c => {
      const g = c.createLinearGradient(0, 0, 0, 128)
      g.addColorStop(0, 'rgba(120,140,156,.42)'); g.addColorStop(.55, 'rgba(96,112,124,.18)'); g.addColorStop(1, 'rgba(92,96,88,.24)')
      c.fillStyle = g; c.fillRect(0, 0, 128, 128)
      for (const [x, w, a] of [[14, 26, .05], [58, 6, .04], [92, 34, .025]]) {
        c.fillStyle = `rgba(190,204,216,${a})`
        c.beginPath(); c.moveTo(x + 46, 0); c.lineTo(x + 46 + w, 0); c.lineTo(x + w, 128); c.lineTo(x, 128); c.fill()
      }
      const grime = c.createLinearGradient(0, 104, 0, 128)
      grime.addColorStop(0, 'rgba(120,108,86,0)'); grime.addColorStop(1, 'rgba(120,108,86,.45)')
      c.fillStyle = grime; c.fillRect(0, 104, 128, 24)
    })
    add(glass, new T.MeshBasicMaterial({ map: sky, transparent: true, depthWrite: false, side: T.DoubleSide }))
    add(mark, new T.MeshBasicMaterial({ map: stains(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }))
    const weft = canvasMap(128, 128, c => {
      const w = random(8814)
      c.fillStyle = '#ece8df'; c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.4)' : 'rgba(60,50,40,.14)'; c.fillRect(w() * 128, w() * 128, 1, 2 + w() * 5) }
      // Creases from wringing and the pole.
      for (let i = 0; i < 16; i++) {
        const x = w() * 128, wide = 4 + w() * 12, g = c.createLinearGradient(x - wide, 0, x + wide, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, i % 2 ? 'rgba(30,26,20,.2)' : 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.fillRect(x - wide, w() * 60, wide * 2, 40 + w() * 90)
      }
    })
    const fabric = new T.MeshLambertMaterial({ map: weft, side: T.DoubleSide, emissive: '#2a2824', emissiveMap: weft })
    const cuts: [Point[], typeof shirts][] = [
      [topCut(1, 1), shirts], [trousersCut(.65, 1), trousers], [clothCut(1, 1, 0), towels],
    ]
    for (const [outline, list] of cuts) {
      if (!list.length) continue
      const mesh = new T.InstancedMesh(washingShape(outline), fabric, list.length)
      list.forEach(([matrix, hue], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, tint.set(hue)) })
      mesh.castShadow = mesh.receiveShadow = true
      g.add(mesh)
    }
    return g
  }

  return { backstop, casement, louvres, door, cooler, clutter, balcony, hang, stain, rod, paint, stone, random: r, build }
}
