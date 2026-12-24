import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { canvasMap } from '../../../../materials/canvas-map'

// Small dressing for single lines in the provisions shop.

// White rice, priced on a card stuck in the sack.
export function riceSpill(g: T.Group) {
  const r = random(3313), grain = new T.MeshLambertMaterial({ color: '#eee7d2', emissive: '#2a281f' })
  for (let i = 0; i < 420; i++) {
    const piece = new T.Mesh(new T.BoxGeometry(.0065, .0022, .0028), grain)
    const d = r() ** 1.8 * .16, a = r() * 6.3
    piece.position.set(5.25 + Math.cos(a) * d * 1.3, .002 + r() * .006 * (1 - d * 5), .52 + Math.sin(a) * d * .7)
    piece.rotation.set(r() * .5, r() * 3, r() * .5)
    g.add(piece)
  }
}

// Each sack is stitched across the mouth and stencilled with its mill.
export function sackStencils(g: T.Group) {
  const map = canvasMap(256, 192, c => {
    c.fillStyle = '#9c2416d8'
    c.strokeStyle = '#9c2416d8'
    c.lineWidth = 7
    c.beginPath(); c.arc(128, 96, 84, 0, 7); c.stroke()
    c.textAlign = 'center'
    c.font = 'bold 56px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u91d1\u79be', 128, 90)
    c.font = 'bold 34px sans-serif'
    c.fillText('25 KG', 128, 140)
    const r = random(12)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 420; i++) c.fillRect(r() * 256, r() * 192, 1 + r() * 5, 1 + r() * 3)
  })
  const ink = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  for (const i of [2, 3]) {
    const x = 4.715 + i * .347, h = .36 + .04 * (i % 3)
    const mark = new T.Mesh(new T.PlaneGeometry(.18, .135), ink)
    mark.position.set(x, h * .46, .334 + .15)
    g.add(mark)
    for (let k = -5; k <= 5; k++) rod(g, [x + k * .014 - .005, h - .012, .334 + .02], [x + k * .014 + .005, h - .012, .334 + .055], .0022, '#a5311f', 5)
  }
}

// Bars of laundry soap stacked unwrapped, cut with the maker's stamp.
export function soapBars(g: T.Group, y: number) {
  const stamp = new T.MeshLambertMaterial({ map: canvasMap(256, 96, c => {
    c.fillStyle = '#d8a63a'; c.fillRect(0, 0, 256, 96)
    c.strokeStyle = '#8a641c'; c.lineWidth = 4; c.strokeRect(14, 14, 228, 68)
    c.fillStyle = '#8a641c'; c.textAlign = 'center'; c.font = 'bold 46px "KaiTi","Noto Serif CJK TC",serif'; c.fillText('\u6d17\u8863\u67a7', 128, 66)
  }) })
  for (const [i, [z, up]] of ([[-.372, 0], [-.372, 1], [-.372, 2]] as const).entries()) {
    const bar = box(g, [-.155, y + .018 + up * .037, z], [.05, .034, .062], stamp)
    bar.rotation.y = (i - 1) * .14
  }
}

// Strip packets and a squat jar of pills, sold by the few.
export function pillJar(g: T.Group, y: number) {
  const r = random(771)
  const glass = new T.MeshPhongMaterial({ color: '#d4e2da', transparent: true, opacity: .3, depthWrite: false, shininess: 100 })
  for (let i = 0; i < 80; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .026
    const pill = new T.Mesh(new T.SphereGeometry(.0058, 7, 5), new T.MeshLambertMaterial({ color: ['#c9701a', '#a52623', '#e8e0c8'][i % 3] }))
    pill.position.set(-.135 + Math.cos(a) * d, y + .008 + r() * .042, .425 + Math.sin(a) * d)
    g.add(pill)
  }
  rod(g, [-.135, y, .425], [-.135, y + .075, .425], .034, glass, 18)
  rod(g, [-.135, y + .075, .425], [-.135, y + .09, .425], .028, '#a42a22', 18)
  const slip = shelfTag('\u982d\u75db\u7c89', '\u6bcf\u5305 2\u6beb', .11)
  slip.position.set(-.184, y - .025, .3)
  slip.rotation.y = -Math.PI / 2
  g.add(slip)
}

// The tin of story cards: its lid propped open and picture cards fanned beside it.
export function storyCards(tin: T.Group) {
  const lid = box(tin, [0, .095, -.052], [.127, .082, .008], '#4a4030')
  lid.rotation.x = -.22
  const art = ['#b3271e', '#2d5fa8', '#2f7d4a', '#c9901a']
  for (let i = 0; i < 8; i++) {
    const card = new T.Mesh(new T.PlaneGeometry(.035, .052), new T.MeshLambertMaterial({ emissive: '#1c1a14', map: canvasMap(64, 96, c => {
      c.fillStyle = '#e4d9b4'; c.fillRect(0, 0, 64, 96)
      c.fillStyle = art[i % 4]; c.fillRect(5, 5, 54, 66)
      c.fillStyle = '#e8c9a0'; c.beginPath(); c.arc(32, 28, 12, 0, 7); c.fill(); c.fillRect(22, 40, 20, 26)
      c.fillStyle = '#1d140c'; c.textAlign = 'center'; c.font = 'bold 18px serif'; c.fillText(['\u95dc\u7fbd', '\u5f35\u98db', '\u8d99\u96f2', '\u9ec3\u5fe0'][i % 4], 32, 90)
    }) }))
    card.position.set(-.045 + i * .013, .07 + Math.sin(i / 7 * Math.PI) * .012, -.008 + i * .002)
    card.rotation.z = .3 - i * .085
    tin.add(card)
  }
}

// Newspaper is folded over the shelf edges and cut into points.
export function shelfPaper(cabinet: T.Object3D, y: number) {
  const map = canvasMap(512, 64, c => {
    c.fillStyle = '#c9bf9e'; c.fillRect(0, 0, 512, 40)
    for (let x = 0; x < 512; x += 32) { c.beginPath(); c.moveTo(x, 40); c.lineTo(x + 16, 62); c.lineTo(x + 32, 40); c.fill() }
    const r = random(44)
    c.fillStyle = '#4a4436'
    for (let row = 5; row < 38; row += 6) for (let x = 3; x < 508; x += 5) if (r() < .72) c.fillRect(x, row, 3.5, 2.4)
  })
  const skirt = new T.Mesh(new T.PlaneGeometry(.8, .05), new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide }))
  skirt.position.set(-.1815, y - .024, 0)
  skirt.rotation.y = -Math.PI / 2
  cabinet.add(skirt)
}

// Screws, rust and a hanging wire on the cold drinks sign.
export function iceSignFixings(g: T.Group) {
  const x = 3.02, y = .5, z = 1.283
  for (const dx of [-.168, .168]) for (const dy of [-.088, .088]) {
    rod(g, [x + dx, y + dy, z], [x + dx, y + dy, z - .006], .0075, '#8a8478', 10)
    box(g, [x + dx, y + dy - .022, z - .001], [.006, .03, .001], '#7a4020')
  }
  for (const [dy, h] of [[.108, .012], [-.108, .012]]) box(g, [x, y + dy, z - .002], [.372, h, .008], '#b9b4a2')
  for (const dx of [-.186, .186]) box(g, [x + dx, y, z - .002], [.012, .228, .008], '#b9b4a2')
  wire(g, [[x - .12, y + .11, z - .006], [x, y + .2, z - .012], [x + .12, y + .11, z - .006]], .0022, '#55524a')
}

// A public telephone card and two stickers on the window glass, seen from the lane.
export function windowStickers(front: T.Group) {
  const sticker = (z: number, y: number, w: number, h: number, paper: string, ink: string, big: string, small: string) => {
    const map = canvasMap(256, Math.round(256 * h / w), c => {
      const H = c.canvas.height
      c.fillStyle = paper; c.fillRect(0, 0, 256, H)
      c.strokeStyle = ink; c.lineWidth = 8; c.strokeRect(8, 8, 240, H - 16)
      c.fillStyle = ink; c.textAlign = 'center'
      c.font = '900 ' + Math.min(70, 220 / big.length) + 'px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(big, 128, H * .52)
      c.font = 'bold 30px sans-serif'
      c.fillText(small, 128, H * .82, 224)
    })
    const sheet = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .14 }))
    sheet.position.set(1.499, y, z)
    sheet.rotation.set(0, -Math.PI / 2, (z % .2 - .1) * .2)
    front.add(sheet)
  }
  sticker(2.18, 1.56, .22, .16, '#e8dcb4', '#9c2416', '\u516c\u7528\u96fb\u8a71', 'TELEPHONE 50c')
  sticker(1.36, 1.02, .18, .13, '#b3271e', '#f4e3ae', '\u51cd\u98f2', 'ICE DRINKS')
  sticker(1.38, 2.02, .2, .12, '#2c6a4b', '#eddcaa', '\u90f5\u7968', 'STAMPS SOLD')
}
