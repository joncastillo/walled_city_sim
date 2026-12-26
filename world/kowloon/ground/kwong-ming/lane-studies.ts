import { chalkStroke } from '../../../../components/signs/chalk-writing'
import { dogEar, loosen } from '../../../../components/signs/pasted-paper'
import { warningZ, westRecess } from './plan'
import { tag } from '../../../../engine/tag'
import { ratBait, noTrespass, speckle, print } from '../../../../components/signs/notice/posted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { laneWindow, type LaneWindow } from '../../../../components/architecture/lane-windows'
import { selfLight } from '../../../../components/architecture/self-light'
import { frostedCasement } from '../../../../components/architecture/frosted-casement'
import { letterBoxes as letterBoxParts } from '../../../../components/architecture/letter-boxes'
import { flush } from './lane-surfaces'
import { laneDetails } from './lane-details'
import { lightboxCase } from '../../../../components/signs/lightbox-case'
import { wallShrine } from '../../../../components/household/shrine/wall'
import { doorWriting } from '../../../../components/signs/door-column'
import { wellWall, wellWriting } from '../../../../components/signs/well-notice'
import panelFaceUrl from './art/lo-heung-chai.webp?url'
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

function calendar(o: T.Group) {
  const art = (c: CanvasRenderingContext2D) => {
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
  }
  // A card backing with the dealer's name, and on it the pad of days still to be torn off.
  box(o, [0, 0, .002], [.272, .502, .004], '#6a5636')
  sheet(o, canvasMap(384, 720, art), .27, .5, 0, 0, .0045)
  for (let i = 0; i < 6; i++) {
    const skew = [0, .0016, -.0012, .0022, -.0006, .001][i]
    box(o, [skew, -.0795 - skew * .5, .0062 + i * .0028], [.254, .338, .0022], i % 2 ? '#8a8570' : '#b6b098')
  }
  // Stubs of the days already gone, left ragged under the staples.
  const q = random(64)
  for (let i = 0; i < 17; i++) {
    const h = .004 + q() * .012
    box(o, [-.12 + i * .015, .083 - h / 2, .0235 + q() * .001], [.011 + q() * .004, h, .0008], '#c9c4a8')
  }
  box(o, [0, .085, .0238], [.262, .007, .004], '#5a5750')
  for (const x of [-.075, .075]) box(o, [x, .085, .0262], [.028, .004, .002], '#a8a498')
  box(o, [0, .254, .006], [.012, .012, .012], '#4a4a44')
  rod(o, [-.05, .226, .012], [0, .257, .012], .0016, '#5a2a22')
  rod(o, [.05, .226, .012], [0, .257, .012], .0016, '#5a2a22')
  // The top page last, so it is the one that cockles.
  sheet(o, canvasMap(384, 494, c => { c.translate(0, -226); art(c) }), .254, .336, 0, -.08, .0235)
}

function doorColumn(o: T.Group) {
  const map = canvasMap(320, 960, c => doorWriting(c, 320, 960))
  // The painted plaster melts into the wall's own at its edges. A little of its own light: the recess is too deep in
  // shade to read the number otherwise.
  const face = new T.Mesh(new T.PlaneGeometry(.34, 1.06), new T.MeshStandardMaterial({
    map, roughness: .92, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 }))
  face.position.z = .006
  o.add(face)
  // The door jamb down the right, to the floor, and the cable that drops past on the left, cleated to the wall.
  box(o, [.192, -.42, .014], [.045, 2.3, .028], '#232033')
  const run = [[-.19, .85], [-.163, .52], [-.158, .3], [-.17, .03], [-.155, -.22], [-.163, -.56], [-.19, -.9], [-.186, -1.55]]
  run.slice(1).forEach(([x, y], i) => rod(o, [run[i][0], run[i][1], .018], [x, y, .018], .007, '#17161a'))
  for (const [x, y] of [[-.158, .3], [-.155, -.22], [-.19, -.9]]) box(o, [x, y, .022], [.034, .018, .022], '#77766c')
}

function casement(o: T.Group) {
  // The studied steel casement (P13): the lowest light runs wide under a leaf swung out into the lane.
  const set = new T.Group()
  frostedCasement(set, { height: 1.42 })
  set.position.set(.14, -.68, .024)
  set.scale.z = .6
  o.add(set)
}

function redNotice(o: T.Group) {
  const map = canvasMap(512, 580, c => wellWriting(c)), wash = canvasMap(512, 580, c => wellWall(c))
  // Old ochre limewash fading into the wall, then the lettering.
  const under = new T.Mesh(new T.PlaneGeometry(.78, .88), new T.MeshStandardMaterial({ map: wash, transparent: true, depthWrite: false, roughness: .95 }))
  under.position.z = .002
  // Writes depth where there is paint, so a tap finds the lettering.
  const paint = new T.Mesh(new T.PlaneGeometry(.6, .68), new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .05, roughness: .9 }))
  paint.position.z = .005
  o.add(under, paint)
  o.scale.set(.76, .76, 1) // fits the pier beside the toilet doorway
}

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
// Thin a painted canvas out along its edges in the dry streaks a wide brush leaves.
function brushedEdge(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = random(seed)
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 1100; i++) {
    // Overlapping bites of uneven depth, longer the way the brush travelled across the top and foot.
    const side = i % 4, across = side < 2, at = r() * (across ? w : h), deep = r() ** 2.2 * (across ? 13 : 10)
    const x = across ? at : side === 2 ? 0 : w, y = across ? (side === 0 ? 0 : h) : at
    c.fillStyle = 'rgba(0,0,0,' + (.5 + r() * .5) + ')'
    c.beginPath(); c.ellipse(x, y, across ? 3 + r() ** 2 * 26 : 1 + deep, across ? 1 + deep : 2 + r() * 8, 0, 0, 7); c.fill()
  }
  c.globalCompositeOperation = 'source-over'
}
// A chalked lot number on a brushed blue-grey patch, drawn in the cutout's 580 by 360 pixels.
function chalkNumber(o: T.Group) {
  const map = canvasMap(580, 360, c => {
    const r = random(95)
    c.fillStyle = '#69728a'; c.fillRect(0, 0, 580, 360)
    for (let i = 0; i < 80; i++) { const x = r() * 580, y = r() * 360, R = 20 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? 'rgba(48,58,84,.22)' : 'rgba(140,148,166,.2)'); g.addColorStop(1, 'rgba(100,110,132,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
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
    // Chalk strokes traced as points on the cutout three times its size.
    const stroke = (p: number[], w = 7) => chalkStroke(c, p.map((v, i) => (i % 2 ? 150 : 40) + v / 3), w, r)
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
    // A brushed patch, not a plate: the plaster shows where the coat has flaked and where the brush ran dry.
    for (let i = 0; i < 34; i++) {
      const x = r() * 580, y = r() < .5 ? r() * 90 : r() * 360
      c.fillStyle = i % 2 ? 'rgba(128,124,108,.45)' : 'rgba(34,34,34,.4)'
      c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = (2 + r() * r() * 13) * (.5 + r()); c.lineTo(x + Math.cos(a) * d * .7, y + Math.sin(a) * d) }
      c.fill()
    }
    brushedEdge(c, 580, 360, 131)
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

// One board of w by h metres with art painted on it, a dark edge behind and two fixings.
function board(o: T.Group, w: number, h: number, px: number, seed: number, paint: (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => void, depth = .012, edge = '#2b2a27', tilt = 0, glow = 0) {
  const W = px, H = Math.round(px * h / w)
  const map = canvasMap(W, H, c => paint(c, W, H, random(seed)))
  const part = new T.Group(); part.rotation.z = tilt; o.add(part)
  box(part, [0, 0, depth / 2], [w, h, depth], edge)
  sheet(part, map, w - .012, h - .012, 0, 0, depth + .003, glow)
  for (const x of [-w / 2 + .02, w / 2 - .02]) box(part, [x, h / 2 - .02, depth + .006], [.012, .012, .008], '#55514a')
}

// The lit panel in its steel case. The face is a painted picture: tools-project/signs/guide-lo-heung-chai.mjs.
let panelMap: T.Texture | undefined
function shopPanel(o: T.Group) {
  if (!panelMap) {
    panelMap = new T.TextureLoader().load(panelFaceUrl)
    panelMap.colorSpace = T.SRGBColorSpace
    panelMap.anisotropy = 8
  }
  box(o, [0, 0, .015], [.44, 1.02, .03], '#2a130a')
  // Acrylic over two tubes: it glows by itself and keeps a soft shine.
  const face = new T.Mesh(new T.PlaneGeometry(.428, 1.008), new T.MeshStandardMaterial({
    map: panelMap, color: '#5a5048', roughness: .28, emissive: '#ffd9ac', emissiveMap: panelMap, emissiveIntensity: .24 }))
  face.position.z = .033
  o.add(face)
  // The lead leaves by the back, clears the window head and climbs the wall above through a joint box.
  // It is shallow enough for the hood to stand within the sign's 8 cm, so flush() leaves its fixings on the posts.
  lightboxCase(o, .44, 1.02, .034, { worn: true,
    lead: [[.13, .49, -.006], [.14, .56, -.006], [.168, .6, -.022], [.17, .63, -.052], [.17, .67, -.06]] })
  panelFixings(o)
}

// What holds the panel to the two window posts, whose faces are 1 cm behind its back: four bent iron ears with
// coach screws, rust run down the posts from the lower pair, the joint box for the lead, and rain held under the case.
function panelFixings(o: T.Group) {
  const iron = '#4a3a2c', head = '#77604a', post = -.01
  for (const s of [-1, 1]) for (const y of [-.4, .4]) {
    box(o, [s * .251, y, post + .002], [.036, .03, .004], iron)
    box(o, [s * .2375, y, .002], [.004, .03, .024], iron)
    rod(o, [s * .255, y, post + .004], [s * .255, y, post + .009], .007, head, 6)
  }
  const stain = canvasMap(32, 192, c => {
    const r = random(83)
    for (let i = 0; i < 26; i++) {
      const x = 16 + (r() - .5) * r() * 26, long = 30 + r() * r() * 160
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(112,52,18,.6)'); run.addColorStop(1, 'rgba(112,52,18,0)')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 2.5, long)
    }
  })
  const run = new T.MeshStandardMaterial({ map: stain, roughness: .8, transparent: true, depthWrite: false })
  for (const s of [-1, 1]) {
    const mark = new T.Mesh(new T.PlaneGeometry(.022, .14), run)
    mark.position.set(s * .256, -.485, post + .0006)
    o.add(mark)
  }
  // The joint box on the wall, 7 cm behind the sign's back, and the cable going on up to the porch ceiling.
  box(o, [.17, .705, -.059], [.07, .075, .022], '#56564c')
  for (const x of [-.024, .024]) box(o, [.17 + x, .705, -.047], [.008, .008, .003], head)
  wire(o, [[.17, .74, -.062], [.176, .84, -.064], [.168, .98, -.064]], .006, '#191714')
  // Beads of rain along the lower edge of the case.
  const water = new T.MeshPhongMaterial({ color: '#8a9290', transparent: true, opacity: .5, shininess: 120, specular: '#e8d8b8', depthWrite: false })
  const r = random(37)
  for (let i = 0; i < 7; i++) {
    const bead = new T.Mesh(new T.SphereGeometry(.0024 + r() * .0016, 8, 6), water)
    bead.scale.y = 1.4
    bead.position.set((i - 3 + r() - .5) * .058, -.5295, .012 + r() * .028)
    o.add(bead)
  }
}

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
  // Old render over brick: it lies uneven, never proud of the fixings, and its edge toward the lane is broken.
  const render = new T.BoxGeometry(.37, 1.7, .012, 14, 70, 1), at = render.attributes.position, q = random(75)
  const lumps = Array.from({ length: 40 }, () => [(q() - .5) * .37, (q() - .5) * 1.7, .02 + q() * .08, q() * .005])
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    if (x < -.18) at.setX(i, x + Math.max(0, Math.sin(y * 23) * Math.sin(y * 7.3 + 1)) * .018 + Math.abs(Math.sin(y * 91)) * .004)
    if (at.getZ(i) > 0) at.setZ(i, at.getZ(i) - lumps.reduce((deep, [cx, cy, R, d]) => Math.max(deep, d * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / R)), 0))
  }
  render.computeVertexNormals()
  const back = new T.Mesh(render, new T.MeshStandardMaterial({ map: jamb, bumpMap: jamb, bumpScale: 3, roughness: .8, emissive: '#ffffff', emissiveMap: jamb, emissiveIntensity: .05 }))
  back.position.set(.03, 0, -.006); o.add(back)
  const set = new T.Group(); set.scale.x = 1.25; o.add(set)
  letterBoxParts(set, { label: '17\u{865f}' })
  // No chalk figure on this jamb.
  set.children.filter(part => part.position.y > .45 && part.position.x < 0).forEach(part => set.remove(part))
  // Years of soot on the steel.
  const sooted = new Map<T.Material, T.Material>()
  set.traverse(child => {
    const mesh = child as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.isMeshStandardMaterial) return
    let dim = sooted.get(m) as T.MeshStandardMaterial | undefined
    if (!dim) { dim = m.clone(); dim.color.multiplyScalar(.9); dim.color.b *= 1.04; sooted.set(m, dim) }
    mesh.material = dim
  })
}

export const studySpots = {
  notice1: { side: -1, face: 1.5, y: 1.62, z: warningZ, build: ratBait },
  notice2: { side: 1, face: .8, y: 1.58, z: 2.115, build: noTrespass },
  // It hangs on the window posts, clear of their iron corner straps.
  shopPanel: { side: 1, face: .904, y: 1.7, z: -.3, build: shopPanel, proud: .08 },
  boxes: { side: 1, face: .96, y: 1.5, z: -10.5, build: letterBoxes, proud: .09 },
  advert: { side: -1, face: .88, y: 1.55, z: -1.965, build: (o: T.Group) => { wallAdvert(o); o.scale.set(.9, .9, 1) } },
  window1: { side: -1, face: 1.5, y: 1.55, z: -13.4, build: alleyWindow('barred', 11), wall: true, lift: .12 },
  window3: { side: 1, face: 1.5, y: 1.52, z: -14.2, build: alleyWindow('grille', 13), wall: true, lift: .14 },
  window4: { side: 1, face: 1.5, y: 1.5, z: -16.4, build: alleyWindow('timber', 14), wall: true, lift: .03 },
  window5: { side: -1, face: 1.5, y: 1.55, z: -15.6, build: alleyWindow('shutter', 15), wall: true, lift: .17 },
  notice7: { side: -1, face: .97, y: 1.6, z: -4.26, build: redNotice },
  chalk: { side: -1, face: 1.396, y: .5, z: 5.0, build: chalkNumber },
  // Indoors, on the noodle workshop's back wall: a grocer's gift to a customer.
  calendar: { side: 1, face: 6.88, y: 2.06, z: -1.93, build: calendar },
  column: { side: -1, face: .87, y: 1.65, z: westRecess.door - .81, build: doorColumn },
  shrine: { side: 1, face: .96, y: 1.93, z: -8.4, build: wallShrine, proud: .09 },
  casement: { side: 1, face: .96, y: 2.05, z: -9.05, build: casement, proud: .2 },
}

const studyIds: Record<keyof typeof studySpots, string> = {
  notice1: 'poster-ratbait', notice2: 'poster-no-trespassing', shopPanel: 'lane-sign-lo-heung-chai',
  boxes: 'lane-letter-boxes', advert: 'lane-sign-bonesetter', window1: 'lane-window-barred', window3: 'lane-window-grille',
  window4: 'lane-window-timber', window5: 'lane-window-louvre', notice7: 'poster-well-water', chalk: 'lane-chalk-number',
  calendar: 'poster-calendar', column: 'lane-sign-door-13', shrine: 'lane-shrine', casement: 'lane-casement',
}

export function laneStudies(g: T.Group, scene: T.Scene) {
  laneDetails(g)
  for (const [name, s] of Object.entries(studySpots)) {
    const relief = new T.Group()
    if ('wall' in s) {
      // A window stands its own sill off the wall (14 cm, above head-clear of the walking line), so it is not flattened.
      const wall = wallBehind(g, s.side, s.y, s.z)
      if (!wall || Array.isArray(wall)) continue
      s.build(relief, wall)
      weather(relief, { grime: .8, wet: .4, keep: wall })
      if ('lift' in s) selfLight(relief, s.lift, wall)
    } else {
      s.build(relief)
      flush(relief, 'proud' in s ? s.proud : undefined)
      if (name === 'boxes') weather(relief)
    }
    // Pasted paper is never dead flat: cockle it, lift a corner and shade it.
    if (name === 'notice1' || name === 'notice2' || name === 'calendar') {
      // The notices sit in a tilted group over their backing; the calendar is the sheet itself.
      const part = relief.children.find(o => (o as T.Group).isGroup) ?? relief
      const top = part.children.filter(o => (o as T.Mesh).geometry?.type === 'PlaneGeometry').pop() as T.Mesh | undefined
      if (top) loosen(top, name.length * 7, .012)
      if (top && name === 'notice2') dogEar(top, (top.geometry as T.PlaneGeometry).parameters.width, (top.geometry as T.PlaneGeometry).parameters.height, 21, .02, .5)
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
