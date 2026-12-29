import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/surfaces'
import { cockle, sheetShadow } from '../pasted-paper'
import { aged } from '../../../materials/oxidation'
import { cabinetPaper, dampFinish, tideHeight } from './cabinet-paper'
import { curlCorner, pasteSoak, peeledDress, tornFibres } from './pasted'

// A white sheet after months in a wet passage: yellowed margins, foxing, a tide line, runs and fold creases.
function age(c: CanvasRenderingContext2D, height: number, r: () => number, raisedFold = false) {
  const blot = (x: number, y: number, size: number, rgb: string, strength: number) => {
    const fade = c.createRadialGradient(x, y, 0, x, y, size)
    fade.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
    fade.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = fade
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  for (let i = 0; i < 26; i++) blot(r() * 512, r() * height, 30 + r() * 90, '150,122,70', .05 + r() * .1)
  for (let i = 0; i < 70; i++) {
    const side = r() < .5
    blot(side ? (r() < .5 ? 0 : 512) : r() * 512, side ? r() * height : r() < .4 ? 0 : height, 14 + r() * 38, '124,90,42', .12 + r() * .16)
  }
  // Foxing: brown freckles in drifts, each with a faint ring.
  for (let i = 0; i < 16; i++) {
    const x = r() * 512, y = r() * height
    for (let k = 0; k < 26; k++) {
      const at = x + (r() - .5) * 110 * r(), up = y + (r() - .5) * 110 * r(), size = .5 + r() ** 3 * 3.6
      blot(at, up, size * 2.6, '150,100,48', .22)
      c.fillStyle = 'rgba(112,66,28,' + (.3 + r() * .45) + ')'
      c.beginPath(); c.arc(at, up, size * .7, 0, 6.3); c.fill()
    }
  }
  // Damp has risen from the foot and dried to a brown line.
  c.beginPath()
  c.moveTo(0, height)
  for (let x = 0; x <= 512; x += 8) c.lineTo(x, height * tideHeight(x) + r() * 4)
  c.lineTo(512, height)
  c.fillStyle = 'rgba(140,108,54,.16)'
  c.fill()
  c.strokeStyle = raisedFold ? 'rgba(100,66,28,.14)' : 'rgba(100,66,28,.3)'
  c.lineWidth = 2.2
  c.stroke()
  for (let i = 0; i < 7; i++) {
    const x = 20 + r() * 470, long = height * (.2 + r() * .45)
    const run = c.createLinearGradient(0, 0, 0, long)
    run.addColorStop(0, 'rgba(118,86,38,.17)')
    run.addColorStop(1, 'rgba(118,86,38,.03)')
    c.fillStyle = run
    c.fillRect(x, 0, 2 + r() * 7, long)
    blot(x + 3, long, 6 + r() * 6, '96,64,26', .25)
  }
  // Creases where it was folded and where the paste dragged: a lit lip over a dark one.
  const crease = (x: number, y: number, to: number, down: number) => {
    for (const [shift, colour] of [[0, 'rgba(255,253,240,.5)'], [2, 'rgba(96,78,46,.26)']] as const) {
      c.strokeStyle = colour
      c.lineWidth = 1.8
      c.beginPath(); c.moveTo(x, y + shift); c.lineTo((x + to) / 2 + 3, (y + down) / 2 + shift + 2); c.lineTo(to, down + shift); c.stroke()
    }
  }
  if (!raisedFold) crease(0, height * .49, 512, height * .5)
  c.save()
  if (raisedFold) c.globalAlpha = .28
  for (let i = 0; i < 9; i++) {
    const x = r() * 440, y = r() * height
    crease(x, y, x + 25 + r() * 90, y + (r() - .5) * 70)
  }
  if (raisedFold) c.globalAlpha = .55
  for (let i = 0; i < 3200; i++) {
    c.fillStyle = r() < .55 ? 'rgba(92,74,44,.17)' : 'rgba(255,252,238,.3)'
    c.fillRect(r() * 512, r() * height, .7 + r() * 2.2, .7 + r() * 2.2)
  }
  c.restore()
}

// The outline: hand cut and nibbled edges, and one foot corner torn away leaving pale fibres. Without `lip` the
// pale edge is left to the caller, who gets the line of the tear back.
function tear(c: CanvasRenderingContext2D, height: number, side: number, r: () => number, lip = true) {
  const x = side < 0 ? 0 : 512, to = side < 0 ? 1 : -1
  const corner = [[0, 66], [13, 52], [17, 39], [34, 36], [41, 19], [59, 12], [66, 0]].map(([a, b]) => [x + to * a, height - b + (r() - .5) * 5])
  c.strokeStyle = 'rgba(255,250,232,.95)'
  c.lineWidth = 6
  c.beginPath()
  for (const [a, b] of corner) c.lineTo(a, b)
  if (lip) c.stroke()
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  c.beginPath()
  c.moveTo(x, height)
  for (const [a, b] of corner) c.lineTo(a, b)
  c.fill()
  for (const [length, edge] of [[512, 0], [height, 1], [512, 2], [height, 3]]) {
    c.save()
    if (edge === 1) { c.translate(512, 0); c.rotate(Math.PI / 2) }
    if (edge === 2) { c.translate(512, height); c.rotate(Math.PI) }
    if (edge === 3) { c.translate(0, height); c.rotate(-Math.PI / 2) }
    c.beginPath()
    c.moveTo(0, -2)
    let deep = 2
    for (let at = 0; at <= length; at += 6) {
      deep = Math.min(5, Math.max(.4, deep + (r() - .5) * 2.4))
      c.lineTo(at, deep + (r() < .012 ? 5 + r() * 9 : 0))
    }
    c.lineTo(length, -2)
    c.fill()
    c.restore()
  }
  c.globalCompositeOperation = 'source-over'
  return corner
}

// The paste has let go along one side and at a lower corner. Nothing goes behind z = 0.
function lift(plane: T.PlaneGeometry, side: number) {
  const at = plane.attributes.position, { width, height } = plane.parameters
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = at.getY(i) / height
    const corner = Math.max(0, u * side - v - .55), edge = Math.max(0, u * side - .36)
    at.setZ(i, corner * corner * .11 + edge * edge * .25 + .0009 * (1 + Math.sin(u * 23 + v * 9)) + .0007 * (1 + Math.sin(v * 31 - u * 6)))
  }
  plane.computeVertexNormals()
}

// Paste brushed out past the paper, dried brown and glossy.
function pasteMargin(sheet: T.Mesh, width: number, height: number, seed: number) {
  const map = canvasMap(128, 128, c => {
    const r = random(seed + 5)
    c.lineCap = 'round'
    for (let i = 0; i < 70; i++) {
      const along = r() * 118 + 5, edge = r() < .5 ? 6 : 122, across = r() < .5
      c.strokeStyle = 'rgba(92,66,28,' + (.08 + r() * .2) + ')'
      c.lineWidth = 2 + r() * 7
      c.beginPath()
      c.moveTo(across ? along : edge, across ? edge : along)
      c.lineTo(across ? along + r() * 26 - 13 : edge + r() * 6 - 3, across ? edge + r() * 6 - 3 : along + r() * 26 - 13)
      c.stroke()
    }
  })
  const margin = new T.Mesh(new T.PlaneGeometry(width * 1.075, height * 1.07),
    new T.MeshStandardMaterial({ map, roughness: .35, transparent: true, depthWrite: false }))
  margin.position.z = -.0008
  margin.raycast = () => {}
  sheet.add(margin)
}

type Ink = (c: CanvasRenderingContext2D, text: string, y: number, font: string, red?: boolean, width?: number, gap?: number) => void

// A centred line of print. A gap spreads Chinese characters evenly, as the government sheets set them.
const line: Ink = (c, text, y, font, red = false, width = 470, gap = 0) => {
  c.textAlign = 'center'
  c.font = font
  c.fillStyle = red ? '#a82f22' : '#232522'
  if (!gap) { c.fillText(text, 256, y, width); return }
  const letters = [...text]
  letters.forEach((letter, i) => c.fillText(letter, 256 + (i - (letters.length - 1) / 2) * gap, y))
}

const hei = '"Microsoft JhengHei","Noto Sans CJK TC",sans-serif'
const kai = '"KaiTi","BiauKai","Noto Serif CJK TC",serif'
const ming = '"MingLiU","Noto Serif CJK TC",serif'
const serif = '"Times New Roman","Liberation Serif",serif'

// The Special Duties Office's sheet, after Girard's 1989 photograph (public/references/study-4.jpg). The two small
// Chinese lines are not legible there; their wording is a reading of the English under them.
function privateNotice(c: CanvasRenderingContext2D) {
  line(c, '\u4e0d\u5f97\u64c5\u9032', 122, 'bold 78px ' + kai, true, 470, 96)
  line(c, '\u672c\u6a13\u5b87\u7531\u5c08\u8cac\u4e8b\u52d9\u8fa6\u4e8b\u8655', 218, 'bold 30px ' + ming)
  line(c, '\u6a02\u5bcc\u90a8\u7b2c\u5341\u4e8c\u5ea7\u5168\u6b0a\u7ba1\u7406', 262, 'bold 30px ' + ming)
  line(c, 'NO TRESPASSING', 370, 'italic bold 50px ' + serif, true)
  line(c, 'Premises under management of \u2013', 450, 'italic 29px ' + serif)
  line(c, 'SPECIAL DUTIES OFFICE', 496, 'bold 29px ' + serif)
  line(c, 'BLOCK 12 LOK FU', 534, 'bold 29px ' + serif)
}

// The Urban Services sheet, line for line as it reads in the same photograph. Printed in two passes, so the red
// sits a little off the black, and the whole block a little askew on the paper.
function warningNotice(c: CanvasRenderingContext2D) {
  c.save()
  c.translate(256, 156); c.rotate(-.007); c.translate(-256, -156)
  c.filter = 'blur(.45px)'
  line(c, 'URBAN SERVICES DEPARTMENT', 40, 'bold 27px Arial', false, 440)
  line(c, 'POISONOUS RAT-BAIT', 121, 'bold 28px Arial')
  line(c, 'IS BEING LAID IN THIS VICINITY', 149, 'bold 24px Arial', false, 400)
  line(c, '\u5e02\u653f\u7e3d\u7f72', 184, 'bold 25px ' + hei, false, 470, 46)
  line(c, '\u6b64\u5730\u9644\u8fd1\u5df2\u653e\u7f6e', 259, 'bold 25px ' + hei, false, 470, 58)
  line(c, '\u6709\u6bd2\u9f20\u990c', 291, 'bold 25px ' + hei, false, 470, 58)
  c.translate(1.6, .9)
  line(c, 'WARNING', 89, 'bold 50px Arial', true)
  line(c, '\u8b66\u544a', 224, 'bold 35px ' + hei, true, 470, 118)
  c.restore()
}

// The seed gives each copy of a notice its own stains, tear and lifted side. `peeled` is for a sheet seen close
// with nothing else pasted over it: the foot corner that was not torn rolls off the wall, and the sheet carries its
// own back and contact shadow. Its lowest layer is 0.9 mm behind the origin.
export function paper(warning: boolean, seed = warning ? 41 : 77, peeled = false) {
  const height = warning ? 312 : 611, side = seed % 2 ? 1 : -1
  const cabinet = warning && peeled
  const weathered = warning || peeled
  const map = canvasMap(768, height * 1.5, (c) => {
    c.scale(1.5, 1.5)
    c.fillStyle = '#dedac8'
    c.fillRect(0, 0, 512, height)
    const r = random(seed)
    ;(warning ? warningNotice : privateNotice)(c)
    // The press has skipped here and there.
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = cabinet ? 'rgba(222,218,200,.35)' : 'rgba(222,218,200,.75)'
      c.fillRect(r() * 512, r() * height, .6 + r() * 1.8, .6 + r() * 1.4)
    }
    // Their own stream, so the stains and tear below fall as they did.
    if (weathered) pasteSoak(c, height, random(seed + 11))
    age(c, height, r, cabinet)
    const torn = tear(c, height, side, r, !weathered)
    if (weathered) tornFibres(c, torn, [side * Math.SQRT1_2, Math.SQRT1_2], random(seed + 13))
  })
  map.anisotropy = 8
  const [width, tall] = warning ? [.46, .28] : [.29, .346]
  const plane = cabinet ? cabinetPaper(width, tall, side) : new T.PlaneGeometry(width, tall, peeled ? 46 : 20, peeled ? 64 : 20)
  if (cabinet) {
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  } else if (peeled) {
    // Keep the pasted centre tight to the steel. Raise the old fold between the two blocks of type.
    const at = plane.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i)
      const fold = y - tall * (.005 - .01 * x / width)
      const ridge = .0016 * Math.exp(-((fold / .005) ** 2))
      const edge = Math.max(0, side * x - width / 2 + .025) / .025
      const ripple = edge ** 2 * (.002 + .0015 * Math.sin(95 * y + 12 * x))
      at.setZ(i, ridge + ripple)
    }
    curlCorner(plane, -side, .054, .039)
  } else {
    lift(plane, side)
  }
  const sheet = new T.Mesh(plane, new T.MeshStandardMaterial({ map, bumpMap: cockle(height / 2, seed), bumpScale: .9,
    roughness: .82, side: peeled ? T.FrontSide : T.DoubleSide, alphaTest: .5 }))
  if (cabinet) {
    sheet.material.bumpScale = .045
    sheet.material.roughnessMap = dampFinish(seed)
    sheet.material.roughness = 1
  }
  if (peeled) peeledDress(sheet, width, tall, -side)
  else sheetShadow(sheet, width, tall, -.0012)
  pasteMargin(sheet, width, tall, seed)
  return sheet
}

// Paste and rust washed out from under a sheet, run down the steel or paint below it. The origin is the sheet's foot.
export function pasteWeep(width: number, long: number, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    for (let i = 0; i < 22; i++) {
      const x = 14 + r() * 228, end = 40 + r() ** 2 * 210
      const run = c.createLinearGradient(0, 0, 0, end)
      run.addColorStop(0, 'rgba(92,52,20,' + (.18 + r() * .26) + ')')
      run.addColorStop(1, 'rgba(92,52,20,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 1.5 + r() * 5, end)
    }
  })
  const weep = new T.Mesh(new T.PlaneGeometry(width, long).translate(0, -long / 2, 0),
    new T.MeshStandardMaterial({ map, roughness: .5, transparent: true, depthWrite: false }))
  weep.raycast = () => {}
  return weep
}

// What stayed stuck when an older sheet was torn off: a ragged patch of weathered paper and paste.
export function tornRemnant(width: number, height: number, seed: number) {
  const map = canvasMap(128, 160, c => {
    const r = random(seed)
    c.beginPath()
    for (const [x, y] of [[6, 8], [50, 3], [122, 10], [116, 70], [124, 118], [92, 108], [80, 150], [52, 122], [14, 132], [22, 84], [4, 60]])
      c.lineTo(x + (r() - .5) * 10, y + (r() - .5) * 10)
    c.closePath()
    c.fillStyle = '#a79c82'
    c.fill()
    c.clip()
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(96,66,34,.28)' : 'rgba(226,218,196,.4)'
      c.fillRect(r() * 128, r() * 160, 1 + r() * 14, 1 + r() * 6)
    }
  })
  const patch = new T.Mesh(new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, roughness: .9, alphaTest: .5 }))
  patch.raycast = () => {}
  return patch
}

// A strip torn from a sheet's edge that has curled out from the wall, pale side showing. It starts at the origin.
export function tornStrip(long: number, wide: number, seed: number) {
  const r = random(seed), geometry = new T.PlaneGeometry(long, wide, 16, 1).translate(long / 2, 0, 0)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = at.getX(i) / long
    // Out from the paper, over and part way back.
    at.setXYZ(i, Math.sin(t * 2.6) * long * .42, at.getY(i) * (1 - .55 * t) - t * t * long * .3 + (r() - .5) * .002, (1 - Math.cos(t * 3.4)) * long * .17)
  }
  geometry.computeVertexNormals()
  const strip = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#d6d0ba', roughness: .85, side: T.DoubleSide }))
  strip.raycast = () => {}
  return strip
}

export function notice() {
  const g = new T.Group()
  box(g, [0, 0, 0], [0.64, 0.94, 0.07], aged('#595f68'))
  const upper = paper(true)
  upper.position.set(0.013, 0.268, 0.037)
  upper.rotation.z = 0.017
  const lower = paper(false)
  lower.position.set(0.026, -0.173, 0.038)
  lower.rotation.z = -0.102
  g.add(upper, lower)
  // Angle iron round the panel, a folded tin drip cap and dome headed screws on washers.
  const iron = aged('#3d3a36'), screw = aged('#8d7c5a')
  for (const s of [-1, 1]) {
    box(g, [s * 0.317, 0, 0.022], [0.028, 0.95, 0.052], iron)
    box(g, [0, s * 0.467, 0.022], [0.662, 0.028, 0.052], iron)
  }
  const cap = box(g, [0, 0.497, 0.03], [0.7, 0.008, 0.11], aged('#5d6266'))
  cap.rotation.x = 0.3
  for (const y of [-0.43, 0.43]) for (const x of [-0.27, 0.27]) {
    rod(g, [x, y, 0.034], [x, y, 0.039], 0.017, iron, 14)
    const head = new T.Mesh(new T.SphereGeometry(0.011, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), screw)
    head.rotation.x = Math.PI / 2
    head.position.set(x, y, 0.039)
    g.add(head)
  }
  // Corners of older notices still stuck to the paint.
  const r = random(63), scrap = new T.MeshLambertMaterial({ color: '#b3a88a' })
  for (const [x, y] of [[-0.2, 0.09], [-0.23, -0.34], [0.22, 0.02], [0.2, -0.38], [-0.16, -0.02]]) {
    const shape = new T.Shape(Array.from({ length: 7 }, (_, i) => new T.Vector2(Math.cos(i * 0.9) * (0.006 + r() * 0.03), Math.sin(i * 0.9) * (0.004 + r() * 0.022))))
    const bit = new T.Mesh(new T.ShapeGeometry(shape), scrap)
    bit.position.set(x, y, 0.0362)
    g.add(bit)
  }
  return g
}
