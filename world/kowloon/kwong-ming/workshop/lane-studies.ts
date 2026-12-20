import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { windowMaterials, type WindowMaterials } from '../../north-block/lane-window-maps'
import { flush } from './lane-surfaces'
import { windowTypes, type Kit, type WindowType } from '../../north-block/lane-window-types'

// Objects studied from reference cutouts (studies-windows, -boards and -posters.json).
// Names and dates are invented. Positions are inferred.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

// Each object is built facing +z, then turned onto its wall.
function hang(g: T.Group, side: number, face: number, y: number, z: number) {
  const o = new T.Group()
  o.position.set(side * (face - .004), y, z)
  o.rotation.y = -side * Math.PI / 2
  g.add(o)
  return o
}

function sheet(o: T.Group, map: T.Texture, w: number, h: number, x: number, y: number, z: number, glow = 0) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({
    map, roughness: .86, alphaTest: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }))
  m.position.set(x, y, z)
  o.add(m)
}

function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, tone: string) {
  const r = random(seed)
  c.fillStyle = tone
  for (let i = 0; i < n; i++) c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
}

function calendar(o: T.Group) {
  const map = canvasMap(384, 720, c => {
    c.textAlign = 'center'
    c.fillStyle = '#520b0a'; c.fillRect(0, 22, 384, 170)
    const q = random(62)
    ;[...'\u{65b0}\u{8208}\u{696d}'].forEach((t, i) => ink(c, t, 90 + i * 102, 82, 90, q, '#ecd58c', 7, .06))
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(255,236,170,.5)' : 'rgba(150,110,40,.6)'; c.fillRect(q() * 384, i % 3 ? 24 + q() * 7 : 182 + q() * 8, 2 + q() * 5, 2) }
    for (const x of [104, 280]) { c.fillStyle = '#1b1210'; c.beginPath(); c.arc(x, 36, 7, 0, 7); c.fill() }
    c.textAlign = 'center'; c.fillStyle = '#e2c579'
    c.font = '17px ' + han
    c.fillText('\u{ff08}\u{7c73}\u{7ce7}\u{96dc}\u{8ca8}\u{6279}\u{767c}\u{ff09}', 192, 142)
    c.fillText('\u{5149}\u{660e}\u{8857}\u{5341}\u{4e09}\u{865f}\u{5730}\u{4e0b}  \u{96fb}\u{8a71}3-827416', 192, 172)
    c.fillStyle = '#80150f'; c.fillRect(0, 192, 384, 34)
    const foil = c.createLinearGradient(0, 0, 384, 0); foil.addColorStop(0, 'rgba(240,220,200,.1)'); foil.addColorStop(.35, 'rgba(250,240,225,.85)'); foil.addColorStop(.6, 'rgba(240,220,200,.15)'); foil.addColorStop(.85, 'rgba(250,235,215,.6)'); foil.addColorStop(1, 'rgba(240,220,200,.1)'); c.fillStyle = foil; c.fillRect(0, 193, 384, 9)
    c.fillStyle = '#e7d9bc'; c.font = 'bold 24px ' + han; c.fillText('\u{606d} \u{559c} \u{767c} \u{8ca1}', 192, 218)
    c.fillStyle = '#c9c4a8'; c.fillRect(8, 226, 368, 494)
    c.fillStyle = 'rgba(90,70,40,.35)'
    for (let i = 0; i < 46; i++) c.fillRect(8 + i * 8, 227, 7, 3 + (i * 7) % 8)
    c.fillStyle = '#173f22'
    c.font = 'bold 30px ' + han; c.fillText('\u{4e09}\u{6708}', 52, 268)
    c.font = 'bold 34px Arial'; c.fillText('MARCH', 196, 268)
    c.font = '32px "Times New Roman"'; c.fillText('1989', 320, 268)
    c.font = 'bold 390px "Times New Roman"'; c.fillText('10', 190, 580, 330)
    c.fillRect(34, 596, 316, 50)
    c.fillStyle = '#e4e0cc'; c.font = 'bold 34px Arial'; c.fillText('FRIDAY', 122, 634, 150)
    c.font = 'bold 34px ' + han; c.fillText('\u{661f}\u{671f}\u{4e94}', 272, 633)
    c.fillStyle = '#173f22'; c.font = 'bold 44px ' + han; c.fillText('\u{521d} \u{4e09} \u{65e5}', 192, 694)
    // Handled paper: yellow blotches, creases, a torn edge under the foil and printed side columns.
    for (let i = 0; i < 46; i++) { const x = 8 + q() * 368, y = 240 + q() * 470, R = 14 + q() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(122,96,44,.17)'); g.addColorStop(1, 'rgba(122,96,44,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    c.strokeStyle = 'rgba(80,70,44,.3)'; c.lineWidth = 1.5
    for (let i = 0; i < 16; i++) { const x = 10 + q() * 340, y = 232 + q() * (i < 8 ? 40 : 460); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + q() * 46, y + (q() - .5) * 22); c.stroke() }
    c.fillStyle = 'rgba(40,60,34,.55)'
    for (const x of [22, 42, 344, 362]) for (let i = 0; i < 7; i++) c.fillRect(x, 644 + i * 9, 7, 5 + q() * 3)
    speckle(c, 384, 720, 1600, 61, 'rgba(70,56,36,.32)')
  })
  sheet(o, map, .27, .5, 0, 0, .012)
  box(o, [0, .254, .006], [.012, .012, .012], '#4a4a44')
  rod(o, [-.05, .226, .012], [0, .257, .012], .0016, '#5a2a22')
  rod(o, [.05, .226, .012], [0, .257, .012], .0016, '#5a2a22')
}

function doorColumn(o: T.Group) {
  const map = canvasMap(256, 760, c => {
    const r = random(83)
    c.fillStyle = '#726a80'; c.fillRect(0, 0, 256, 760)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? 'rgba(30,22,26,.2)' : 'rgba(168,160,146,.14)'
      c.beginPath(); c.ellipse(r() * 256, r() * 760, 4 + r() * 24, 6 + r() * 34, r(), 0, 7); c.fill()
    }
    speckle(c, 256, 760, 1500, 84, 'rgba(26,20,24,.6)')
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 760, R = 24 + r() * 90, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(34,26,24,.34)' : 'rgba(176,164,140,.26)'); g.addColorStop(1, 'rgba(90,80,70,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    c.fillStyle = 'rgba(24,18,22,.92)'; c.textAlign = 'center'
    const column = (text: string, x: number, y: number, size: number, step: number) => {
      ;[...text].forEach((t, i) => ink(c, t, x + (r() - .5) * size * .24, y - size * .35 + i * step + (r() - .5) * size * .2, size * (.82 + r() * .34), r, 'rgba(24,18,22,.9)', size > 60 ? 2 : .6, .13, .7 + r() * .3))
    }
    column('\u{5149}\u{660e}\u{8857}13\u{865f}', 96, 176, 136, 116)
    column('\u{5167}\u{9032}\u{8d70}\u{5eca}\u{8f49}\u{5de6}', 184, 140, 42, 48)
    column('\u{6536}\u{6578}\u{8acb}\u{6309}\u{9418}', 196, 490, 30, 34)
    column('\u{4e09}\u{6a13}\u{674e}\u{5b85}\u{7531}\u{6b64}\u{4e0a}', 222, 90, 24, 29)
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(104,98,90,.75)'; c.fillRect(r() * 256, r() * 760, 2 + r() * 14, 2 + r() * 6) }
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(92 + r() * 110, 700 + r() * 30, 4 + r() * 8, 0, 7); c.fill() }
  })
  sheet(o, map, .34, 1.01, 0, 0, .006)
  for (const x of [-.192, .192]) box(o, [x, 0, .018], [.045, 1.05, .036], '#232033')
  rod(o, [-.155, .52, .02], [-.16, -.52, .02], .007, '#17161a')
  for (const y of [.3, -.22]) box(o, [-.158, y, .024], [.034, .018, .022], '#77766c')
}

function shrine(o: T.Group) {
  const red = '#48090a', gilt = '#6d551f'
  const bloom = new T.MeshStandardMaterial({ color: '#8c2014', roughness: .9 })
  const leaf = new T.MeshStandardMaterial({ color: '#16321f', roughness: .9 })
  const back = canvasMap(256, 320, c => {
    c.fillStyle = '#1c0d0a'; c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#7a2a16'; c.fillRect(56, 76, 144, 210)
    c.fillStyle = '#d2a847'; c.textAlign = 'center'; c.font = 'bold 30px ' + han
    ;[...'\u{9580}\u{53e3}\u{571f}\u{5730}\u{8ca1}\u{795e}'].forEach((t, i) => c.fillText(t, 140, 110 + i * 32))
    ;[...'\u{4e94}\u{65b9}\u{4e94}\u{571f}'].forEach((t, i) => c.fillText(t, 92, 150 + i * 32))
    speckle(c, 256, 320, 500, 17, 'rgba(10,4,2,.5)')
  })
  sheet(o, back, .25, .34, 0, .035, .008, .12)
  // Frame of red painted boards with a red cloth swag over the top.
  for (const x of [-.147, .147]) box(o, [x, .02, .045], [.05, .42, .09], red)
  box(o, [0, .235, .05], [.34, .056, .1], red)
  // Cloth gathered over the top and falling down both sides.
  for (const s of [-1, 1]) {
    rod(o, [0, .272, .1], [s * .175, .215, .1], .022, '#5c0d0c')
    rod(o, [s * .175, .215, .1], [s * .168, -.13, .095], .016, '#4c0a0a')
  }
  box(o, [0, -.19, .06], [.36, .03, .12], red)
  box(o, [0, -.235, .05], [.34, .062, .1], '#5a0f0c')
  for (let i = 0; i < 7; i++) box(o, [-.132 + i * .044, -.236, .102], [.026, .012, .004], gilt)
  box(o, [0, .272, .05], [.07, .03, .08], red)
  const r = random(29)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const t = i / 15
      const bit = box(o, [s * (.015 + t * .1), .215 - t * t * .1 + r() * .012, .04 + r() * .02],
        [.014 + r() * .012, .014 + r() * .012, .012], i % 3 ? '#8a1d18' : gilt)
      bit.rotation.z = r() * 3
    }
    for (let i = 0; i < 26; i++) {
      const top = i < 11
      const bit = new T.Mesh(new T.IcosahedronGeometry(top ? .014 : .011, 0), top ? bloom : leaf)
      bit.position.set(s * (.09 + (r() - .5) * .046), (top ? .072 : -.035) + (r() - .5) * (top ? .055 : .09), .035 + r() * .02)
      bit.scale.set(1, top ? 1 : 1.7, .6); bit.rotation.z = r() * 3
      o.add(bit)
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -.085 + i * .057
    const cup = new T.Mesh(new T.CylinderGeometry(.021, .017, .048, 10),
      new T.MeshStandardMaterial({ color: '#c9c6ba', roughness: .4 }))
    cup.position.set(x, -.151, .092); o.add(cup)
    box(o, [x, -.151, .114], [.015, .016, .003], '#8e2b22')
  }
  for (let i = 0; i < 3; i++) rod(o, [-.012 + i * .012, -.175, .07], [-.03 + i * .03, -.03, .065], .002, '#9c3b25')
  const lamp = new T.Mesh(new T.SphereGeometry(.009, 8, 6), new T.MeshBasicMaterial({ color: '#ff5a2a' }))
  lamp.position.set(0, .06, .045); o.add(lamp)
}

function casement(o: T.Group) {
  const pane = (seed: number, base: string) => canvasMap(160, 160, c => {
    c.fillStyle = base; c.fillRect(0, 0, 160, 160)
    speckle(c, 160, 160, 2600, seed, 'rgba(214,214,204,.42)')
    speckle(c, 160, 160, 2200, seed + 1, 'rgba(56,58,54,.4)')
    const stain = random(seed + 3)
    for (let i = 0; i < 22; i++) { c.fillStyle = 'rgba(62,52,36,.1)'; c.beginPath(); c.ellipse(stain() * 160, stain() * 160, 3 + stain() * 14, 8 + stain() * 40, 0, 0, 7); c.fill() }
    speckle(c, 160, 160, 60, seed + 2, 'rgba(20,18,14,.8)')
    const g = c.createLinearGradient(0, 0, 0, 160)
    g.addColorStop(0, 'rgba(30,28,22,.3)'); g.addColorStop(.3, 'rgba(30,28,22,0)'); g.addColorStop(1, 'rgba(30,28,22,.28)')
    c.fillStyle = g; c.fillRect(0, 0, 160, 160)
  })
  const frame = '#1d211c', w = .56, h = 1.24
  const rows = [.28, .28, .28, .4]
  box(o, [0, 0, .005], [w, h, .008], '#1a1a16')
  let top = h / 2
  rows.forEach((tall, i) => {
    sheet(o, pane(100 + i * 7, '#77796f'), w / 2 - .02, tall - .02, w / 4, top - tall / 2, .012, .14)
    if (i < 3) sheet(o, pane(200 + i * 7, '#3a3a35'), w / 2 - .02, tall - .02, -w / 4, top - tall / 2, .012, .04)
    box(o, [w / 4, top, .024], [w / 2, .026, .03], frame)
    if (i < 3) box(o, [-w / 4, top - .045, .036], [w / 2 + .03, .036, .034], frame).rotation.z = -.19
    top -= tall
  })
  // The lower left light is boarded dark where the other leaf overlaps.
  box(o, [-w / 4, -h / 2 + .2, .014], [w / 2, .4, .012], '#100f0c')
  box(o, [w / 4, -h / 2, .03], [w / 2 + .03, .04, .05], frame)
  box(o, [-w / 4, -h / 2 + .4, .036], [w / 2, .034, .04], frame)
  for (const x of [-w / 2, 0, w / 2]) box(o, [x, 0, .03], [x ? .032 : .04, h + .03, .046], frame)
  box(o, [0, -h / 2 - .035, .042], [w + .07, .03, .075], '#4b4a42')
  rod(o, [w * .02, .2, .06], [w * .48, -.14, .05], .004, '#8a744c')
  rod(o, [w * .02, .1, .058], [w * .42, -.16, .05], .0025, '#6d5c3e')
}

// Brushed red characters in four columns, read from the right.
function redNotice(o: T.Group) {
  const map = canvasMap(512, 580, c => {
    const r = random(91)
    c.textAlign = 'center'; c.fillStyle = c.strokeStyle = '#6e1a10'
    ;[['\u{6b64}\u{4e95}\u{6c34}', 420, 110], ['\u{4e0d}\u{9069}\u{5b9c}', 320, 100], ['\u{98f2}\u{7528}', 225, 115], ['\u{5e02}\u{653f}\u{7e3d}\u{7f72}', 90, 165]].forEach(([text, x, y]) => {
      ;[...String(text)].forEach((t, i) => {
        ink(c, t, Number(x) + (r() - .5) * 20, Number(y) - 26 + i * 108 + (r() - .5) * 14, 76 + r() * 26, r, '#6e1a10', 4, .12, .72 + r() * .28)
        for (let k = 0; k < 4; k++) c.fillRect(Number(x) - 30 + r() * 60, Number(y) + i * 108 - 5 + r() * 12, 3, 8 + r() * 26)
      })
    })
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2600; i++) c.fillRect(r() * 512, r() * 580, 1 + r() * 4, 1 + r() * 6)
  })
  const wash = canvasMap(512, 580, c => {
    const r = random(92)
    const base = c.createRadialGradient(256, 290, 40, 256, 290, 290)
    base.addColorStop(0, 'rgba(146,88,28,.98)'); base.addColorStop(.93, 'rgba(122,70,22,.96)'); base.addColorStop(1, 'rgba(110,70,30,0)')
    c.fillStyle = base; c.fillRect(0, 0, 512, 580)
    for (let i = 0; i < 520; i++) {
      const x = 256 + (r() - .5) * 330, y = 290 + (r() - .5) * 390
      const g = c.createRadialGradient(x, y, 0, x, y, 30 + r() * 30)
      g.addColorStop(0, i % 4 ? 'rgba(150,104,42,.17)' : 'rgba(80,52,24,.12)'); g.addColorStop(1, 'rgba(150,100,40,0)')
      c.fillStyle = g; c.fillRect(0, 0, 512, 580)
    }
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 3 ? 'rgba(52,28,8,.14)' : 'rgba(214,156,62,.18)'; c.beginPath(); c.ellipse(60 + r() * 390, 60 + r() * 460, 1 + r() * 6, 2 + r() * 10, r() * 3, 0, 7); c.fill() }
  })
  // Old ochre limewash fading into the wall, then the lettering.
  const under = new T.Mesh(new T.PlaneGeometry(.78, .88), new T.MeshStandardMaterial({ map: wash, transparent: true, depthWrite: false, roughness: .95 }))
  under.position.z = .002
  const paint = new T.Mesh(new T.PlaneGeometry(.6, .68), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 }))
  paint.position.z = .005
  o.add(under, paint)
  o.scale.set(.76, .76, 1) // fits the pier beside the toilet doorway
}

// A chalked lot number on a blue-grey painted plate, drawn in the cutout's 580 by 360 pixels.
function chalkNumber(o: T.Group) {
  const map = canvasMap(580, 360, c => {
    const r = random(95)
    c.fillStyle = '#54617f'; c.fillRect(0, 0, 580, 360)
    for (let i = 0; i < 80; i++) { const x = r() * 580, y = r() * 360, R = 20 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(40,52,84,.2)' : 'rgba(118,132,158,.16)'); g.addColorStop(1, 'rgba(84,97,127,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    speckle(c, 580, 360, 1100, 96, 'rgba(150,164,186,.1)')
    // Thin faded runs: soft, broken and each its own length.
    c.filter = 'blur(1.8px)'
    for (const [x, end, w, a] of [[8, 360, 7, .28], [163, 345, 5, .36], [303, 180, 6, .34], [344, 58, 4, .28], [404, 44, 6, .2], [548, 52, 7, .26], [236, 70, 2, .14], [462, 130, 2, .12]]) {
      let px = x
      for (let y = 0; y < end; y += 9) {
        const nx = x + (r() - .5) * 2.5
        c.strokeStyle = 'rgba(20,28,48,' + a * (.55 + r() * .8) * (1 - y / end * .5) + ')'; c.lineWidth = w * (.45 + r() * .9)
        c.beginPath(); c.moveTo(px, y); c.lineTo(nx, Math.min(end, y + 9)); c.stroke(); px = nx
      }
    }
    c.filter = 'blur(.6px)'
    c.lineCap = 'round'
    // Chalk strokes traced as points on the cutout three times its size; the line swells and breaks with pressure.
    const stroke = (p: number[], w = 7) => {
      const P: number[][] = []
      for (let i = 0; i < p.length; i += 2) P.push([40 + p[i] / 3, 150 + p[i + 1] / 3])
      const at = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))]
      for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) {
        const spot = (t: number) => [0, 1].map(d => { const a = at(i - 1)[d], b = at(i)[d], e = at(i + 1)[d], f = at(i + 2)[d]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t) })
        const u = (i + k / 8) / (P.length - 1), from = spot(k / 8), to = spot((k + 1) / 8)
        c.lineWidth = w * (.45 + .75 * Math.sin(Math.PI * (.12 + u * .76))) * (.8 + r() * .4)
        c.strokeStyle = 'rgba(208,208,196,' + (.62 + r() * .36) + ')'
        c.beginPath(); c.moveTo(from[0], from[1]); c.lineTo(to[0], to[1]); c.stroke()
      }
    }
    stroke([182, 142, 125, 212, 80, 274], 10)
    stroke([128, 192, 190, 142, 265, 124, 312, 146, 298, 182, 235, 207, 190, 215], 7)
    stroke([190, 215, 262, 225, 310, 255, 308, 297, 265, 320, 200, 314, 132, 298], 7)
    stroke([442, 176, 485, 176, 516, 204, 505, 246, 455, 280, 398, 302, 450, 304, 502, 298], 8)
    stroke([620, 195, 668, 214, 690, 250, 668, 286, 620, 316, 688, 345, 752, 356], 8)
    stroke([898, 342, 842, 420, 778, 496], 4)
    stroke([1006, 204, 955, 290, 908, 384], 10)
    stroke([928, 382, 948, 430, 992, 418, 1050, 362, 1072, 314, 1030, 308, 955, 362], 7)
    stroke([1168, 322, 1225, 312, 1276, 355, 1278, 402, 1238, 424, 1108, 428, 1190, 438, 1295, 466], 7)
    stroke([1542, 428, 1515, 384, 1448, 374, 1388, 408, 1376, 452, 1425, 470, 1505, 462, 1540, 432, 1500, 408, 1450, 420], 8)
    stroke([1425, 462, 1365, 495, 1350, 542], 9)
    stroke([1495, 478, 1535, 500, 1546, 555], 4)
    c.filter = 'none'
    speckle(c, 580, 360, 2000, 97, 'rgba(78,90,118,.7)')
    speckle(c, 580, 360, 60, 98, 'rgba(214,212,200,.25)')
  })
  sheet(o, map, .36, .225, 0, 0, .006)
  sheet(o, canvasMap(64, 24, c => { c.fillStyle = '#d5d8d0'; c.fillRect(0, 0, 64, 24) }), .234, .06, .063, -.117, .008)
}

// The five head-height windows of the lane studies, set into this lane's walls (windows-1 to 5).
let glass: WindowMaterials | undefined
function alleyWindow(type: WindowType, seed: number) {
  return (o: T.Group) => {
    const m = glass ??= windowMaterials(), r = random(seed), base = o.position.y
    const add = (g: T.BufferGeometry, name: keyof WindowMaterials) => o.add(new T.Mesh(g, m[name]))
    const k: Kit = {
      r, yaw: 0, at: (u, out) => [u, out + .02],
      soup: { box(color, x, y, z, sx, sy, sz, yaw = 0) { box(o, [x, y, z], [sx, sy, sz], color).rotation.y = yaw } },
      pane(name, u, y, out, w, h, tile, turn = 0, roll = 0) {
        const g = new T.PlaneGeometry(w, h)
        if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * h / tile) }
        add(g.rotateZ(roll).rotateY(turn).translate(u, y, out + .02), name)
      },
      drum(u, radius, h) {
        const half = (g: T.BufferGeometry, name: keyof WindowMaterials, high: number) => add(g.scale(1, 1, .8).translate(u, high - base, .06), name)
        half(new T.CylinderGeometry(radius, radius, h, 16, 1, false, -Math.PI / 2, Math.PI), 'ribbed', h / 2)
        for (const v of [.06, .5, .96]) half(new T.CylinderGeometry(radius + .008, radius + .008, .025, 16, 1, false, -Math.PI / 2, Math.PI), 'rust', h * v)
      },
    }
    type.draw(k, 0)
  }
}
const [barred, steelWin, grille, timber, louvre] = windowTypes

// Painted signs, notices, the board and the letter boxes (posters-1 to 3, 5, 9 to 15 and boards-1).
// A glyph pushed about strip by strip, so it reads as brushed by hand rather than set in type.
function ink(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, r: () => number, color: string, weight = 0, wob = .05, squash = 1) {
  const s = Math.ceil(size * 1.6), a = document.createElement('canvas'), b = document.createElement('canvas')
  a.width = a.height = b.width = b.height = s
  const p = a.getContext('2d')!, q = b.getContext('2d')!
  p.font = size + 'px ' + han; p.textAlign = 'center'; p.textBaseline = 'middle'
  p.fillStyle = p.strokeStyle = color; p.lineWidth = weight; p.lineJoin = 'round'
  p.translate(s / 2, s / 2); p.rotate((r() - .5) * wob * 2); p.transform(squash, -wob * r(), 0, 1, 0, 0)
  p.fillText(text, 0, 0); if (weight) p.strokeText(text, 0, 0)
  const u = r() * 6, v = r() * 6
  for (let i = 0; i < s; i += 2) q.drawImage(a, 0, i, s, 2, Math.sin(i / size * 7 + u) * size * wob * .35, i, s, 2)
  p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, s, s)
  for (let i = 0; i < s; i += 2) p.drawImage(b, i, 0, 2, s, i, Math.sin(i / size * 6 + v) * size * wob * .3, 2, s)
  c.drawImage(a, x - s / 2, y - s / 2)
}

function age(c: CanvasRenderingContext2D, w: number, h: number, r: () => number, rust = 120, dirt = 'rgba(70,52,30,.09)') {
  for (let i = 0; i < 60; i++) { c.fillStyle = dirt; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * w * .09, 6 + r() * h * .16, 0, 0, 7); c.fill() }
  for (let i = 0; i < rust; i++) { c.fillStyle = 'rgba(112,58,26,' + (.25 + r() * .5) + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) }
}

function print(c: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string, width: number) {
  c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.fillText(text, x, y, width)
}

// One board of w by h metres with art painted on it, a dark edge behind and two fixings.
function board(o: T.Group, w: number, h: number, px: number, seed: number, paint: (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => void, depth = .012, edge = '#2b2a27', tilt = 0, glow = 0) {
  const W = px, H = Math.round(px * h / w)
  const map = canvasMap(W, H, c => paint(c, W, H, random(seed)))
  const part = new T.Group(); part.rotation.z = tilt; o.add(part)
  box(part, [0, 0, depth / 2], [w, h, depth], edge)
  sheet(part, map, w - .012, h - .012, 0, 0, depth + .003, glow)
  for (const x of [-w / 2 + .02, w / 2 - .02]) box(part, [x, h / 2 - .02, depth + .006], [.012, .012, .008], '#55514a')
}

// Painted blue-grey wall showing round a pasted notice.
function backing(o: T.Group, w: number, h: number, x: number, y: number, seed: number) {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#5b667c'; c.fillRect(0, 0, 256, 256)
    speckle(c, 256, 256, 1500, seed, 'rgba(30,36,52,.3)')
    speckle(c, 256, 256, 500, seed + 1, 'rgba(170,178,196,.25)')
  })
  sheet(o, map, w, h, x, y, .0015)
}

// A bare pasted notice: no frame, nails or thickness, only a slight lean.
function paper(o: T.Group, w: number, h: number, px: number, seed: number, paint: (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => void, tilt: number, glow: number) {
  const H = Math.round(px * h / w), part = new T.Group(); part.rotation.z = tilt; o.add(part)
  sheet(part, canvasMap(px, H, c => paint(c, px, H, random(seed))), w, h, 0, 0, .008, glow)
}

const ratBait = (o: T.Group) => { backing(o, .58, .42, 0, 0, 203); paper(o, .48, .31, 640, 201, (c, W, H, r) => {
  c.fillStyle = '#d0dfe4'; c.fillRect(0, 0, W, H); c.filter = 'blur(1.4px)'
  c.save(); c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
  const sans = 'px Arial, Helvetica, sans-serif'
  print(c, 'URBAN SERVICES DEPARTMENT', 368, 46, 'bold 32' + sans, '#2b3044', 468)
  print(c, 'WARNING', 366, 98, 'bold 58' + sans, '#b84030', 282)
  print(c, 'POISONOUS RAT-BAIT', 364, 137, 'bold 28' + sans, '#2b3044', 316)
  print(c, 'IS BEING LAID IN THIS VICINITY', 367, 171, 'bold 27' + sans, '#2b3044', 452)
  const row = (t: string, y: number, size: number, step: number, color: string, heavy = 1) => [...t].forEach((g, i) => { const x = 356 + (i - (t.length - 1) / 2) * step; print(c, g, x, y, 'bold ' + size + 'px ' + han, color, size); c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(g, x, y, size) })
  c.restore()
  c.filter = 'none'; for (let i = 0; i < 12000; i++) { c.fillStyle = i % 2 ? 'rgba(70,96,100,.2)' : 'rgba(255,255,240,.3)'; c.fillRect(r() * W, r() * H, 2.5, 2.5) }
  // The Chinese goes over the grain so it stays as dark as the English.
  c.filter = 'blur(.8px)'; c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
  row('\u{5e02}\u{653f}\u{7e3d}\u{7f72}', 234, 31, 56, '#161720', 1.3)
  row('\u{8b66}\u{544a}', 299, 53, 154, '#a52c1c', 3)
  row('\u{6b64}\u{5730}\u{9644}\u{8fd1}\u{5df2}\u{653e}\u{7f6e}', 350, 32, 74, '#161720', 1.3)
  row('\u{6709}\u{6bd2}\u{9f20}\u{990c}', 392, 32, 66, '#161720', 1.3)
  c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'
}, .015, .22); o.scale.set(.9, .9, 1) }

const noTrespass = (o: T.Group) => { backing(o, .5, .52, 0, 0, 209); paper(o, .36, .41, 560, 207, (c, W, H, r) => {
  c.fillStyle = '#d0dee2'; c.fillRect(0, 0, W, H); c.filter = 'blur(1.1px)'
  const serif = 'px "Times New Roman", serif'
  const line = (t: string, x: number, y: number, size: number, color: string, width: number, heavy: number) => { print(c, t, x, y, 'bold ' + size + 'px ' + han, color, width); if (heavy) { c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(t, x, y, width) } }
  c.save(); c.translate(284, 140); c.rotate(.035)
  line('\u{4e0d}\u{5f97}\u{64c5}\u{9032}', 0, 0, 74, '#a2473d', 308, 0); c.restore()
  c.save(); c.translate(280, 244); c.rotate(.02)
  line('\u{672c}\u{5ec8}\u{5b87}\u{7531}\u{5c08}\u{8cac}\u{4e8b}\u{52d9}\u{8655}\u{7ba1}\u{7406}', -4, -18, 26, '#2c333f', 342, .3)
  line('\u{9592}\u{96dc}\u{4eba}\u{7b49}\u{ff0c}\u{9055}\u{8005}\u{5fc5}\u{7a76}', 6, 20, 26, '#2c333f', 334, .3); c.restore()
  c.save(); c.translate(272, 384); c.rotate(.05)
  print(c, 'NO TRESPASSING', 0, 0, 'italic bold 52' + serif, '#8f2219', 404); c.restore()
  c.save(); c.translate(246, 468); c.rotate(.045)
  print(c, 'Premises Under Management of', 0, 0, 'italic 28' + serif, '#59606b', 374)
  print(c, 'SPECIAL DUTIES OFFICE', 8, 42, '28' + serif, '#4b515c', 330)
  print(c, 'BLOCK 12, LOK FU', 4, 78, '28' + serif, '#4b515c', 260); c.restore()
  for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(130,70,30,' + (.25 + r() * .55) + ')'; c.beginPath(); c.arc(60 + r() * 440, 30 + r() * (H - 70), .8 + r() * r() * 4.5, 0, 7); c.fill() }
  for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(62,70,86,.13)'; c.beginPath(); c.ellipse(455 + (r() - .5) * 70, 560 + (r() - .5) * 90, 3 + r() * 14, 5 + r() * 18, r() * 3, 0, 7); c.fill() }
  age(c, W, H, r, 120, 'rgba(70,80,90,.07)')
  c.filter = 'none'; for (let i = 0; i < 11000; i++) { c.fillStyle = i % 2 ? 'rgba(70,96,100,.18)' : 'rgba(255,255,240,.32)'; c.fillRect(r() * W, r() * H, 2.5, 2.5) }
}, -.068, .2) }

const shopPanel = (o: T.Group) => board(o, .44, 1.02, 400, 211, (c, W, H, r) => {
  const g = c.createRadialGradient(60, 300, 20, 150, 420, 560)
  g.addColorStop(0, '#ff9a22'); g.addColorStop(.42, '#b45514'); g.addColorStop(1, '#2e1006')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  const red = '#8c0d08'
  ;[...'\u{8001}\u{9999}\u{9f4b}\u{58eb}\u{591a}'].forEach((t, i) => ink(c, t, 118, 90 + i * 190, 170, r, red, 9))
  ;[...'\u{9999}\u{7159}\u{6c7d}\u{6c34}\u{5564}\u{9152}\u{9ebb}\u{96c0}\u{79df}\u{8cc3}'].forEach((t, i) => ink(c, t, 270, 70 + i * 82, 74, r, red, 3))
  ;[...'\u{8def}\u{724c}'].forEach((t, i) => ink(c, t, 392, 560 + i * 130, 108, r, red, 5))
  age(c, W, H, r, 200, 'rgba(50,22,6,.1)')
}, .03, '#2a130a', 0, .3)

function shopAndBox(o: T.Group) {
  shopPanel(o)
  box(o, [-.02, .37, .085], [.11, .2, .07], '#12110f')
  box(o, [-.02, .33, .123], [.06, .02, .006], '#77756c')
  rod(o, [.07, .53, .08], [.075, -.52, .08], .012, '#171310')
  rod(o, [-.02, .47, .085], [.07, .5, .08], .007, '#12110f')
}

const colaFascia = (o: T.Group) => board(o, 1.0, .25, 1024, 221, (c, W, H, r) => {
  c.fillStyle = '#d8d6cd'; c.fillRect(0, 0, W, H)
  for (const [x, w] of [[14, 440], [478, 120]]) {
    c.fillStyle = '#ab1f18'; c.fillRect(x, 18, w, H - 36)
    c.strokeStyle = '#e4e1d8'; c.lineWidth = 16; c.beginPath(); c.moveTo(x, 190); c.bezierCurveTo(x + w * .3, 130, x + w * .6, 232, x + w, 150); c.stroke()
  }
  print(c, 'Lucky Cola', 234, 138, 'italic bold 104px "Brush Script MT", "Segoe Script", cursive', '#f0ece2', 400)
  print(c, 'LC', 538, 138, 'italic bold 80px "Brush Script MT", cursive', '#f0ece2', 90)
  ;[...'\u{7389}\u{5802}\u{9bae}\u{679c}\u{58eb}\u{591a}'].forEach((t, i) => ink(c, t, 654 + i * 68, 132, 70, r, '#a11a14', 3, .03))
  age(c, W, H, r, 150)
}, .09, '#777c7c', 0, .18)

const tobaccoBox = (o: T.Group) => board(o, .46, .39, 576, 223, (c, W, H, r) => {
  c.fillStyle = '#e9e7de'; c.fillRect(0, 0, W, H)
  c.fillStyle = '#c84425'; c.fillRect(34, 22, W - 68, 108)
  print(c, '\u{69ae} \u{767c} \u{58eb} \u{591a}', W / 2, 106, 'bold 82px ' + han, '#f2ecdd', W - 110)
  c.fillStyle = '#2c2a55'; c.fillRect(214, 162, 150, 132)
  // An invented keep-and-gate crest for an invented brand.
  c.fillStyle = '#d9c27a'; c.fillRect(236, 214, 106, 64)
  for (let i = 0; i < 5; i++) c.fillRect(236 + i * 23, 194, 14, 24)
  c.fillStyle = '#2c2a55'; c.beginPath(); c.arc(289, 278, 18, Math.PI, 0); c.fill()
  print(c, 'KEEP', W / 2, 424, '124px Arial, sans-serif', '#55514e', 400)
  age(c, W, H, r, 60, 'rgba(90,60,30,.05)')
}, .12, '#8a857a', 0, .35)

const dentistName = (o: T.Group) => board(o, 1.08, .25, 1024, 227, (c, W, H, r) => {
  c.scale(W / 1464, H / 336)
  c.fillStyle = '#5f4b4c'; c.fillRect(0, 0, 1464, 336)
  for (let i = 0; i < 70; i++) { const x = r() * 1464, y = r() * 336, R = 40 + r() * 150, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(58,40,40,.24)' : 'rgba(180,158,150,.2)'); g.addColorStop(1, 'rgba(120,96,92,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  c.fillStyle = 'rgba(52,32,28,.42)'; c.fillRect(300, 262, 1164, 42)
  c.fillStyle = 'rgba(70,52,44,.35)'; c.beginPath(); c.moveTo(20, 40); c.lineTo(75, 40); c.lineTo(300, 312); c.lineTo(20, 312); c.fill()
  ;[...'\u{79d1}\u{7259}\u{751f}\u{51cc}\u{91ab}'].forEach((t, i) => ink(c, t, [372, 655, 956, 1258, 1548][i], 136, 244, r, '#0e0909', 24, .075, 1))
  c.strokeStyle = 'rgba(34,22,20,.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(45, 40); c.lineTo(96, 118); c.lineTo(140, 168); c.lineTo(212, 310); c.stroke()
  c.lineWidth = 1.5; c.beginPath(); c.moveTo(96, 118); c.lineTo(150, 250); c.moveTo(925, 255); c.lineTo(932, 320); c.stroke()
  speckle(c, 1464, 336, 2600, 228, 'rgba(40,26,22,.3)')
  // Cream edge along the left and foot, and the dark rail that cuts the tops of the characters.
  c.fillStyle = '#a8907c'; c.fillRect(0, 36, 18, 300); c.fillRect(0, 312, 1464, 24)
  c.fillStyle = '#050404'; c.fillRect(0, 0, 1464, 38); c.fillRect(1452, 0, 12, 336)
}, .035, '#2d2721')

const toothpaste = (o: T.Group) => board(o, .26, .6, 260, 229, (c, W, H, r) => {
  c.fillStyle = '#c2b4c6'; c.fillRect(0, 0, W, H)
  print(c, '\u{5f37}\u{9f52}\u{56fa}', W / 2 + 14, 210, 'bold 80px ' + han, '#b80f0c', 224)
  c.strokeStyle = '#b80f0c'; c.lineWidth = 5; c.textAlign = 'center'; c.strokeText('\u{5f37}\u{9f52}\u{56fa}', W / 2 + 14, 210, 224)
  c.fillStyle = '#0c2a9a'; c.fillRect(34, 232, 226, 268)
  for (let i = 0; i < 3; i++) { c.fillStyle = '#d9a9a0'; c.fillRect(48 + i * 68, 250, 58, 62); print(c, '\u{85e5}\u{7259}\u{818f}'[i] ?? '', 77 + i * 68, 298, 'bold 46px ' + han, '#a5231b', 50) }
  for (const [x, skin, shirt] of [[46, '#d9a07c', '#c8462c'], [152, '#e8d8c4', '#cfd4d8']] as const) {
    c.fillStyle = '#e6c873'; c.fillRect(x, 332, 96, 100)
    c.fillStyle = shirt; c.beginPath(); c.ellipse(x + 50, 426, 38, 36, 0, Math.PI, 0); c.fill()
    c.fillStyle = skin; c.beginPath(); c.arc(x + 46, 372, 24, 0, 7); c.fill()
    c.fillStyle = '#3a2418'; c.beginPath(); c.arc(x + 46, 362, 25, Math.PI, 0); c.fill()
  }
  c.fillStyle = '#8e2a22'; c.fillRect(0, 250, 18, 190)
  print(c, '\u{6bcf}\u{65e5}\u{65e9}\u{665a}\u{5237}\u{7259}', W / 2 + 14, 474, 'bold 28px ' + han, '#d8dbe8', 200)
  age(c, W, H, r, 140, 'rgba(120,90,80,.09)')
}, .002, '#8a8288')

// Stencil-thin brush writing on a grimy wall, set out in the cutout's 615 by 655 pixels.
const wallAdvert = (o: T.Group) => board(o, .62, .66, 615, 233, (c, W, H, r) => {
  c.fillStyle = '#4b473b'; c.fillRect(0, 0, W, H)
  for (const [x, y, R, tone] of [[300, 40, 260, '150,142,130'], [120, 520, 300, '24,22,16'], [590, 420, 300, '26,22,14'], [430, 560, 200, '130,104,62']] as const) {
    const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(' + tone + ',.55)'); g.addColorStop(1, 'rgba(' + tone + ',0)'); c.fillStyle = g; c.fillRect(0, 0, W, H)
  }
  for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(22,18,10,.13)' : 'rgba(168,146,104,.11)'; c.fillRect(r() * W, r() * H, 2 + r() * 8, 14 + r() * 90) }
  const black = '#0b0906'
  const run = (t: string, at: number[][], size: number, narrow: number) => [...t].forEach((g, i) => ink(c, g, at[i][0], at[i][1], size * (.92 + r() * .16), r, black, 2, .085, narrow))
  run('\u{4e09}\u{865f}', [[360, 30], [400, 58]], 60, .72)
  run('\u{7fa4}\u{96c4}\u{8dcc}\u{6253}', [[22, 96], [118, 112], [214, 130], [298, 144]], 116, .64)
  run('\u{4e8c}\u{6a13}A\u{5f8c}\u{5ea7}', [[352, 164], [398, 168], [437, 182], [470, 188], [506, 193]], 72, .56)
  c.fillStyle = black; c.beginPath(); for (const [x, y] of [[540, 168], [568, 168], [566, 152], [596, 176], [566, 198], [568, 184], [540, 184]]) c.lineTo(x, y); c.fill()
  run('\u{5927}\u{660c}', [[178, 290], [242, 286]], 68, .74)
  run('\u{4fee}\u{7406}\u{96fb}\u{8996}', [[128, 404], [184, 396], [238, 392], [283, 390]], 76, .72)
  run('\u{5b89}\u{88dd}\u{5929}\u{7dda}', [[124, 524], [180, 512], [236, 500], [281, 494]], 74, .7)
  run('3-233397', [[92, 640], [122, 632], [152, 624], [182, 617], [212, 609], [240, 602], [268, 594], [296, 587]], 68, .8)
  c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(74,68,52,.55)'
  for (let i = 0; i < 2200; i++) c.fillRect(r() * W, r() * H, 1 + r() * 3, 2 + r() * 8)
}, .002, '#3a362c')

const yellowBoard = (o: T.Group) => board(o, .23, .72, 230, 239, (c, W, H, r) => {
  c.fillStyle = '#f29a08'; c.fillRect(0, 0, W, H)
  const hot = c.createLinearGradient(0, 0, W, 0); hot.addColorStop(0, 'rgba(255,220,40,0)'); hot.addColorStop(.5, 'rgba(255,224,60,.7)'); hot.addColorStop(1, 'rgba(255,220,40,0)'); c.fillStyle = hot; c.fillRect(10, 10, W - 20, H - 20)
  c.strokeStyle = '#b4581a'; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12)
  ;[...'\u{8b5a}\u{6a39}\u{8f1d}\u{7259}\u{79d1}'].forEach((t, i) => ink(c, t, W / 2, 80 + i * 114, 118, r, '#22110a', 6, .03, 1.1))
  age(c, W, H, r, 120, 'rgba(120,50,0,.08)')
}, .04, '#4a2a0c', 0, .55)

const eatingHouse = (o: T.Group) => board(o, .78, .44, 768, 241, (c, W, H, r) => {
  c.fillStyle = '#2c0308'; c.fillRect(0, 0, W, H)
  const gold = '#a87a24'
  ;[...'\u{65b0}\u{8208}\u{98ef}\u{5e97}'].forEach((t, i) => ink(c, t, 130 + i * 172, 138, 160, r, gold, 6, .04))
  ;[...'\u{71d2}\u{81d8}\u{5c0f}\u{83dc}'].forEach((t, i) => ink(c, t, 130 + i * 78, 290, 70, r, gold, 2, .03))
  ;[...'\u{9152}\u{6c34}\u{6d77}\u{9bae}'].forEach((t, i) => ink(c, t, 130 + i * 78, 374, 70, r, gold, 2, .03))
  ;[...'\u{4e2d}\u{897f}'].forEach((t, i) => ink(c, t, 600 + i * 90, 300, 64, r, gold, 2, .03))
  age(c, W, H, r, 200, 'rgba(20,4,8,.12)')
}, .04, '#2a0a10')

function eatingAndBlade(o: T.Group) {
  eatingHouse(o)
  const blade = new T.Group(); blade.position.set(.33, -.13, .07); o.add(blade)
  board(blade, .22, .34, 220, 242, (c, W, H, r) => {
    c.fillStyle = '#9a968c'; c.fillRect(0, 0, W, H); c.fillStyle = '#0c0908'; c.fillRect(12, 12, W - 24, H - 24)
    ink(c, '\u{79d1}', W / 2 + 6, 128, 150, r, '#c99c3c', 7)
    age(c, W, H, r, 60)
  }, .02)
}

// A hung name board in cool greys, with the edges of the boards crowding round it.
function clinicBoard(o: T.Group) {
  const word = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, heavy: number, color = '#2b2c2c') => {
    c.font = size + 'px ' + han; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = c.strokeStyle = color; c.lineWidth = heavy; c.lineJoin = 'miter'; c.miterLimit = 3
    c.fillText(text, x, y); c.strokeText(text, x, y)
  }
  const face = (c: CanvasRenderingContext2D, W: number, H: number, r: () => number, tone: string) => {
    c.fillStyle = tone; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(55,60,62,.08)'; c.fillRect(r() * W, r() * H * .4, 2 + r() * 8, 30 + r() * H * .7) }
    speckle(c, W, H, W * 2, 263, 'rgba(50,54,58,.16)')
  }
  // Frayed brush edges, then grime: runs from the top, a dirty lower edge and uneven tone.
  const weather = (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => {
    const from = c.getImageData(0, 0, W, H), to = c.createImageData(W, H), a = from.data, b = to.data
    const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n) }
    const noise = (x: number, y: number) => {
      const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k
      return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), u), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), u), v)
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = T.MathUtils.clamp(Math.round(x + (noise(x / 9, y / 9) - .5) * 4 + (noise(x / 3, y / 3) - .5) * 1.6), 0, W - 1)
      const sy = T.MathUtils.clamp(Math.round(y + (noise(x / 9 + 31, y / 9) - .5) * 4 + (noise(x / 3, y / 3 + 17) - .5) * 1.6), 0, H - 1)
      const i = (y * W + x) * 4, j = (sy * W + sx) * 4
      const tone = .84 + .28 * noise(x / 70 + 5, y / 55) + .12 * (noise(x / 14, y / 14) - .5)
      const lift = a[j] < 90 ? (noise(x / 22 + 9, y / 30) - .5) * 30 : 0
      for (let k = 0; k < 3; k++) b[i + k] = a[j + k] * tone + Math.max(0, lift)
      b[i + 3] = 255
    }
    c.putImageData(to, 0, 0)
    for (let i = 0; i < W / 46; i++) {
      const x = r() * W, len = H * (.15 + r() * .65), g = c.createLinearGradient(0, 0, 0, len)
      g.addColorStop(0, 'rgba(34,36,34,.2)'); g.addColorStop(1, 'rgba(34,36,34,0)')
      c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 7, len)
    }
    const low = c.createLinearGradient(0, H * .62, 0, H)
    low.addColorStop(0, 'rgba(48,44,36,0)'); low.addColorStop(1, 'rgba(48,44,36,.3)')
    c.fillStyle = low; c.fillRect(0, H * .62, W, H * .38)
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, R = H * (.08 + r() * .3), g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(50,46,36,.2)' : 'rgba(228,230,226,.22)'); g.addColorStop(1, 'rgba(90,84,70,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  }
  board(o, 1.16, .38, 1024, 247, (c, W, H, r) => {
    face(c, W, H, r, '#c2c8cc')
    c.strokeStyle = '#64686a'; c.lineWidth = 9; c.strokeRect(9, 9, W - 18, H - 18)
    // Brush characters leaning with a little skew, cut rather than round at the ends.
    for (const [t, x, y] of [['\u{5927}', 146, 180], ['\u{773e}', 378, 184], ['\u{8a3a}', 644, 182], ['\u{6240}', 884, 186]] as const) {
      c.save(); c.translate(x, y); c.transform(1, -.05, -.08, 1, 0, 0); word(c, t, 0, 0, 226, 16); c.restore()
    }
    word(c, '\u{798f}', 526, 80, 68, 3); word(c, '\u{5229}', 510, 286, 68, 3)
    weather(c, W, H, r)
    speckle(c, W, H, 900, 248, 'rgba(190,196,200,.2)')
    age(c, W, H, r, 60, 'rgba(50,56,60,.07)')
  }, .03, '#4a4c4c', -.036, .05)
  const behind = (w: number, h: number, x: number, y: number, seed: number, text: string, size: number, step: number, from: number) => {
    const W = Math.round(w * 800), H = Math.round(h * 800)
    sheet(o, canvasMap(W, H, c => {
      face(c, W, H, random(seed), '#aeb4b8')
      ;[...text].forEach((t, i) => word(c, t, from + i * step, H / 2, size, 3))
      weather(c, W, H, random(seed + 40))
    }), w, h, x, y, .004, .04)
  }
  behind(.96, .1, -.11, .232, 271, '\u{6bd2}\u{6027}\u{75c5}\u{76ae}\u{819a}\u{98a8}\u{6fd5}\u{5c08}\u{6cbb}\u{91ab}\u{751f}', 54, 68, 36)
  behind(.27, .2, .565, .185, 272, '\u{6280}\u{7259}', 138, 136, 108)
  behind(.44, .12, -.42, -.232, 273, '\u{82f1}\u{9322}\u{897f}', 80, 112, 60)
  behind(.36, .09, .06, -.228, 274, '\u{5c0f}\u{5152}\u{79d1}', 58, 82, 58)
  box(o, [-.08, .305, .03], [1.16, .036, .05], '#141414')
  for (const x of [-.56, .43]) for (let i = 0; i < 5; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.012, .0032, 5, 10), new T.MeshStandardMaterial({ color: '#242424', roughness: .6 }))
    link.position.set(x, .285 - i * .02 - (x > 0 ? .008 : 0), .045); link.rotation.y = i % 2 ? Math.PI / 2 : 0
    link.scale.y = 1.3; o.add(link)
  }
}

// A column of crooked letter boxes and a slotted meter cupboard on a board.
function letterBoxes(o: T.Group) {
  const r = random(251)
  box(o, [0, 0, .006], [.34, .94, .012], '#22242a')
  // Two hooded steel letter boxes, one above the other (P10).
  const skin = (label: string, seed: number) => canvasMap(256, 384, c => {
    const q = random(seed)
    c.fillStyle = '#4c515c'; c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? 'rgba(25,26,34,.2)' : 'rgba(160,166,180,.16)'; c.beginPath(); c.ellipse(q() * 256, q() * 384, 4 + q() * 30, 6 + q() * 50, 0, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(18,18,24,.75)'; c.lineWidth = 7; c.strokeRect(10, 12, 236, 360); c.strokeRect(26, 30, 204, 324)
    c.fillStyle = '#0e0f13'; c.fillRect(56, 76, 144, 16)
    c.fillStyle = 'rgba(215,218,228,.55)'; c.fillRect(56, 94, 144, 5)
    ;[...label].forEach((t, i) => ink(c, t, 68 + i * 44, 226, 46, q, '#b4b7c0', 1, .06))
    c.fillStyle = '#131319'
    for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(84 + i * 30, 292 + k * 28, 8, 0, 7); c.fill() }
    age(c, 256, 384, q, 500, 'rgba(20,14,10,.2)')
  })
  for (const [y, label, seed] of [[.215, '\u{4fe1}\u{7bb1}', 252], [-.215, '17\u{865f}', 253]] as const) {
    box(o, [0, y, .032], [.27, .37, .05], '#4b505b')
    sheet(o, skin(label, seed), .26, .36, 0, y, .059)
    // Sloped hood with a lit lip and the shadow it throws.
    box(o, [0, y + .2, .055], [.31, .036, .09], '#646a76').rotation.x = .5
    box(o, [0, y + .172, .075], [.3, .014, .035], '#191a20')
    for (const x of [-.11, .11]) box(o, [x, y - .15, .062], [.016, .016, .008], '#2a2b30')
  }
  // Hasp, staple and padlock on the lower box.
  box(o, [.09, -.2, .07], [.085, .032, .014], '#2c2b2c')
  box(o, [.125, -.222, .074], [.02, .05, .016], '#8d8a80')
  box(o, [.125, -.285, .078], [.05, .062, .026], '#5d5748')
  wire(o, [[.11, -.255, .078], [.112, -.228, .08], [.138, -.228, .08], [.14, -.255, .078]], .005, '#b4b0a4')
  for (const x of [-.163, .165]) rod(o, [x, -.47, .03], [x + (r() - .5) * .01, .47, .03], .01, '#3b3d44')
}

// Old pale paint flaking off a damp wall, between a door post and a drain pipe (P34). The paint thins
// into the wall finish around it, so it never reads as a sheet stuck on.
function flaked(o: T.Group) {
  const W = 384, H = 896
  const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
  }
  const fbm = (x: number, y: number) => noise(x, y) * .5 + noise(x * 2.1 + 5, y * 2.1) * .27 + noise(x * 4.7, y * 4.7 + 2) * .15 + noise(x * 11, y * 11) * .08
  const relief = document.createElement('canvas'); relief.width = W; relief.height = H
  const rc = relief.getContext('2d')!, heights = rc.createImageData(W, H)
  const map = canvasMap(W, H, c => {
    const img = c.createImageData(W, H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, t = y / H
      const paint = fbm(x / 46 + 3, y / 58), bare = fbm(x / 62 + 11, y / 80 + 4), dark = fbm(x / 34 + 23, y / 30), fine = noise(x / 2.6, y / 2.6)
      // Pale paint, grey undercoat where it has lifted, and dark holes gathered in the upper third.
      let tone = [170, 172, 168], level = 190
      const mix = (to: number[], l: number, k: number) => { tone = tone.map((v, n) => v + (to[n] - v) * k); level += (l - level) * k }
      const ragged = (noise(x / 5, y / 6) - .5) * .09 + (fine - .5) * .05
      mix([124, 125, 120], 130, 1 - T.MathUtils.smoothstep(paint + ragged, .43, .5))
      mix([86, 87, 82], 90, 1 - T.MathUtils.smoothstep(bare + ragged, .35, .43))
      const upper = Math.exp(-(((t - .24) / .13) ** 2))
      mix([40, 41, 38], 40, T.MathUtils.smoothstep(dark + upper * .2 + ragged, .69, .77) * .9)
      // Soot and mould mottled over everything, in broad clouds and in small spots.
      mix([72, 74, 68], level, T.MathUtils.smoothstep(fbm(x / 21 + 41, y / 26), .45, .72) * .55)
      mix([34, 35, 30], level, T.MathUtils.smoothstep(noise(x / 4.5 + 7, y / 4.5) * .6 + fbm(x / 70, y / 90 + 9) * .5, .66, .8) * .7)
      const damp = T.MathUtils.smoothstep(t + (paint - .5) * .5, .62, .98)
      const run = noise(x / 9, y / 190) > .66 ? .84 : 1
      const shade = (.78 + .44 * fbm(x / 15, y / 19) + (fine - .5) * .28) * run * (1 - .38 * damp)
      img.data[i] = tone[0] * shade; img.data[i + 1] = tone[1] * shade; img.data[i + 2] = tone[2] * shade * (1 - .04 * damp)
      const edge = Math.min(x / W, 1 - x / W) * 4.5 + Math.min(t, 1 - t) * 0
      img.data[i + 3] = 255 * T.MathUtils.smoothstep(edge + (paint - .5) * 1.9 + (fine - .5) * .3, .1, .75) * T.MathUtils.smoothstep(t + (bare - .5) * .2, 0, .08)
      heights.data[i] = heights.data[i + 1] = heights.data[i + 2] = level + fine * 34; heights.data[i + 3] = 255
    }
    c.putImageData(img, 0, 0)
  })
  rc.putImageData(heights, 0, 0)
  const bump = new T.CanvasTexture(relief)
  const wall = new T.Mesh(new T.PlaneGeometry(.92, 2.2), new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: .88, transparent: true, depthWrite: false }))
  wall.position.set(0, -.08, .007); o.add(wall)
  // The fittings that frame it: a dark door post, a drain pipe, fuse boxes with their wires, a barred vent.
  box(o, [-.47, -.1, .025], [.075, 2.2, .05], '#2b2a26')
  box(o, [-.4, -.1, .012], [.022, 2.2, .024], '#55534a')
  for (const y of [-.8, -.1, .55]) box(o, [-.43, y, .055], [.02, .09, .012], '#6e6a5c')
  rod(o, [.42, -1.2, .06], [.41, 1.05, .06], .032, '#45463f')
  rod(o, [.34, -1.2, .03], [.345, 1.05, .03], .011, '#2c2d29')
  for (const y of [-.85, -.2, .45, .9]) box(o, [.415, y, .045], [.11, .028, .07], '#33332d')
  for (const [x, y, w, h] of [[.27, .26, .1, .17], [.29, .07, .09, .14], [.22, -.06, .07, .09]]) {
    box(o, [x, y, .035], [w, h, .06], '#4a473d'); box(o, [x, y + h / 2 + .008, .04], [w + .016, .016, .075], '#23221e')
    box(o, [x, y - .01, .07], [w * .4, h * .35, .014], '#8b8572')
    rod(o, [x, y + h / 2, .05], [x + .05, .9, .03], .005, '#1d1c18')
    rod(o, [x, y - h / 2, .05], [x - .02, y - .38, .02], .005, '#1d1c18')
  }
  // Torn paper and a ragged patch of fallen plaster, off centre as in the photo.
  for (const [x, y, w, h, tone] of [[-.14, .34, .17, .13, '#2d2e2a'], [-.07, .27, .08, .09, '#24251f'], [-.2, .2, .07, .15, '#3c3d37'], [.03, .55, .11, .15, '#b9bab2'], [-.25, -.42, .09, .13, '#a9a99f']] as const) {
    const s = new T.Shape(), n = 11
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, k = .55 + Math.abs(Math.sin(i * 7.3 + x * 40)) * .5
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w / 2 * k, Math.sin(a) * h / 2 * k)
    }
    const patch = new T.Mesh(new T.ShapeGeometry(s), new T.MeshStandardMaterial({ color: tone, roughness: .95 }))
    patch.position.set(x, y, .009); o.add(patch)
  }
  box(o, [.2, .8, .012], [.24, .34, .024], '#1b1a16')
  for (const x of [.11, .17, .23, .29]) rod(o, [x, .63, .04], [x, .97, .04], .007, '#66665c')
  for (const y of [.63, .8, .97]) box(o, [.2, y, .04], [.27, .02, .02], '#5d5c52')
}

export const studySpots = {
  flaked: { side: 1, face: .96, y: 1.22, z: -5.02, build: flaked },
  notice1: { side: 1, face: .97, y: 1.6, z: -.3, build: ratBait },
  notice2: { side: 1, face: .8, y: 1.58, z: 2.115, build: noTrespass },
  shopPanel: { side: 1, face: .77, y: 1.7, z: 1.7, build: shopAndBox },
  boxes: { side: 1, face: .96, y: 1.5, z: -10.5, build: letterBoxes },
  cola: { side: 1, face: .91, y: 2.02, z: .72, build: colaFascia },
  tobacco: { side: 1, face: .99, y: 1.82, z: 3.45, build: tobaccoBox },
  dentist: { side: -1, face: .97, y: 2.24, z: -5.9, build: dentistName },
  toothpaste: { side: 1, face: .74, y: 1.5, z: -5.6, build: toothpaste },
  advert: { side: -1, face: .88, y: 1.55, z: -1.965, build: (o: T.Group) => { wallAdvert(o); o.scale.set(.9, .9, 1) } },
  yellow: { side: 1, face: .75, y: 2.2, z: 4.3, build: yellowBoard },
  eating: { side: -1, face: .97, y: 1.75, z: -5.95, build: eatingAndBlade },
  clinic: { side: 1, face: .97, y: 2.05, z: -1.45, build: clinicBoard },
  window1: { side: -1, face: .83, y: 1.55, z: 6.45, build: alleyWindow(barred, 11) },
  window2: { side: -1, face: .97, y: 1.55, z: -.35, build: alleyWindow(steelWin, 12) },
  window3: { side: 1, face: .85, y: 1.52, z: 4.95, build: alleyWindow(grille, 13) },
  window4: { side: 1, face: .85, y: 1.5, z: 6.05, build: alleyWindow(timber, 14) },
  window5: { side: -1, face: .83, y: 1.55, z: 4.75, build: alleyWindow(louvre, 15) },
  notice7: { side: -1, face: .97, y: 1.6, z: -4.26, build: redNotice },
  chalk: { side: -1, face: .83, y: 1.42, z: 5.75, build: chalkNumber },
  calendar: { side: -1, face: .87, y: 1.62, z: -7.34, build: calendar },
  column: { side: -1, face: .87, y: 1.45, z: -9.6, build: doorColumn },
  shrine: { side: 1, face: .96, y: 1.93, z: -8.4, build: shrine },
  casement: { side: 1, face: .96, y: 2.05, z: -9.05, build: casement },
}

export function laneStudies(g: T.Group, scene: T.Scene) {
  for (const s of Object.values(studySpots)) {
    const relief = new T.Group()
    s.build(relief)
    flush(relief)
    hang(g, s.side, s.face, s.y, s.z).add(relief)
  }
  if (import.meta.env.DEV) studyCamera(scene)
}

// Capture only: ?study=name[,distance[,light[,degrees]]] looks at one study object, square on or from the side.
function studyCamera(scene: T.Scene) {
  // Capture only: ?look=x,y,z,tx,ty,tz,fov[,light] frames a reference crop; the fill is cool and sits by the camera.
  const look = new URLSearchParams(location.search).get('look')?.split(',').map(Number)
  if (look) {
    const [x, y, z, tx, ty, tz, fov, fill] = look
    if (fill) {
      const lamp = new T.PointLight('#cdd8ec', fill, 5)
      lamp.position.set(x, y + .5, z)
      scene.add(lamp)
    }
    scene.onBeforeRender = (_r, _s, camera) => {
      const k = camera as T.PerspectiveCamera
      k.position.set(x, y, z); k.near = .1; k.lookAt(tx, ty, tz); k.fov = fov
      k.updateProjectionMatrix(); k.updateMatrixWorld()
    }
    return
  }
  const [name, distance, light, turn] = (new URLSearchParams(location.search).get('study') ?? '').split(',')
  if (!Object.hasOwn(studySpots, name)) return
  const s = studySpots[name as keyof typeof studySpots]
  if (+light) {
    const fill = new T.PointLight('#ffe6c6', +light, 3)
    fill.position.set(s.side * (s.face - .6), s.y + .45, s.z + .2)
    scene.add(fill)
  }
  scene.onBeforeRender = (_r, _s, camera) => {
    const k = camera as T.PerspectiveCamera
    const d = +distance || 1
    k.position.set(s.side * (s.face - d), s.y, s.z + d * Math.tan((+turn || 0) * Math.PI / 180))
    k.near = Math.max(.1, d / Math.cos((+turn || 0) * Math.PI / 180) - 1.1)
    k.lookAt(s.side * s.face, s.y, s.z)
    k.fov = 45
    k.updateProjectionMatrix()
    k.updateMatrixWorld()
  }
}
