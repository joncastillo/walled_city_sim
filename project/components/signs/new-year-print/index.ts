import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { signGlyph } from '../brush'
import { pasteSmear, sheetShadow } from '../pasted-paper'
import { wishStrokes } from './characters'

// Only for wording that has no strokes written out in characters.ts.
const face = '"KaiTi","Kaiti TC","BiauKai","Noto Serif CJK TC",serif'
// The picture is laid out 512 by 882 and painted finer than that where the card can take it.
const W = 512, H = 882
const WIDE = .36, HIGH = .62
const FOLDS = [.26, .5, .74]

// Smooth noise from 0 to 1, along a line or over a surface.
function noise(seed: number) {
  const r = random(seed), table = Float32Array.from({ length: 1024 }, () => r())
  const at = (i: number, j: number) => table[((i + j * 57) % 1024 + 1024) % 1024]
  return (x: number, y = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), a), T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), a), b)
  }
}

// A flake of no particular shape.
function flake(c: CanvasRenderingContext2D, x: number, y: number, size: number, r: () => number) {
  const turn = r() * 6.3
  c.beginPath()
  for (let n = 0; n < 5; n++) {
    const a = turn + n * 1.26, d = size * (.25 + r() * .75)
    c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7)
  }
  c.fill()
}

// The outline of the sheet, clockwise from the top left: nibbled all round, one side bitten, the foot corner gone.
// `torn` holds the two stretches where the paper's own fibres show.
function outline(seed: number) {
  const n = noise(seed)
  const nibble = (d: number) => 1 + 6 * n(d / 23) ** 3 + 2.6 * n(d / 5.5) + 1.2 * n(d / 2)
  const bite: [number, number][] = [[H * .42, 0], [H * .435, 20], [H * .46, 13], [H * .485, 31], [H * .51, 0]]
  const bitten = (y: number) => {
    for (let i = 1; i < bite.length; i++) {
      const [a, from] = bite[i - 1], [b, to] = bite[i]
      if (y >= a && y <= b) return from + (to - from) * (y - a) / (b - a)
    }
    return 0
  }
  const corner: [number, number][] = [[W, H - 148], [W - 30, H - 118], [W - 38, H - 76], [W - 80, H - 62], [W - 92, H - 26], [W - 122, H]]
  const all: [number, number][] = [], tears: [number, number][][] = [[], []]
  for (let x = 0; x < W; x += 3) all.push([x, nibble(x) * .6])
  for (let y = 0; y < H - 148; y += 3) all.push([W - nibble(y + 900) * .8, y])
  for (let i = 1; i < corner.length; i++) {
    const [ax, ay] = corner[i - 1], [bx, by] = corner[i], steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 3)
    for (let k = 0; k < steps; k++) {
      const x = ax + (bx - ax) * k / steps, y = ay + (by - ay) * k / steps, off = (n((x + y) / 7) - .5) * 9 + (n((x - y) / 2.3) - .5) * 4
      const p: [number, number] = [Math.min(W - 1, x + off), Math.min(H - 1, y + off)]
      all.push(p); tears[0].push(p)
    }
  }
  for (let x = W - 122; x > 0; x -= 3) all.push([x, H - nibble(x + 2100) - 9 * n(x / 31 + 7) ** 4])
  for (let y = H; y > 0; y -= 3) {
    const deep = bitten(y), p: [number, number] = [nibble(y + 3300) * .8 + deep + (deep ? (n(y / 3) - .5) * 5 : 0), y]
    all.push(p)
    if (deep) tears[1].push(p)
  }
  return { all, torn: tears }
}

// The colour of the sheet, and beside it one picture for the light: height in red, roughness in green and
// metalness in blue.
function paint(seed: number, text: string) {
  const r = random(seed * 31), grain = noise(seed * 13 + 5)
  const scale = lightGraphics ? 1 : 1.5
  const shine = document.createElement('canvas')
  shine.width = W * scale; shine.height = H * scale
  const g = shine.getContext('2d')!
  g.scale(scale, scale)
  const map = canvasMap(W * scale, H * scale, c => {
    c.scale(scale, scale)
    const blot = (x: number, y: number, size: number, rgb: string, strength: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
      fade.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    const line = (ink: CanvasRenderingContext2D, points: number[][], colour: string, width: number) => {
      ink.strokeStyle = colour
      ink.lineWidth = width
      ink.lineJoin = ink.lineCap = 'round'
      ink.beginPath()
      for (const [x, y] of points) ink.lineTo(x, y)
      ink.stroke()
    }
    c.fillStyle = '#a92319'
    c.fillRect(0, 0, W, H)
    // The dye never took evenly.
    for (let i = 0; i < 130; i++) blot(r() * W, r() * H, 20 + r() * 80, r() < .5 ? '108,10,8' : '214,66,34', .1 + r() * .14)

    g.fillStyle = 'rgb(128,225,0)'
    g.fillRect(0, 0, W, H)
    const gold = c.createLinearGradient(0, 0, W, H)
    for (const [at, colour] of [[0, '#d7a23c'], [.3, '#f2d27a'], [.55, '#b9852c'], [.8, '#e8c062'], [1, '#a87826']] as const) gold.addColorStop(at, colour)
    // A printed double border, a hair out of true.
    for (const [inset, width] of [[27, 9], [44, 3]]) {
      const run: number[][] = []
      const corners = [[inset, inset], [W - inset, inset], [W - inset, H - inset], [inset, H - inset], [inset, inset]]
      for (let i = 1; i < corners.length; i++)
        for (let k = 0; k <= 24; k++) {
          const x = T.MathUtils.lerp(corners[i - 1][0], corners[i][0], k / 24), y = T.MathUtils.lerp(corners[i - 1][1], corners[i][1], k / 24)
          run.push([x + (grain(y / 90, i) - .5) * 3, y + (grain(x / 90, i + 9) - .5) * 3])
        }
      line(c, run, '#c9962f', width)
      line(g, run, 'rgb(160,105,165)', width)
    }
    // Each character: the dark size it was laid on, the gilt, and the same strokes standing on the paper.
    ;[...text].forEach((letter, i) => {
      const y = 150 + i * (H - 300) / Math.max(1, text.length - 1)
      const strokes = wishStrokes[letter]
      for (const [ink, colour, shift, extra] of [[c, '#6c120b', 2.5, 3], [c, gold, 0, 0], [g, 'rgb(172,100,170)', 0, 0]] as const) {
        ink.fillStyle = colour
        // The same hand each pass, so the three lie on one another.
        // A lighter brush for a crowded character, so its levels stay apart.
        if (strokes) signGlyph(ink, strokes, W / 2 + shift, y + shift, 236, 170, Math.min(16, 18 - strokes.length * .2) + extra, random(seed * 101 + i))
        else {
          ink.textAlign = 'center'; ink.textBaseline = 'middle'; ink.font = 'bold 178px ' + face
          ink.fillText(letter, W / 2 + shift, y + shift)
        }
      }
    })
    // Flecks of leaf in the paper.
    for (let i = 0; i < 420; i++) {
      const x = r() * W, y = r() * H, size = .8 + r() ** 4 * 5.5
      c.fillStyle = 'rgba(232,188,88,' + (.35 + r() * .5) + ')'
      flake(c, x, y, size, r)
      g.fillStyle = 'rgba(150,130,120,.8)'
      flake(g, x, y, size, random(i))
    }
    // The gilt has flaked, most where the folds and the rain are.
    for (let i = 0; i < 2600; i++) {
      const x = r() * W, y = i % 3 ? r() * H : H * FOLDS[Math.floor(i / 3) % 3] + (r() - .5) * 14
      const size = .8 + r() ** 2 * 3.4, own = i * 7 + 1
      c.fillStyle = 'rgba(150,34,20,' + (.4 + r() * .5) + ')'
      flake(c, x, y, size, random(own))
      g.fillStyle = 'rgb(128,225,0)'
      flake(g, x, y, size, random(own))
    }
    // Sun and damp: bleached to a chalky rose low down and along the outer edge.
    const bleach = c.createLinearGradient(0, H * .4, 0, H)
    bleach.addColorStop(0, 'rgba(224,160,130,0)')
    bleach.addColorStop(1, 'rgba(224,170,140,.5)')
    c.fillStyle = bleach
    c.fillRect(0, H * .4, W, H * .6)
    for (let i = 0; i < 34; i++) blot(r() < .7 ? W - r() * 90 : r() * W, r() * H, 26 + r() * 62, '232,168,138', .12 + r() * .2)
    // Paste soaked through where the brush dabbed, at the corners and half way, and dried dark.
    for (const [x, y] of [[46, 46], [W - 46, 46], [46, H - 50], [W - 46, H - 50], [46, H / 2]])
      for (let i = 0; i < 6; i++) blot(x + (r() - .5) * 70, y + (r() - .5) * 70, 14 + r() * 30, '62,14,6', .3)
    // Dirty water from above has wandered down in soft tracks.
    for (let i = 0; i < 11; i++) {
      let x = r() * W, y = r() * H * .2
      const end = y + H * (.15 + r() * .5), wide = 3 + r() * 8
      while (y < end) {
        blot(x, y, wide * (.7 + r() * .7), '56,20,8', .09)
        x += (r() - .5) * 3
        y += 4
      }
      blot(x, y, wide * 1.6, '48,16,6', .25)
    }
    // The tide line where the foot stood wet: brown below, a pale salt edge along the top.
    const tide: number[][] = []
    for (let x = 0; x <= W; x += 3) tide.push([x, H * (.9 - .03 * Math.sin(x / 80 + 1)) + (grain(x / 37) - .5) * 22 + (grain(x / 7, 3) - .5) * 6])
    c.fillStyle = 'rgba(78,40,20,.2)'
    c.beginPath(); c.moveTo(0, H); for (const [x, y] of tide) c.lineTo(x, y); c.lineTo(W, H); c.fill()
    line(c, tide, 'rgba(60,24,10,.14)', 9)
    line(c, tide, 'rgba(236,206,176,.3)', 1.8)
    // Fold creases, worn pale in broken stretches and standing up as a ridge.
    for (const share of FOLDS) {
      const fold = H * share
      let y = fold + (r() - .5) * 4
      for (let x = 0; x < W; x += 9) {
        const next = y + (r() - .5) * 2.4 + (fold - y) * .15, worn = grain(x / 46, share * 40)
        for (const [shift, rgb] of [[0, '246,206,180'], [2.4, '60,8,4']] as const)
          line(c, [[x, y + shift], [x + 9, next + shift]], 'rgba(' + rgb + ',' + worn * (shift ? .4 : .7) + ')', .8 + r() * 1.6)
        // The paper's white heart shows where the dye has cracked right off.
        if (worn > .62 && r() < .5) { c.fillStyle = 'rgba(236,212,190,.8)'; flake(c, x + r() * 9, y, 1 + r() * 3.4, r) }
        line(g, [[x, y], [x + 9, next]], 'rgba(205,215,30,.45)', 4)
        y = next
      }
    }
    // Cockles left by the wet paste, for the light to catch.
    for (let i = 0; i < 170; i++) {
      const x = r() * W, y = r() * H, up = i % 2
      g.globalCompositeOperation = up ? 'lighter' : 'multiply'
      g.strokeStyle = up ? 'rgba(48,0,0,.35)' : 'rgba(170,255,255,.3)'
      g.lineWidth = 3 + r() * 11
      g.lineCap = 'round'
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 40, y + 20, x + (r() - .5) * 30, y + 16 + r() * 40); g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
    // The tooth of cheap paper: specks, and short fibres lying every way.
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = r() < .5 ? 'rgba(52,8,4,.24)' : 'rgba(250,190,160,.16)'
      flake(c, r() * W, r() * H, .7 + r() * 1.4, r)
    }
    for (let i = 0; i < 1500; i++) {
      const x = r() * W, y = r() * H, a = r() * 6.3, long = 3 + r() * 8
      const run = [[x, y], [x + Math.cos(a) * long * .5 + r() * 2, y + Math.sin(a) * long * .5], [x + Math.cos(a) * long, y + Math.sin(a) * long]]
      line(c, run, i % 2 ? 'rgba(255,196,168,.2)' : 'rgba(64,6,2,.22)', .7)
      if (i % 3 === 0) line(g, run, 'rgba(180,225,0,.4)', 1)
    }
    // Pale fibres along the edges, most where it tore, then the sheet is cut to shape.
    const { all, torn } = outline(seed * 17 + 3)
    line(c, [...all, all[0]], 'rgba(227,183,160,.45)', 3)
    for (const tear of torn) line(c, tear, '#e3b7a0', 7)
    c.globalCompositeOperation = 'destination-in'
    c.fillStyle = '#000'
    c.beginPath(); for (const [x, y] of all) c.lineTo(x, y); c.fill()
    c.globalCompositeOperation = 'source-over'
    for (const tear of torn) for (let i = 0; i < tear.length; i++) {
      const [x, y] = tear[i], a = r() * 6.3
      line(c, [[x, y], [x + Math.cos(a) * (2 + r() * 4), y + Math.sin(a) * (2 + r() * 4)]], 'rgba(230,194,172,.9)', .9)
    }
  })
  const light = new T.CanvasTexture(shine)
  light.userData.staticCanvas = true
  light.anisotropy = 4
  return { map, light }
}

// The paper itself: ridged at the folds, cockled, a top corner and the torn foot come away from the wall. All of it
// stays at or in front of z = 0.
function sheetShape(seed: number) {
  const r = random(seed), n = noise(seed * 3 + 1)
  const side = r() < .5 ? -1 : 1
  const geometry = new T.PlaneGeometry(WIDE, HIGH, 48, 84), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), u = x / WIDE, v = y / HIGH
    const top = Math.max(0, u * side + v - .68) / .32
    const foot = Math.max(0, u - v - .62) / .38
    let z = .0006 + .0019 * n(x * 34, y * 22) + .0006 * n(x * 105, y * 90)
    for (const [k, share] of FOLDS.entries()) z += (k === 1 ? .0019 : .0012) * Math.exp(-(((v - .5 + share) / .014) ** 2))
    z += top * top * .026 + foot * foot * .016
    // A lifted corner bends over, so it draws in a little.
    at.setXYZ(i, x - side * top * top * .007 - foot * foot * .003, y - top * top * .006, z)
  }
  geometry.computeVertexNormals()
  return geometry
}

let oldPaper: T.Texture | undefined

// Weathered paper for the scraps of earlier years, pale so that each scrap tints it: stains, fibres, lost dye.
function scrapGrain() {
  if (oldPaper) return oldPaper
  oldPaper = canvasMap(256, 256, c => {
    const r = random(4127)
    c.fillStyle = '#e4dfda'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? 'rgba(92,66,44,.13)' : 'rgba(255,252,240,.35)'
      flake(c, r() * 256, r() * 256, 3 + r() ** 2 * 26, r)
    }
    for (let i = 0; i < 1800; i++) {
      const x = r() * 256, y = r() * 256, a = r() * 6.3
      c.strokeStyle = i % 2 ? 'rgba(60,38,24,.3)' : 'rgba(255,250,236,.5)'
      c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (3 + r() * 7), y + Math.sin(a) * (3 + r() * 7)); c.stroke()
    }
    // Crumbs of old gilt.
    c.fillStyle = 'rgba(184,140,60,.8)'
    for (let i = 0; i < 40; i++) flake(c, r() * 256, r() * 256, 1 + r() * 4, r)
  })
  // Scrap outlines are in metres, and so are their picture places: one picture to every 9 cm.
  oldPaper.repeat.set(11, 11)
  return oldPaper
}

// A lunar New Year sheet a year on: red dyed paper flecked with gold, gilt brush characters rubbed and flaking,
// the dye bleached and water marked, and the foot torn. 0.36 m wide by 0.62 m high, front toward +Z, its back at
// z = 0 with the older paste and scraps just behind it.
export function newYearPrint(seed = 19, text = '\u{606d}\u{8cc0}\u{65b0}\u{79a7}') {
  const { map, light } = paint(seed, text)
  // The sheet takes a little of its own colour so the four characters read in a dim passage.
  const sheet = new T.Mesh(sheetShape(seed), new T.MeshStandardMaterial({ map, bumpMap: light, bumpScale: 1.2,
    roughnessMap: light, metalnessMap: light, roughness: 1, metalness: .6, emissive: '#2a2421', emissiveMap: map,
    alphaTest: .5, side: T.DoubleSide }))
  sheetShadow(sheet, WIDE, HIGH)
  pasteSmear(sheet, WIDE, HIGH, seed)
  // What is left of last year's and the year before's, showing round the edges.
  const scraps = random(seed * 5 + 2), grain = scrapGrain()
  for (const [x, y, colour] of [[-.19, .24, '#8a3022'], [.188, .11, '#b37c68'], [-.186, -.2, '#a86e5a'], [.1, -.318, '#8a3022'], [-.11, .318, '#d0b298']] as const) {
    const tear = noise(Math.floor(scraps() * 1e6))
    const points = Array.from({ length: 34 }, (_, i) => {
      const a = i / 34 * Math.PI * 2, size = .011 + tear(i / 4) * .022 + (tear(i * .9, 5) - .5) * .007
      return new T.Vector2(Math.cos(a) * size * .8, Math.sin(a) * size)
    })
    const scrap = new T.Mesh(new T.ShapeGeometry(new T.Shape(points)), new T.MeshLambertMaterial({ color: colour, map: grain }))
    scrap.position.set(x, y, -.0012)
    scrap.raycast = () => {}
    sheet.add(scrap)
  }
  return sheet
}
