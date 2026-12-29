import { kentCase } from '../../../../components/signs/kent-face/case'
import { kentRoughness } from '../../../../components/signs/kent-face/acrylic'
import { kentFace } from '../../../../components/signs/kent-face'
import { toothpasteBill } from '../../../../components/signs/toothpaste-bill'
import * as T from 'three'
import { box, rod, place, random, canvasMap, type Shop } from './kit'
import { artMaterial } from './art'
import { cornerAngle, fasciaPanel, fixingColumns, fixingRows } from './cola-fascia'
import { rollerShutter } from '../../../../components/architecture/roller-shutter'
import { loadCrowd, loadPeople, person } from '../../../../components/characters/people'
import { idle } from '../../../../components/characters/people/holds'
import { alive } from '../../../../../engine/ready-made/alive'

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

// "Coke" in the drink's own sloping script, as a broad nib leaves it. No script font can be counted on, so the
// letters are drawn as curves in a box 100 wide and 60 high.
function cokeScript(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
  const word = new Path2D('M31 19C37 22 39 8 29 8C17 8 6 22 7 35C8 49 24 53 37 41'
    + 'M46 31C39 31 34 46 42 47C50 48 54 31 46 31C45 37 52 39 57 34'
    + 'M55 36C63 27 72 6 67 6C62 6 57 33 54 48M57 39C62 29 71 30 66 35C64 38 61 39 58 39C66 39 61 49 68 47C72 46 74 43 76 40'
    + 'C85 40 89 31 83 31C76 31 72 47 81 48C87 49 91 45 95 40')
  c.save()
  c.translate(x - width / 2, y - width * .3)
  c.scale(width / 100, width / 100)
  c.strokeStyle = '#f2ede2'
  c.lineWidth = 2.3
  c.lineCap = c.lineJoin = 'round'
  for (let nib = -2.2; nib <= 2.2; nib += .2) {
    c.save(); c.translate(nib * .75, nib * .55); c.stroke(word); c.restore()
  }
  c.restore()
}

// Years on the street: the top gone chalky, soot settled under the rim, and rust weeping from the screws.
function streetWorn(c: CanvasRenderingContext2D, w: number, h: number, r: () => number) {
  const fade = c.createLinearGradient(0, 0, 0, h)
  fade.addColorStop(0, 'rgba(232,214,190,.2)'); fade.addColorStop(.5, 'rgba(232,214,190,.03)'); fade.addColorStop(1, 'rgba(40,26,14,.16)')
  c.fillStyle = fade; c.fillRect(0, 0, w, h)
  const soot = c.createLinearGradient(0, 0, 0, h * .12)
  soot.addColorStop(0, 'rgba(30,22,14,.5)'); soot.addColorStop(1, 'rgba(30,22,14,0)')
  c.fillStyle = soot; c.fillRect(0, 0, w, h * .12)
  for (let i = 0; i < 90; i++) {
    const x = r() * w, long = 8 + r() * r() * h * .42, run = c.createLinearGradient(0, 0, 0, long)
    run.addColorStop(0, 'rgba(62,40,20,.4)'); run.addColorStop(1, 'rgba(62,40,20,0)')
    c.save(); c.translate(x, i % 3 ? 0 : r() * h * .7); c.fillStyle = run; c.fillRect(0, 0, 1 + r() * 2.5, long); c.restore()
  }
  for (const u of fixingColumns) for (const v of fixingRows) {
    const x = w * u, y = h * v
    const run = c.createLinearGradient(0, y, 0, y + h * .2)
    run.addColorStop(0, 'rgba(120,66,24,.7)'); run.addColorStop(1, 'rgba(120,66,24,0)')
    c.fillStyle = run; c.fillRect(x - 3, y, 6, h * .2)
    c.fillStyle = '#4a3a2c'; c.beginPath(); c.arc(x, y, h * .016, 0, 7); c.fill()
  }
  // Paint knocked off along the bottom edge, down to primer and rust.
  for (let i = 0; i < 46; i++) {
    c.fillStyle = i % 3 ? '#7a5434' : '#a8a294'
    c.beginPath(); c.ellipse(r() * w, h - r() * r() * 16, 2 + r() * r() * 14, 1 + r() * 5, r() - .5, 0, 7); c.fill()
  }
}

// A sheet of grey corrugated tin sloping out under the boards, rusted at the drip edge.
function tinCanopy(g: T.Object3D, direction: -1 | 1, width: number, seed: number) {
  const r = random(seed), sheet = place(g, new T.Group(), direction * width / 2, -.61, 0)
  sheet.rotation.x = .42
  const map = painted(256, 128, seed, (c, w, h) => {
    c.fillStyle = '#80847f'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(104,64,34,${.1 + r() * .35})`; c.fillRect(r() * w, h - r() * r() * 70, 1 + r() * 7, 4 + r() * 40) }
    weather(c, w, h, r, 1.6)
  }, .65)
  map.metalness = .35
  const geo = new T.PlaneGeometry(width, .55, Math.round(width / .019), 4), at = geo.getAttribute('position')
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) / .076 * Math.PI * 2) * .011 - (at.getY(i) < -.2 ? Math.abs(Math.sin(at.getX(i) * 3.1)) * .02 : 0))
  geo.rotateX(-Math.PI / 2)
  // Taper the last corrugations up to the same mitre as the fascia.
  for (let i = 0; i < at.count; i++) {
    const distance = width / 2 + direction * at.getX(i)
    const z = Math.cos(sheet.rotation.x) * at.getZ(i) + Math.sin(sheet.rotation.x) * at.getY(i)
    const cut = .002 - z * Math.tan(cornerAngle / 2)
    at.setX(i, at.getX(i) + direction * cut * Math.max(0, 1 - distance / .3))
  }
  geo.computeVertexNormals()
  map.side = T.DoubleSide
  sheet.add(new T.Mesh(geo, map))
  for (const z of [.24, -.2]) box(sheet, [direction * .04, -.045, z], [width - .08, .022, .022], '#4a443c')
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
    streetWorn(c, w, h, r)
  })
  const side = painted(512, 482, 32, (c, w, h, r) => {
    red(c, w, h, r)
    ribbon(c, w, h, -.02)
    // The corner face carries the short name in the same hand.
    cokeScript(c, w * .48, h * .37, w * .84)
    weather(c, w, h, r, .7)
    streetWorn(c, w, h, r)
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
    streetWorn(c, w, h, r)
  })
  const hung = place(g, new T.Group(), 0, 2.53, 0)
  const metal = painted(512, 256, 38, (c, w, h, r) => {
    c.fillStyle = '#c8c5b9'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, 1.6)
    const dirt = c.createLinearGradient(0, h * .88, 0, h)
    dirt.addColorStop(0, 'rgba(73,53,31,0)')
    dirt.addColorStop(1, 'rgba(73,53,31,.48)')
    c.fillStyle = dirt
    c.fillRect(0, 0, w, h)
  }, .53)
  metal.metalness = .28
  const corner = place(hung, new T.Group(), 0, 0, 0, cornerAngle)
  fasciaPanel(place(hung, new T.Group(), -.936, 0, 0), 1.87, .875, .2, front, metal, 'right')
  fasciaPanel(place(corner, new T.Group(), .421, 0, 0), .84, .875, .2, side, metal, 'left')
  fasciaPanel(place(corner, new T.Group(), 1.58, -.0575, 0), 1.46, .76, .12, name, metal, 'none')
  // The white fitting at the left end, the grey tin canopy below and the dark block behind.
  box(hung, [-2.04, -.02, -.12], [.3, .82, .16], '#c4c6c0')
  tinCanopy(hung, -1, 2.16, 34)
  tinCanopy(corner, 1, 1.95, 37)
  // Angle iron carries the boards: a rail under each run and struts raked back to the block.
  box(hung, [-.96, -.456, -.1], [1.82, .035, .05], '#4c463c')
  box(corner, [1.17, -.456, -.085], [2.24, .035, .05], '#4c463c')
  for (const x of [-1.8, -.1]) for (const y of [-.38, .21]) {
    rod(hung, [x, y, -.203], [x, y + .08, -1.397], .014, '#3e3a33', 6)
  }
  for (const [x, depth] of [[.4, .2], [2, .12]]) for (const y of [-.38, .23]) {
    const back = new T.Vector3(x, y, -depth - .009).applyAxisAngle(new T.Vector3(0, 1, 0), cornerAngle)
    rod(hung, [back.x, y, back.z], [back.x, y + .035, -1.397], .014, '#3e3a33', 6)
  }
  // The post in front.
  rod(g, [-.62, 1.4, .2], [-.62, 1.765, .2], .045, '#3a403e', 8)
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
  const face = painted(1024, 820, 41, (c, w, h, r) => {
    c.save(); c.scale(2, 2); kentFace(c); c.restore()
    // Fine scuffs in the acrylic, most visible against the dark print.
    for (let i = 0; i < 480; i++) {
      const x = r() * w, y = r() * h
      c.strokeStyle = i % 3 ? 'rgba(255,250,230,.14)' : 'rgba(75,54,38,.11)'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() ** 3 * 26, y + r() * 7 - 3)
      c.stroke()
    }
  }, .94)
  face.roughnessMap = kentRoughness()
  face.emissive.set('#ffffff')
  // Two broad pools of transmitted light fade under the metal returns.
  face.emissiveMap = canvasMap(512, 410, c => {
    c.drawImage(face.map!.image as HTMLCanvasElement, 0, 0, 512, 410)
    c.globalCompositeOperation = 'multiply'
    const light = c.createLinearGradient(0, 0, 0, 410)
    light.addColorStop(0, '#626262')
    light.addColorStop(.26, '#fafafa')
    light.addColorStop(.5, '#c6c6c6')
    light.addColorStop(.74, '#eeeeee')
    light.addColorStop(1, '#595959')
    c.fillStyle = light
    c.fillRect(0, 0, 512, 410)
  })
  face.emissiveIntensity = .23
  const enamel = painted(512, 64, 43, (c, w, h, r) => {
    c.fillStyle = '#dedad0'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, .16)
  }, .48)
  kentCase(place(g, new T.Group(), 0, 2.5, 0), face, enamel)
  const wall = painted(512, 512, 42, (c, w, h, r) => {
    c.fillStyle = '#5a5046'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, 3)
  }, .9)
  place(g, new T.Mesh(new T.PlaneGeometry(3, 2.4), wall), 0, 2.5, -.08)
  for (const [i, x] of [-.56, -.52, .53, .57].entries()) rod(g, [x, 1.9, .02 * (i % 2)], [x + .02, 3.1, 0], .009 + (i % 2) * .006, '#2a241c')
  rod(g, [-.5, 2.93, .14], [.55, 2.9, .12], .016, '#7a6648')
  rod(g, [-.2, 2.9, .18], [.5, 2.95, .2], .01, '#d8d0bc')
  return { group: g, footprint: { width: 1.2, depth: .25 }, solids: [] }
}

export function nameBoardStudy(): Shop {
  const g = new T.Group(), hung = place(g, new T.Group(), 0, 2.4, 0)
  // The redrawn lettering, then what P18 shows on it: the middle panel faded paler than the left margin, brush
  // hairs that ran dry, fly specks and nicks in the lacquer.
  const art = artMaterial('name-board').map!.image as HTMLImageElement
  const lettering = painted(art.width, art.height, 50, (c, w, h, r) => {
    c.drawImage(art, 0, 0)
    c.globalCompositeOperation = 'screen'
    const faded = c.createLinearGradient(w * .2, 0, w * .25, 0)
    faded.addColorStop(0, 'rgba(92,86,104,0)'); faded.addColorStop(1, 'rgba(92,86,104,.3)')
    c.fillStyle = faded; c.fillRect(w * .2, h * .02, w * .8, h * .86)
    c.lineCap = 'round'
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, long = 4 + r() * r() * 30
      c.strokeStyle = 'rgba(128,110,104,' + (.05 + r() * .2) + ')'
      c.lineWidth = .5 + r() * 1.1
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + long * .72, y - long * .5 + r() * 4); c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 4 ? 'rgba(48,30,24,.34)' : 'rgba(226,214,206,.36)'
      c.beginPath(); c.arc(r() * w, r() * h, .4 + r() ** 5 * 2.4, 0, 7); c.fill()
    }
    weather(c, w, h, r, .5)
  }, .3)
  lettering.color.set('#c6aca8')
  lettering.emissive.set('#ffffff'); lettering.emissiveMap = lettering.map; lettering.emissiveIntensity = .12
  lettering.bumpMap = lettering.map; lettering.bumpScale = -.6
  place(hung, new T.Mesh(new T.PlaneGeometry(1.83, .42), lettering), 0, 0, 0)
  for (const [a, b] of [[[-.86, .17], [-.66, -.14]], [[-.79, .06], [-.82, .0]], [[-.72, -.05], [-.69, -.04]]]) rod(hung, [a[0], a[1], .002], [b[0], b[1], .002], .0017, '#4a3836', 5)
  // A stepped frame: a pale sloped bead inside a dark varnished moulding, screwed at the corners.
  const bead = new T.MeshStandardMaterial({ color: '#cbb8a8', roughness: .3 }), varnish = new T.MeshStandardMaterial({ color: '#3a2018', roughness: .25 })
  const brass = new T.MeshStandardMaterial({ color: '#8d7446', roughness: .35, metalness: .7 })
  for (const [y, tilt] of [[-.19, -.5], [.206, .5]]) {
    const slope = place(hung, new T.Mesh(new T.BoxGeometry(1.86, .034, .012), bead), 0, y, .012)
    slope.rotation.x = tilt
  }
  for (const x of [-.924, .924]) {
    const slope = place(hung, new T.Mesh(new T.BoxGeometry(.022, .43, .012), bead), x, .006, .01)
    slope.rotation.y = -Math.sign(x) * .5
  }
  for (const [x, y, w, h, d] of [[0, -.222, 1.93, .032, .044], [0, .24, 1.93, .036, .044], [-.95, .008, .03, .43, .036], [.95, .008, .03, .43, .036]]) box(hung, [x, y, d / 2 - .004], [w, h, d], varnish)
  for (const x of [-.95, -.3, .34, .95]) for (const y of [-.222, .24]) {
    rod(hung, [x, y, .038], [x, y, .046], .008, brass, 10)
    box(hung, [x, y, .047], [.011, .002, .001], '#2a2014')
  }
  // The dark head of the recess stands over the tops of the characters.
  box(hung, [0, .208, .026], [1.89, .05, .05], '#0e0908')
  // Knotted pine boarding under the board and above it, each plank its own cut of grain.
  const pine = (seed: number) => painted(256, 512, seed, (c, w, h, r) => {
    c.fillStyle = ['#b98a58', '#c2925c', '#ad7e50'][seed % 3]; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 46; i++) {
      let x = r() * w
      c.strokeStyle = 'rgba(110,60,24,' + (.16 + r() * .3) + ')'; c.lineWidth = .8 + r() * r() * 7
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 40; y <= h + 40; y += 40) c.lineTo(x += (r() - .5) * 9, y)
      c.stroke()
    }
    for (let i = 0; i < 3; i++) {
      const x = 30 + r() * (w - 60), y = 40 + r() * (h - 80), size = 7 + r() * 13
      for (const [k, tone] of [[2.1, 'rgba(120,66,26,.35)'], [1.25, 'rgba(86,42,16,.75)'], [.7, '#3a1c0c']] as const) {
        c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, size * k * .7, size * k, r() * .3, 0, 7); c.fill()
      }
    }
    weather(c, w, h, r, .5)
  }, .42)
  const planks = [pine(54), pine(55), pine(56)]
  for (let i = 0; i < 9; i++) {
    const x = -1.04 + i * .26
    for (const [y, h] of [[-.4, .32], [.335, .15]]) place(hung, new T.Mesh(new T.BoxGeometry(.256, h, .016), planks[(i * 2 + (y > 0 ? 1 : 0)) % 3]), x, y, -.014)
  }
  box(hung, [0, 0, -.026], [2.34, .9, .008], '#140c08')
  // A batten closes the boarding under the board.
  box(hung, [0, -.254, .006], [2.34, .03, .026], planks[1])
  return { group: g, footprint: { width: 2.34, depth: .1 }, solids: [] }
}

// Cut the paper, its shadow and the paste at the post without squeezing the printed picture.
function fitBill(bill: ReturnType<typeof toothpasteBill>, edge: number) {
  const slope = Math.tan(bill.rotation.z)
  const stop = (edge - bill.position.x) / Math.cos(bill.rotation.z)
  bill.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const { position, uv } = part.geometry.attributes
    const { width } = part.geometry.parameters
    const dx = part === bill ? 0 : part.position.x
    const dy = part === bill ? 0 : part.position.y
    for (let i = 0; i < position.count; i++) {
      const right = stop + (position.getY(i) + dy) * slope - dx
      const u = uv.getX(i) * Math.min(1, .5 + right / width)
      uv.setX(i, u)
      position.setX(i, (u - .5) * width)
      if (part === bill) position.setZ(i, bill.userData.lift(u, uv.getY(i)))
    }
    part.geometry.computeVertexNormals()
  })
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
  // The dark post stands proud and hides the right of the bill, as in the photograph.
  const postEdge = .144
  box(hung, [postEdge + .014, 0, .0255], [.028, 1.2, .05], '#1c2420')
  box(hung, [.203, 0, .0065], [.06, 1.2, .012], '#4a5a50')
  const bill = place(hung, toothpasteBill(.3, .565), .02, -.045, .0025)
  bill.rotation.z = -.012
  fitBill(bill, postEdge - .001)
  place(hung, new T.Mesh(new T.PlaneGeometry(.044, .22), new T.MeshBasicMaterial({ color: '#5e1c20' })), -.161, -.08, .009)
  return { group: g, footprint: { width: .65, depth: .1 }, solids: [] }
}

// A young man walking past, looking down, a folded paper under his arm.
const shutterPasser = alive('shutter-passer', (shop: T.Group) => {
  const g = place(shop, new T.Group(), 0, 0, 0)
  const walker = person('porter', { top: '#b9bfae', bottom: '#2c4468' }), { model, bones } = walker
  model.position.set(-.39, -.04, .55)
  model.rotation.y = Math.PI - .5
  model.scale.setScalar(1.04)
  bones.hipL.rotation.x = .28; bones.hipR.rotation.x = -.2; bones.kneeR.rotation.x = .16
  bones.torso.rotation.x = -.3; bones.head.rotation.x = -.45
  // The left upper arm stands off enough to clamp the paper; the right swings back with the stride.
  bones.armR.rotation.x = -.28; bones.armR.rotation.z = .06; bones.elbowR.rotation.x = .35
  bones.armL.rotation.x = .16; bones.armL.rotation.z = -.15; bones.elbowL.rotation.x = 1.1
  g.add(model)
  model.updateMatrixWorld(true)
  walker.update(0, .5)
  for (const side of ['L', 'R'] as const) idle(walker, side, 11)
  // Folded flat and pressed between the upper arm and the ribs, its ends showing before and behind.
  model.updateMatrixWorld(true)
  const under = g.worldToLocal(bones.armL.getWorldPosition(new T.Vector3()).lerp(bones.elbowL.getWorldPosition(new T.Vector3()), .62))
  const ribs = g.worldToLocal(bones.torso.getWorldPosition(new T.Vector3())).sub(under).setY(0).normalize()
  const ahead = new T.Vector3(0, 0, -1).applyQuaternion(model.quaternion).setY(-.3).projectOnPlane(ribs).normalize()
  const paper = place(g, new T.Group(), 0, 0, 0)
  paper.position.copy(under).addScaledVector(ribs, .05)
  paper.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(ahead, new T.Vector3().crossVectors(ribs, ahead), ribs))
  place(paper, new T.Mesh(new T.BoxGeometry(.24, .1, .022), new T.MeshStandardMaterial({ color: '#f0ecdc', emissive: '#4a4840', roughness: .8 })), 0, 0, 0)
  for (const y of [-.03, .02]) box(paper, [0, y, -.013], [.2, .012, .001], '#8a5a4a')
}, { load: () => loadPeople().then(loadCrowd) })

export function shutterStudy(): Shop {
  const g = new T.Group(), front = place(g, new T.Group(), 0, 0, 0)
  rollerShutter(front, { width: .96, height: 1.92, gate: .66 })
  // The painted boards hang a little lower than the shared front sets them.
  for (const part of [...front.children]) if (part.position.y > 2.16) { part.position.y -= .15; part.scale.setScalar(1.04) }
  shutterPasser(g)
  const wall = painted(512, 512, 71, (c, w, h, r) => {
    c.fillStyle = '#4c4842'
    c.fillRect(0, 0, w, h)
    weather(c, w, h, r, 3)
  }, .9)
  place(g, new T.Mesh(new T.PlaneGeometry(5, 3.6), wall), 0, 1.7, -.14)
  return { group: g, footprint: { width: 2.2, depth: .3 }, solids: [] }
}
