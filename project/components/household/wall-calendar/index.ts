import * as T from 'three'
import { box, random, wire } from '../../../../engine/objects'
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

type Ink = CanvasRenderingContext2D

// One petal from the flower's middle: dark at its root, pale at a frilled lip that catches the light, veined.
function petal(c: Ink, angle: number, long: number, wide: number, tones: readonly string[], r: () => number) {
  c.save()
  c.rotate(angle)
  const fill = c.createLinearGradient(0, 0, long, 0)
  fill.addColorStop(0, tones[0])
  fill.addColorStop(.55, tones[1])
  fill.addColorStop(1, tones[2])
  c.fillStyle = fill
  const lip: [number, number][] = []
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8 - .5) * 2.5, far = long * (.78 + .22 * r() - (i % 2) * .1)
    lip.push([Math.cos(a) * far, Math.sin(a) * far * wide])
  }
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(long * .25, -long * wide * .75, ...lip[0])
  for (let i = 1; i < lip.length; i++) {
    const [px, py] = lip[i - 1], [x, y] = lip[i]
    c.quadraticCurveTo((px + x) * .55, (py + y) * .55, x, y)
  }
  c.quadraticCurveTo(long * .25, long * wide * .75, 0, 0)
  c.fill()
  c.lineWidth = 1
  c.strokeStyle = '#ffe6dc80'
  c.beginPath()
  lip.forEach(([x, y]) => c.lineTo(x, y))
  c.stroke()
  c.strokeStyle = '#6e0e2240'
  for (let i = -2; i <= 2; i++) {
    c.beginPath()
    c.moveTo(long * .1, 0)
    c.quadraticCurveTo(long * .45, i * long * wide * .12, long * (.68 + r() * .12), i * long * wide * .27)
    c.stroke()
  }
  c.restore()
}

/** A tree peony seen a little from above: broad guard petals, a cup of smaller ones and a crown of stamens. */
function peony(c: Ink, x: number, y: number, size: number, tones: readonly string[], seed: number) {
  const r = random(seed)
  c.save()
  c.translate(x, y)
  const shade = c.createRadialGradient(4, 8, size * .3, 4, 8, size * 1.15)
  shade.addColorStop(0, 'rgba(24,36,14,.28)')
  shade.addColorStop(1, 'rgba(24,36,14,0)')
  c.fillStyle = shade
  c.fillRect(-size * 1.3, -size * 1.3, size * 2.6, size * 2.6)
  c.scale(1, .86)
  // Each ring inward is smaller, more crowded and a little off the one before, as the flower opens unevenly.
  for (const [n, far, wide, turn] of [[6, 1.08, .82, 0], [7, .8, .7, .45], [9, .57, .5, .15], [8, .4, .46, .6]] as const) {
    c.save()
    c.translate((r() - .5) * size * .1, -(1.08 - far) * size * .14)
    for (let i = 0; i < n; i++) petal(c, (i + r() * .7) / n * Math.PI * 2 + turn, size * far * (.84 + r() * .26), wide, tones, r)
    c.restore()
  }
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, far = size * .17 * Math.sqrt(i / 26)
    const sx = Math.cos(a) * far, sy = Math.sin(a) * far - size * .02
    c.strokeStyle = '#b97418'
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(0, size * .04)
    c.lineTo(sx, sy)
    c.stroke()
    c.fillStyle = i % 3 ? '#f2c23e' : '#fff0a8'
    c.fillRect(sx - 1.3, sy - 1.3, 2.6, 2.6)
  }
  c.restore()
}

// A pointed leaf lit along one half, with its midrib and side veins.
function frond(c: Ink, x: number, y: number, long: number, angle: number, dark: boolean) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  for (const side of [-1, 1]) {
    c.fillStyle = side < 0 ? (dark ? '#47703a' : '#6f9a4c') : (dark ? '#2b4a2a' : '#456f36')
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(long * .35, side * long * .34, long * .68, side * long * .14)
    c.lineTo(long, 0)
    c.closePath()
    c.fill()
  }
  c.strokeStyle = '#b9cc8a90'
  c.lineWidth = 1
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(long * .94, 0)
  for (let i = 1; i < 5; i++) for (const side of [-1, 1]) {
    c.moveTo(long * i * .17, 0)
    c.lineTo(long * (i * .17 + .13), side * long * .11)
  }
  c.stroke()
  c.restore()
}

// Years on a nail: ink rubbed off the cut edges and corners down to the pulp, a cracked corner and foxing.
function handled(c: Ink, w: number, h: number, seed: number) {
  const r = random(seed)
  c.fillStyle = '#dcc7a0'
  for (let i = 0; i < 260; i++) {
    const along = r(), deep = r() * r() * 4, side = i % 4
    const x = side < 2 ? along * w : side === 2 ? deep : w - deep
    const y = side > 1 ? along * h : side === 0 ? deep : h - deep
    c.globalAlpha = .15 + r() * .5
    c.fillRect(x - 1, y - 1, side < 2 ? 2 + r() * 9 : 2, side < 2 ? 2 : 2 + r() * 9)
  }
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) for (let i = 0; i < 40; i++) {
    c.globalAlpha = .2 + r() * .5
    c.fillRect(x + (x ? -1 : 1) * r() * r() * 24, y + (y ? -1 : 1) * r() * r() * 24, 1 + r() * 3, 1 + r() * 3)
  }
  c.globalAlpha = 1
  // The crease where the foot corner was once bent, pale on the ridge and dirty beside it.
  for (const [offset, tone] of [[0, '#f3dcc04d'], [2, '#3a140a40']] as const) {
    c.strokeStyle = tone
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(0, h - 34 + offset)
    c.quadraticCurveTo(12, h - 14 + offset, 30, h + offset)
    c.stroke()
  }
  for (let i = 0; i < 34; i++) {
    const x = r() * w, y = r() * h, size = 2 + r() * 6
    const spot = c.createRadialGradient(x, y, 0, x, y, size)
    spot.addColorStop(0, 'rgba(104,62,20,.35)')
    spot.addColorStop(1, 'rgba(104,62,20,0)')
    c.fillStyle = spot
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
}

// The card: a flower picture and New Year greeting above, the shop's name and trade, then bare card under the pad.
const card = (c: CanvasRenderingContext2D) => {
  // Festive vermilion, a little faded where the window light reaches it.
  const ground = c.createLinearGradient(0, 0, 512, 720)
  ground.addColorStop(0, '#cc4128')
  ground.addColorStop(.45, '#bd2a1c')
  ground.addColorStop(1, '#a82219')
  c.fillStyle = ground
  c.fillRect(0, 0, 512, 720)
  c.strokeStyle = '#e8bd5c'
  c.lineWidth = 6
  c.strokeRect(14, 14, 484, 692)
  c.lineWidth = 2
  c.strokeRect(24, 24, 464, 672)
  // Square-hooked corner frets, gold printed.
  for (const [x, y, sx, sy] of [[30, 190, 1, 1], [482, 190, -1, 1], [30, 690, 1, -1], [482, 690, -1, -1]]) {
    c.beginPath()
    for (const [u, v] of [[0, 42], [0, 0], [42, 0], [42, 12], [12, 12], [12, 30], [28, 30], [28, 22]]) c.lineTo(x + u * sx, y + v * sy)
    c.stroke()
  }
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
  for (let i = 0; i < 44; i++) frond(c, 40 + r() * 430, 122 + r() * 72, 34 + r() * 30, r() * Math.PI * 2, i % 3 > 0)
  const crimson = ['#6c0a24', '#cc2c50', '#f07a8c'], pink = ['#a62c52', '#e98098', '#ffd9d6']
  peony(c, 424, 82, 45, crimson, 31)
  peony(c, 152, 108, 76, crimson, 17)
  peony(c, 312, 132, 64, pink, 23)
  // Two buds still shut, and leaves laid over the blooms' feet.
  for (const [x, y] of [[68, 74], [372, 58]]) {
    c.strokeStyle = '#4c6e30'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 4, y + 40, x + 30, y + 66)
    c.stroke()
    for (const turn of [-.35, .35, 0]) {
      c.save()
      c.translate(x, y + 7)
      petal(c, -Math.PI / 2 + turn, 24, .46, crimson, r)
      c.restore()
    }
    frond(c, x, y + 8, 17, -2.2, false)
    frond(c, x, y + 8, 17, -.9, true)
  }
  for (const [x, y, angle] of [[214, 160, .5], [92, 158, 2.7], [390, 164, .15], [262, 176, 2.4]]) frond(c, x, y, 52, angle, false)
  c.restore()
  c.textAlign = 'center'
  // Gilt lettering with a dark drop, so it reads across a dim room.
  for (const [text, size, y] of [['恭賀新禧', 48, 236], ['合興米行敬贈', 40, 285]] as const) {
    c.font = `bold ${size}px ${serif}`
    c.fillStyle = '#4a0c06'
    c.fillText(text, 258, y + 3)
    const gilt = c.createLinearGradient(0, y - size, 0, y)
    gilt.addColorStop(0, '#fff0b8')
    gilt.addColorStop(.55, '#f6cf6e')
    gilt.addColorStop(1, '#d9a23e')
    c.fillStyle = gilt
    c.fillText(text, 256, y)
  }
  c.fillStyle = '#f4d488'
  c.font = `17px ${serif}`
  c.fillText('各省靚米　油鹽雜貨　送貨快捷', 256, 707)
  age(c, 512, 720, 77, .7)
  handled(c, 512, 720, 29)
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
  // A trace of the print's own colour stands in for light bounced about a small room.
  const paper = (map: T.Texture, roughness: number) => new T.MeshStandardMaterial({
    map, roughness, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
  // The cut edges of the pad's leaves. The lines follow the leaves: up the sides, across the head and foot.
  const edges = (upright: boolean) => new T.MeshLambertMaterial({ map: canvasMap(64, 64, c => {
    c.fillStyle = '#ddd1ae'
    c.fillRect(0, 0, 64, 64)
    const r = random(5)
    for (let at = 3; at < 64; at += 9) {
      c.fillStyle = r() < .5 ? '#8c7b58' : '#a8966e'
      c.fillRect(upright ? at : 0, upright ? 0 : at, upright ? 2 + r() * 2 : 64, upright ? 64 : 2 + r() * 2)
    }
  }) })
  return {
    // The card is varnished offset print; the pad is plain newsprint.
    card: paper(canvasMap(512, 720, card), .5),
    leaf: paper(canvasMap(512, 560, leaf), .9),
    sides: edges(true),
    ends: edges(false),
    board: new T.MeshLambertMaterial({ color: '#7d5f3a' }),
    under: new T.MeshLambertMaterial({ color: '#d9cfae', side: T.DoubleSide }),
    stub: new T.MeshLambertMaterial({ color: '#e8dfc2', side: T.DoubleSide }),
    tin: new T.MeshStandardMaterial({ color: '#8d8a80', metalness: .6, roughness: .45 }),
    rust: new T.MeshLambertMaterial({ color: '#4a2c1c' }),
    string: new T.MeshLambertMaterial({ color: '#b3301f' }),
    pencil: new T.MeshStandardMaterial({ color: '#2f6b3c', roughness: .35 }),
    wood: new T.MeshLambertMaterial({ color: '#c9a472' }),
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

// How far the damp card has warped off the wall at a point on it: its foot corners, one more than the other.
function bow(x: number, y: number) {
  const u = x / calendarSize.width * 2, v = .5 - y / calendarSize.height
  return v ** 3 * u * u * (u > 0 ? .007 : .0035)
}

// Bends a flat piece centred at (x, y) on the card so that it follows the warp.
function warped<G extends T.BufferGeometry>(geometry: G, x = 0, y = 0) {
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + bow(at.getX(i) + x, at.getY(i) + y))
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
  add(warped(new T.BoxGeometry(width, height, .003, 12, 16)), m.board, 0, 0, .0025)
  const face = add(warped(new T.PlaneGeometry(width, height, 12, 16)), m.card, 0, 0, .0043)
  sheetShadow(face, width, height, -.0035)
  // The pad: a block of leaves not yet torn off, its page edges showing at the sides and foot.
  const padW = .238, padH = .236, padY = -.087, deep = .016
  // It is bound in gatherings that never sit quite true, so the edges step and catch the light.
  const sides = [m.sides, m.sides, m.ends, m.ends, m.under, m.under], layers = 5
  for (let i = 0; i < layers; i++) {
    const last = i === layers - 1
    const slab = new T.Mesh(new T.BoxGeometry(padW - (last ? 0 : r() * .0016), padH - r() * .0016, deep / layers), sides)
    slab.position.set(last ? 0 : (r() - .5) * .0014, padY + (r() - .5) * .0012, .0044 + deep / layers * (i + .5))
    g.add(slab)
  }
  // Its own shade on the card, down and to the side like the card's on the wall.
  add(warped(new T.PlaneGeometry(padW, padH, 8, 10), .005, padY - .008), m.shade, .005, padY - .008, .0046)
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
  // The strips are crimped: a rolled bead along each edge takes a line of light.
  const bead = (long: number, y: number, z: number) =>
    add(new T.CylinderGeometry(.0018, .0018, long, 8).rotateZ(Math.PI / 2), m.tin, 0, y, z)
  for (const dy of [-.0072, .0072]) bead(padW + .012, stripY + dy, front + .0058)
  for (const x of [-.07, .07]) add(new T.BoxGeometry(.018, .0022, .0015), m.rust, x, stripY, front + .0065)
  // A tin binding along the card's head, the loop of red string and the nail it hangs on.
  add(new T.BoxGeometry(width + .006, .016, .008), m.tin, 0, top - .005, .0045)
  for (const dy of [-.007, .007]) bead(width + .006, top - .005 + dy, .0082)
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
  add(new T.CylinderGeometry(.0042, .0042, .082, 6), m.pencil, px + .004, -.113, .0125)
  add(new T.ConeGeometry(.0042, .013, 6).rotateX(Math.PI), m.wood, px + .004, -.1605, .0125)
  add(new T.ConeGeometry(.0014, .0045, 6).rotateX(Math.PI), m.rust, px + .004, -.1668, .0125)
  return g
}
