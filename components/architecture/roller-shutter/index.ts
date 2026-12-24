import { signFixings } from '../../signs/fixings'
import { pastedPaper } from '../../signs/pasted-paper'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../engine/objects'
import { corrugatedSheet } from '../corrugated-sheet'
import { canvasMap } from '../../../materials/canvas-map'
import { selfLight } from '../self-light'
import { timberBoard } from '../../signs/timber-board'

// A corrugated roller shutter with an expanding scissor gate drawn part way across it, and the shop's painted
// boards above and beside it (P04). It faces +z, stands on y = 0 and is centred on x = 0.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'
export type RollerShutter = { width?: number, height?: number, gate?: number, sign?: string, board?: string, neighbour?: string, seed?: number, compact?: boolean }

function grime(seed: number, base: string, w: number, h: number, heavy = 1, over?: (c: CanvasRenderingContext2D) => void) {
  return canvasMap(w, h, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 130 * heavy; i++) {
      const x = r() * w, y = r() * h, R = 4 + r() * r() * w * .16, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(60,48,34,.24)', 'rgba(236,232,220,.2)', 'rgba(130,78,40,.2)'][i % 3]); g.addColorStop(1, 'rgba(110,100,90,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 90 * heavy; i++) { c.fillStyle = 'rgba(58,44,30,' + r() * .2 + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 8 + r() * h * .18) }
    for (let i = 0; i < w * h / 130; i++) { c.fillStyle = i % 2 ? 'rgba(40,32,22,.3)' : 'rgba(255,252,240,.16)'; c.fillRect(r() * w, r() * h, 1.5, 1.5) }
    const foot = c.createLinearGradient(0, h * .8, 0, h)
    foot.addColorStop(0, 'rgba(50,36,22,0)'); foot.addColorStop(1, 'rgba(50,36,22,.6)')
    c.fillStyle = foot; c.fillRect(0, h * .8, w, h * .2)
    over?.(c)
  })
}

// A painted board: characters spread along its long side, then weathered, in a nailed timber surround.
function painted(o: T.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, color: string, seed: number, tilt = 0, name = '') {
  const down = h > w, px = 640, r = random(seed + 40)
  // Lettered in the picture's first paint: a second pass after it was lost and left the board blank.
  const map = grime(seed, '#e9e4d2', Math.round(w * px), Math.round(h * px), .7, c => {
  const cw = c.canvas.width, ch = c.canvas.height
  const step = (down ? ch : cw) / text.length, size = Math.min(step * .93, (down ? cw : ch) * .8)
  c.fillStyle = c.strokeStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han; c.lineWidth = size * .035
  ;[...text].forEach((t, i) => {
    const at = step * (i + .5), u = (down ? cw / 2 : at) + (r() - .5) * size * .05, v = (down ? at : ch / 2) + (r() - .5) * size * .06
    c.fillText(t, u, v); c.strokeText(t, u, v)
  })
  // Sun and rain lift the paint in flecks and craze it along the grain of the boards.
  for (let i = 0; i < cw * ch / 260; i++) {
    c.fillStyle = i % 4 ? 'rgba(233,228,210,.75)' : 'rgba(92,68,44,.6)'
    c.fillRect(r() * cw, r() * ch, 1 + r() * r() * 5, 1 + r() * r() * (i % 9 ? 3 : 16))
  }
  for (let k = 1; k < 4; k++) {
    c.fillStyle = 'rgba(70,54,36,.34)'
    if (down) c.fillRect(cw * k / 4 + (r() - .5) * 6, 0, 2, ch); else c.fillRect(0, ch * k / 4 + (r() - .5) * 6, cw, 2)
  }
  })
  const part = new T.Group(); part.name = name; part.position.set(x, y, z); part.rotation.z = tilt; o.add(part)
  box(part, [0, 0, 0], [w, h, .03], '#8a806a')
  const face = new T.Mesh(new T.PlaneGeometry(w - .024, h - .024), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .4, roughness: .72 }))
  face.position.z = .017
  part.add(face)
  // The tall name board has weathered longest: rust from its fixings, and two iron straps holding it to the jamb.
  if (name === 'board') {
    signFixings(part, { w: w - .036, h: h - .036, z: .0172, frame: 0, seed: seed + 9, screws: [[-.6, .98], [.6, .98], [-.6, -.98], [.6, -.98], [-.7, .12], [.7, -.3]] })
    for (const y of [-h * .36, h * .36]) {
      const strap = new T.Mesh(new T.BoxGeometry(w + .07, .022, .006), new T.MeshStandardMaterial({ color: '#59402c', roughness: .5, metalness: .6 }))
      strap.position.set(0, y, -.008)
      part.add(strap)
      for (const s of [-1, 1]) {
        const head = new T.Mesh(new T.SphereGeometry(.007, 8, 6).scale(1, 1, .6), strap.material)
        head.position.set(s * (w / 2 + .022), y, -.004)
        part.add(head)
      }
    }
  }
  const timber = new T.MeshStandardMaterial({ color: '#5d4a36', roughness: .85 })
  const nail = new T.MeshStandardMaterial({ color: '#3a302a', roughness: .5, metalness: .5 })
  for (const s of [-1, 1]) {
    const rail = new T.Mesh(new RoundedBoxGeometry(w + .006, .018, .022, 2, .005), timber)
    rail.position.set(0, s * (h / 2 - .007), .023)
    const stile = new T.Mesh(new RoundedBoxGeometry(.018, h - .02, .022, 2, .005), timber)
    stile.position.set(s * (w / 2 - .007), 0, .022)
    part.add(rail, stile)
    for (const t of [-1, 1]) rod(part, [s * (w / 2 - .008), t * (h / 2 - .008), .03], [s * (w / 2 - .008), t * (h / 2 - .008), .038], .005, nail, 8)
  }
}

// A dark cloth knotted to the head of the shutter, hanging in folds.
function knottedRag(o: T.Object3D, x: number, y: number, z: number) {
  const g = new T.PlaneGeometry(.11, .34, 16, 20)
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i) - .5, drop = 1 - uv.getY(i)
    const spread = .3 + .7 * Math.sin(Math.min(1, drop * 1.5) * Math.PI / 2) - .35 * drop * drop
    p.setXYZ(i, u * .11 * spread + .018 * drop * drop, -drop * (.34 - .09 * Math.abs(Math.sin(u * 8 + 1))), .012 * spread * Math.sin(u * 24 + drop * 3))
  }
  g.computeVertexNormals()
  const cloth = new T.MeshStandardMaterial({ map: grime(91, '#2b2926', 128, 256), roughness: 1, side: T.DoubleSide })
  const hung = new T.Mesh(g, cloth)
  hung.position.set(x, y, z)
  const knot = new T.Mesh(new T.IcosahedronGeometry(.022, 1), cloth)
  knot.scale.set(1.1, .8, .8)
  knot.position.set(x, y, z)
  o.add(hung, knot)
}

// A plain painted block. The shared colour finish of box() is too dark for pale street paint.
function slab(o: T.Object3D, at: [number, number, number], size: [number, number, number], tone: string) {
  const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color: tone, roughness: .8 }))
  m.position.set(...at)
  o.add(m)
  return m
}

export function rollerShutter(o: T.Object3D, { width = 1.27, height = 2.35, gate = .74, sign = '科牙界世', board = '陳發牙醫', neighbour = '療所', seed = 17, compact = false }: RollerShutter = {}) {
  const r = random(seed)
  // Slats: one tube of a profile per course, sharing a weathered sheet down the whole curtain.
  const sheet = grime(seed + 1, compact ? '#a9aaa4' : '#cfcfc8', 1024, 1024, compact ? 1.6 : 1, c => {
    const q = random(seed + 2)
    // Rust has eaten in from the foot and the guides; the old olive coat shows where the grey has lifted.
    for (let i = 0; i < 520; i++) {
      const edge = i % 3 === 0, x = edge ? (q() < .5 ? q() * q() * 90 : 1024 - q() * q() * 90) : q() * 1024, y = edge ? q() * 1024 : 1024 - q() ** 3 * 330, R = 1.5 + q() * q() * q() * 24
      for (const [fill, k] of [['rgba(122,120,88,.75)', 1.5], [i % 4 ? 'rgba(98,54,28,.9)' : 'rgba(52,32,20,.9)', 1]] as const) {
        c.fillStyle = fill; c.beginPath()
        for (let a = 0; a < 9; a++) { const d = R * k * (.5 + q() * .8); c.lineTo(x + Math.cos(a * .7) * d * 1.4, y + Math.sin(a * .7) * d * .7) }
        c.fill()
      }
    }
    // Hands pull it down by the middle: a black, greasy patch with rubbed metal inside it.
    for (let i = 0; i < 240; i++) { c.fillStyle = i % 4 ? `rgba(26,20,14,${.08 + q() * .2})` : 'rgba(214,214,204,.35)'; c.fillRect(512 + (q() - .5) * 330 * q(), 800 + (q() - .5) * 130, 4 + q() * 26, 2 + q() * 5) }
  })
  const steel = new T.MeshStandardMaterial({ map: sheet, roughness: .48, metalness: .35 })
  const pitch = .042, n = Math.floor(height / pitch)
  for (let i = 0; i < n; i++) {
    const g = new T.CylinderGeometry(pitch * .62, pitch * .62, width, 10, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, .45)
    const uv = g.attributes.uv
    // Years of shoves from carts have left the lower courses dented.
    if (i * pitch < 1) {
      const full = new T.CylinderGeometry(pitch * .62, pitch * .62, width, 10, 24, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, .45)
      g.copy(full)
      const at = g.attributes.position
      for (let k = 0; k < at.count; k++) {
        const x = at.getX(k), h = (i + .5) * pitch
        let dent = 0
        for (const [dx, dh, rx, rh, deep] of [[-.19, .42, .1, .09, .014], [.16, .66, .13, .07, .01], [.08, .22, .08, .1, .012]]) dent += deep * Math.exp(-(((x - dx * width / .66) / rx) ** 2 + ((h - dh) / rh) ** 2))
        at.setZ(k, at.getZ(k) - dent)
      }
      g.computeVertexNormals()
    }
    for (let k = 0; k < uv.count; k++) uv.setXY(k, g.attributes.position.getX(k) / width + .5, (i + g.attributes.uv.getX(k)) / n)
    const slat = new T.Mesh(g, steel)
    slat.position.set(0, (i + .5) * pitch, 0)
    o.add(slat)
    box(o, [0, i * pitch, .006], [width, .006, .012], '#57554d')
  }
  slab(o, [0, height / 2, -.02], [width, height, .012], '#6a6962')
  box(o, [0, .03, .02], [width + .02, .06, .05], '#55534a')
  box(o, [0, height * .3, .025], [.11, .035, .02], '#45433c')
  for (const s of [-1, 1]) slab(o, [s * (width / 2 + .03), height / 2, .01], [.05, height, .08], '#c6c3b6')
  box(o, [0, height + .06, .03], [width + .14, .13, .14], grimeMaterial(seed + 2, '#3a3732'))
  // The expanding gate: uprights in pairs with crossed flats, bunched toward its free edge.
  const span = compact ? gate + .08 : gate, left = -width / 2 - .13 - gate + (compact ? .13 : 0), bays = compact ? 5 : 7, top = height + .28
  // The shop's interior, dark behind the drawn gate.
  // Narrow and open in the lane, the bars stand against the curtain and the shop beside it.
  slab(o, [left + gate / 2, top / 2, -.06], [gate, top, .02], '#2a241e')
  const paint = (tone: string) => new T.MeshStandardMaterial({ color: tone, roughness: .45, metalness: .25, emissive: tone, emissiveIntensity: .12 })
  // In the lane the white of the sunlit photo would shine out, so the compact gate is old grey paint.
  const bar = paint(compact ? '#8a877d' : '#f2efe6'), flat = paint(compact ? '#6f6c63' : '#cfccc0')
  for (let i = 0; i <= bays; i++) {
    const x = left + i / bays * span + (r() - .5) * .006
    rod(o, [x, .04, .085], [x, top, .085], compact ? .008 : .012, i % 3 ? bar : flat)
    if (compact && i < bays) rod(o, [x + span / bays / 2, .04, .09], [x + span / bays / 2, top, .09], .0045, bar)
    if (i === bays) break
    const next = left + (i + 1) / bays * span
    for (let y = .1; y < top - .3; y += .27) {
      rod(o, [x, y, .095], [next, y + .27, .095], compact ? .005 : .008, flat)
      rod(o, [x, y + .27, .1], [next, y, .1], compact ? .005 : .008, bar)
    }
  }
  for (const y of [.05, top]) box(o, [left + span / 2, y, .085], [span, .022, .02], '#77746a')
  box(o, [left + span + .012, height * .45, .09], [.022, .09, .03], '#3c3a34')
  // Against a lane wall there is only room for the name board over the door and the tall one on the jamb.
  if (compact) {
    painted(o, sign, .76, .36, .17, height + .24, .12, '#c0201a', seed + 3, 0, 'sign')
    const jamb = timberBoard({ text: board, width: .15, height: 1.34, seed: seed + 4 })
    jamb.name = 'board'; jamb.position.set(width / 2 + .15, 1.2, .08); o.add(jamb)
    painted(o, neighbour, .32, .38, left + .04, height + .24, .13, '#161514', seed + 6, .04, 'neighbour')
    // A striped canvas flap hangs between the two boards, over a dark cloth knotted to the head of the shutter.
    const mid = -width / 2 - .02
    const stripes = canvasMap(128, 160, c => {
      c.fillStyle = '#d8d3c4'; c.fillRect(0, 0, 128, 160)
      c.strokeStyle = '#242320'; c.lineWidth = 11
      for (let x = -160; x < 140; x += 26) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 110, 160); c.stroke() }
    })
    const flap = new T.Mesh(new T.PlaneGeometry(.13, .4), new T.MeshStandardMaterial({ map: stripes, roughness: .85 }))
    flap.position.set(left + .25, height + .25, .148); o.add(flap)
    knottedRag(o, -width / 2 - .02, height + .04, .13)
    // A fine shadow under each slat.
    for (let i = 1; i < n; i++) box(o, [0, i * pitch, .016], [width, .004, .004], '#57534a')
    ironmongery(o, width, height, seed)
    // Someone has pasted a removal man's bill on the curtain, and it has been half torn off again.
    const bill = pastedPaper(.15, .2, seed + 12, '#c6a65c', c => {
      const W = c.canvas.width, H = c.canvas.height
      c.fillStyle = '#231a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + W * .34 + 'px ' + han
      ;[...'\u642c\u5c4b\u904b\u8ca8'].forEach((t, i) => c.fillText(t, W * (i < 2 ? .7 : .3), H * (.2 + (i % 2) * .27)))
      c.font = 'bold ' + W * .12 + 'px Arial, sans-serif'; c.fillText('3-829174', W / 2, H * .84)
      c.clearRect(W * .62, H * .9, W, H)
    })
    bill.position.set(.13, 1.34, .026); bill.rotation.z = -.05; o.add(bill)
    // Pivot rivets where the flats of the gate cross.
    const rivet = new T.MeshStandardMaterial({ color: '#4d463c', roughness: .45, metalness: .7 })
    for (let i = 0; i < bays; i++) for (let y = .1; y < top - .3; y += .27) {
      const stud = new T.Mesh(new T.SphereGeometry(.009, 8, 6), rivet)
      stud.position.set(left + (i + .5) / bays * span, y + .135, .106)
      o.add(stud)
    }
    // Loose wire curls off the gate head, and the pull and hasp show dark on the bars.
    wire(o, [[left + .2, height + .12, .13], [left + .28, height - .06, .14], [left + .25, height - .24, .14], [left + .3, height - .34, .135], [left + .25, height - .4, .14]], .004, '#2b2a27')
    box(o, [left + gate + .02, height * .48, .12], [.05, .11, .03], '#22211e')
    rod(o, [left + gate - .02, height * .5, .14], [left + gate + .06, height * .5, .14], .009, '#22211e')
    // Corrugated sheet roofs the frontage.
    o.add(corrugatedSheet(-.62, .62, height + .5, .02, .22, .05,
      new T.MeshStandardMaterial({ map: grime(seed + 8, '#77736a', 512, 128, 2.4), roughness: .55, metalness: .45 }), { seed: seed + 8 }))
    // The lane under the slabs gets almost no sky, so the front carries a little light of its own, and the
    // painted boards more, as pale paint does beside dirty iron.
    selfLight(o, .035)
    for (const part of o.children) if (part.name === 'sign' || part.name === 'board' || part.name === 'neighbour') selfLight(part, .12)
    return
  }
  // Boards: the name over the door, a neighbour's at the left, a striped one between and a tall one on the jamb.
  painted(o, sign, width * 1.26, .84, .24, height + .62, .15, '#c0201a', seed + 3, -.07)
  painted(o, neighbour, .68, .58, left + .2, height + .75, .13, '#161514', seed + 6, .03)
  slab(o, [-width / 2 - .18, height + .82, .06], [.6, 1, .02], '#e6e2d4')
  for (let i = 0; i < 9; i++) slab(o, [-width / 2 - .18, height + .42 + i * .1, .09], [.55, .04, .02], i % 2 ? '#e2ded0' : '#2b2a27').rotation.z = .5
  painted(o, board, .2, height * .68, width / 2 + .17, height * .6, .1, '#181614', seed + 4)
  box(o, [width / 2 + .17, height / 2, -.01], [.26, height, .06], grimeMaterial(seed + 5, '#a5a294'))
}

// The bottom rail with its lift handles and floor hasp, the screwed guides and rust weeping down the curtain.
function ironmongery(o: T.Object3D, width: number, height: number, seed: number) {
  const r = random(seed + 30)
  const iron = new T.MeshStandardMaterial({ color: '#4a4238', roughness: .5, metalness: .65 })
  const brass = new T.MeshStandardMaterial({ color: '#8f7038', roughness: .4, metalness: .85 })
  const rail = new T.Mesh(new RoundedBoxGeometry(width, .085, .03, 2, .008), new T.MeshStandardMaterial({ map: grime(seed + 31, '#777368', 512, 64, 2), roughness: .55, metalness: .5 }))
  rail.position.set(0, .1, .022)
  o.add(rail)
  for (const x of [-.18, .18]) {
    const grip = new T.Mesh(new T.TorusGeometry(.04, .007, 8, 20, Math.PI), iron)
    grip.position.set(x, .11, .05)
    grip.rotation.x = Math.PI * .65
    o.add(grip)
    for (const dx of [-.04, .04]) rod(o, [x + dx, .112, .03], [x + dx, .112, .052], .011, iron, 8)
  }
  rod(o, [0, .085, .037], [0, .085, .05], .012, iron, 8)
  const shackle = new T.Mesh(new T.TorusGeometry(.019, .0055, 8, 16), iron)
  shackle.position.set(0, .07, .054)
  o.add(shackle)
  box(o, [0, .036, .056], [.052, .048, .024], brass)
  for (const s of [-1, 1]) for (let y = .12; y < height; y += .29) {
    const x = s * (width / 2 + .03)
    rod(o, [x, y, .048], [x, y, .058], .01, iron, 8)
  }
  const runs = canvasMap(256, 512, c => {
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() < .6 ? 0 : r() * 420, length = 24 + r() * r() * 190
      const run = c.createLinearGradient(0, y, 0, y + length)
      run.addColorStop(0, 'rgba(92,52,28,.42)'); run.addColorStop(1, 'rgba(92,52,28,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * r() * 5, length)
    }
    // Broad rust and dirt where the slats rub and the rain splashes up.
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = 512 - r() * r() * 230, R = 4 + r() * r() * 34, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(96,58,32,.45)' : 'rgba(30,26,20,.45)'); g.addColorStop(1, 'rgba(90,60,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
  const rust = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: .7 }))
  rust.position.set(0, height / 2, .022)
  o.add(rust)
}

function grimeMaterial(seed: number, tone: string) {
  return new T.MeshStandardMaterial({ map: grime(seed, tone, 256, 512), roughness: .9 })
}
