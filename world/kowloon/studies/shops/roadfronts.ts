import * as T from 'three'
import { box, rod, place, random, canvasMap, type Shop } from './kit'
import { artMaterial } from './art'
import { rollerShutter } from '../../../../components/architecture/roller-shutter'
import { person } from '../../../../components/characters/people'

// Signs and a shut front read from road photographs: P03 (cola boards over a fruit store), P06 (tobacco light
// box), P18 (a dentist's painted name board and a toothpaste bill) and P04 (a shutter and lattice gate).

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void
function painted(w: number, h: number, seed: number, paint: Paint, roughness = .55) {
  const map = canvasMap(w, h, c => paint(c, w, h, random(seed)))
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, roughness })
}
// Road dust, rain runs and paint chips over a finished face.
function weather(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, amount = 1) {
  for (let i = 0; i < 260 * amount; i++) {
    c.fillStyle = r() < .7 ? 'rgba(60,44,26,.07)' : 'rgba(240,232,210,.09)'
    c.beginPath()
    c.ellipse(r() * w, r() * h, 1 + r() * r() * w * .05, 1 + r() * r() * h * .05, 0, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 34 * amount; i++) {
    const x = r() * w, y = r() * h * .4, run = c.createLinearGradient(0, y, 0, y + h * .6)
    run.addColorStop(0, 'rgba(50,38,22,.2)')
    run.addColorStop(1, 'rgba(50,38,22,0)')
    c.fillStyle = run
    c.fillRect(x, y, 1 + r() * 4, h * .6)
  }
  for (let i = 0; i < 2400 * amount; i++) {
    c.fillStyle = i % 2 ? 'rgba(20,14,8,.14)' : 'rgba(255,248,230,.12)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
}

// The white script of the redrawn Coca-Cola board, lifted onto a clear ground.
function script() {
  const image = (artMaterial('coke').map!.image) as HTMLImageElement
  const c = document.createElement('canvas')
  c.width = image.width; c.height = image.height
  const g = c.getContext('2d')!
  g.drawImage(image, 0, 0)
  const data = g.getImageData(0, 0, c.width, c.height), px = data.data
  // The redraw's red ground is lit unevenly, so each column is compared with its own top margin.
  const ground = Array.from({ length: c.width }, (_, x) => px[(6 * c.width + x) * 4 + 1])
  for (let i = 0; i < px.length; i += 4) {
    const x = (i / 4) % c.width, light = Math.max(0, Math.min(1, (px[i + 1] - ground[x] - 18) / 24))
    px[i] = px[i + 1] = px[i + 2] = 244
    px[i + 3] = x > c.width * .08 && x < c.width * .985 ? light * 255 : 0
  }
  g.putImageData(data, 0, 0)
  return c
}
// The ribbon wave under the script.
function ribbon(c: CanvasRenderingContext2D, w: number, h: number, lift: number) {
  c.fillStyle = '#f2ede2'
  c.beginPath()
  c.moveTo(0, h * .66)
  c.bezierCurveTo(w * .25, h * .98, w * .55, h * (.52 - lift), w, h * (.5 - lift))
  c.lineTo(w, h * (.6 - lift))
  c.bezierCurveTo(w * .62, h * (.63 - lift), w * .3, h * 1.1, 0, h * .8)
  c.fill()
}

// A light box face of width w and height h with a metal rim, its back at z = 0.
function lightbox(g: T.Object3D, w: number, h: number, depth: number, face: T.Material, rim = '#d6d4ca') {
  box(g, [0, 0, depth / 2], [w, h, depth], '#8d8c86')
  const sheet = place(g, new T.Mesh(new T.PlaneGeometry(w - .04, h - .04), face), 0, 0, depth + .004)
  const edge = new T.MeshStandardMaterial({ color: rim, roughness: .45, metalness: .3 })
  for (const e of [-1, 1]) {
    box(g, [0, e * (h / 2 - .012), depth + .006], [w, .024, .016], edge)
    box(g, [e * (w / 2 - .012), 0, depth + .006], [.024, h - .048, .016], edge)
  }
  return sheet
}

export function colaStudy(): Shop {
  const g = new T.Group(), logo = script()
  const red: Paint = (c, w, h, r) => {
    c.fillStyle = '#b81d18'
    c.fillRect(0, 0, w, h)
  }
  const front = painted(1024, 482, 31, (c, w, h, r) => {
    red(c, w, h, r)
    ribbon(c, w, h, 0)
    c.drawImage(logo, w * .19, h * .17, w * .6, w * .6 * logo.height / logo.width)
    c.fillStyle = '#f2ede2'
    c.font = 'italic 40px Georgia,serif'
    c.fillText('Enjoy', w * .36, h * .17)
    c.font = '22px Arial'
    c.fillText('TRADE MARK', w * .52, h * .57)
    weather(c, w, h, r, .7)
  })
  const side = painted(512, 482, 32, (c, w, h, r) => {
    red(c, w, h, r)
    ribbon(c, w, h, -.02)
    // The corner face carries the short name in the same hand.
    c.fillStyle = '#f2ede2'
    c.textAlign = 'center'
    c.font = 'italic bold 190px "Brush Script MT","Segoe Script",cursive'
    c.save()
    c.translate(w * .46, h * .42)
    c.rotate(-.2)
    c.scale(.8, 1.08)
    c.fillText('Coke', 0, h * .06, w * .8)
    c.restore()
    weather(c, w, h, r, .7)
  })
  const name = painted(1024, 420, 33, (c, w, h, r) => {
    c.fillStyle = '#e6e2d6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#a8231c'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 214px "Microsoft JhengHei",serif'
    for (const [i, ch] of [...'玉堂鮮果士多'].entries()) {
      c.save()
      c.translate(w * (.09 + i * .164), h * .52)
      c.scale(.8, 1.25)
      c.fillText(ch, 0, 0)
      c.restore()
    }
    weather(c, w, h, r, 1.2)
  })
  const hung = place(g, new T.Group(), 0, 2.53, 0)
  lightbox(place(hung, new T.Group(), -.93, 0, -.2), 1.87, .875, .2, front)
  const turn = .66
  const corner = place(hung, new T.Group(), 0, -.03, 0, turn)
  corner.rotation.z = -.06
  lightbox(place(corner, new T.Group(), .42, .02, -.18, .18), .84, .85, .18, side)
  const board = place(corner, new T.Group(), 1.55, -.09, -.12)
  board.rotation.z = -.09
  lightbox(board, 1.46, .76, .12, name, '#c9c6ba')
  // The white fitting at the left end, the grey tin canopy below and the dark block behind.
  box(hung, [-2.04, -.02, -.12], [.3, .82, .16], '#c4c6c0')
  // The grey ledge the boards stand on, its stained face, and the post in front.
  const ledge = painted(512, 128, 34, (c, w, h, r) => { c.fillStyle = '#787c7a'; c.fillRect(0, 0, w, h); c.fillStyle = '#a8aaa4'; c.fillRect(0, 0, w, 16); weather(c, w, h, r, 2.4) }, .8)
  place(g, new T.Mesh(new T.PlaneGeometry(3.1, .3), ledge), -.65, 1.93, .02)
  place(g, new T.Mesh(new T.PlaneGeometry(2.3, .26), ledge), .95, 1.8, -.45, .5)
  rod(g, [-.62, 1.4, .2], [-.62, 2.14, .2], .045, '#3a403e', 8)
  const wall = painted(1024, 512, 35, (c, w, h, r) => {
    c.fillStyle = '#2c3836'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 170) for (let x = 0; x < w; x += 118) {
      c.fillStyle = r() < .4 ? '#141a1a' : '#202a2a'
      c.fillRect(x + 8, y + 16, 96, 130)
      c.strokeStyle = '#6a746c'
      c.lineWidth = 4
      for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + 8 + i * 24, y + 16); c.lineTo(x + 8 + i * 24, y + 146); c.stroke() }
      c.strokeRect(x + 8, y + 70, 96, 2)
    }
    weather(c, w, h, r, 2)
  }, .9)
  place(g, new T.Mesh(new T.PlaneGeometry(6, 3), wall), 0, 2.6, -1.4)
  // Balcony ledges, caged windows and washing break up the block behind.
  for (let i = 0; i < 40; i++) {
    const s = random(930 + i), x = -2.4 + s() * 4.8, y = 3.0 + s() * .7
    box(g, [x, y, -1.3], [.12 + s() * .5, .03 + s() * .05, .1], ['#59625e', '#2a302e', '#8a8e84'][i % 3])
    if (i % 3 === 0) box(g, [x, y - .14, -1.3], [.08 + s() * .1, .14 + s() * .14, .02], ['#9a9288', '#4a5a6a', '#7a4a42', '#c4c2b8'][i % 4])
  }
  const upper = painted(256, 192, 36, (c, w, h, r) => {
    c.fillStyle = '#d6d2c6'; c.fillRect(0, 0, w, h)
    c.fillStyle = '#9c2a22'; c.font = '900 76px "DFKai-SB","KaiTi",serif'; c.textAlign = 'center'
    c.fillText('士多', w / 2, 82); c.fillText('生果', w / 2, 164)
    weather(c, w, h, r, 1)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.46, .42), upper), .42, 3.56, -.9)
  return { group: g, footprint: { width: 4, depth: .4 }, solids: [] }
}

export function kentStudy(): Shop {
  const g = new T.Group()
  // Drawn in the photograph's own pixels: the face is 770 by 610.
  const face = painted(770, 610, 41, (c, w, h, r) => {
    c.fillStyle = '#f1efea'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#e06a3c'
    c.fillRect(20, 14, 725, 122)
    c.fillStyle = '#f7f1e8'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 96px "Microsoft JhengHei",sans-serif'
    for (const [i, ch] of [...'榮發士多'].entries()) c.fillText(ch, 186 + i * 138, 78)
    // The Kent castle on its blue square.
    c.fillStyle = '#383564'
    c.fillRect(268, 170, 222, 188)
    c.fillStyle = '#e9d9a0'
    c.fillRect(296, 240, 166, 90)
    for (const x of [296, 414]) {
      c.fillRect(x, 212, 48, 30)
      for (let i = 0; i < 3; i++) c.fillRect(x + i * 19, 198, 11, 16)
    }
    c.fillRect(356, 222, 46, 20)
    c.beginPath(); c.moveTo(358, 224); c.lineTo(379, 188); c.lineTo(400, 224); c.fill()
    c.fillStyle = '#383564'
    c.beginPath(); c.moveTo(352, 332); c.lineTo(379, 290); c.lineTo(406, 332); c.fill()
    for (const x of [318, 366, 392, 440]) c.fillRect(x - 5, 252, 10, 22)
    c.strokeStyle = '#a8905a'
    c.lineWidth = 4
    for (const y of [240, 282]) { c.beginPath(); c.moveTo(296, y); c.lineTo(462, y); c.stroke() }
    // The wordmark in thin spaced capitals.
    c.strokeStyle = '#5c544e'
    c.lineWidth = 15
    c.lineCap = 'butt'
    const line = (...p: number[]) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke() }
    line(140, 408, 140, 524); line(218, 408, 144, 472); line(168, 450, 224, 524)
    line(352, 415, 286, 415, 286, 517, 354, 517); line(286, 463, 344, 463)
    line(408, 524, 408, 410, 496, 522, 496, 408)
    line(536, 415, 644, 415); line(590, 415, 590, 524)
    c.fillStyle = 'rgba(120,40,20,.6)'
    c.beginPath(); c.moveTo(610, 14); c.lineTo(745, 60); c.lineTo(740, 70); c.lineTo(640, 40); c.fill()
    weather(c, w, h, r, .5)
  }, .4)
  face.emissive.set('#ffffff')
  face.emissiveMap = face.map
  face.emissiveIntensity = .18
  const hung = place(g, new T.Group(), 0, 2.5, 0, -.06)
  hung.rotation.z = -.008
  lightbox(hung, .93, .735, .2, face, '#eceae2')
  // Its brackets, the wet wall behind and the flex overhead.
  for (const y of [.3, -.3]) rod(g, [-.6, 2.5 + y, -.02], [-.44, 2.5 + y, .1], .012, '#4a443a')
  const wall = painted(512, 512, 42, (c, w, h, r) => {
    c.fillStyle = '#5a5046'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, 3)
  }, .9)
  place(g, new T.Mesh(new T.PlaneGeometry(3, 2.4), wall), 0, 2.5, -.08)
  for (const [i, x] of [-.56, -.5, .53, .57].entries()) rod(g, [x, 1.9, .02 * (i % 2)], [x + .02, 3.1, 0], .009 + (i % 2) * .006, '#2a241c')
  rod(g, [-.5, 2.93, .14], [.55, 2.9, .12], .016, '#7a6648')
  rod(g, [-.2, 2.9, .12], [.5, 2.95, .2], .01, '#d8d0bc')
  return { group: g, footprint: { width: 1.2, depth: .25 }, solids: [] }
}

export function nameBoardStudy(): Shop {
  const g = new T.Group(), hung = place(g, new T.Group(), 0, 2.4, 0)
  const lettering = artMaterial('name-board').clone()
  lettering.roughness = .28
  lettering.color.set('#e8c4b4')
  lettering.emissive.set('#ffffff'); lettering.emissiveMap = lettering.map; lettering.emissiveIntensity = .14
  place(hung, new T.Mesh(new T.PlaneGeometry(1.83, .42), lettering), 0, 0, 0)
  // Varnish gone patchy, grime along the foot and the crack across the left corner.
  const patina = canvasMap(1024, 236, c => {
    const r = random(51)
    const fall = c.createLinearGradient(0, 0, 0, 236)
    fall.addColorStop(0, '#1a0e1400'); fall.addColorStop(1, '#3a1c2440')
    c.fillStyle = fall
    c.fillRect(0, 0, 1024, 236)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 4 ? '#3a1e280a' : '#f4e8e004'
      c.fillRect(r() * 1024, r() * 236, 1 + r() * 3, 2 + r() * r() * 24)
    }
  })
  place(hung, new T.Mesh(new T.PlaneGeometry(1.83, .42), new T.MeshStandardMaterial({ map: patina, transparent: true, depthWrite: false, roughness: .2 })), 0, 0, .002)
  for (const [a, b] of [[[-.86, .17], [-.66, -.14]], [[-.79, .06], [-.82, .0]], [[-.72, -.05], [-.69, -.04]]]) rod(hung, [a[0], a[1], .004], [b[0], b[1], .004], .0013, '#5a4644', 4)
  // Pale moulding round the board, knotted pine under it and the dark reveal above.
  for (const [x, y, w, h, color] of [[0, -.175, 1.83, .045, '#d8c8b8'], [-.9, .0, .018, .4, '#bca898'], [0, -.215, 1.85, .03, '#6a4a3a'], [0, .215, 1.85, .05, '#0c0808']] as const)
    box(hung, [x, y, .012], [w, h, .022], color)
  // The varnished lower ledge catches the light, and the board's face is uneven under its gloss.
  const ledge = painted(1024, 64, 52, (c, w, h, r) => { c.fillStyle = '#d2bcae'; c.fillRect(0, 0, w, h); c.fillStyle = '#8a6a60'; c.fillRect(150, 0, w, 20); weather(c, w, h, r, 1.2) }, .25)
  ledge.emissive.set('#ffffff'); ledge.emissiveMap = ledge.map; ledge.emissiveIntensity = .25
  place(hung, new T.Mesh(new T.PlaneGeometry(1.81, .05), ledge), .0, -.176, .026)
  const grain = canvasMap(1024, 236, c => {
    const r = random(53)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#2a141c0e' : '#fff2e803'
      c.fillRect(r() * 1024, r() * 236, 4 + r() * r() * 90, 1 + r() * 2)
    }
    const shade = c.createRadialGradient(620, 90, 60, 560, 118, 640)
    shade.addColorStop(0, '#00000000'); shade.addColorStop(1, '#1c0c1470')
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 236)
  })
  place(hung, new T.Mesh(new T.PlaneGeometry(1.83, .34), new T.MeshStandardMaterial({ map: grain, transparent: true, depthWrite: false, roughness: .2 })), 0, .012, .003)
  box(hung, [-.93, 0, 0], [.04, .46, .02], '#8a6248')
  return { group: g, footprint: { width: 1.9, depth: .1 }, solids: [] }
}

export function toothBillStudy(): Shop {
  const g = new T.Group(), hung = place(g, new T.Group(), 0, 1.5, 0)
  const marble = painted(512, 1024, 61, (c, w, h, r) => {
    c.fillStyle = '#b5ada6'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(120,100,110,.14)', 'rgba(236,232,226,.18)', 'rgba(90,110,96,.1)'][i % 3]
      c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 30, 2 + r() * 14, r() * 3, 0, 6.3); c.fill()
    }
    weather(c, w, h, r, .8)
  }, .35)
  place(hung, new T.Mesh(new T.PlaneGeometry(.62, 1.2), marble), -.06, 0, 0)
  box(hung, [.158, 0, .012], [.028, 1.2, .03], '#1c2420')
  box(hung, [.2, 0, .006], [.06, 1.2, .012], '#4a5a50')
  // The bill: only the part of the sheet that shows in the photograph.
  const sheet = new T.PlaneGeometry(.268, .565), uv = sheet.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .15 + uv.getX(i) * .82, .06 + uv.getY(i) * .66)
  const bill = place(hung, new T.Mesh(sheet, artMaterial('tooth-bill')), .012, -.045, .006)
  bill.rotation.z = -.012
  place(hung, new T.Mesh(new T.PlaneGeometry(.044, .22), new T.MeshBasicMaterial({ color: '#5e1c20' })), -.147, -.08, .009)
  for (const [x, y] of [[-.11, .23], [.13, .23], [-.11, -.32], [.13, -.32]]) box(hung, [x, y, .01], [.035, .018, .002], '#d8cdb0')
  return { group: g, footprint: { width: .65, depth: .1 }, solids: [] }
}

export function shutterStudy(): Shop {
  const g = new T.Group(), front = place(g, new T.Group(), 0, 0, 0)
  rollerShutter(front, { width: .96, height: 1.92, gate: .66 })
  // The painted boards hang a little lower than the shared front sets them.
  for (const part of [...front.children]) if (part.position.y > 2.16) { part.position.y -= .15; part.scale.setScalar(1.04) }
  // A young man walking past, looking down, a folded paper under his arm.
  const walker = person('porter', { top: '#b9bfae', bottom: '#2c4468' }), { model, bones } = walker
  model.position.set(-.39, -.04, .55)
  model.rotation.y = Math.PI - .5
  model.scale.setScalar(1.04)
  bones.hipL.rotation.x = .28; bones.hipR.rotation.x = -.2; bones.kneeR.rotation.x = .16
  bones.torso.rotation.x = -.3; bones.head.rotation.x = -.45
  bones.armR.rotation.x = .75; bones.armR.rotation.z = -.62; bones.armL.rotation.x = .2; bones.elbowL.rotation.x = 1.1
  g.add(model)
  model.updateMatrixWorld(true)
  walker.update(0, .5)
  const paper = place(g, new T.Group(), -.25, 1.15, .84, -.5)
  paper.rotation.z = 1.15
  place(paper, new T.Mesh(new T.BoxGeometry(.22, .11, .03), new T.MeshStandardMaterial({ color: '#f0ecdc', emissive: '#4a4840', roughness: .8 })), 0, 0, 0)
  for (const y of [-.03, .02]) box(paper, [0, y, .017], [.2, .012, .001], '#8a5a4a')
  const wall = painted(512, 512, 71, (c, w, h, r) => {
    c.fillStyle = '#4c4842'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, 3)
  }, .9)
  place(g, new T.Mesh(new T.PlaneGeometry(5, 3.6), wall), 0, 1.7, -.14)
  return { group: g, footprint: { width: 2.2, depth: .3 }, solids: [] }
}
