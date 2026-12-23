import { warningZ, westRecess } from './plan'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { laneWindow, type LaneWindow } from '../../../../components/architecture/lane-windows'
import { frostedCasement } from '../../../../components/architecture/frosted-casement'
import { letterBoxes as letterBoxParts } from '../../../../components/architecture/letter-boxes'
import { flush } from './lane-surfaces'
import { weather } from '../../../../materials/weathering'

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
    c.fillStyle = '#5c5268'; c.fillRect(0, 0, 256, 760)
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
    // Brushed twice, a finger apart, so the strokes stand as heavy as P24's.
    for (const dx of [0, 4]) column('\u{5149}\u{660e}\u{8857}13\u{865f}', 96 + dx, 176, 140, 116)
    column('\u{5167}\u{9032}\u{8d70}\u{5eca}\u{8f49}\u{5de6}', 190, 130, 56, 62)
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
  const grimed = canvasMap(128, 128, c => {
    const r = random(91)
    c.fillStyle = '#383a31'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 40; i++) { const x = r() * 128, y = r() * 128, R = 6 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(10,10,6,.5)' : 'rgba(132,130,108,.3)'); g.addColorStop(1, 'rgba(40,40,30,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(8,8,6,' + r() * .35 + ')'; c.fillRect(r() * 128, r() * 90, 1 + r() * 3, 12 + r() * 60) }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.45)' : 'rgba(190,190,170,.25)'; c.fillRect(r() * 128, r() * 128, 1.5, 1.5) }
  })
  // The studied steel casement (P13): the lowest light runs wide under a leaf swung out into the lane.
  const set = new T.Group()
  frostedCasement(set, { height: 1.42 })
  // In the lane the glass takes little light: the open leaf is dim and the steel nearly black.
  set.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.isMeshStandardMaterial) return
    const dim = m.clone()
    if (m.emissiveMap) { const leaf = m.emissiveIntensity < .2; dim.color.multiplyScalar(.46); dim.emissiveIntensity *= .24
      // The open leaf is seen from its grimed side, smooth and muddy.
      if (leaf) { dim.map = grimed; dim.emissiveMap = null; dim.color.set('#ffffff'); dim.emissive.set('#000000') }
    } else if (m.metalness > .2) dim.color.set('#151a14')
    else dim.color.multiplyScalar(.45)
    mesh.material = dim
  })
  set.position.set(.14, -.68, .024)
  set.scale.z = .6
  o.add(set)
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
  // Writes depth where there is paint, so a tap finds the lettering.
  const paint = new T.Mesh(new T.PlaneGeometry(.6, .68), new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .05, roughness: .9 }))
  paint.position.z = .005
  o.add(under, paint)
  o.scale.set(.76, .76, 1) // fits the pier beside the toilet doorway
}

// A chalked lot number on a blue-grey painted plate, drawn in the cutout's 580 by 360 pixels.
// Cut a ragged, chipped outline into a painted canvas.
function tornEdge(c: CanvasRenderingContext2D, w: number, h: number, bite: number, seed: number) {
  const r = random(seed)
  c.globalCompositeOperation = 'destination-out'
  for (const [length, at] of [[w, (t: number) => [t, 0]], [w, (t: number) => [t, h]], [h, (t: number) => [0, t]], [h, (t: number) => [w, t]]] as const)
    for (let t = 0; t < length; t += 3) {
      const [x, y] = at(t)
      c.beginPath(); c.arc(x, y, 1 + bite * (.25 + r() * .5 + (r() < .04 ? r() * 2 : 0)), 0, 7); c.fill()
    }
  for (let i = 0; i < 90; i++) { c.beginPath(); c.arc(r() * w, r() * h, r() * r() * 4, 0, 7); c.fill() }
  c.globalCompositeOperation = 'source-over'
}
function chalkNumber(o: T.Group) {
  const map = canvasMap(580, 360, c => {
    const r = random(95)
    c.fillStyle = '#54617f'; c.fillRect(0, 0, 580, 360)
    for (let i = 0; i < 80; i++) { const x = r() * 580, y = r() * 360, R = 20 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(40,52,84,.2)' : 'rgba(118,132,158,.16)'); g.addColorStop(1, 'rgba(84,97,127,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    speckle(c, 580, 360, 1100, 96, 'rgba(150,164,186,.1)')
    // Scrapes and old brush marks in the paint.
    for (let i = 0; i < 260; i++) { const x = r() * 580, y = r() * 360, up = r() < .8; c.strokeStyle = r() < .6 ? 'rgba(160,176,200,.22)' : 'rgba(22,28,46,.3)'; c.lineWidth = .5 + r() * 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (up ? (r() - .5) * 4 : 6 + r() * 26), y + (up ? 6 + r() * 34 : (r() - .5) * 8)); c.stroke() }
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
    c.filter = 'blur(.5px)'
    c.lineCap = 'round'
    // Chalk strokes traced as points on the cutout three times its size; the line swells and breaks with pressure.
    const stroke = (p: number[], w = 7) => {
      const P: number[][] = []
      for (let i = 0; i < p.length; i += 2) P.push([40 + p[i] / 3, 150 + p[i + 1] / 3])
      const at = (i: number) => P[Math.max(0, Math.min(P.length - 1, i))]
      for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 8; k++) {
        const spot = (t: number) => [0, 1].map(d => { const a = at(i - 1)[d], b = at(i)[d], e = at(i + 1)[d], f = at(i + 2)[d]; return .5 * (2 * b + (e - a) * t + (2 * a - 5 * b + 4 * e - f) * t * t + (3 * b - a - 3 * e + f) * t * t * t) })
        const u = (i + k / 8) / (P.length - 1), from = spot(k / 8), to = spot((k + 1) / 8)
        const wide = w * (.55 + .8 * Math.sin(Math.PI * (.12 + u * .76))) * (.8 + r() * .4)
        const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1
        // Chalk catches on the ridges of the paint: grains, heaviest along the two edges of the stroke.
        for (let n = 0; n < wide * len * .85; n++) {
          const t = r(), side = r() < .75 ? (r() < .5 ? -1 : 1) * (.28 + r() * .28) : (r() - .5) * .6
          c.fillStyle = 'rgba(214,214,200,' + (.3 + r() * .65) + ')'
          c.fillRect(from[0] + dx * t - dy / len * side * wide, from[1] + dy * t + dx / len * side * wide, .8 + r() * 1.4, .8 + r() * 1.4)
        }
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
    speckle(c, 580, 360, 500, 97, 'rgba(78,90,118,.6)')
    speckle(c, 580, 360, 60, 98, 'rgba(214,212,200,.25)')
    // A brushed patch, not a plate: its edges run out unevenly onto the plaster.
    tornEdge(c, 580, 360, 9, 131)
  })
  sheet(o, map, .36, .225, 0, 0, .006)
  // Brush ridges and chalk stand proud of the plaster.
  const patch = (o.children[o.children.length - 1] as T.Mesh).material as T.MeshStandardMaterial
  patch.bumpMap = map; patch.bumpScale = 2.5
  // What is left of a pasted slip under the patch: its print washed out, its corners torn away. The wording is invented.
  const slip = canvasMap(468, 120, c => {
    const r = random(132)
    c.fillStyle = '#b9b29a'; c.fillRect(0, 0, 468, 120)
    for (let i = 0; i < 70; i++) { const x = r() * 468, y = r() * 120, R = 8 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(104,84,48,.3)' : 'rgba(226,222,206,.4)'); g.addColorStop(1, 'rgba(150,140,110,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    c.fillStyle = 'rgba(96,36,24,.5)'; c.textAlign = 'center'; c.font = 'bold 54px ' + han
    c.fillText('\u{6c34}\u{96fb}\u{7dad}\u{4fee}', 222, 72)
    c.font = '26px Arial'; c.fillStyle = 'rgba(40,36,30,.55)'; c.fillText('3-82 6174', 236, 104)
    speckle(c, 468, 120, 700, 133, 'rgba(70,58,36,.35)')
    speckle(c, 468, 120, 260, 134, 'rgba(232,228,214,.5)')
    tornEdge(c, 468, 120, 14, 135)
  })
  const paper = new T.Group()
  paper.position.set(.063, -.117, .009); paper.rotation.z = -.035; o.add(paper)
  sheet(paper, slip, .234, .06, 0, 0, 0)
}

// The finish of the wall a study sits on, found by looking, so a window takes its colour wherever it is put.
function wallBehind(g: T.Group, side: number, y: number, z: number) {
  g.updateMatrixWorld(true)
  const ray = new T.Raycaster(new T.Vector3(0, y, z), new T.Vector3(side, 0, 0))
  for (const { object } of ray.intersectObjects(g.children)) {
    const m = object as T.Mesh<T.BoxGeometry, T.Material>
    if (m.geometry.parameters?.height > 2) return m.material
  }
}

// The head-height windows of the lane studies (windows-1, 3, 4 and 5), in the wall's own finish.
function alleyWindow(kind: LaneWindow, seed: number) {
  return (o: T.Group, wall?: T.Material) => laneWindow(o, kind, { wall: wall!, seed })
}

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
  sheet(o, map, w, h, x, y, .0052, .2) // the hang sits 4 mm inside the wall face
}

// A bare pasted notice: no frame, nails or thickness, only a slight lean.
function paper(o: T.Group, w: number, h: number, px: number, seed: number, paint: (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => void, tilt: number, glow: number) {
  const H = Math.round(px * h / w), part = new T.Group(); part.rotation.z = tilt; o.add(part)
  sheet(part, canvasMap(px, H, c => paint(c, px, H, random(seed))), w, h, 0, 0, .008, glow)
}

const ratBait = (o: T.Group) => { backing(o, .58, .42, 0, 0, 203); paper(o, .48, .31, 640, 201, (c, W, H, r) => {
  c.fillStyle = '#dbe5e2'; c.fillRect(0, 0, W, H)
  // Uneven paste behind the sheet: a few broad, pale damp patches.
  for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, R = 30 + r() * 110, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(150,170,168,.13)' : 'rgba(250,250,238,.3)'); g.addColorStop(1, 'rgba(200,210,205,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  c.filter = 'blur(1px)'
  c.save(); c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
  const sans = 'px Arial, Helvetica, sans-serif'
  const head = (t: string, x: number, y: number, size: number, color: string, width: number, heavy: number) => { print(c, t, x, y, 'bold ' + size + sans, color, width); c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(t, x, y, width) }
  head('URBAN SERVICES DEPARTMENT', 368, 46, 32, '#1f2230', 468, 1.2)
  head('WARNING', 366, 99, 60, '#b23527', 286, 2.4)
  head('POISONOUS RAT-BAIT', 364, 138, 28, '#1f2230', 318, 1)
  head('IS BEING LAID IN THIS VICINITY', 367, 172, 27, '#1f2230', 454, 1)
  const row = (t: string, y: number, size: number, step: number, color: string, heavy = 1) => [...t].forEach((g, i) => { const x = 356 + (i - (t.length - 1) / 2) * step; print(c, g, x, y, 'bold ' + size + 'px ' + han, color, size); c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(g, x, y, size) })
  c.restore()
  c.filter = 'none'; for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(90,110,106,.13)' : 'rgba(255,255,244,.35)'; c.fillRect(r() * W, r() * H, 2, 2) }
  // The Chinese goes over the grain so it stays as dark as the English.
  c.filter = 'blur(.8px)'; c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
  row('\u{5e02}\u{653f}\u{7e3d}\u{7f72}', 234, 31, 56, '#161720', 1.3)
  row('\u{8b66}\u{544a}', 299, 53, 154, '#a52c1c', 3)
  row('\u{6b64}\u{5730}\u{9644}\u{8fd1}\u{5df2}\u{653e}\u{7f6e}', 350, 32, 74, '#161720', 1.3)
  row('\u{6709}\u{6bd2}\u{9f20}\u{990c}', 392, 32, 66, '#161720', 1.3)
  c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'
}, .015, .22); o.scale.set(.9, .9, 1) }

const noTrespass = (o: T.Group) => { backing(o, .5, .52, 0, 0, 209); paper(o, .36, .41, 560, 207, (c, W, H, r) => {
  c.fillStyle = '#dae4e1'; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 20; i++) { const x = r() * W, y = r() * H, R = 40 + r() * 120, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(150,170,168,.12)' : 'rgba(250,250,238,.32)'); g.addColorStop(1, 'rgba(200,210,205,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  c.filter = 'blur(1px)'
  const serif = 'px "Times New Roman", serif'
  const line = (t: string, x: number, y: number, size: number, color: string, width: number, heavy: number) => { print(c, t, x, y, 'bold ' + size + 'px ' + han, color, width); if (heavy) { c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(t, x, y, width) } }
  c.save(); c.translate(284, 140); c.rotate(.035)
  line('\u{4e0d}\u{5f97}\u{64c5}\u{9032}', 0, 0, 74, '#a2473d', 308, 0); c.restore()
  c.save(); c.translate(278, 272); c.rotate(.02)
  line('\u{672c}\u{5ec8}\u{5b87}\u{7531}\u{5c08}\u{8cac}\u{4e8b}\u{52d9}\u{8655}\u{7ba1}\u{7406}', -2, -13, 22, '#252b38', 324, .8)
  line('\u{9592}\u{96dc}\u{4eba}\u{7b49}\u{ff0c}\u{9055}\u{8005}\u{5fc5}\u{7a76}', 2, 17, 22, '#252b38', 320, .8); c.restore()
  c.save(); c.translate(272, 384); c.rotate(.05)
  print(c, 'NO TRESPASSING', 0, 0, 'italic bold 52' + serif, '#8f2219', 404); c.restore()
  c.save(); c.translate(246, 468); c.rotate(.045)
  print(c, 'Premises Under Management of', 0, 0, 'italic 28' + serif, '#59606b', 374)
  print(c, 'SPECIAL DUTIES OFFICE', 8, 42, '28' + serif, '#4b515c', 330)
  print(c, 'BLOCK 12, LOK FU', 4, 78, '28' + serif, '#4b515c', 260); c.restore()
  // Fine foxing, thick over the middle of the sheet and thin towards the edges.
  c.filter = 'blur(.5px)'
  for (let i = 0; i < 520; i++) { const x = W / 2 + (r() + r() - 1) * W * .5, y = H * .36 + (r() + r() + r() - 1.5) * H * .42; c.fillStyle = 'rgba(150,86,34,' + (.45 + r() * .55) + ')'; c.beginPath(); c.arc(x, y, .8 + r() * r() * r() * 3.8, 0, 7); c.fill() }
  // A faint crest stamp at the foot, where a string is tied.
  c.filter = 'blur(1.6px)'; c.fillStyle = 'rgba(62,70,86,.55)'
  c.beginPath(); c.moveTo(478, 520); c.lineTo(496, 568); c.lineTo(510, 578); c.lineTo(504, 596); c.lineTo(456, 594); c.lineTo(462, 574); c.closePath(); c.fill()
  for (let i = 0; i < 110; i++) { c.fillStyle = i % 3 ? 'rgba(52,58,74,.3)' : 'rgba(230,236,232,.55)'; c.fillRect(456 + r() * 52, 530 + r() * 64, 2 + r() * 5, 2 + r() * 4) }
  c.filter = 'none'; for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(90,110,106,.12)' : 'rgba(255,255,244,.35)'; c.fillRect(r() * W, r() * H, 2, 2) }
}, -.068, .2)
  wire(o, [[.118, -.168, .011], [.142, -.19, .013], [.152, -.212, .012], [.166, -.217, .011], [.157, -.196, .013], [.13, -.178, .012]], .0026, new T.MeshStandardMaterial({ color: '#e4e6de', emissive: '#8a8c84', roughness: .9 })) }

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

// Two hooded steel letter boxes beside a gate post (P10).
function letterBoxes(o: T.Group) {
  // The dark rough jamb they are fixed to, then the gate frame to the right.
  const jamb = canvasMap(128, 768, c => {
    const r = random(74)
    c.fillStyle = '#35343c'; c.fillRect(0, 0, 128, 768)
    for (let i = 0; i < 1600; i++) { c.fillStyle = i % 3 ? 'rgba(10,9,14,.45)' : 'rgba(150,150,172,.3)'; c.beginPath(); c.ellipse(r() * 128, r() * 768, 1 + r() * r() * 4, 1 + r() * r() * 11, r() * .6 - .3, 0, 7); c.fill() }
    const dark = c.createLinearGradient(0, 0, 128, 0); dark.addColorStop(0, 'rgba(160,160,184,.28)'); dark.addColorStop(.45, 'rgba(0,0,0,0)'); dark.addColorStop(1, 'rgba(4,4,8,.7)'); c.fillStyle = dark; c.fillRect(0, 0, 128, 768)
    // Rubbed pale where shoulders brush past above the boxes.
    const rub = c.createRadialGradient(34, 190, 4, 34, 190, 110); rub.addColorStop(0, 'rgba(170,170,192,.45)'); rub.addColorStop(1, 'rgba(170,170,192,0)'); c.fillStyle = rub; c.fillRect(0, 70, 128, 240)
  })
  const back = new T.Mesh(new T.BoxGeometry(.37, 1.7, .012), new T.MeshStandardMaterial({ map: jamb, bumpMap: jamb, bumpScale: 3, roughness: .8 }))
  back.position.set(.03, 0, -.006); o.add(back)
  const set = new T.Group(); set.scale.x = 1.25; o.add(set)
  letterBoxParts(set, { label: '17\u{865f}' })
  // No chalk figure on this jamb.
  set.children.filter(part => part.position.y > .45 && part.position.x < 0).forEach(part => set.remove(part))
  // Years of soot on the steel.
  set.traverse(child => {
    const mesh = child as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.isMeshStandardMaterial) return
    const dim = m.clone(); dim.color.multiplyScalar(.9); dim.color.b *= 1.04; mesh.material = dim
  })
}

export const studySpots = {
  notice1: { side: -1, face: 1.5, y: 1.62, z: warningZ, build: ratBait },
  notice2: { side: 1, face: .8, y: 1.58, z: 2.115, build: noTrespass },
  shopPanel: { side: 1, face: .97, y: 1.7, z: -.3, build: shopPanel },
  boxes: { side: 1, face: .96, y: 1.5, z: -10.5, build: letterBoxes, proud: .09 },
  advert: { side: -1, face: .88, y: 1.55, z: -1.965, build: (o: T.Group) => { wallAdvert(o); o.scale.set(.9, .9, 1) } },
  window1: { side: -1, face: 1.5, y: 1.55, z: -13.4, build: alleyWindow('barred', 11), wall: true },
  window3: { side: 1, face: 1.5, y: 1.52, z: -14.2, build: alleyWindow('grille', 13), wall: true },
  window4: { side: 1, face: 1.5, y: 1.5, z: -16.4, build: alleyWindow('timber', 14), wall: true },
  window5: { side: -1, face: 1.5, y: 1.55, z: -15.6, build: alleyWindow('shutter', 15), wall: true },
  notice7: { side: -1, face: .97, y: 1.6, z: -4.26, build: redNotice },
  chalk: { side: -1, face: 1.396, y: .5, z: 5.0, build: chalkNumber },
  // Indoors, on the noodle workshop's back wall: a grocer's gift to a customer.
  calendar: { side: 1, face: 6.88, y: 1.92, z: -2.3, build: calendar },
  column: { side: -1, face: .87, y: 1.65, z: westRecess.door - .81, build: doorColumn },
  shrine: { side: 1, face: .96, y: 1.93, z: -8.4, build: shrine },
  casement: { side: 1, face: .96, y: 2.05, z: -9.05, build: casement, proud: .2 },
}

const studyIds: Record<keyof typeof studySpots, string> = {
  notice1: 'poster-ratbait', notice2: 'poster-no-trespassing', shopPanel: 'lane-sign-lo-heung-chai',
  boxes: 'lane-letter-boxes', advert: 'lane-sign-bonesetter', window1: 'lane-window-barred', window3: 'lane-window-grille',
  window4: 'lane-window-timber', window5: 'lane-window-louvre', notice7: 'poster-well-water', chalk: 'lane-chalk-number',
  calendar: 'poster-calendar', column: 'lane-sign-door-13', shrine: 'lane-shrine', casement: 'lane-casement',
}

export function laneStudies(g: T.Group, scene: T.Scene) {
  for (const [name, s] of Object.entries(studySpots)) {
    const relief = new T.Group()
    if ('wall' in s) {
      // A window stands its own sill off the wall (14 cm, above head-clear of the walking line), so it is not flattened.
      const wall = wallBehind(g, s.side, s.y, s.z)
      if (!wall || Array.isArray(wall)) continue
      s.build(relief, wall)
      weather(relief, { grime: .8, wet: .4, keep: wall })
    } else {
      s.build(relief)
      flush(relief, 'proud' in s ? s.proud : undefined)
      if (name === 'boxes') weather(relief)
    }
    hang(g, s.side, s.face, s.y, s.z).add(tag(relief, studyIds[name as keyof typeof studySpots]))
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
