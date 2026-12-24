import * as T from 'three'
import { box, random, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { sheetShadow } from '../../signs/pasted-paper'

// A shop's gift calendar for 1989: a printed card with a thick tear-off pad showing 1 January, hung by red string
// from a nail. Built facing +Z, the card's middle at the origin, its back on z = 0. The firm is invented.

const serif = '"Noto Serif CJK TC", "Microsoft JhengHei", serif'
export const calendarSize = { width: .32, height: .45 }

/** Fly specks, kitchen smoke and the browning hands leave at the lower corner. */
function age(c: CanvasRenderingContext2D, w: number, h: number, seed: number, strength = 1) {
  const r = random(seed)
  const smoke = c.createLinearGradient(0, 0, 0, h)
  smoke.addColorStop(0, `rgba(92,60,20,${.2 * strength})`)
  smoke.addColorStop(.35, 'rgba(92,60,20,0)')
  smoke.addColorStop(.85, 'rgba(92,60,20,0)')
  smoke.addColorStop(1, `rgba(92,60,20,${.24 * strength})`)
  c.fillStyle = smoke
  c.fillRect(0, 0, w, h)
  const thumb = c.createRadialGradient(w * .93, h * .97, 3, w * .93, h * .97, w * .35)
  thumb.addColorStop(0, `rgba(84,56,26,${.4 * strength})`)
  thumb.addColorStop(1, 'rgba(84,56,26,0)')
  c.fillStyle = thumb
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w * h / 420; i++) {
    c.fillStyle = i % 6 ? 'rgba(110,76,34,.2)' : 'rgba(60,36,12,.42)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 1.6)
  }
}

function peony(c: CanvasRenderingContext2D, x: number, y: number, size: number, petal: string, heart: string) {
  for (let ring = 0; ring < 4; ring++) {
    const n = 9 - ring, far = size * (1 - ring * .23)
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + ring * .5
      c.fillStyle = ring % 2 ? heart : petal
      c.strokeStyle = '#7d1c2066'
      c.beginPath()
      c.ellipse(x + Math.cos(a) * far * .52, y + Math.sin(a) * far * .46, far * .5, far * .38, a, 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
  }
  c.fillStyle = '#e8b83c'
  for (let i = 0; i < 14; i++) c.fillRect(x + Math.cos(i * 2.4) * i * .5, y + Math.sin(i * 2.4) * i * .45, 3, 3)
}

// The card: a flower picture and New Year greeting above, the shop's name and trade, then bare card under the pad.
const card = (c: CanvasRenderingContext2D) => {
  c.fillStyle = '#a3261b'
  c.fillRect(0, 0, 512, 720)
  c.strokeStyle = '#d9ab4e'
  c.lineWidth = 6
  c.strokeRect(14, 14, 484, 692)
  c.lineWidth = 2
  c.strokeRect(24, 24, 464, 672)
  // The picture: peonies against a pale sky.
  const sky = c.createLinearGradient(0, 36, 0, 184)
  sky.addColorStop(0, '#9fc3c2')
  sky.addColorStop(1, '#eadfba')
  c.fillStyle = sky
  c.fillRect(36, 36, 440, 148)
  c.save()
  c.beginPath()
  c.rect(36, 36, 440, 148)
  c.clip()
  const r = random(41)
  for (let i = 0; i < 46; i++) {
    c.fillStyle = i % 3 ? '#3f6b39' : '#5d8747'
    c.beginPath()
    c.ellipse(40 + r() * 430, 118 + r() * 76, 26 + r() * 16, 10 + r() * 7, r() * 3.14, 0, Math.PI * 2)
    c.fill()
  }
  peony(c, 150, 112, 70, '#cf3a4f', '#e8707c')
  peony(c, 318, 134, 58, '#e27a86', '#f4bcbc')
  peony(c, 424, 80, 36, '#c52f45', '#e8707c')
  c.restore()
  c.textAlign = 'center'
  c.fillStyle = '#f4d488'
  c.font = `bold 46px ${serif}`
  c.fillText('恭賀新禧', 256, 234)
  c.font = `bold 38px ${serif}`
  c.fillText('合興米行敬贈', 256, 282)
  c.font = `17px ${serif}`
  c.fillText('各省靚米　油鹽雜貨　送貨快捷', 256, 707)
  age(c, 512, 720, 77)
}

// The top leaf of the pad, a day to a page: Sunday 1 January 1989, the 24th of the eleventh moon of 戊辰.
const leaf = (c: CanvasRenderingContext2D) => {
  c.fillStyle = '#efe6cb'
  c.fillRect(0, 0, 512, 560)
  c.textAlign = 'center'
  c.fillStyle = '#a82a1c'
  c.font = `bold 38px ${serif}`
  c.fillText('1989', 76, 98)
  c.fillText('一月', 440, 98)
  c.font = 'bold 24px serif'
  c.fillText('JANUARY', 256, 94)
  c.fillRect(24, 112, 464, 4)
  c.font = 'bold 280px "Times New Roman", serif'
  c.fillText('1', 256, 362)
  c.font = `bold 34px ${serif}`
  for (const [i, ch] of [...'星期日'].entries()) c.fillText(ch, 446, 180 + i * 44)
  c.font = 'bold 20px serif'
  c.fillText('SUNDAY', 446, 308)
  c.fillStyle = '#2c3a2a'
  c.font = `bold 30px ${serif}`
  for (const [i, ch] of [...'戊辰年'].entries()) c.fillText(ch, 66, 180 + i * 42)
  c.fillRect(24, 382, 464, 3)
  c.fillText('農曆十一月廿四', 256, 424)
  c.strokeStyle = '#a82a1c'
  c.lineWidth = 3
  c.strokeRect(12, 12, 488, 536)
  // The month at a glance, Sundays in red.
  c.font = 'bold 21px serif'
  for (let i = 0; i < 31; i++) {
    c.fillStyle = i % 7 ? '#2b261d' : '#a82a1c'
    c.fillText(String(i + 1), 88 + i % 7 * 56, 454 + Math.floor(i / 7) * 21)
  }
  // The rent day is ringed in ball pen.
  c.strokeStyle = '#27407ce0'
  c.fillStyle = '#27407c'
  c.lineWidth = 3
  c.beginPath()
  c.ellipse(200, 531, 21, 12, -.1, 0, Math.PI * 2)
  c.stroke()
  c.font = `bold 24px ${serif}`
  c.fillText('← 交租', 270, 540)
  age(c, 512, 560, 13, .8)
}

let made: ReturnType<typeof materials> | undefined
function materials() {
  const paper = (map: T.Texture) => new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  const edges = canvasMap(64, 64, c => {
    c.fillStyle = '#d8ccaa'
    c.fillRect(0, 0, 64, 64)
    const r = random(5)
    for (let y = 0; y < 64; y += 4) {
      c.fillStyle = r() < .5 ? '#8c7b58' : '#a8966e'
      c.fillRect(0, y, 64, 1 + r())
    }
  })
  return {
    card: paper(canvasMap(512, 720, card)),
    leaf: paper(canvasMap(512, 560, leaf)),
    edges: new T.MeshLambertMaterial({ map: edges }),
    board: new T.MeshLambertMaterial({ color: '#7d5f3a' }),
    under: new T.MeshLambertMaterial({ color: '#d9cfae', side: T.DoubleSide }),
    stub: new T.MeshLambertMaterial({ color: '#e8dfc2', side: T.DoubleSide }),
    tin: new T.MeshStandardMaterial({ color: '#8d8a80', metalness: .6, roughness: .45 }),
    rust: new T.MeshLambertMaterial({ color: '#4a2c1c' }),
    string: new T.MeshLambertMaterial({ color: '#b3301f' }),
    shade: new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .2, depthWrite: false }),
  }
}

// A leaf hanging from its top edge, the foot curling away by `curl` and one corner more than the other.
function hanging(width: number, height: number, curl: number, lean: number) {
  const geometry = new T.PlaneGeometry(width, height, 10, 12), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = .5 - at.getY(i) / height
    at.setZ(i, curl * v ** 4 * (1 + lean * u * 2) + .0004 * Math.sin(u * 19 + v * 13))
  }
  geometry.computeVertexNormals()
  return geometry
}

export function wallCalendar(seed = 1) {
  const m = made ??= materials(), g = new T.Group(), r = random(seed + 101)
  const { width, height } = calendarSize, top = height / 2
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // The card stands a few millimetres proud of the wall; its cut edge is brown pulp.
  add(new T.BoxGeometry(width, height, .003), m.board, 0, 0, .0025)
  const face = add(new T.PlaneGeometry(width, height), m.card, 0, 0, .0043)
  sheetShadow(face, width, height, -.0035)
  // The pad: a block of leaves not yet torn off, its page edges showing at the sides and foot.
  const padW = .238, padH = .236, padY = -.087, deep = .016
  const sides = [m.edges, m.edges, m.under, m.edges, m.under, m.under]
  const block = new T.Mesh(new T.BoxGeometry(padW, padH, deep), sides)
  block.position.set(0, padY, .0044 + deep / 2)
  g.add(block)
  const front = .0044 + deep
  // Two loose leaves under the top one peep out, then the printed leaf curls at its foot.
  add(hanging(padW, padH + .004, .012, -.5), m.under, .0025, padY - .002, front + .0003)
  add(hanging(padW, padH + .002, .02, .35), m.under, -.0012, padY - .001, front + .0012)
  add(hanging(padW - .002, padH, .03, .6), m.leaf, 0, padY, front + .0022)
  // Ragged stubs of leaves torn away, held under a tin strip with two staples.
  const stripY = padY + padH / 2 - .004
  for (let i = 0; i < 22; i++) {
    const w = padW / 22
    add(new T.PlaneGeometry(w * 1.05, .006 + r() * .012), m.stub, -padW / 2 + w * (i + .5), stripY - .011, front + .0032 + (i % 3) * .0002)
      .rotation.z = (r() - .5) * .25
  }
  add(new T.BoxGeometry(padW + .012, .017, .004), m.tin, 0, stripY, front + .004)
  for (const x of [-.07, .07]) add(new T.BoxGeometry(.018, .0022, .0015), m.rust, x, stripY, front + .0065)
  // A tin binding along the card's head, the loop of red string and the nail it hangs on.
  add(new T.BoxGeometry(width + .006, .016, .008), m.tin, 0, top - .005, .0045)
  const nail = top + .082
  for (const end of [-.11, .11]) {
    wire(g, [[end, top, .009], [end * .5, (top + nail) / 2 - .003, .009], [0, nail, .012]], .0016, m.string)
    add(new T.TorusGeometry(.004, .0013, 6, 10), m.tin, end, top, .009)
  }
  add(new T.CylinderGeometry(.0022, .0022, .018, 8).rotateX(Math.PI / 2), m.rust, 0, nail - .0005, .008)
  add(new T.SphereGeometry(.0052, 10, 6).scale(1, 1, .5), m.rust, 0, nail - .0005, .017)
  add(new T.CircleGeometry(.009, 10), m.shade, .001, nail - .006, .0006)
  // A stub of pencil on a length of thread, for marking the days.
  const px = width / 2 - .022
  wire(g, [[px - .012, top - .004, .011], [px + .012, .05, .016], [px + .004, -.072, .014]], .0006, m.string)
  add(new T.CylinderGeometry(.0042, .0042, .082, 6), new T.MeshLambertMaterial({ color: '#2f6b3c' }), px + .004, -.113, .0125)
  add(new T.ConeGeometry(.0042, .013, 6).rotateX(Math.PI), new T.MeshLambertMaterial({ color: '#c9a472' }), px + .004, -.1605, .0125)
  add(new T.ConeGeometry(.0014, .0045, 6).rotateX(Math.PI), m.rust, px + .004, -.1668, .0125)
  return g
}
