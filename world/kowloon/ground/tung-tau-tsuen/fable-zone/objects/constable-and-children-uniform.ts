import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { cellUV, seeded, sheet } from './canvas-lorry-kit'
import { bandRound, round, type Fit } from './constable-and-children-fit'

// What a Royal Hong Kong Police constable wore on the beat in the summer of the late 1980s, made to fit a shared
// figure: peaked cap with the silver badge, olive green drill shirt with pocket flaps and shoulder numbers, a
// whistle chain, and a black leather belt carrying a flapped revolver holster with its lanyard, an ammunition
// pouch, a handcuff pouch and a beat radio. Drawn from general knowledge of the uniform, not from a photograph:
// the shade of green, the badge's drawing, the number 4172 and the exact set of pouches are not checked.
type Ctx = CanvasRenderingContext2D
type Rect = [number, number, number, number]
export const GREEN = '#69714f'
// The same cloth as the figure's own shirt shows it once its folds are painted in.
const PATCH = '#5d6645'

const cells = {
  pocket: [0, 0, 128, 160], strap: [128, 0, 160, 48], strapL: [128, 48, 160, 48], badge: [288, 0, 96, 96], crest: [384, 0, 128, 128],
  leather: [0, 160, 128, 128], silver: [128, 96, 32, 32], cloth: [128, 160, 128, 128], radio: [256, 128, 64, 160],
  grip: [160, 96, 32, 32], green: [320, 128, 96, 96], white: [416, 128, 48, 48], placket: [464, 128, 48, 160], rattan: [0, 288, 512, 224],
} satisfies Record<string, Rect>
export type KitCell = keyof typeof cells
export const kitCell = (name: KitCell, inset = 1.5) => { const [x, y, w, h] = cells[name]; return [(x + inset) / 512, 1 - (y + h - inset) / 512, (x + w - inset) / 512, 1 - (y + inset) / 512] }

function paint(c: Ctx) {
  const r = seeded(977)
  c.clearRect(0, 0, 512, 512)
  const into = (name: KitCell, draw: (w: number, h: number) => void) => { const [x, y, w, h] = cells[name]; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(w, h); c.restore() }
  const weave = (w: number, h: number, light: string, dark: string, n: number) => { for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? light : dark; c.fillRect(r() * w, r() * h, 1 + r() * 2, 1) } }
  const stitch = (x0: number, y0: number, x1: number, y1: number, tone: string) => { c.strokeStyle = tone; c.lineWidth = 1; c.setLineDash([3, 2]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]) }
  const button = (x: number, y: number, rad: number) => { const g = c.createRadialGradient(x - rad * .3, y - rad * .3, rad * .1, x, y, rad); g.addColorStop(0, '#f2f2ee'); g.addColorStop(.6, '#a9aaa6'); g.addColorStop(1, '#55575a'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 6.3); c.fill() }
  // A breast pocket: a box pleat down the middle, a pointed flap buttoned over it, washed pale along the edges.
  into('pocket', (w, h) => {
    c.fillStyle = PATCH; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(210,214,180,.14)', 'rgba(30,36,20,.16)', 2600)
    c.fillStyle = 'rgba(30,36,20,.3)'; c.fillRect(w / 2 - 15, 44, 2, h); c.fillRect(w / 2 + 13, 44, 2, h)
    c.fillStyle = 'rgba(214,218,186,.16)'; c.fillRect(w / 2 - 13, 44, 26, h)
    stitch(5, 50, 5, h - 5, 'rgba(34,40,24,.6)'); stitch(w - 5, 50, w - 5, h - 5, 'rgba(34,40,24,.6)'); stitch(5, h - 5, w - 5, h - 5, 'rgba(34,40,24,.6)')
    // The flap casts a line of shade on the pocket under it.
    c.fillStyle = 'rgba(20,24,12,.5)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 40); c.lineTo(w / 2, 56); c.lineTo(0, 40); c.fill()
    c.fillStyle = '#636c49'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 36); c.lineTo(w / 2, 51); c.lineTo(0, 36); c.fill()
    c.save(); c.beginPath(); c.rect(0, 0, w, 52); c.clip(); weave(w, 52, 'rgba(214,218,186,.16)', 'rgba(30,36,20,.14)', 800); c.restore()
    stitch(4, 4, 4, 34, 'rgba(34,40,24,.55)'); stitch(w - 4, 4, w - 4, 34, 'rgba(34,40,24,.55)'); stitch(4, 34, w / 2, 47, 'rgba(34,40,24,.55)'); stitch(w / 2, 47, w - 4, 34, 'rgba(34,40,24,.55)')
    button(w / 2, 36, 6.5)
  })
  // The shoulder straps: the number in white metal on a red backing (an English speaker's), a button at the
  // collar end. One picture for each shoulder, so that both numbers read from in front.
  for (const [name, flip] of [['strap', false], ['strapL', true]] as const) into(name, (w, h) => {
    c.fillStyle = '#616a48'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(214,218,186,.16)', 'rgba(30,36,20,.16)', 900)
    const x = (px: number) => flip ? w - px : px
    stitch(x(3), 4, x(w - 14), 4, 'rgba(34,40,24,.6)'); stitch(x(3), h - 4, x(w - 14), h - 4, 'rgba(34,40,24,.6)')
    c.fillStyle = '#8e2a22'; c.fillRect(Math.min(x(18), x(104)), 9, 86, h - 18)
    c.font = 'bold 30px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = '#3a3c3e'; c.fillText('4172', x(61) + 1, h / 2 + 3)
    c.fillStyle = '#e2e3df'; c.fillText('4172', x(61), h / 2 + 1.5)
    button(x(w - 22), h / 2, 8)
  })
  // The cap badge, cut out: a crowned wreath round a roundel, in white metal.
  const crest = (w: number, h: number, metal: boolean) => {
    const tone = (a: string, b: string) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, a); g.addColorStop(1, b); return g }
    c.fillStyle = metal ? tone('#eeeeea', '#8d8f8e') : '#2c3f7a'
    c.beginPath(); c.ellipse(w / 2, h * .58, w * .4, h * .34, 0, 0, 6.3); c.fill()
    // Crown above.
    c.beginPath(); c.moveTo(w * .3, h * .3); c.lineTo(w * .26, h * .1); c.lineTo(w * .4, h * .2); c.lineTo(w * .5, h * .04); c.lineTo(w * .6, h * .2); c.lineTo(w * .74, h * .1); c.lineTo(w * .7, h * .3); c.fill()
    c.fillStyle = metal ? '#5d6062' : '#d9c58a'
    for (let i = 0; i < 14; i++) { const a = Math.PI * .15 + i / 13 * Math.PI * 1.7 + Math.PI / 2; c.save(); c.translate(w / 2 + Math.cos(a) * w * .31, h * .58 + Math.sin(a) * h * .26); c.rotate(a + 1.2); c.beginPath(); c.ellipse(0, 0, w * .055, w * .022, 0, 0, 6.3); c.fill(); c.restore() }
    c.fillStyle = metal ? tone('#fafaf6', '#a4a6a4') : '#efe9d6'
    c.beginPath(); c.arc(w / 2, h * .58, w * .2, 0, 6.3); c.fill()
    c.fillStyle = metal ? '#6a6d70' : '#2c3f7a'
    c.beginPath(); c.arc(w / 2, h * .58, w * .13, 0, 6.3); c.fill()
    c.fillStyle = metal ? '#dcdcd8' : '#efe9d6'; c.fillRect(w * .42, h * .56, w * .16, h * .04); c.fillRect(w * .48, h * .5, w * .04, h * .16)
  }
  into('badge', (w, h) => crest(w, h, true))
  // A school badge for a shirt pocket (the school is invented): white cloth with a dark blue shield.
  into('crest', (w, h) => {
    c.fillStyle = '#e8e5d9'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(255,255,255,.14)', 'rgba(120,120,110,.05)', 1200)
    stitch(6, 8, w - 6, 8, 'rgba(120,120,112,.7)'); stitch(6, 8, 6, h - 8, 'rgba(120,120,112,.7)'); stitch(w - 6, 8, w - 6, h - 8, 'rgba(120,120,112,.7)'); stitch(6, h - 8, w - 6, h - 8, 'rgba(120,120,112,.7)')
    c.save(); c.translate(w * .26, h * .2); crest(w * .48, h * .56, false); c.restore()
  })
  // Black belt leather: fine grain, a stitched edge top and bottom, scuffs.
  into('leather', (w, h) => {
    c.fillStyle = '#131314'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(120,118,112,.18)', 'rgba(0,0,0,.4)', 2600)
    for (let i = 0; i < 40; i++) { c.strokeStyle = 'rgba(150,146,136,' + (.06 + r() * .14) + ')'; c.lineWidth = .6 + r(); const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 8); c.stroke() }
    stitch(0, 9, w, 9, 'rgba(120,116,108,.55)'); stitch(0, h - 9, w, h - 9, 'rgba(120,116,108,.55)')
  })
  into('silver', (w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e6e6e2'); g.addColorStop(.5, '#a3a5a4'); g.addColorStop(1, '#d2d3cf'); c.fillStyle = g; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(255,255,255,.3)', 'rgba(40,42,44,.25)', 300) })
  // Black cap cloth.
  into('cloth', (w, h) => { c.fillStyle = '#17181b'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(110,112,120,.16)', 'rgba(0,0,0,.4)', 3200) })
  // The beat radio's face: a speaker grille, a channel knob's legend, a maker's plate left blank.
  into('radio', (w, h) => {
    c.fillStyle = '#2a2c2e'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(130,132,134,.14)', 'rgba(0,0,0,.3)', 900)
    for (let y = 56; y < 120; y += 6) { c.fillStyle = '#0c0d0e'; c.fillRect(10, y, w - 20, 3) }
    c.fillStyle = '#7c7e80'; c.fillRect(12, 16, w - 24, 22)
    c.fillStyle = '#17181a'; c.fillRect(15, 19, w - 30, 16)
    c.fillStyle = '#b9bbb8'; c.fillRect(14, 132, 22, 10)
  })
  // Chequered walnut of the revolver's grip.
  into('grip', (w, h) => { c.fillStyle = '#5a3824'; c.fillRect(0, 0, w, h); for (let i = -h; i < w; i += 5) { c.strokeStyle = 'rgba(24,12,6,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke() } })
  into('green', (w, h) => { c.fillStyle = PATCH; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(214,218,186,.15)', 'rgba(30,36,20,.16)', 1800) })
  into('white', (w, h) => { c.fillStyle = '#e4e1d5'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(255,255,255,.14)', 'rgba(120,120,110,.05)', 1400) })
  // The buttoned front of a white school shirt: a stitched strip with four pearl buttons.
  into('placket', (w, h) => {
    c.fillStyle = '#e8e5d9'; c.fillRect(0, 0, w, h); weave(w, h, 'rgba(255,255,255,.14)', 'rgba(120,120,110,.05)', 900)
    stitch(7, 0, 7, h, 'rgba(120,120,112,.6)'); stitch(w - 7, 0, w - 7, h, 'rgba(120,120,112,.6)')
    for (let i = 0; i < 4; i++) { const y = 20 + i * 40; c.fillStyle = 'rgba(90,90,84,.35)'; c.beginPath(); c.arc(w / 2 + 1, y + 1.5, 6, 0, 6.3); c.fill(); button(w / 2, y, 5.5); c.fillStyle = '#f4f2ea'; c.beginPath(); c.arc(w / 2, y, 4, 0, 6.3); c.fill(); c.fillStyle = '#8f8f88'; c.fillRect(w / 2 - 1.6, y - .6, 1.2, 1.2); c.fillRect(w / 2 + .6, y - .6, 1.2, 1.2) }
  })
  // Woven rattan for the school cases: split cane over and under round upright stakes, yellowed by handling,
  // darker where hands and knees have polished it.
  into('rattan', (w, h) => {
    c.fillStyle = '#b08a4c'; c.fillRect(0, 0, w, h)
    for (let row = 0; row * 7 < h; row++) for (let col = -1; col * 14 < w; col++) {
      const x = col * 14 + (row % 2 ? 7 : 0), y = row * 7, tone = 150 + r() * 50
      const g = c.createLinearGradient(0, y, 0, y + 7); g.addColorStop(0, `rgb(${tone * .62},${tone * .46},${tone * .22})`); g.addColorStop(.4, `rgb(${tone + 30},${tone * .86 + 14},${tone * .5})`); g.addColorStop(1, `rgb(${tone * .55},${tone * .4},${tone * .18})`)
      c.fillStyle = g; c.beginPath(); c.ellipse(x + 7, y + 3.5, 7.4, 3.3, 0, 0, 6.3); c.fill()
    }
    for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, rad = 14 + r() * 40, g = c.createRadialGradient(x, y, 1, x, y, rad); g.addColorStop(0, 'rgba(70,44,16,.3)'); g.addColorStop(1, 'rgba(70,44,16,0)'); c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2) }
  })
}

let made: { cloth: T.MeshStandardMaterial, gloss: T.MeshStandardMaterial } | null = null
// One picture, two finishes: dull for cloth, cane and paper; bright for leather, metal and the cap's peak.
export function kitSkins() {
  if (made) return made
  const map = canvasMap(512, 512, paint)
  return made = {
    cloth: new T.MeshStandardMaterial({ name: 'constable-cloth', map, roughness: .86, side: T.DoubleSide, alphaTest: .5 }),
    gloss: new T.MeshStandardMaterial({ name: 'constable-gloss', map, roughness: .32, metalness: .35, side: T.DoubleSide, alphaTest: .5 }),
  }
}

const boxed = (cell: KitCell, w: number, h: number, d: number, x = 0, y = 0, z = 0) => cellUV(new T.BoxGeometry(w, h, d), kitCell(cell)).translate(x, y, z)
const mesh = (name: string, geo: T.BufferGeometry, gloss = true) => { const m = new T.Mesh(geo, gloss ? kitSkins().gloss : kitSkins().cloth); m.name = name; return m }

// The peaked cap, fitted to the head and pinned to it: stiff crown rising to the front, black band, patent
// peak, a narrow chin strap on two buttons and the badge on the front of the crown.
export function cap(f: Fit) {
  const top = f.crown(), level = top - .096, slice = f.girth(['Head'], top - .075, .03)
  const cx = (slice.x0 + slice.x1) / 2, cz = (slice.z0 + slice.z1) / 2, rx = (slice.x1 - slice.x0) / 2 + .007, rz = (slice.z1 - slice.z0) / 2 + .007
  const g = new T.Group()
  g.name = 'constable-cap'
  // Rings of the cap from the band up: [how far out, height, how much the front of this ring is lifted].
  const rings: [number, number, number][] = [[.995, -.004, 0], [1, 0, 0], [1, .04, 0], [1.02, .043, .2], [1.2, .088, 1], [1.21, .098, 1], [1.15, .106, 1], [.6, .11, 1], [0, .11, 1]]
  const cols = 40
  const shell = (from: number, to: number, cell: KitCell) => cellUV(sheet(to - from + 1, cols + 1, (i, j) => {
    // The seam is at the back; a is 0 in front.
    const [out, y, lift] = rings[from + i], a = Math.PI + j / cols * Math.PI * 2
    return [[Math.sin(a) * rx * out, y + lift * .016 * Math.cos(a), -Math.cos(a) * rz * out], [j / cols * 4 % 1, i / (to - from)], null]
  }), kitCell(cell))
  g.add(mesh('cap-band', shell(0, 2, 'cloth'), false), mesh('cap-crown', shell(2, 8, 'cloth'), false))
  // The peak: a stiff curved plate, widest in front, sloping down.
  const reach = 1.12, rows = 5
  const peak = sheet(rows, 21, (i, j) => {
    const a = (j / 20 - .5) * 2 * reach, depth = .062 * Math.cos(a / reach * Math.PI / 2) ** .6 * (i / (rows - 1))
    return [[Math.sin(a) * (rx + depth * (.4 + .6 * Math.cos(a))), .004 - depth * .42 - .004 * Math.sin(i / (rows - 1) * Math.PI), -Math.cos(a) * rz - depth * Math.cos(a)], [j / 20, i / (rows - 1)], null]
  })
  g.add(mesh('cap-peak', cellUV(peak, kitCell('leather', 14))))
  // Chin strap across the front, above the peak, and its buttons.
  const strap = sheet(2, 17, (i, j) => { const a = (j / 16 - .5) * 2.5; return [[Math.sin(a) * (rx + .003), .008 + i * .012, -Math.cos(a) * (rz + .003)], [j / 16, .3 + i * .2], null] })
  g.add(mesh('cap-strap', cellUV(strap, kitCell('leather', 14))))
  for (const s of [-1, 1]) { const b = mesh('cap-button', cellUV(new T.SphereGeometry(.0065, 10, 6), kitCell('silver')).scale(1, 1, .6)); b.position.set(Math.sin(1.25 * s) * (rx + .004), .014, -Math.cos(1.25) * (rz + .004)); b.rotation.y = -1.25 * s; g.add(b) }
  // The badge: low relief, standing on the front of the crown.
  const badge = new T.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2).scale(.029, .031, .004), uv = badge.attributes.uv, p = badge.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 - p.getX(i) / .058, .5 + p.getY(i) / .062)
  const crest = mesh('cap-badge', cellUV(badge, kitCell('badge')))
  crest.position.set(0, .07, -rz * 1.1 - .004); crest.rotation.x = .38
  g.add(crest)
  // Worn level, the peak just above the brows.
  g.position.set(cx, level, cz)
  g.rotation.x = -.05
  f.pin('head', g)
}

// Things on the chest and shoulders: two patch pockets with buttoned flaps, the numbered shoulder straps, and the
// whistle chain from the left shoulder button into the left pocket. Pockets, flaps and straps have their own
// thickness and edges; the buttons are domes, not paint.
export function shirtFittings(f: Fit) {
  const arm = f.rest('armL'), chest = arm.y - .13, parts: ('Top')[] = ['Top'], w = .1, h = .125
  const dome = (name: string, at: T.Vector3, r: number, tilt = 0) => { const b = mesh(name, cellUV(new T.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), kitCell('silver')).rotateX(tilt)); b.position.copy(at); f.pin('torso', b) }
  for (const s of [-1, 1]) {
    const x = s * .092
    // The pocket's bag below the flap, then the flap over it: the top of the picture, cut to its point.
    f.pin('torso', mesh('constable-pocket', cellUV(f.slabOnFront(parts, x, chest - h * .16, w, h * .68, .0045, 7, [0, 0, 1, .68]), kitCell('pocket')), false))
    f.pin('torso', mesh('constable-pocket-flap', cellUV(f.slabOnFront(parts, x, chest, w * 1.04, h, .0085, 9, [0, 0, 1, 1], u => (36 + 15 * (1 - Math.abs(u * 2 - 1))) / 160), kitCell('pocket')), false))
    const by = chest + h / 2 - h * 36 / 160
    dome('constable-pocket-button', new T.Vector3(x, by, f.front(parts, x, by) - .0088), .0052, -Math.PI / 2)
  }
  // His right strap runs from the shoulder in to the collar; his left is laid the other way, so that both
  // pictures face the front.
  const out = Math.abs(arm.x) - .03, inn = Math.abs(arm.x) - .108
  const right = f.strap(parts, [out, arm.z - .006], [inn, arm.z - .002], .044), left = f.strap(parts, [-out, arm.z - .006], [-inn, arm.z - .002], .044)
  f.pin('torso', mesh('constable-number', cellUV(right.geometry, kitCell('strap')), false))
  f.pin('torso', mesh('constable-number', cellUV(left.geometry, kitCell('strapL')), false))
  dome('constable-strap-button', right.at(.86), .0058); dome('constable-strap-button', left.at(.86), .0058)
  // The chain runs from the left strap's button over the front of the shoulder and hangs in a shallow loop on
  // the cloth to the pocket's button.
  const from = left.at(.86), to = new T.Vector3(-.092, chest + h / 2 - h * 36 / 160 + .012, 0), points: T.Vector3[] = [from.clone().add(new T.Vector3(0, .003, -.006))]
  for (let i = 1; i <= 12; i++) {
    const t = i / 12, x = T.MathUtils.lerp(from.x, to.x, t) + .014 * Math.sin(t * Math.PI), y = T.MathUtils.lerp(from.y, to.y, t ** .7) - .014 * Math.sin(t * Math.PI), z = f.front(parts, x, y, .03)
    if (Number.isFinite(z)) points.push(new T.Vector3(x, y, Math.min(z - .003, i < 3 ? from.z - .02 * i : Infinity)))
  }
  f.pin('torso', mesh('constable-chain', cellUV(new T.TubeGeometry(new T.CatmullRomCurve3(points), 40, .0016, 5), kitCell('silver'))))
}

// The belt and what hangs on it, pinned to the hips. Angles go round from the buckle toward his right.
export function belt(f: Fit, height: number) {
  const slice = f.girth(['Bottom'], height - .01, .014)
  const hang = (name: string, angle: number, build: (g: T.Group) => void, out = .006) => {
    const g = new T.Group(), p = round(slice, angle, out)
    g.name = name
    g.position.set(p.at[0], height, p.at[1]); g.rotation.y = p.turn
    build(g)
    f.pin('hips', g)
  }
  const stud = (g: T.Group, x: number, y: number, z: number) => { const s = mesh('stud', cellUV(new T.SphereGeometry(.006, 8, 5), kitCell('silver'))); s.position.set(x, y, z); g.add(s) }
  f.pin('hips', mesh('constable-belt', cellUV(bandRound(slice, height - .026, height + .026, .006, 1), kitCell('leather'))))
  // Buckle: a plain white metal frame with its tongue.
  hang('belt-buckle', 0, g => { g.add(mesh('buckle', boxed('silver', .058, .056, .005, 0, 0, .003)), mesh('buckle-in', boxed('leather', .04, .04, .003, 0, 0, .0052)), mesh('tongue', boxed('silver', .034, .006, .004, .006, 0, .0065))) })
  // Holster on the right hip: a flapped pouch raked forward, the revolver's chequered butt showing under the
  // flap's rear edge, and the lanyard from its ring to the belt.
  hang('holster', 1.2, g => {
    const body = boxed('leather', .092, .2, .04), p = body.attributes.position
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = .5 - y / .2; p.setX(i, p.getX(i) * (1 - .45 * t * t) - t * .03); p.setZ(i, p.getZ(i) * (1 - .25 * t)) }
    body.computeVertexNormals()
    const pouch = mesh('holster-body', body); pouch.position.set(.004, -.105, .024); g.add(pouch)
    const flap = mesh('holster-flap', boxed('leather', .1, .085, .046)); flap.position.set(.004, -.03, .025); g.add(flap)
    stud(g, .0, -.062, .05)
    const butt = mesh('revolver-butt', cellUV(new T.CapsuleGeometry(.014, .05, 3, 8).scale(1.25, 1, .8), kitCell('grip'))); butt.position.set(.052, .012, .026); butt.rotation.z = -.75; g.add(butt)
    const line = new T.CatmullRomCurve3([[.07, .03, .026], [.085, -.02, .03], [.07, -.12, .032], [.03, -.17, .034], [-.03, -.1, .03], [-.05, -.01, .012], [-.05, .02, .006]].map(v => new T.Vector3(...v)))
    g.add(mesh('lanyard', cellUV(new T.TubeGeometry(line, 30, .003, 5), kitCell('cloth')), false))
    g.add(mesh('holster-loop', boxed('leather', .06, .07, .008, .004, -.005, .006)))
  })
  // Ammunition pouch in front of the holster: twelve rounds under a studded flap.
  hang('ammunition-pouch', .62, g => { g.add(mesh('pouch', boxed('leather', .068, .058, .03, 0, -.004, .019)), mesh('pouch-flap', boxed('leather', .072, .03, .034, 0, .012, .019))); stud(g, 0, -.004, .036) })
  // Handcuff pouch behind the right hip.
  hang('handcuff-pouch', 2.5, g => { g.add(mesh('pouch', boxed('leather', .09, .1, .03, 0, -.012, .019)), mesh('pouch-flap', boxed('leather', .094, .05, .034, 0, .016, .019))); stud(g, 0, -.012, .036) })
  // Beat radio in a leather frog on the left hip, its aerial standing up beside the ribs.
  hang('beat-radio', -1.5, g => {
    g.add(mesh('radio', boxed('radio', .064, .15, .036, 0, .02, .024), false), mesh('radio-frog', boxed('leather', .07, .075, .042, 0, -.02, .024)))
    const aerial = mesh('aerial', cellUV(new T.CylinderGeometry(.0028, .0042, .12, 6), kitCell('cloth'))); aerial.position.set(.02, .155, .024); g.add(aerial)
    const knob = mesh('knob', cellUV(new T.CylinderGeometry(.008, .008, .014, 8), kitCell('cloth'))); knob.position.set(-.016, .102, .024); g.add(knob)
  })
}
