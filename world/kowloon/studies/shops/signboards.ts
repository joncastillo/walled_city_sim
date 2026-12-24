import { signFixings } from '../../../../components/signs/fixings'
import { canvasMap, random, T, box, rod, wire, type Shop } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { lightboxCase } from '../../../../components/signs/lightbox-case'

// Painted name boards following P47 (road front, 1987), P14 (inner lane dentist).
// Lettering is drawn on canvas; no photograph ships.

// Brush script where the machine has one; otherwise a Ming face, whose wedged strokes read closer than a sans.
const kai = (size: number) => 'bold ' + size + 'px "KaiTi","Kaiti TC","STKaiti","DFKai-SB","SimSun","Songti TC",serif'
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void

// Years of weather: yellowed varnish, soot along the top, run marks, rust at the fixings, flaked paint.
function weather(c: CanvasRenderingContext2D, w: number, h: number, seed: number, amount = 1) {
  const r = random(seed * 131 + 17)
  for (let i = 0; i < 46 * amount; i++) {
    const x = r() * w, y = r() * h, reach = 10 + r() ** 2 * w * .2
    const stain = c.createRadialGradient(x, y, 0, x, y, reach)
    stain.addColorStop(0, r() < .7 ? '#5e492a2c' : '#2a2a241e')
    stain.addColorStop(1, '#5e492a00')
    c.fillStyle = stain
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  const soot = c.createLinearGradient(0, 0, 0, h)
  soot.addColorStop(0, '#26221a50')
  soot.addColorStop(.14, '#26221a00')
  soot.addColorStop(.86, '#4a381c00')
  soot.addColorStop(1, '#4a381c66')
  c.fillStyle = soot
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 34 * amount; i++) {
    const x = r() * w, y = r() < .6 ? 0 : r() * h * .6, run = 30 + r() * h * .7
    const drip = c.createLinearGradient(0, y, 0, y + run)
    drip.addColorStop(0, r() < .4 ? '#7a44204a' : '#3a321f36')
    drip.addColorStop(1, '#3a321f00')
    c.fillStyle = drip
    c.fillRect(x, y, 1 + r() * 4, run)
  }
  for (const [x, y] of [[.03, .06], [.97, .06], [.03, .94], [.97, .94], [.5, .03]]) {
    const rust = c.createRadialGradient(x * w, y * h, 2, x * w, y * h, 22)
    rust.addColorStop(0, '#6b3514d0')
    rust.addColorStop(1, '#8a4a1c00')
    c.fillStyle = rust
    c.fillRect(x * w - 22, y * h - 22, 44, 44)
  }
  // Flakes: pale ground showing through letters, dark wood or tin at the edges.
  for (let i = 0; i < 1500 * amount; i++) {
    const edge = r() < .3
    const x = edge ? (r() < .5 ? r() ** 3 * 14 : w - r() ** 3 * 14) : r() * w, y = r() * h
    c.fillStyle = edge ? '#4a3a26a0' : r() < .5 ? '#f4efdc70' : '#4536222c'
    c.fillRect(x, y, 1 + r() * 3, 1 + r() * 3)
  }
}

function painted(width: number, height: number, px: number, draw: Draw, seed: number, wear = 1) {
  const h = Math.round(px * height / width)
  const map = canvasMap(px, h, c => {
    draw(c, px, h)
    weather(c, px, h, seed, wear)
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, roughness: .62, bumpMap: map, bumpScale: .4 }))
}

// One character stretched into its cell, with the heavier stroke of a sign writer's brush.
function glyph(c: CanvasRenderingContext2D, ch: string, x: number, y: number, w: number, h: number, weight = 4.5) {
  c.save()
  c.translate(x, y)
  c.scale(w / 100, h / 100)
  c.transform(1, -.07, 0, 1, 0, 0)
  c.font = kai(100)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = weight
  c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle
  c.strokeText(ch, 0, 3)
  // A second, offset pass thickens the down strokes unevenly, as a loaded brush does.
  if (weight > 3) c.strokeText(ch, 2.5, 4.5)
  c.fillText(ch, 0, 3)
  c.restore()
}

// A framed board on its own angle iron. Faces +Z, centred on the origin; twoSided for boards that hang out.
function board(width: number, height: number, face: T.Mesh, twoSided = false, rail = .028) {
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ color: '#4a4136', roughness: .7, metalness: .35 })
  box(g, [0, 0, 0], [width, height, .045], '#6d604a')
  // A proud timber moulding and four screws round the painted face.
  const stock = reclaimed(1)
  for (const s of [-1, 1]) {
    box(g, [0, s * (height / 2 + .012), 0], [width + .072, .034, .072], stock)
    box(g, [s * (width / 2 + .019), 0, 0], [.034, height - .01, .072], stock)
    for (const t of [-1, 1]) rod(g, [s * (width / 2 + .019), t * (height / 2 + .012), .036], [s * (width / 2 + .019), t * (height / 2 + .012), .044], .009, iron, 8)
  }
  face.position.z = .0235
  g.add(face)
  if (twoSided) {
    const back = face.clone()
    back.position.z = -.0235
    back.rotation.y = Math.PI
    g.add(back)
  }
  for (const s of twoSided ? [-1, 1] : [1]) {
    for (const y of [-1, 1]) box(g, [0, y * (height / 2 + .006), s * .024], [width + rail + .012, rail, .012], iron)
    for (const x of [-1, 1]) box(g, [x * (width / 2 + .006), 0, s * .024], [rail, height - .016, .012], iron)
    for (const x of [-1, 1]) for (const y of [-1, 1])
      rod(g, [x * width * .42, y * height / 2, s * .02], [x * width * .42, y * height / 2, s * .042], .011, iron, 6)
  }
  return g
}

// The gold-toothed upper plate painted in the middle of the board.
function denture(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.lineWidth = 5
  c.strokeStyle = '#24211d'
  c.fillStyle = '#d9d0bc'
  c.beginPath()
  c.moveTo(-86, 22)
  c.bezierCurveTo(-92, -18, -74, -30, -62, -14)
  c.bezierCurveTo(-50, -52, 50, -52, 62, -14)
  c.bezierCurveTo(74, -30, 92, -18, 86, 22)
  c.bezierCurveTo(56, 58, -56, 58, -86, 22)
  c.fill()
  c.stroke()
  // Gum: two dark swags over the row of teeth.
  c.fillStyle = '#6e3a30'
  c.beginPath()
  c.moveTo(-78, 8)
  c.bezierCurveTo(-60, -8, -18, -6, 0, 12)
  c.bezierCurveTo(18, -6, 60, -8, 78, 8)
  c.bezierCurveTo(60, 26, -60, 26, -78, 8)
  c.fill()
  c.stroke()
  for (let i = 0; i < 12; i++) {
    const t = (i - 5.5) / 6, tx = t * 74, top = 17 + 5 * (1 - t * t), len = 15 + 10 * (1 - t * t)
    c.fillStyle = i === 4 ? '#c99c3c' : '#efe9d6'
    c.beginPath()
    c.roundRect(tx - 5.6, top, 11.2, len, [2, 2, 6, 6])
    c.fill()
    c.lineWidth = 3
    c.stroke()
  }
  c.restore()
}

// P47: the big flat board of a road-side dentist. Characters read right to left.
export function siuBoard(width = 1.5, height = .8) {
  return board(width, height, painted(width, height, 1072, (c, w, h) => {
    c.fillStyle = '#d6d0bd'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#3a342a'
    c.lineWidth = 4
    c.strokeRect(14, 14, w - 28, h - 28)
    c.fillStyle = '#24211d'
    for (const [i, ch] of [...'\u79d1\u7259\u965e\u79c9\u856d'].entries()) glyph(c, ch, 152 + i * 191, h * .23, 150, 160)
    c.fillStyle = '#762a22'
    for (const [i, ch] of [...'\u7259\u92fc\u91d1\u6258\u78c1\u8cb4\u540d\u570b\u5404\u9472\u7cbe'].entries()) glyph(c, ch, 89 + i * 89.4, h * .855, 74, 88)
    c.fillStyle = '#33302a'
    for (const x of [110, 735]) for (const y of [.51, .65]) c.fillRect(x, h * y - 5, 224, 10)
    denture(c, w / 2, h * .555, 1.3)
  }, 41))
}

// P47: tall boards that hang out over the pavement, painted on both faces.
export function uprightBoard(kind: 'siu' | 'tse', width = .42, height = 1.45) {
  return board(width, height, painted(width, height, 260, (c, w, h) => {
    c.fillStyle = kind === 'siu' ? '#d8d2c0' : '#d3cbb4'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#23201c'
    const name = [...(kind === 'siu' ? '\u856d\u79c9\u965e\u7259\u79d1' : '\u8b1d\u6f22\u5f37\u7259\u79d1')]
    const step = h * .9 / name.length
    for (const [i, ch] of name.entries()) glyph(c, ch, w * .55, h * .06 + step * (i + .5), w * .68, step * .82, 2)
    // Small print down the left edge: the floor to go to and the hours.
    c.fillStyle = '#6a2c22'
    for (const [i, ch] of [...'\u4e8c\u6a13\u61c9\u8a3a\u6642\u9593\u65e9\u5341\u665a\u516b'].entries()) glyph(c, ch, w * .11, h * .68 + i * 25, 22, 23, 1)
  }, kind === 'siu' ? 53 : 67), true, .012)
}

// The boards crowding in behind, as in the photo: each a few characters of another practice.
function crowd(g: T.Group) {
  const others: [string, number, number, number, number, number][] = [
    ['\u76ae\u819a\u6027\u75c5', -.3, 2.02, -.26, .8, .3], ['\u8033\u9f3b\u5589\u8a3a', .02, 1.66, -.3, .72, .2], ['\u56db\u6d2a\u76ae\u819a', -.02, 1.3, -.22, .5, .3],
    ['\u8a3a\u6240', .1, .98, -.32, .4, .36], ['\u8b1d\u6f22\u5f37', -.12, .68, -.14, .62, .3], ['\u8a3a\u6240', .42, .55, -.2, .6, .28],
    ['\u696d\u838a', .84, .86, -.28, .56, .26], ['\u91ab', .88, 1.5, -.3, .3, .36], ['\u5317\u5340', .86, 1.95, -.24, .48, .3]]
  for (const [i, [text, x, y, z, w, h]] of others.entries()) {
    const b = board(w, h, painted(w, h, 256, (c, px, py) => {
      c.fillStyle = ['#b7b19f', '#8d897c', '#c6c0ac', '#77746a'][i % 4]
      c.fillRect(0, 0, px, py)
      c.fillStyle = i % 4 === 3 ? '#d9d4c2' : '#2a2621'
      const chars = [...text], cell = px * .92 / chars.length
      for (const [j, ch] of chars.entries()) glyph(c, ch, px * .04 + cell * (j + .5), py * .46, cell * .9, py * .62)
    }, 90 + i))
    b.position.set(x, y, z)
    b.rotation.z = ((i * 37) % 7 - 3) * .018
    g.add(b)
  }
}

const wallTone = (color: string) => new T.MeshStandardMaterial({ color, roughness: .9 })
const study = (group: T.Group, width: number): Shop => ({ footprint: { width, depth: .1 }, solids: [], group })

export function dentureStudy(): Shop {
  const g = new T.Group(), b = siuBoard()
  b.position.set(0, 1.4, .06)
  g.add(b)
  box(g, [0, 1.4, -.05], [2.2, 1.5, .04], wallTone('#4d4a43'))
  for (const x of [-.58, .58]) rod(g, [x, 1.78, .04], [x, 1.95, -.04], .016, '#2d2a25')
  return study(g, 2.2)
}

export function uprightStudy(): Shop {
  const g = new T.Group(), a = uprightBoard('siu', .42, 1.42), b = uprightBoard('tse', .38, 1.3)
  a.position.set(-.4, 1.33, .2)
  b.position.set(.42, 1.62, .02)
  b.rotation.z = -.09
  crowd(g)
  g.add(a, b)
  box(g, [0, 1.4, -.45], [2.4, 2.4, .04], wallTone('#3a3833'))
  for (const [s, y, z] of [[a, 2.13, .2], [b, 2.34, .02]] as const) {
    rod(g, [s.position.x - .5, y, z], [s.position.x + .3, y, z], .016, '#2a2722')
    for (const dx of [-.14, .14]) rod(g, [s.position.x + dx, y, z], [s.position.x + dx, y - .1, z], .006, '#2a2722', 5)
  }
  return study(g, 2.4)
}

// P14: the name painted down a door jamb, repeated on a lit box above, with the lamp trough between them.
// Origin on the wall at pavement level under the jamb; nothing stands more than 0.36 m out.
// narrow stacks board, lamp and lit box in one column 0.5 m wide, for a slim pier.
export function jambSign(narrow = false) {
  const g = new T.Group()
  const tall = narrow ? 1.45 : 1.72, boardAt = narrow ? [0, .79] as const : [-.29, .98] as const
  const boxWide = narrow ? .4 : .82
  const slab = painted(.27, tall, 220, (c, w, h) => {
    c.fillStyle = '#b9b6aa'
    c.fillRect(0, 0, w, h)
    const r = random(9)
    for (let i = 0; i < 70; i++) {
      c.strokeStyle = r() < .5 ? '#6f6c6230' : '#e6e3d640'
      c.lineWidth = 1 + r() * 3
      c.beginPath()
      let x = r() * w, y = r() * h
      c.moveTo(x, y)
      for (let j = 0; j < 4; j++) c.lineTo(x += (r() - .5) * 60, y += r() * 60)
      c.stroke()
    }
    c.fillStyle = '#1b1a17'
    for (const [i, ch] of [...'\u5433\u7d39\u660e\u7259\u79d1'].entries()) glyph(c, ch, w / 2, h * .098 + i * h * .172, w * .72, h * .13)
  }, 77)
  box(g, [boardAt[0], boardAt[1], .022], [.3, tall + .04, .044], '#8d897d')
  slab.position.set(boardAt[0], boardAt[1], .0455)
  g.add(slab)
  signFixings(slab, { w: .264, h: 1.71, z: .001, frame: .018, tone: '#4a453a', seed: 79,
    screws: [[-1, 1], [1, 1], [-1, .34], [1, .34], [-1, -.34], [1, -.34], [-1, -1], [1, -1]] })
  const top = new T.Group()
  top.position.set(narrow ? 0 : .12, 2.43, .1)
  g.add(top)
  const [fw, fh] = narrow ? [400, 395] : [620, 300]
  const face = canvasMap(fw, fh, c => {
    c.fillStyle = '#e4e1d2'
    c.fillRect(0, 0, fw, fh)
    c.fillStyle = '#191714'
    for (const [i, ch] of [...'\u660e\u7d39\u5433'].entries()) glyph(c, ch, narrow ? 70 + i * 130 : 130 + i * 180, narrow ? 140 : 112, narrow ? 116 : 128, 130)
    for (const [i, ch] of [...'\u79d1\u7259'].entries()) glyph(c, ch, narrow ? 155 + i * 90 : 265 + i * 90, narrow ? 300 : 232, 66, 72)
    weather(c, fw, fh, 23, .9)
  })
  box(top, [0, 0, 0], [boxWide + .04, .43, .12], '#8f8b7e')
  const lit = new T.MeshStandardMaterial({ map: face, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .42, roughness: .4 })
  const panel = new T.Mesh(new T.PlaneGeometry(boxWide, .395), lit)
  panel.position.z = .0615
  top.add(panel)
  signFixings(top, { w: .82, h: .395, z: .0618, frame: .022, tone: '#6a665a', seed: 81, glow: .1 })
  // Two iron arms carry the box off the wall, each braced from below.
  for (const x of [-.36, .36]) {
    rod(top, [x, .14, -.11], [x, .14, -.055], .014, '#4a3a2c')
    rod(top, [x, -.34, -.098], [x, -.22, .045], .009, '#4a3a2c')
    box(top, [x, -.34, -.098], [.05, .08, .012], '#4a3a2c')
  }
  if (narrow) lightboxCase(top, boxWide, .395, .062)
  else box(top, [0, -.23, .005], [.89, .03, .14], '#4e4a41')
  // Water hangs off the box in threads.
  const drop = new T.MeshPhongMaterial({ color: '#c9d4d2', transparent: true, opacity: .65, emissive: '#5a6462', shininess: 90 })
  const r = random(31)
  for (let i = 0; i < 16; i++) {
    const x = (-.3 + r() * .6) * (narrow ? .46 : 1), len = .05 + r() ** 2 * .4
    rod(top, [x * 1.25, -.22, .06], [x * 1.25, -.22 - len, .06], .0022, drop, 4)
  }
  // The lamp trough: a tapered white hood that leans out over the door.
  const marbled = canvasMap(128, 256, c => {
    c.fillStyle = '#e6e3d6'
    c.fillRect(0, 0, 128, 256)
    weather(c, 128, 256, 5, .6)
  })
  const hood = new T.CylinderGeometry(.25, .18, narrow ? .42 : .72, 4, 1)
  hood.rotateY(Math.PI / 4)
  const white = new T.MeshStandardMaterial({ color: '#d8d6c8', emissive: '#d8d6c8', emissiveIntensity: .16, roughness: .5, map: marbled })
  const trough = new T.Mesh(hood, white)
  trough.scale.set(1, 1, .8)
  trough.position.set(narrow ? 0 : .07, narrow ? 1.77 : 1.66, .14)
  g.add(trough)
  box(g, [narrow ? 0 : .07, 2.1, .09], [narrow ? .4 : .52, .16, .18], new T.MeshStandardMaterial({ color: '#98958a', roughness: .95, map: marbled }))
  // A knot of loose flex hanging beside the lamp. The narrow pier keeps only one short lead.
  if (narrow) wire(g, [[-.18, 2.22, .05], [-.21, 2.0, .09], [-.19, 1.7, .05], [-.16, 1.52, .05]], .005)
  else looseFlex(g)
  return g
}

function looseFlex(g: T.Group) {
  const knot = random(88)
  for (let i = 0; i < 14; i++) {
    const x = .55 + knot() * .22, y = 2.2 - knot() * .5
    wire(g, [[.4 + knot() * .2, 2.7, .04], [x, y, .05 + knot() * .1], [x - .1 + knot() * .22, y - .2 - knot() * .45, .04], [x + knot() * .12, y - .1 - knot() * .7, .06]], .0035)
  }
  wire(g, [[-.26, 2.7, .05], [-.08, 2.64, .2], [.16, 2.68, .13], [.34, 2.45, .09], [.3, 2.23, .12]], .007)
  wire(g, [[-.3, 2.78, .04], [0, 2.68, .12], [.45, 2.74, .04]], .005)
}

export function jambStudy(): Shop {
  const g = new T.Group(), s = jambSign()
  s.position.set(-.2, 0, 0)
  g.add(s)
  box(g, [0, 1.4, -.06], [1.8, 2.9, .12], wallTone('#6e6a60'))
  box(g, [0, .76, .006], [.34, 1.52, .012], wallTone('#5d625b'))
  // The wet cable knot above the lamp.
  const k = random(17)
  for (let i = 0; i < 26; i++) {
    const x = .1 + k() * .5, y = 2.3 + k() * .45
    wire(g, [[x - .2 - k() * .2, y + k() * .2, .02], [x, y - .1 - k() * .15, .03 + k() * .05], [x + .18 + k() * .2, y + k() * .15, .02]], .003 + k() * .004)
  }
  box(g, [.82, 1.4, .004], [.55, 2.9, .008], wallTone('#14130f'))
  box(g, [.62, 1.45, .006], [.3, 2.9, .008], wallTone('#2a2823'))
  box(g, [-.19, 1.0, .02], [.035, 2.0, .04], wallTone('#8f8c82'))
  box(g, [-.8, 1.6, .03], [.18, 2.9, .06], wallTone('#4a463d'))
  return study(g, 1.8)
}
