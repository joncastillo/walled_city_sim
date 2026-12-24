import { signFixings } from '../../../../components/signs/fixings'
import { canvasMap, random, T, box, rod, wire, type Shop } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { lightboxCase } from '../../../../components/signs/lightbox-case'
import jambUrl from './signs-art/ng-jamb.webp?url'
import boxUrl from './signs-art/ng-box.webp?url'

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

// The gold-toothed upper plate painted in the middle of the board, seen from the front and a little below, as a
// sign writer shades it in enamels: a wine-dark palate, pink gum swelling over each root, twelve teeth that turn
// away into shadow at the sides, one crown in gold and the gold clasps that hold the plate.
function denture(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.lineJoin = c.lineCap = 'round'
  const shade = (y0: number, y1: number, stops: [number, string][]) => {
    const g = c.createLinearGradient(0, y0, 0, y1)
    for (const [at, color] of stops) g.addColorStop(at, color)
    return g
  }
  const outline = (width: number, color = '#2a1a14') => { c.lineWidth = width; c.strokeStyle = color; c.stroke() }
  // The plate: the vault of the palate behind, its flange scalloped round the outside.
  c.beginPath()
  c.moveTo(-92, 20)
  c.bezierCurveTo(-100, -30, -66, -52, 0, -52)
  c.bezierCurveTo(66, -52, 100, -30, 92, 20)
  c.bezierCurveTo(56, 44, -56, 44, -92, 20)
  c.fillStyle = shade(-52, 40, [[0, '#d98478'], [.45, '#b4524c'], [1, '#8c3430']])
  c.fill()
  outline(4)
  c.beginPath()
  c.ellipse(0, -14, 46, 24, 0, 0, Math.PI * 2)
  c.fillStyle = shade(-38, 10, [[0, '#6e2624'], [1, '#c4655c']])
  c.fill()
  c.strokeStyle = '#8a3a34'
  c.lineWidth = 1.6
  for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(-22, -22 + k * 9); c.quadraticCurveTo(0, -30 + k * 9, 22, -22 + k * 9); c.stroke() }
  // The teeth, outermost first so that each nearer one laps the one behind it.
  const order = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6]
  for (const i of order) {
    const t = (i - 5.5) / 5.5, near = 1 - t * t
    const tx = Math.sin(t * 1.28) * 84, top = 6 + near * 9, len = 19 + near * 15 - (Math.abs(i - 5.5) === 2.5 ? -3 : 0)
    const wide = (Math.abs(i - 5.5) < 1 ? 17 : Math.abs(i - 5.5) < 3 ? 14 : 13) * (.72 + near * .28)
    const gold = i === 4
    c.beginPath()
    c.moveTo(tx - wide * .42, top)
    c.bezierCurveTo(tx - wide * .62, top + len * .55, tx - wide * .56, top + len * .94, tx - wide * .26, top + len)
    // Eye teeth come to a point; the rest end square.
    if (Math.abs(i - 5.5) === 2.5) c.lineTo(tx, top + len + 4)
    c.lineTo(tx + wide * .26, top + len)
    c.bezierCurveTo(tx + wide * .56, top + len * .94, tx + wide * .62, top + len * .55, tx + wide * .42, top)
    c.closePath()
    const side = c.createLinearGradient(tx - wide / 2, 0, tx + wide / 2, 0)
    const [dark, mid, light] = gold ? ['#7a5414', '#cf9f35', '#ffe79a'] : near > .55 ? ['#b7a57c', '#efe6c8', '#fffdf1'] : ['#877556', '#c9bb98', '#e6dcbc']
    side.addColorStop(0, dark)
    side.addColorStop(.36, light)
    side.addColorStop(.7, mid)
    side.addColorStop(1, dark)
    c.fillStyle = side
    c.fill()
    outline(2.2, '#4a3222')
    c.strokeStyle = gold ? '#fff6c8' : '#ffffffd0'
    c.lineWidth = 2.2
    c.beginPath()
    c.moveTo(tx - wide * .2, top + len * .3)
    c.lineTo(tx - wide * .22, top + len * .76)
    c.stroke()
    // The gum's edge rides up between the teeth and down over each neck.
    c.beginPath()
    c.moveTo(tx - wide * .54, top + 5)
    c.bezierCurveTo(tx - wide * .66, top - 10, tx + wide * .66, top - 10, tx + wide * .54, top + 5)
    c.quadraticCurveTo(tx, top - 4, tx - wide * .54, top + 5)
    c.closePath()
    c.fillStyle = shade(top - 7, top + 5, [[0, '#d6796e'], [1, '#c25f58']])
    c.fill()
    c.beginPath()
    c.moveTo(tx + wide * .54, top + 5)
    c.quadraticCurveTo(tx, top - 4, tx - wide * .54, top + 5)
    outline(1.8, '#6e2a24')
  }
  // Gold wire clasps round the last tooth at each end.
  for (const k of [-1, 1]) {
    c.beginPath()
    c.moveTo(k * 90, -6)
    c.bezierCurveTo(k * 106, 4, k * 102, 26, k * 78, 22)
    outline(6, '#6a4a10')
    outline(3, '#e2bc55')
  }
  // Two lights on the wet acrylic.
  c.strokeStyle = '#ffffff80'
  c.lineWidth = 5
  for (const [x0, x1, y0] of [[-66, -30, -36], [52, 68, -32]]) { c.beginPath(); c.moveTo(x0, y0 + 8); c.quadraticCurveTo((x0 + x1) / 2, y0 - 4, x1, y0); c.stroke() }
  c.restore()
}

// Old enamel paint has crazed and the boards under it have opened.
function crazed(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = random(seed)
  c.strokeStyle = '#5a4a3248'
  c.lineWidth = .8
  for (let i = 0; i < 260; i++) {
    let x = r() * w, y = r() * h
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 18, y += (r() - .5) * 12)
    c.stroke()
  }
  for (const at of [.34, .69]) {
    c.fillStyle = '#3c2c1c90'
    for (let x = 0; x < w; x += 6) c.fillRect(x, h * at + Math.sin(x * .013 + at * 9) * 2 + r(), 6, 1.6)
    c.fillStyle = '#f6f0dc60'
    c.fillRect(0, h * at + 3, w, 1)
  }
}

// P47: the big flat board of a road-side dentist. Characters read right to left.
export function siuBoard(width = 1.5, height = .8) {
  return board(width, height, painted(width, height, 1536, (c, W, H) => {
    // Drawn on a sheet 1072 wide and enlarged, so the brushwork holds up close.
    const w = 1072, h = H * w / W
    c.scale(W / w, W / w)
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
    denture(c, w / 2, h * .565, 1.5)
    crazed(c, w, h, 47)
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

// The irons an upright board hangs out on. Board and irons face +Z; the wall is at local x = -reach, so turning the
// group a quarter turn stands the wall behind it. Origin at the middle of the board.
export function hungUpright(kind: 'siu' | 'tse', width: number, height: number, reach: number) {
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ color: '#2e2923', roughness: .62, metalness: .5 })
  const rusty = new T.MeshStandardMaterial({ color: '#66432a', roughness: .85, metalness: .25 })
  g.add(uprightBoard(kind, width, height))
  const arm = height / 2 + .12, end = width / 2 + .08
  // The arm, its brace from above and a tie low down that stops the board swinging.
  rod(g, [-reach, arm, 0], [end, arm, 0], .018, iron, 8)
  rod(g, [-reach, arm + Math.min(.55, reach * .3), 0], [width * .25, arm, 0], .007, iron, 6)
  rod(g, [-reach, -height * .34, 0], [-width / 2, -height * .34, 0], .008, iron, 6)
  rod(g, [end, arm - .02, 0], [end, arm + .02, 0], .024, rusty, 8)
  for (const [y, h] of [[arm, .13], [arm + Math.min(.55, reach * .3), .1], [-height * .34, .09]]) {
    box(g, [-reach + .006, y, 0], [.012, h, .09], rusty)
    for (const s of [-1, 1]) rod(g, [-reach, y + s * h * .32, s * .028], [-reach + .02, y + s * h * .32, s * .028], .007, iron, 6)
  }
  // Two hooked links from the arm to eyes on the frame.
  for (const s of [-1, 1]) {
    const x = s * width * .34
    rod(g, [x, height / 2 + .03, 0], [x, arm - .016, 0], .006, iron, 6)
    for (const [y, turn] of [[arm - .004, Math.PI / 2], [height / 2 + .038, 0]]) {
      const eye = new T.Mesh(new T.TorusGeometry(.021, .0055, 6, 14), rusty)
      eye.position.set(x, y, 0)
      eye.rotation.y = turn
      g.add(eye)
    }
  }
  return g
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
  const g = new T.Group(), a = hungUpright('siu', .42, 1.42, .55), b = hungUpright('tse', .38, 1.3, 1.2)
  a.position.set(-.4, 1.33, .2)
  b.position.set(.42, 1.62, .02)
  b.rotation.z = -.09
  crowd(g)
  g.add(a, b)
  box(g, [0, 1.4, -.45], [2.4, 2.4, .04], wallTone('#3a3833'))
  return study(g, 2.4)
}

// P14: the name painted down a door jamb, repeated on a lit box above, with the lamp trough between them.
// Origin on the wall at pavement level under the jamb; nothing stands more than 0.36 m out.
// narrow stacks board, lamp and lit box in one column 0.5 m wide, for a slim pier.
export function jambSign(narrow = false) {
  const g = new T.Group()
  const tall = narrow ? 1.45 : 1.72, boardAt = narrow ? [0, .79] as const : [-.29, .98] as const
  const boxWide = narrow ? .4 : .82
  const wood = picture(jambUrl)
  const slab = new T.Mesh(new T.PlaneGeometry(.27, tall), new T.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: 1.5, roughness: .7 }))
  box(g, [boardAt[0], boardAt[1], .022], [.3, tall + .04, .044], '#8d897d')
  slab.position.set(boardAt[0], boardAt[1], .0455)
  g.add(slab)
  signFixings(slab, { w: .264, h: 1.71, z: .001, frame: .018, tone: '#4a453a', seed: 79,
    screws: [[-1, 1], [1, 1], [-1, .34], [1, .34], [-1, -.34], [1, -.34], [-1, -1], [1, -1]] })
  const top = new T.Group()
  // The narrow one hangs lower, clear under the tin awning.
  top.position.set(narrow ? 0 : .12, narrow ? 2.175 : 2.43, .1)
  g.add(top)
  const [fw, fh] = narrow ? [400, 395] : [620, 300]
  const face = narrow ? picture(boxUrl) : canvasMap(fw, fh, c => {
    c.fillStyle = '#e4e1d2'
    c.fillRect(0, 0, fw, fh)
    c.fillStyle = '#191714'
    for (const [i, ch] of [...'\u660e\u7d39\u5433'].entries()) glyph(c, ch, narrow ? 70 + i * 130 : 130 + i * 180, narrow ? 140 : 112, narrow ? 116 : 128, 130)
    for (const [i, ch] of [...'\u79d1\u7259'].entries()) glyph(c, ch, narrow ? 155 + i * 90 : 265 + i * 90, narrow ? 300 : 232, 66, 72)
    weather(c, fw, fh, 23, .9)
  })
  box(top, [0, 0, 0], [boxWide + .04, .43, .12], '#8f8b7e')
  const lit = new T.MeshStandardMaterial({ map: face, color: '#8a857a', emissive: '#ffedcb', emissiveMap: face, emissiveIntensity: .26, roughness: .3 })
  const panel = new T.Mesh(new T.PlaneGeometry(boxWide, .395), lit)
  panel.position.z = .0615
  top.add(panel)
  signFixings(top, { w: boxWide, h: .395, z: .0618, frame: .022, tone: '#6a665a', seed: 81, glow: .1 })
  // Two iron arms carry the box off the wall, each braced from below.
  for (const x of [-boxWide * .44, boxWide * .44]) {
    rod(top, [x, .14, -.11], [x, .14, -.055], .014, '#4a3a2c')
    rod(top, [x, -.34, -.098], [x, -.22, .045], .009, '#4a3a2c')
    box(top, [x, -.34, -.098], [.05, .08, .012], '#4a3a2c')
  }
  if (narrow) lightboxCase(top, boxWide, .395, .062)
  else box(top, [0, -.23, .005], [.89, .03, .14], '#4e4a41')
  // Water hanging off the box in short threads, a bead at the end of each.
  const drop = new T.MeshPhongMaterial({ color: '#5c6664', transparent: true, opacity: .4, shininess: 120, specular: '#c8d4d2', depthWrite: false })
  const r = random(31)
  for (let i = 0; i < (narrow ? 6 : 14); i++) {
    const x = (-.3 + r() * .6) * (narrow ? .55 : 1.2), len = .015 + r() ** 2 * .09, z = .03 + r() * .04
    rod(top, [x, -.22, z], [x, -.22 - len, z], .0009, drop, 4)
    const bead = new T.Mesh(new T.SphereGeometry(.0032, 8, 6), drop)
    bead.position.set(x, -.222 - len, z)
    top.add(bead)
  }
  lampTrough(g, narrow)
  // A knot of loose flex hanging beside the lamp. The narrow pier keeps only one short lead.
  if (narrow) wire(g, [[-.18, 2.22, .05], [-.21, 2.0, .09], [-.19, 1.7, .05], [-.16, 1.52, .05]], .005)
  else looseFlex(g)
  return g
}

const pictures = new Map<string, T.Texture>()
// The dentist's lettering is painted pictures: tools-project/signs/guide-dentist-ng.mjs.
function picture(url: string) {
  let map = pictures.get(url)
  if (!map) {
    map = new T.TextureLoader().load(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    pictures.set(url, map)
  }
  return map
}

// The lamp over the door: opal glass in a rusted iron cage, leaning out wider at the top, its tube showing
// through as a bright band and a season of grime and dead flies settled in the bottom.
function lampTrough(g: T.Group, narrow: boolean) {
  const [top, foot, high, y] = narrow ? [.25, .18, .36, 1.74] : [.25, .18, .72, 1.66], x = narrow ? 0 : .07
  const face = canvasMap(1024, 256, c => {
    const r = random(47)
    for (let side = 0; side < 4; side++) {
      const x0 = side * 256
      c.fillStyle = '#9c9478'; c.fillRect(x0, 0, 256, 256)
      const glow = c.createRadialGradient(x0 + 128, 108, 8, x0 + 128, 118, 170)
      glow.addColorStop(0, '#fff6d8'); glow.addColorStop(.45, '#e8dcb4'); glow.addColorStop(1, '#8a8064')
      c.fillStyle = glow; c.fillRect(x0, 0, 256, 256)
      c.fillStyle = 'rgba(255,252,232,.55)'; c.fillRect(x0 + 34, 92, 188, 22)
      const silt = c.createLinearGradient(0, 170, 0, 256)
      silt.addColorStop(0, 'rgba(70,52,28,0)'); silt.addColorStop(1, 'rgba(58,42,22,.85)')
      c.fillStyle = silt; c.fillRect(x0, 170, 256, 86)
    }
    for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(32,24,14,.75)'; c.beginPath(); c.ellipse(r() * 1024, 248 - r() ** 3 * 90, 1.5 + r() * 4, 1 + r() * 2.5, r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 34; i++) {
      const u = r() * 1024, long = 20 + r() * 150, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 3 ? 'rgba(112,62,26,.6)' : 'rgba(60,48,30,.5)'); run.addColorStop(1, 'rgba(112,62,26,0)')
      c.fillStyle = run; c.fillRect(u, 0, 1.5 + r() * 6, long)
    }
    // A crack across the front pane.
    c.strokeStyle = 'rgba(50,40,26,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(20, 40)
    for (let i = 1; i < 9; i++) c.lineTo(20 + i * 17 + r() * 14, 40 + i * 19 + r() * 16)
    c.stroke()
  })
  const glass = new T.MeshStandardMaterial({ map: face, emissive: '#ffe9c0', emissiveMap: face, emissiveIntensity: .42, roughness: .22 })
  const tin = new T.MeshStandardMaterial({ color: '#4a4034', roughness: .6, metalness: .45 })
  const trough = new T.Mesh(new T.CylinderGeometry(top, foot, high, 4, 1).rotateY(Math.PI / 4), [glass, tin, tin])
  trough.scale.set(1, 1, .8)
  trough.position.set(x, y, .14)
  g.add(trough)
  // Angle iron down each corner and round both rims, and a lip for the rain to drip from.
  const corner = (i: number, up: boolean): [number, number, number] => {
    const reach = (up ? top : foot) * Math.SQRT1_2
    return [x + (i === 1 || i === 2 ? 1 : -1) * reach, y + (up ? .5 : -.5) * high, .14 + (i < 2 ? 1 : -1) * reach * .8]
  }
  for (let i = 0; i < 4; i++) {
    rod(g, corner(i, false), corner(i, true), .007, '#453627', 6)
    for (const up of [false, true]) rod(g, corner(i, up), corner((i + 1) % 4, up), up ? .011 : .009, '#453627', 6)
  }
  box(g, [x, y + high / 2 + .014, .14], [top * 1.5, .016, top * 1.22], '#554a3a')
  // It hangs from the box above on two flats.
  for (const side of [-1, 1]) box(g, [x + side * top * .5, y + high / 2 + .06, .09], [.02, .1, .012], '#453627')
  if (!narrow) box(g, [x, 2.1, .09], [.52, .16, .18], new T.MeshStandardMaterial({ color: '#77736a', roughness: .95 }))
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
