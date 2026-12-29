// The Coca-Cola ice chest at the store front, after P28: red enamel over steel, a lift lid, a wall
// opener and the Chinese brand. P28 shows the red body and the lettering; the lid, opener, drain tap,
// feet, cord, bottles and wear are inferred from chests of the period.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, place, random, canvasMap, wire } from './kit'
import { artImage } from './art'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

const red = '#9e1714'
type Art = CanvasImageSource & { width: number, height: number }

// One painted face, width by height in metres, with the colour, relief and shine of its damage kept
// in step. Chips gather at the edges and the foot, where crates and shoes strike.
type Finish = { letters?: Art, frame?: boolean, foot?: boolean, drain?: [number, number], rings?: number[][] }
function enamel(width: number, height: number, seed: number, options: Finish = {}) {
  const { letters, frame = true, foot = true, drain, rings = [] } = options
  const S = 2400, W = Math.round(width * S), H = Math.round(height * S)
  const r = random(seed)
  // Each mark is drawn alike on all three sheets, so they are collected first.
  const chips: { points: [number, number][], run: number }[] = []
  const chip = (x: number, y: number, size: number, run = 0) => {
    const points: [number, number][] = [], squash = .5 + r() * .7
    for (let i = 0; i < 11; i++) {
      const a = i / 11 * Math.PI * 2, k = size * (.45 + r() * .75)
      points.push([x + Math.cos(a) * k, y + Math.sin(a) * k * squash])
    }
    chips.push({ points, run })
  }
  // Knocked corners and arrises first, then a scatter of nicks. Small faces such as the lid take fewer.
  const share = Math.max(.25, H / 1560)
  for (let i = 0; i < 46 * share; i++) {
    const left = r() < .5
    chip(left ? r() ** 2 * 14 : W - r() ** 2 * 14, H * r(), 3 + r() ** 3 * 17, i % 7 ? 0 : 60 + r() * 130)
  }
  for (let i = 0; i < 16 * Math.max(.4, share); i++) chip(r() * W, r() < .3 ? r() * 10 : H - r() * 14, 5 + r() ** 2 * 24)
  if (foot) {
    for (const x of [8, W - 8]) for (let i = 0; i < 6; i++) chip(x + (r() - .5) * 26, H - r() ** 2 * 120, 9 + r() * 24)
    for (let i = 0; i < 26; i++) chip(r() * W, H * (1 - r() ** 2 * .3), 2 + r() ** 3 * 16, i % 9 ? 0 : 40 + r() * 50)
  }
  for (let i = 0; i < 9 * share; i++) chip(r() * W, H * (.3 + r() * .65), 2 + r() ** 2 * 12, i % 3 ? 0 : 50 + r() * 110)

  // One blow takes paint off in a group of flakes, across the bend and onto the flat.
  if (foot || !rings.length) {
    for (const [edge, level] of [[1, .19], [0, .78], [1, .93]]) {
      const x = edge ? W - 32 : 32, y = H * level
      for (let i = 0; i < 12; i++) {
        chip(x + (r() - .5) * 54, y + (r() - .5) * (foot ? 93 : 24), 4 + r() ** 2 * (foot ? 24 : 10))
      }
    }
  }

  // Broken mineral rings left by wet bottle heels. The lid UV runs from back to front.
  const deposits = (c: CanvasRenderingContext2D, color: string) => {
    const jitter = random(seed + 7)
    c.strokeStyle = color
    for (const [x, z] of rings) {
      for (let i = 0; i < 15; i++) {
        const angle = jitter() * 6.28
        c.beginPath()
        c.lineWidth = 1 + 4 * jitter()
        c.arc(W / 2 + S * x, H / 2 + S * z, S * .022 + jitter() * 5, angle, angle + jitter() * 1.2)
        c.stroke()
      }
    }
    if (drain) {
      const x = W / 2 + drain[0] * S, y = H - drain[1] * S
      for (let i = 0; i < 13; i++) {
        const start = x + (jitter() - .5) * 36
        c.beginPath()
        c.lineWidth = 2 + jitter() * 6
        c.moveTo(start, y + 17)
        c.quadraticCurveTo(start + 6, y + 55, start - 4, y + 65 + jitter() * 74)
        c.stroke()
      }
    }
  }

  const blob = (c: CanvasRenderingContext2D, points: [number, number][], k: number, color: string) => {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cy = points.reduce((s, p) => s + p[1], 0) / points.length
    c.fillStyle = color
    c.beginPath()
    for (const [i, [x, y]] of points.entries()) c[i ? 'lineTo' : 'moveTo'](cx + (x - cx) * k, cy + (y - cy) * k)
    c.fill()
    return [cx, cy]
  }
  const haze = (c: CanvasRenderingContext2D, x: number, y: number, reach: number, color: string) => {
    const fade = c.createRadialGradient(x, y, 0, x, y, reach)
    fade.addColorStop(0, color)
    fade.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = fade
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }

  // Marks are placed on a sheet of W by H and painted smaller; relief and shine need half as much again.
  const sheet = (scale: number, draw: (c: CanvasRenderingContext2D) => void) =>
    canvasMap(Math.round(W * scale), Math.round(H * scale), c => {
      c.scale(scale, scale)
      draw(c)
    })
  const map = sheet(.75, c => {
    c.fillStyle = red
    c.fillRect(0, 0, W, H)
    // Sun and rubbing have faded it unevenly.
    for (let i = 0; i < 46; i++) haze(c, r() * W, r() * H, 30 + r() * 170, i % 3 ? '#e0685038' : '#35040450')
    if (frame) {
      c.strokeStyle = '#d9d2c0'
      c.lineWidth = 6
      c.strokeRect(26, 34, W - 52, H - 190)
    }
    if (letters) {
      // The brush lettering sits in the top two fifths of the artwork; its dark ground drops out.
      c.globalCompositeOperation = 'lighten'
      c.drawImage(letters, 0, 0, letters.width, letters.height * .44, 30, H * .09, W - 60, (W - 60) * letters.height * .56 / letters.width)
      c.globalCompositeOperation = 'source-over'
    }
    // Where hands lift and hips pass, the gloss has worn to a chalky bloom.
    for (let i = 0; i < 7; i++) haze(c, r() < .5 ? r() * W * .15 : W - r() * W * .15, H * (.1 + r() * .7), 40 + r() * 90, '#e3b0a250')
    // Scratches from crates: many fine ones and a few long bright scores.
    c.lineCap = 'round'
    for (let i = 0; i < 60 + 110 * share; i++) {
      const x = r() * W, y = H * (1 - r() ** 1.7), length = i < 8 ? 90 + r() * 180 : 6 + r() * 50
      c.strokeStyle = i < 8 ? '#e6c2b4b0' : i % 3 ? '#efb8a870' : '#25050480'
      c.lineWidth = i < 8 ? 2 : .7 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + length * .5, y + (r() - .5) * 20, x + length, y + (r() - .5) * 34)
      c.stroke()
    }
    for (const { points, run } of chips) {
      // Pale primer round the break, then brown rust and dark steel inside it.
      blob(c, points, 1.3, '#c9b9a2')
      const [x, y] = blob(c, points, 1, '#6e3514')
      blob(c, points, .55, '#2e1c12')
      if (run) {
        const stain = c.createLinearGradient(0, y, 0, y + run)
        stain.addColorStop(0, '#4a1e06d0')
        stain.addColorStop(1, '#4a1e0600')
        c.fillStyle = stain
        c.fillRect(x - 2.5, y, 5, run)
      }
    }
    deposits(c, '#ddbd8355')
    if (foot) {
      const splash = c.createLinearGradient(0, H * .74, 0, H)
      splash.addColorStop(0, '#32261800')
      splash.addColorStop(1, '#322618e0')
      c.fillStyle = splash
      c.fillRect(0, H * .74, W, H * .26)
      for (let i = 0; i < 1100; i++) {
        c.fillStyle = i % 4 ? '#1c120a70' : '#cfc0986a'
        const size = 1 + r() ** 3 * 5
        c.fillRect(r() * W, H * (1 - r() ** 3 * .34), size, size)
      }
    }
  })
  const flat = (ground: string, draw: (c: CanvasRenderingContext2D) => void) => sheet(.375, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, W, H)
    draw(c)
  })
  // Chips are sunk below the paint; a couple of shallow dents have taken it with them.
  const bumpMap = flat('#b0b0b0', c => {
    for (let i = 0; i < 4; i++) haze(c, r() * W, H * (.25 + r() * .7), 25 + r() * 55, '#40404090')
    deposits(c, '#cacacaaa')
    for (const { points } of chips) blob(c, points, 1.15, '#585858')
  })
  bumpMap.colorSpace = T.NoColorSpace
  // Bare and rusted metal and the grimy foot do not shine.
  const specularMap = flat('#ffffff', c => {
    deposits(c, '#383838cc')
    for (const { points } of chips) blob(c, points, 1.2, '#181818')
    if (foot) {
      const dull = c.createLinearGradient(0, H * .7, 0, H)
      dull.addColorStop(0, '#30303000')
      dull.addColorStop(1, '#303030')
      c.fillStyle = dull
      c.fillRect(0, H * .7, W, H * .3)
    }
  })
  specularMap.colorSpace = T.NoColorSpace
  return glossy({ map, bumpMap, bumpScale: 1.4, specularMap }, .1)
}

// A crown cap: a shallow lid with a flared, crimped skirt.
let crownShape: T.BufferGeometry | undefined
function crownGeometry() {
  if (crownShape) return crownShape
  const skirt = [[.0136, 0], [.0124, .0022], [.012, .0055], [.009, .0064], [0, .0064]]
  const shape = new T.LatheGeometry(skirt.map(([x, y]) => new T.Vector2(x, y)), 84)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), k = at.getY(i) < .003 ? 1 + .07 * Math.cos(Math.atan2(z, x) * 21) : 1
    at.setXYZ(i, x * k, at.getY(i), z * k)
  }
  shape.computeVertexNormals()
  return crownShape = shape
}

// The waisted, fluted Coca-Cola bottle, about 19 cm, with the brand fired on the glass in white.
const bottleHeight = .195
function colaBottle(full: boolean, art: Art) {
  const profile = [[0, .006], [.022, 0], [.028, .003], [.0295, .014], [.028, .036], [.0248, .06], [.0243, .072], [.0262, .086],
    [.0296, .103], [.0298, .116], [.028, .13], [.0225, .147], [.0155, .163], [.0118, .176], [.0112, .182],
    [.0126, .183], [.0126, .185], [.011, .186], [.011, .188], [.012, .189], [.012, .193],
    [.011, bottleHeight], [.009, bottleHeight]]
  // Return down the bore so the open bottle has a real lip and a hollow neck.
  const outside = profile.length
  if (full) profile.push([0, bottleHeight])
  else profile.push([.008, .193], [.008, .176], [.012, .163], [.019, .147], [.025, .13],
    [.026, .107], [.021, .072], [.026, .016], [.021, .008], [0, .011])
  const shape = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48)
  const at = shape.attributes.position, uv = shape.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    // Flutes run up the lower body and the shoulder, leaving the label band smooth.
    const fluted = y > .008 && y < .082 || y > .125 && y < .155
    const k = fluted ? 1 - .05 * Math.max(0, Math.cos(Math.atan2(z, x) * 12)) : 1
    at.setXYZ(i, x * k, y, z * k)
    // Sample plain glass inside the neck and body, clear of the printed band.
    uv.setY(i, i % profile.length < outside || full ? y / bottleHeight : .8)
  }
  shape.computeVertexNormals()
  const W = 512, H = 256
  const map = canvasMap(W, H, c => {
    // Cola to the neck, air above; an empty bottle is the pale green of the glass alone.
    c.fillStyle = full ? '#250c04' : '#8fb4a0'
    c.fillRect(0, 0, W, H)
    if (full) {
      c.fillStyle = '#6f7f66'
      c.fillRect(0, 0, W, H * .13)
      c.fillStyle = '#a0603a'
      c.fillRect(0, H * .13, W, 3)
    }
    const y = H * (1 - .11 / bottleHeight)
    // Use the same brush strokes as the cabinet, without depending on installed fonts.
    c.globalCompositeOperation = 'lighten'
    for (const x of [W * .25, W * .75]) {
      c.drawImage(art, 0, 0, art.width, art.height * .44, x - 85, y - 12, 170, 24)
    }
    c.globalCompositeOperation = 'source-over'
    // Rubbing from the crate has scuffed a ring at shoulder and heel.
    const r = random(full ? 2811 : 2812)
    for (const band of [.11, .9]) for (let i = 0; i < 260; i++) {
      c.fillStyle = '#d8ddd060'
      c.fillRect(r() * W, H * (1 - band) + (r() - .5) * 8, 2 + r() * 9, 1 + r())
    }
  })
  const glass = glossy({ map, specular: '#ffffff', shininess: 130 }, .22)
  if (!full) Object.assign(glass, { transparent: true, opacity: .74, depthWrite: false })
  return new T.Mesh(shape, glass)
}

// The base sits on the floor at y 0 and the front faces +Z. Call loadArt() first.
// The lane shows this shop at half width, so the chest is built in true metres inside a holder of twice
// the width, as the store's counters are. It stands a little askew, as the long counter beside it does.
export function colaChest() {
  const holder = new T.Group(), r = random(2803)
  holder.scale.x = 2
  // In lane metres the centre is .124 from the left wall and .102 behind the shop front.
  const g = place(holder, new T.Group(), -.011, 0, -.007, .09)
  const steel = glossy({ color: '#a7a9a2', shininess: 110 }, .45), dark = glossy({ color: '#1a1512' }, .1), rust = aged('#5a3a26')
  const brass = glossy({ color: '#9a7c42' }, .35)
  const art = artImage('cola-chest') as Art
  const w = .212, d = .2, foot = .045, h = .65, top = foot + h, front = d / 2

  const tx = .062, ty = foot + .15
  const bottles = [[-.048, -.028], [.036, -.044]]
  // Screw feet on flat pads, set back from the mat.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const at: [number, number] = [x * (w / 2 - .024), z * (d / 2 - .036)]
    rod(g, [at[0], .0072, at[1]], [at[0], foot - .0002, at[1]], .008, rust, 10)
    rod(g, [at[0], .0004, at[1]], [at[0], .007, at[1]], .013, dark, 12)
  }

  // Sides, then top and bottom, then front and back, as the box geometry orders them.
  const plain = glossy({ color: red }, .1)
  // The two sides and the back, which faces the goods, share their wear.
  const bodyH = h - .029
  const side = enamel(d, bodyH, 41)
  const face = enamel(w, bodyH, 47, { letters: art, drain: [tx, ty - foot - .0185] })
  const body = new RoundedBoxGeometry(w, bodyH, d, 4, .012)
  place(g, new T.Mesh(body, [side, side, plain, plain, face, side]), 0, foot + .0185 + bodyH / 2, 0)
  // Separate rolled bands above and below the enamel.
  for (const [y, tall] of [[foot + .009, .018], [top - .005, .01]]) {
    const band = new RoundedBoxGeometry(w + .004, tall, d + .004, 3, .003)
    place(g, new T.Mesh(band, steel), 0, y, 0)
  }
  for (const x of [-1, 1]) for (const y of [foot + .039, top - .032]) {
    const sx = x * (w / 2 - .02)
    rod(g, [sx, y, front + .0002], [sx, y, front + .002], .0035, rust, 10)
  }

  // The compressor louvres: a dark recess plate with pressed slats leaning out of it.
  box(g, [0, foot + .07, front + .0015], [w - .05, .07, .002], dark)
  for (let i = 0; i < 5; i++) {
    const slat = new RoundedBoxGeometry(w - .066, .0045, .003, 2, .001)
    place(g, new T.Mesh(slat, i === 1 ? rust : steel), 0, foot + .046 + i * .012, front + .0051).rotation.x = -.5
  }

  // Rubber seal, then the lid, proud of the body, with its chipped paint and a pressed top panel.
  box(g, [0, top + .004, 0], [w - .012, .0076, d - .012], dark)
  const lidH = .046, lidY = top + .008 + lidH / 2
  const rim = enamel(w + .01, lidH, 51, { frame: false, foot: false })
  const lid = new RoundedBoxGeometry(w + .01, lidH, d + .01, 4, .014)
  place(g, new T.Mesh(lid, [rim, rim, plain, plain, rim, rim]), 0, lidY, 0)
  const panel = lidY + lidH / 2 + .0033
  const lidTop = enamel(w - .032, d - .032, 53, { frame: false, foot: false, rings: bottles })
  const insert = new RoundedBoxGeometry(w - .032, .003, d - .032, 2, .0012)
  place(g, new T.Mesh(insert, [plain, plain, lidTop, plain, plain, plain]), 0, panel - .0015, 0)
  // Bent lifting bar with tarnished sockets.
  for (const x of [-.052, .052]) {
    rod(g, [x, lidY, front + .0052], [x, lidY, front + .0072], .01, rust, 12)
    box(g, [x, top - .014, -front - .003], [.034, .032, .0016], steel)
    box(g, [x, top + .03, -front - .006], [.034, .025, .0016], steel)
    rod(g, [x - .022, top + .01, -front - .0105], [x + .022, top + .01, -front - .0105], .007, steel, 12)
  }
  const bar = new T.CurvePath<T.Vector3>()
  const point = (x: number, z: number) => new T.Vector3(x, lidY, front + z)
  const bend = (x: number) => point(x, .026)
  bar.add(new T.QuadraticBezierCurve3(point(-.052, .0075), bend(-.052), bend(-.034)))
  bar.add(new T.LineCurve3(bend(-.034), bend(.034)))
  bar.add(new T.QuadraticBezierCurve3(bend(.034), bend(.052), point(.052, .0075)))
  g.add(new T.Mesh(new T.TubeGeometry(bar, 32, .006, 12), steel))

  // A cast bottle opener screwed under the lettering: a back plate, and a hood standing off it on two
  // cheeks with the mouth open in its face and the lifting tooth under the top of the mouth.
  const oy = foot + .41
  place(g, new T.Mesh(new RoundedBoxGeometry(.044, .074, .004, 2, .0015), steel), 0, oy, front + .0026)
  const outline = [[-.019, .02], [-.012, .027], [.012, .027], [.019, .02],
    [.017, -.012], [.008, -.022], [-.008, -.022], [-.017, -.012]]
  const shield = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const mouth = [[-.011, -.011], [.011, -.011], [.012, .008], [.005, .008],
    [.004, .003], [-.004, .003], [-.005, .008], [-.012, .008]]
  shield.holes.push(new T.Path(mouth.map(([x, y]) => new T.Vector2(x, y))))
  const hood = new T.ExtrudeGeometry(shield, { depth: .005, bevelSize: .0012, bevelThickness: .0012, bevelSegments: 2 })
  place(g, new T.Mesh(hood, steel), 0, oy, front + .016)
  for (const x of [-.0145, .0145]) box(g, [x, oy + .006, front + .0097], [.005, .028, .0098], steel)
  box(g, [0, oy + .002, front + .0053], [.022, .028, .001], dark)
  for (const y of [.031, -.03]) rod(g, [0, oy + y, front + .0048], [0, oy + y, front + .0075], .0042, rust, 10)

  // Folded tin catcher with a rolled lip.
  const cy = foot + .29
  box(g, [0, cy - .034, front + .024], [.072, .004, .046], rust)
  box(g, [0, cy - .014, front + .046], [.072, .0356, .002], steel)
  rod(g, [-.036, cy + .0065, front + .046], [.036, cy + .0065, front + .046], .0025, steel, 8)
  for (const x of [-.035, .035]) box(g, [x, cy - .014, front + .023], [.002, .0356, .041], steel)
  const caps = [glossy({ color: '#b6271c' }, .35), glossy({ color: '#b8a164' }, .45), glossy({ color: '#8c8c86' }, .45)]
  const crown = (parent: T.Object3D, x: number, y: number, z: number, i: number, flat = 1) => {
    const made = place(parent, new T.Mesh(crownGeometry(), caps[i % 3]), x, y, z, r() * 6)
    const size = parent === g ? .85 : 1
    made.scale.set(size, size * flat, size)
  }
  // Two loose stacks, just clear of the tin and each other.
  for (let i = 0; i < 6; i++) {
    crown(g, -.016 + r() * .003, cy - .0318 + i * .0056, front + .018 + r() * .004, i)
    if (i < 4) crown(g, .016 + r() * .003, cy - .0318 + i * .0056, front + .028 + r() * .003, i + 1)
  }

  // Brass drain with a continuous bent spout and a dark bore.
  rod(g, [tx, ty, front + .0002], [tx, ty, front + .004], .011, brass, 14)
  const outlet = new T.CatmullRomCurve3([[.0043, 0], [.014, 0], [.021, -.003], [.023, -.016]]
    .map(([z, y]) => new T.Vector3(tx, ty + y, front + z)))
  g.add(new T.Mesh(new T.TubeGeometry(outlet, 20, .0045, 12), brass))
  rod(g, [tx, ty - .012, front + .023], [tx, ty - .015, front + .023], .0034, dark, 12)
  rod(g, [tx - .012, ty + .014, front + .011], [tx + .012, ty + .014, front + .011], .0022, brass, 8)
  rod(g, [tx, ty + .005, front + .011], [tx, ty + .0116, front + .011], .002, brass, 8)

  // A full bottle waiting to be opened and an empty one left behind, with two loose caps.
  for (const [index, [x, z]] of bottles.entries()) {
    const full = index === 0
    const stood = place(g, colaBottle(full, art), x, panel + .0004, z, x * 40)
    if (full) crown(stood, 0, bottleHeight + .0002, 0, 0)
  }
  crown(g, .028, panel + .0004, .045, 1)
  crown(g, .05, panel + .0004, .02, 2, .6)

  // Caps that missed, trodden flat on the mat before the chest.
  for (const [x, z, i] of [[-.064, .135, 1], [-.032, .158, 0], [.003, .128, 2], [-.007, .19, 0]]) {
    crown(g, x, .0124, z, i, .35)
  }

  // Keep the drop behind the rear pads and clear of the side case.
  rod(g, [.07, .14, -front - .0002], [.07, .14, -front - .006], .009, dark, 12)
  wire(g, [[.07, .14, -front - .0115], [.068, .08, -front - .016],
    [.052, .014, -front - .018], [-.004, .006, -front - .016]], .005, '#14120f')

  // Stop the floor shade short of the raised mat.
  const shade = canvasMap(128, 128, c => {
    c.filter = 'blur(9px)'
    c.fillStyle = '#000000c0'
    c.fillRect(18, 18, 92, 92)
    c.filter = 'blur(3px)'
    c.fillStyle = '#000000a0'
    for (const x of [18, 110]) for (const y of [29, 117]) c.fillRect(x - 8, y - 8, 16, 16)
    c.beginPath()
    c.ellipse(92, 100, 24, 14, .4, 0, 7)
    c.fill()
  })
  const shadow = new T.MeshBasicMaterial({ color: '#000000', map: shade, transparent: true, opacity: .75, depthWrite: false })
  const mark = new T.Mesh(new T.PlaneGeometry(w + .008, .188), shadow)
  place(g, mark, 0, .0002, -.014).rotation.x = -Math.PI / 2
  mark.raycast = () => {}
  return holder
}
