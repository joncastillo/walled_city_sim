import { chalkStroke } from '../../../../components/signs/chalk-writing'
import { loosen, turnCorner } from '../../../../components/signs/pasted-paper'
import { warningZ, westRecess } from './plan'
import { tag } from '../../../../../engine/tag'
import { ratBait, noTrespass, speckle, print } from '../../../../components/signs/notice/posted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { laneWindow, type LaneWindow } from '../../../../components/architecture/lane-windows'
import { selfLight } from '../../../../components/architecture/self-light'
import { frostedCasement } from '../../../../components/architecture/frosted-casement'
import { letterBoxes as letterBoxParts } from '../../../../components/architecture/letter-boxes'
import { flush } from './lane-surfaces'
import { acrylicFace, crackAndTape, leadIn, panelBack, panelFixings } from './shop-panel-fittings'
import { laneDetails } from './lane-details'
import { lightboxCase } from '../../../../components/signs/lightbox-case'
import { wallShrine } from '../../../../components/household/shrine/wall'
import { doorRelief, doorWriting } from '../../../../components/signs/door-column'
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

// Soft brown or pale blotches inside one rectangle of a canvas.
function blotches(c: CanvasRenderingContext2D, n: number, tone: string, a: number, y: number, h: number, r: () => number) {
  for (let i = 0; i < n; i++) {
    const x = r() * 384, at = y + r() * h, R = 14 + r() * 60, g = c.createRadialGradient(x, at, 0, x, at, R)
    g.addColorStop(0, 'rgba(' + tone + ',' + a + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = g; c.fillRect(x - R, at - R, R * 2, R * 2)
  }
}

// The red card a dealer gives away, 27 by 50 cm drawn 384 by 720. The pad covers all below the greeting.
function calendarCard(c: CanvasRenderingContext2D) {
  const q = random(62)
  c.textAlign = 'center'
  c.fillStyle = '#861711'; c.fillRect(0, 0, 384, 720)
  c.strokeStyle = '#d9b660'; c.lineWidth = 3; c.strokeRect(5, 5, 374, 710)
  c.lineWidth = 1; c.strokeRect(10, 10, 364, 700)
  ;[...'\u{65b0}\u{8208}\u{696d}'].forEach((t, i) => ink(c, t, 90 + i * 102, 82, 90, q, '#f2d887', 5, .035))
  c.fillStyle = '#ecd08a'; c.font = 'bold 19px ' + han
  c.fillText('\u{ff08}\u{7c73}\u{7ce7}\u{96dc}\u{8ca8}\u{6279}\u{767c}\u{ff09}', 192, 146)
  c.font = '18px ' + han
  c.fillText('\u{5149}\u{660e}\u{8857}\u{5341}\u{4e09}\u{865f}\u{5730}\u{4e0b}  \u{96fb}\u{8a71}3-827416', 192, 177)
  c.fillRect(24, 190, 336, 2)
  c.font = 'bold 25px ' + han; c.fillText('\u{606d} \u{559c} \u{767c} \u{8ca1}', 192, 220)
  // Gold rubbed thin, a faded patch, then flour from the workshop and fly specks.
  blotches(c, 22, '190,120,90', .14, 0, 230, q)
  blotches(c, 18, '30,6,4', .2, 0, 230, q)
  speckle(c, 384, 230, 500, 65, 'rgba(134,23,17,.75)')
  speckle(c, 384, 230, 700, 66, 'rgba(226,218,196,.22)')
  speckle(c, 384, 230, 45, 67, 'rgba(24,12,6,.7)')
}

// The day's page, in the card's own coordinates from y = 226. Green for a weekday. The lunar date and the two
// solar terms are those of March 1989.
function calendarPage(c: CanvasRenderingContext2D) {
  const q = random(63), green = '#17492a'
  c.textAlign = 'center'
  c.fillStyle = '#c4bda1'; c.fillRect(0, 226, 384, 494)
  c.fillStyle = green
  c.font = 'bold 30px ' + han; c.fillText('\u{4e09}\u{6708}', 56, 284)
  c.font = 'bold 34px Arial'; c.fillText('MARCH', 196, 284)
  c.font = '32px "Times New Roman"'; c.fillText('1989', 320, 284)
  c.fillRect(22, 296, 340, 2)
  c.font = 'bold 19px ' + han; c.fillText('\u{6b72}\u{6b21}\u{5df1}\u{5df3}\u{5e74}', 192, 320)
  c.font = 'bold 390px "Times New Roman"'; c.fillText('10', 190, 582, 264)
  // Down the margins: the term just past and the next one.
  c.font = 'bold 20px ' + han
  for (const [x, text] of [[30, '\u{9a5a}\u{87c4}\u{4e09}\u{6708}\u{4e94}\u{65e5}'], [354, '\u{6625}\u{5206}\u{4e09}\u{6708}\u{5eff}\u{65e5}']] as const)
    [...text].forEach((t, i) => c.fillText(t, x, 364 + i * 34 + (i > 1 ? 10 : 0)))
  c.fillRect(22, 596, 340, 50)
  c.fillStyle = '#d8d3bc'; c.font = 'bold 34px Arial'; c.fillText('FRIDAY', 112, 634, 150)
  c.font = 'bold 34px ' + han; c.fillText('\u{661f}\u{671f}\u{4e94}', 272, 633)
  c.fillStyle = green; c.font = 'bold 44px ' + han; c.fillText('\u{521d}\u{4e09}\u{65e5}', 192, 694)
  c.font = 'bold 19px ' + han; c.fillText('\u{8fb2}\u{66c6}', 62, 686); c.fillText('\u{4e8c}\u{6708}\u{5c0f}', 322, 686)
  // Thin cheap paper: yellowed in patches, creased, thumbed grey at the lower corner that gets torn.
  blotches(c, 40, '122,96,44', .15, 240, 470, q)
  // The binding shields a narrow strip of paper from the light.
  const shade = c.createLinearGradient(0, 235, 0, 266)
  shade.addColorStop(0, 'rgba(52,32,12,.52)')
  shade.addColorStop(1, 'rgba(52,32,12,0)')
  c.fillStyle = shade
  c.fillRect(0, 226, 384, 40)
  const thumb = c.createRadialGradient(350, 704, 4, 350, 704, 80)
  thumb.addColorStop(0, 'rgba(72,60,40,.38)'); thumb.addColorStop(1, 'rgba(72,60,40,0)')
  c.fillStyle = thumb; c.fillRect(270, 624, 114, 96)
  speckle(c, 384, 720, 1600, 61, 'rgba(70,56,36,.3)')
  speckle(c, 384, 720, 30, 68, 'rgba(28,18,8,.65)')
}

// The cut edges show fine bands of compressed newsprint. Reserve the lower part
// of the map for the next sheet, visible in shadow under the turned corner.
function calendarStock(c: CanvasRenderingContext2D) {
  const q = random(64)
  c.fillStyle = '#a69a79'
  c.fillRect(0, 0, 256, 256)
  for (let y = 0; y < 192; y += 1 + q() * 3) {
    c.fillStyle = q() < .45 ? 'rgba(68,49,28,.28)' : 'rgba(248,236,201,.44)'
    c.fillRect(0, y, 256, .5 + q())
  }
  speckle(c, 256, 192, 900, 73, 'rgba(71,53,26,.22)')
  const shade = c.createLinearGradient(225, 246, 256, 256)
  shade.addColorStop(0, '#66573f')
  shade.addColorStop(1, '#bdb395')
  c.fillStyle = shade
  c.fillRect(0, 192, 256, 64)
}

function calendarPad(o: T.Group) {
  const stock = new T.MeshStandardMaterial({ map: canvasMap(256, 256, calendarStock), roughness: .94 })
  const q = random(71)
  // Slight steps in the stack, with the grain running along each exposed edge.
  for (let layer = 0; layer < 4; layer++) {
    const centre = [(q() - .5) * .001, -.0795 + (q() - .5) * .001, .0068 + layer * .004] as const
    const block = box(o, [...centre], [.254, .338, .00395], stock)
    const { uv, normal } = block.geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      if (normal.getZ(i)) uv.setY(i, .01 + v * .22)
      else {
        const side = normal.getX(i) !== 0
        uv.setXY(i, side ? v : u, .26 + (layer + (side ? u : v)) * .18)
      }
    }
  }

  // Hold the head flat under the tin. Roll the thumbed corner around a
  // diagonal cylinder, shortening its projection as it turns towards us.
  const page = new T.PlaneGeometry(.254, .336, 32, 42)
  const at = page.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    const free = T.MathUtils.smoothstep(.168 - y, .018, .25)
    const ripple = free * (.0007 + .0004 * Math.sin(85 * x + 19 * y) + .0003 * Math.sin(48 * y - 32 * x))
    const radius = .032
    const arc = Math.max(0, .032 - .6 * (.127 - x) - .8 * (.168 + y))
    const inset = arc - radius * Math.sin(arc / radius)
    at.setXYZ(i, x - .6 * inset, y + .8 * inset, ripple + radius * (1 - Math.cos(arc / radius)))
  }
  page.computeVertexNormals()
  const map = canvasMap(384, 494, c => {
    c.translate(0, -226)
    calendarPage(c)
  })
  const paper = new T.MeshStandardMaterial({
    map, roughness: .92, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .025,
  })
  const leaf = new T.Mesh(page, paper)
  leaf.position.set(0, -.08, .021)
  o.add(leaf)
}

function calendar(o: T.Group) {
  const matt = (color: string) => new T.MeshStandardMaterial({ color, roughness: .9 })
  // A card backing with the dealer's name, and on it the pad of days still to be torn off. The card takes a little
  // light of its own: on this dim wall its red and gold are otherwise lost.
  box(o, [0, 0, .002], [.272, .502, .004], '#57140f')
  sheet(o, canvasMap(384, 720, calendarCard), .27, .5, 0, 0, .0045, .11)
  calendarPad(o)
  const q = random(64)
  // Stubs of the days already gone: two ragged strips caught under the binding.
  for (const [z, tone] of [[.0214, '#aaa389'], [.0218, '#c4bda1']] as const) {
    const torn = new T.Shape()
    torn.moveTo(-.125, .0845)
    for (let i = 0; i <= 48; i++) torn.lineTo(-.125 + i * .25 / 48, .0795 - q() * q() * .008)
    torn.lineTo(.125, .0845)
    const stub = new T.Mesh(new T.ShapeGeometry(torn), matt(tone))
    stub.position.z = z
    o.add(stub)
  }
  // A tin strip folded over the head of the pad, with two rivets.
  const tin = new T.MeshStandardMaterial({ color: '#8c897c', metalness: .65, roughness: .42 })
  box(o, [0, .087, .0226], [.262, .013, .001], tin)
  box(o, [0, .0925, .0133], [.262, .0016, .0174], tin)
  for (const x of [-.085, .085]) rod(o, [x, .087, .0232], [x, .087, .0246], .0028, tin, 10)
  // Two eyelets, and a red cord from them over a nail in the wall.
  const cord = matt('#7a241c'), nail = new T.MeshStandardMaterial({ color: '#4c443a', metalness: .6, roughness: .5 })
  for (const x of [-.05, .05]) {
    const eyelet = new T.Mesh(new T.TorusGeometry(.004, .0011, 8, 16), tin)
    eyelet.position.set(x, .228, .0057)
    o.add(eyelet)
  }
  // One continuous cord bends over the shank behind the nail head.
  const left = new T.Vector3(-.004, .2735, .0081)
  const right = new T.Vector3(.004, .2735, .0081)
  const path = new T.CurvePath<T.Vector3>()
  path.add(new T.LineCurve3(new T.Vector3(-.05, .228, .0081), left))
  path.add(new T.QuadraticBezierCurve3(left, new T.Vector3(0, .2775, .0081), right))
  path.add(new T.LineCurve3(right, new T.Vector3(.05, .228, .0081)))
  o.add(new T.Mesh(new T.TubeGeometry(path, 80, .0012, 8), cord))
  rod(o, [0, .272, -.0012], [0, .272, .0109], .0022, nail, 8)
  rod(o, [0, .272, .011], [0, .272, .0126], .0045, nail, 10)
  // It never hangs quite true.
  o.rotation.z = -.012
}

function doorColumn(o: T.Group) {
  const map = canvasMap(320, 960, c => doorWriting(c, 320, 960))
  const bumpMap = canvasMap(320, 960, c => doorRelief(c))
  bumpMap.colorSpace = T.NoColorSpace
  const face = new T.Mesh(new T.PlaneGeometry(.34, 1.06), new T.MeshStandardMaterial({
    map, bumpMap, bumpScale: .002, roughness: .92, transparent: true, depthWrite: false,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03,
  }))
  // hang already leaves 4 mm to the wall. Keep the limewash behind both the jamb and the clips.
  face.position.z = -.002
  o.add(face)
  box(o, [.193, -.42, .014], [.045, 2.3, .028], '#232033')
  const run = [[-.19, .85], [-.163, .52], [-.158, .3], [-.17, .03], [-.155, -.22], [-.163, -.56], [-.19, -.9], [-.186, -1.55]]
  wire(o, run.map(([x, y]) => [x, y, .012]), .007, '#17161a')

  // Bent strip with a 9 mm inside radius around the 7 mm cable.
  const clip = new T.Shape()
  clip.moveTo(-.018, .002)
  clip.lineTo(-.011, .002)
  clip.lineTo(-.011, .012)
  clip.absarc(0, .012, .011, Math.PI, 0, true)
  clip.lineTo(.011, .002)
  clip.lineTo(.018, .002)
  clip.lineTo(.018, 0)
  clip.lineTo(.009, 0)
  clip.absarc(0, .012, .009, 0, Math.PI, false)
  clip.lineTo(-.009, 0)
  clip.lineTo(-.018, 0)
  clip.closePath()
  const strip = new T.ExtrudeGeometry(clip, { depth: .016, bevelEnabled: false, curveSegments: 6 })
  strip.rotateX(Math.PI / 2)
  const metal = new T.MeshStandardMaterial({ color: '#77766c', roughness: .68, metalness: .35 })
  for (const i of [2, 4, 6]) {
    const [x, y] = run[i]
    const saddle = new T.Mesh(strip, metal)
    saddle.position.set(x, y + .008, 0)
    o.add(saddle)
    for (const dx of [-.014, .014]) rod(o, [x + dx, y, .0021], [x + dx, y, .004], .0023, metal)
  }
}

function casement(o: T.Group) {
  // The studied steel casement (P13): the lowest light runs wide under a leaf swung out into the lane.
  const set = new T.Group()
  // Its left side laps over the doorway recess to the south, so that jamb is bedded only above the door head.
  frostedCasement(set, { height: 1.42, leftWallFrom: .93 })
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

// The lit panel in its steel case. The face is a painted picture: tools/signs/guide-lo-heung-chai.mjs.
let panelMap: T.Texture | undefined
function shopPanel(o: T.Group) {
  if (!panelMap) {
    panelMap = new T.TextureLoader().load(panelFaceUrl)
    panelMap.colorSpace = T.SRGBColorSpace
    panelMap.anisotropy = 8
  }
  box(o, [0, 0, .015], [.427, 1.007, .03], '#2a130a')
  // Acrylic over two tubes, cracked and taped.
  o.add(acrylicFace(panelMap))
  crackAndTape(o)
  // The lead leaves by the back, clears the window head and climbs the wall above through a joint box.
  // It is shallow enough for the hood to stand within the sign's 8 cm, so flush() leaves its fixings on the posts.
  box(o, [.13, .479, -.009], [.021, .02, .017], '#29251f')
  lightboxCase(o, .44, 1.02, .034, { worn: true,
    lead: [[.13, .49, -.009], [.14, .56, -.01], [.168, .6, -.035],
      [.17, .63, -.068], [.17, .645, -.073], [.17, .6585, -.073]] })
  panelFixings(o)
  leadIn(o)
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
  // Trace each break once in texture pixels for both the exposed brick and the recessed surface.
  const chips = [[58, 1330, 34], [300, 1560, 46], [86, 1665, 26], [40, 90, 22]]
  const radius = (angle: number, x: number, size: number) =>
    size * (.92 + .14 * Math.sin(3 * angle + x) + .11 * Math.sin(7 * angle - x) + .08 * Math.cos(11 * angle))
  const set = new T.Group()
  set.scale.x = 1.25
  const jamb = canvasMap(384, 1792, c => {
    const r = random(74)
    c.fillStyle = '#635f59'; c.fillRect(0, 0, 384, 1792)
    // A ragged patch: a cloud of small flecks, thick in the middle and breaking up at the edge.
    const patch = (x: number, y: number, R: number, fill: string, count: number) => {
      c.fillStyle = fill
      for (let i = 0; i < count; i++) {
        const a = r() * 7, d = r() ** .7 * R * (1 + .45 * Math.sin(a * 3 + x) + .25 * Math.sin(a * 7 + y)), size = 1 + r() * r() * R * .16
        c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5, size, size * (.6 + r()))
      }
    }
    for (let i = 0; i < 150; i++) patch(r() * 384, r() * 1792, 10 + r() * r() * 60, ['rgba(16,14,16,.2)', 'rgba(132,126,122,.13)', 'rgba(72,60,46,.18)'][i % 3], 260)
    for (let i = 0; i < 26000; i++) { c.fillStyle = i % 3 ? 'rgba(12,10,12,.5)' : 'rgba(168,162,156,.3)'; c.fillRect(r() * 384, r() * 1792, 1 + r() * r() * 2.5, 1 + r() * r() * 2.5) }
    // Where the render has dropped off: old red brick and its mortar, with the broken lip shading the top edge.
    for (const [x, y, R] of chips) {
      patch(x, y - 5, R, 'rgba(8,6,8,.65)', R * 26)
      c.save()
      c.beginPath()
      for (let k = 0; k < 48; k++) {
        const a = k / 48 * Math.PI * 2, far = radius(a, x, R)
        c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far * 1.25)
      }
      c.clip()
      c.fillStyle = '#5f574d'; c.fillRect(x - R * 1.6, y - R * 2, R * 3.2, R * 4)
      for (let row = 0, top = y - R * 2; top < y + R * 2; row++, top += 27) for (let left = x - R * 1.6 - (row % 2) * 34; left < x + R * 1.6; left += 68) {
        c.fillStyle = ['#533027', '#5e382b', '#46291f'][Math.floor(r() * 3)]; c.fillRect(left, top, 63, 22)
      }
      patch(x, y, R, 'rgba(22,14,12,.4)', R * 14)
      c.fillStyle = 'rgba(4,2,4,.7)'; c.fillRect(x - R * 1.6, y - R * 1.3, R * 3.2, R * .45)
      c.restore()
      c.fillStyle = 'rgba(132,124,112,.4)'
      for (let k = 0; k < R; k++) c.fillRect(x + (r() - .5) * R * 1.5, y + R * 1.2 + (r() - .5) * 6, 2 + r() * 3, 1.5)
    }
    // Hairline cracks wandering down, and damp runs that leave the wall darker.
    const walk = (x: number, y: number, long: number, wide: number, fill: string, stray: number) => {
      c.fillStyle = fill
      for (let d = 0; d < long; d += 2) { x += (r() - .5) * stray; c.fillRect(x, y + d, wide * (.5 + r() * .8), 2.4) }
    }
    for (let i = 0; i < 7; i++) walk(r() * 384, r() * 1600, 70 + r() * 210, 1.2, 'rgba(6,4,6,.75)', 4.5)
    for (let i = 0; i < 38; i++) walk(r() * 384, r() * 1500, 60 + r() * 320, 2 + r() * 7, i % 4 ? 'rgba(10,8,10,.16)' : 'rgba(112,70,40,.15)', 1.6)
    const dark = c.createLinearGradient(0, 0, 384, 0); dark.addColorStop(0, 'rgba(160,156,160,.14)'); dark.addColorStop(.45, 'rgba(0,0,0,0)'); dark.addColorStop(1, 'rgba(4,4,6,.6)'); c.fillStyle = dark; c.fillRect(0, 0, 384, 1792)
    // Rubbed pale where shoulders brush past above the boxes.
    for (let i = 0; i < 40; i++) patch(50 + r() * r() * 150, 320 + r() * 300, 14 + r() * 30, 'rgba(172,166,164,.09)', 150)
    // Splash and filth rising from the floor.
    const foot = c.createLinearGradient(0, 1350, 0, 1792); foot.addColorStop(0, 'rgba(30,24,16,0)'); foot.addColorStop(1, 'rgba(30,24,16,.65)'); c.fillStyle = foot; c.fillRect(0, 1350, 384, 442)
    // Paint contact shade and rust directly onto the uneven plaster.
    c.save()
    c.scale(384 / .334, 1792 / 1.7)
    c.translate(.192, .85)
    c.scale(set.scale.x, 1)
    letterBoxParts(set, { backing: c, label: '17\u{865f}' })
    c.restore()
  })
  // Old render over brick: it lies uneven, never proud of the fixings, and its edge toward the lane is broken.
  const render = new T.BoxGeometry(.334, 1.7, .006, 36, 160, 1), at = render.attributes.position, q = random(75)
  // Unevenness at two sizes, read between the points of a random grid, so no hollow has a round outline.
  const grid = Array.from({ length: 4096 }, () => q())
  const rough = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = T.MathUtils.smoothstep(x - i, 0, 1), v = T.MathUtils.smoothstep(y - j, 0, 1)
    const n = (a: number, b: number) => grid[((a & 63) * 64 + (b & 63))]
    return T.MathUtils.lerp(T.MathUtils.lerp(n(i, j), n(i + 1, j), u), T.MathUtils.lerp(n(i, j + 1), n(i + 1, j + 1), u), v)
  }
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    // Ease the damage across several columns so the edge cannot double back on itself.
    const broken = .014 * rough(4, y * 19) + .004 * rough(7, y * 76)
    at.setX(i, x + broken * (1 - T.MathUtils.smoothstep(x, -.167, -.122)))
    if (at.getZ(i) < 0) continue
    const u = (x / .334 + .5) * 384, v = (.5 - y / 1.7) * 1792
    let depth = .0013 * rough(x * 17 + 9, y * 11 + 17) + .0008 * rough(x * 63 + 31, y * 55 + 53)
    for (const [cx, cy, size] of chips) {
      const dx = u - cx, dy = (v - cy) / 1.25
      const inside = radius(Math.atan2(dy, dx), cx, size) - Math.hypot(dx, dy)
      depth += .0035 * T.MathUtils.smoothstep(inside, -6, 5)
    }
    at.setZ(i, at.getZ(i) - depth)
  }
  render.computeVertexNormals()
  jamb.wrapS = jamb.wrapT = T.ClampToEdgeWrapping
  const back = new T.Mesh(render, new T.MeshStandardMaterial({
    map: jamb, bumpMap: jamb, bumpScale: .35, roughness: .9, emissive: '#ffffff', emissiveMap: jamb, emissiveIntensity: .05
  }))
  // Stop just short of the gate at x = .1155 * 1.25. The rear stays clear of the lane wall after flush().
  back.position.set(-.025, 0, -.003)
  o.add(back)
  o.add(set)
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
  shopPanel: { side: 1, face: panelBack + .004, y: 1.7, z: -.3, build: shopPanel, proud: .08 },
  boxes: { side: 1, face: .96, y: 1.5, z: -10.5, build: letterBoxes, proud: .09 },
  advert: { side: -1, face: .88, y: 1.55, z: -1.965, build: (o: T.Group) => { wallAdvert(o); o.scale.set(.9, .9, 1) } },
  window1: { side: -1, face: 1.5, y: 1.55, z: -13.4, build: alleyWindow('barred', 11), wall: true, lift: .12 },
  window3: { side: 1, face: 1.5, y: 1.52, z: -14.2, build: alleyWindow('grille', 13), wall: true, lift: .14 },
  window4: { side: 1, face: 1.5, y: 1.5, z: -16.4, build: alleyWindow('timber', 14), wall: true, lift: .03 },
  window5: { side: -1, face: 1.5, y: 1.55, z: -15.6, build: alleyWindow('shutter', 15), wall: true, lift: .17 },
  notice7: { side: -1, face: .97, y: 1.6, z: -4.26, build: redNotice },
  chalk: { side: -1, face: 1.396, y: .5, z: 5.0, build: chalkNumber },
  // Indoors, on the noodle workshop's back wall: a grocer's gift to a customer. The card's back is 1.5 mm off the
  // limewash (x = 6.892), and it hangs right of the red slips pasted there.
  calendar: { side: 1, face: 6.8945, y: 2.06, z: -1.912, build: calendar },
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
      if (name === 'boxes') weather(relief, { grime: .46, wet: .28 })
    }
    // Pasted paper is never dead flat: cockle it, lift a corner and shade it.
    if (name === 'notice1' || name === 'notice2') {
      const part = relief.children.find(o => (o as T.Group).isGroup) ?? relief
      const top = part.children.filter(o => (o as T.Mesh).geometry?.type === 'PlaneGeometry').pop() as T.Mesh | undefined
      if (top) loosen(top, name.length * 7, .012)
      if (top && name === 'notice2') turnCorner(top, -1, .028, '#dae4e1')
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
