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
