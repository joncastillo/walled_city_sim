import * as T from 'three'
import { wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { wiredTin, tieInset } from './wired-tin'

// Government and management sheets pasted straight onto a lane wall (posters-1 and 2, after P09). The sheet
// faces +z with its back a few millimetres off z = 0. The first Plane child of the sheet's group is the paper, so a
// caller can cockle it and turn its corner down.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'
type Paint = (c: CanvasRenderingContext2D, W: number, H: number, r: () => number) => void

export function speckle(c: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number, tone: string) {
  const r = random(seed)
  c.fillStyle = tone
  for (let i = 0; i < n; i++) c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
}

export function print(c: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string, width: number) {
  c.font = font; c.fillStyle = color; c.textAlign = 'center'; c.fillText(text, x, y, width)
}

// An irregular patch: a wandering outline, never a disc.
function blot(c: CanvasRenderingContext2D, x: number, y: number, size: number, r: () => number, color: string) {
  const a = r() * 6, b = r() * 6, squash = .55 + r() * .7
  c.fillStyle = color
  c.beginPath()
  for (let k = 0; k < 28; k++) {
    const t = k / 28 * Math.PI * 2, d = size * (.72 + .2 * Math.sin(t * 3 + a) + .14 * Math.sin(t * 5 + b) + r() * .16)
    c.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d * squash)
  }
  c.fill()
}

// A broad soft damp patch. A gradient, because a wide canvas blur leaves tile seams on some cards.
function soft(c: CanvasRenderingContext2D, x: number, y: number, size: number, rgb: string, strength: number) {
  const fade = c.createRadialGradient(x, y, 0, x, y, size)
  fade.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')')
  fade.addColorStop(1, 'rgba(' + rgb + ',0)')
  c.fillStyle = fade
  c.fillRect(x - size, y - size, size * 2, size * 2)
}

// Painted blue-grey wall showing round a pasted notice.
// With `tin` the paint is on a sheet of tin wired to whatever is behind, for a notice hung on a grille.
function backing(o: T.Group, w: number, h: number, seed: number, tin = false) {
  const size = tin ? 768 : 256
  const map = canvasMap(size, size, c => {
    c.fillStyle = '#566176'; c.fillRect(0, 0, size, size)
    const density = tin ? 9 : 1
    speckle(c, size, size, 1500 * density, seed, 'rgba(30,36,52,.3)')
    speckle(c, size, size, 500 * density, seed + 1, 'rgba(170,178,196,.2)')
    c.scale(size / 256, size / 256)
    const r = random(seed + 2)
    // Damp tide and pale bare paste.
    c.filter = 'blur(3px)'
    for (let i = 0; i < 40; i++) blot(c, r() * 256, r() * 256, 8 + r() * 34, r, i % 3 ? 'rgba(52,44,32,.24)' : 'rgba(178,182,190,.2)')
    c.filter = 'none'
    // Scraps of an older sheet that would not come off: thin, torn, their fibres showing.
    for (let i = 0; i < 7; i++) {
      const x = i % 2 ? r() * 256 : r() < .5 ? 24 : 232, y = i % 2 ? (r() < .5 ? 22 : 234) : r() * 256
      for (let k = 0; k < 9; k++) blot(c, x + (r() - .5) * 34, y + (r() - .5) * 12, 1.5 + r() * r() * 9, r, 'rgba(' + (160 + r() * 30) + ',' + (158 + r() * 26) + ',150,' + (.2 + r() * .35) + ')')
    }
    c.save()
    c.resetTransform()
    speckle(c, size, size, 700 * density, seed + 3, 'rgba(70,62,48,.3)')
    c.restore()
    // Years of soot and damp over the paint, heaviest at the foot.
    const soot = c.createLinearGradient(0, 0, 0, 256)
    soot.addColorStop(0, 'rgba(32,28,20,.18)'); soot.addColorStop(1, 'rgba(32,28,20,.55)')
    c.fillStyle = soot; c.fillRect(0, 0, 256, 256)
    if (tin) {
      // Water tracks down from the exposed metal inside each punched hole.
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const x = 128 + sx * (128 - tieInset * 256 / w), y = 128 + sy * (128 - tieInset * 256 / h)
        soft(c, x, y, 10, '61,29,13', .85)
        for (let i = 0; i < 65; i++) {
          const a = r() * Math.PI * 2, d = 2 + r() ** 2 * 4
          blot(c, x + Math.cos(a) * d, y + Math.sin(a) * d, .25 + r(), r, i % 3 ? '#502b1999' : '#ba683655')
        }
        for (let i = 0; i < 18; i++) {
          const drop = 4 + r() ** 2 * 26
          soft(c, x + r() * 2 - 1, y + drop, 1 + r() * 2, '117,54,22', .19)
        }
      }
      // Rust creeps in from the cut edges.
      for (let i = 0; i < 300; i++) {
        const edge = r() * 256, inset = r() ** 3 * 16
        const [x, y] = i % 4 === 0 ? [edge, inset] : i % 4 === 1 ? [edge, 256 - inset] : i % 4 === 2 ? [inset, edge] : [256 - inset, edge]
        blot(c, x, y, .8 + r() * 4, r, 'rgba(' + (80 + r() * 34) + ',46,26,' + (.2 + r() * .4) + ')')
      }
      return
    }
    c.globalCompositeOperation = 'destination-out'
    for (let t = 0; t < 256; t += 9) for (const [x, y] of [[t, 0], [t, 256], [0, t], [256, t]]) blot(c, x, y, 4 + r() * r() * 24, r, '#000')
    for (let i = 0; i < 6; i++) blot(c, r() < .5 ? r() * 60 : 196 + r() * 60, r() * 256, 6 + r() * 16, r, '#000')
    blot(c, 256, 0, 66, r, '#000'); blot(c, 0, 256, 44, r, '#000')
    c.globalCompositeOperation = 'source-over'
  })
  if (tin) return wiredTin(o, w, h, map)
  const paint = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: 1.2, roughness: .72, alphaTest: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .04 }))
  paint.position.z = .0052 // the hang sits 4 mm inside the wall face
  o.add(paint)
}

// What the lane does to a pasted sheet: it yellows, takes damp from the foot, creases, rusts round the tacks
// and frays at the edges.
function pastedAge(c: CanvasRenderingContext2D, W: number, H: number, seed: number, tacks: readonly number[]) {
  const r = random(seed)
  c.save()
  c.globalCompositeOperation = 'multiply'
  c.fillStyle = '#ebe5cf'; c.fillRect(0, 0, W, H)
  // Damp risen from the foot: a wavering patch, a little darker along its dried edge.
  const level = (x: number) => H * (.9 + .025 * Math.sin(x / 83 + seed) + .012 * Math.sin(x / 29) - .05 * x / W)
  c.filter = 'blur(2px)'
  c.beginPath(); c.moveTo(-4, H + 4)
  for (let x = -4; x <= W + 8; x += 8) c.lineTo(x, level(x) + r() * 7)
  c.lineTo(W + 4, H + 4)
  c.fillStyle = 'rgba(160,130,80,.26)'; c.fill()
  c.strokeStyle = 'rgba(130,96,52,.2)'; c.lineWidth = 3; c.stroke()
  // Stains, mostly in from the sides where paste and rain met.
  c.filter = 'blur(7px)'
  for (let i = 0; i < 16; i++) {
    const x = i < 11 ? (r() < .5 ? r() * W * .12 : W - r() * W * .12) : r() * W, y = i < 11 ? r() * H : H * (.75 + r() * .25)
    blot(c, x, y, 8 + r() * r() * W * .11, r, 'rgba(150,114,60,' + (.1 + r() * .18) + ')')
  }
  c.filter = 'none'
  c.globalCompositeOperation = 'source-over'
  // Soft creases: a lit lip with its shade just under it.
  c.lineCap = 'round'
  c.filter = 'blur(1.6px)'
  for (let i = 0; i < 6; i++) {
    const x = r() * W * .8, y = r() * H, dx = 40 + r() * W * .28, dy = (r() - .5) * 50
    for (const [off, tone] of [[0, 'rgba(255,252,238,.3)'], [4, 'rgba(96,82,56,.13)']] as const) {
      c.strokeStyle = tone; c.lineWidth = 4
      c.beginPath(); c.moveTo(x, y + off); c.quadraticCurveTo(x + dx * .5, y + dy * .7 + off, x + dx, y + dy + off); c.stroke()
    }
  }
  // Rust round each tack, bled a short way down the wet paper.
  for (const x of tacks) {
    for (let k = 0; k < 9; k++) blot(c, x + (r() - .5) * 8, 26 + r() * r() * H * .1, 3 + r() * 8 * (1 - k / 12), r, 'rgba(128,66,24,' + (.14 + r() * .18) + ')')
  }
  c.filter = 'none'
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  for (const [length, turn] of [[W, 0], [H, 1], [W, 2], [H, 3]]) {
    c.save()
    if (turn === 1) { c.translate(W, 0); c.rotate(Math.PI / 2) }
    if (turn === 2) { c.translate(W, H); c.rotate(Math.PI) }
    if (turn === 3) { c.translate(0, H); c.rotate(-Math.PI / 2) }
    c.beginPath(); c.moveTo(0, -2)
    let deep = 3
    for (let x = 0; x <= length; x += 5) {
      deep = Math.min(7, Math.max(.6, deep + (r() - .5) * 2.6))
      c.lineTo(x, deep + (r() < .012 ? 5 + r() * 7 : 0))
    }
    c.lineTo(length, -2); c.fill()
    c.restore()
  }
  // One bottom corner torn away along a ragged line.
  c.beginPath(); c.moveTo(0, H)
  for (const [x, y] of [[0, 62], [7, 55], [17, 43], [20, 30], [24, 21], [39, 18], [51, 14], [58, 0]]) c.lineTo(x + r() * 4, H - y - r() * 4)
  c.fill()
  c.restore()
}

// Round-headed tacks, rusted, standing on the paper.
const rust = new T.MeshStandardMaterial({ color: '#5a3320', roughness: .6, metalness: .55 })
const dome = new T.SphereGeometry(.0062, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .6)

// A bare pasted notice: no frame or thickness, only a slight lean.
function paper(o: T.Group, w: number, h: number, px: number, seed: number, paint: Paint, tilt: number, glow: number, tacks: readonly number[]) {
  const H = Math.round(px * h / w), part = new T.Group()
  part.rotation.z = tilt; o.add(part)
  const map = canvasMap(px, H, c => paint(c, px, H, random(seed)))
  map.anisotropy = 8
  const sheet = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({
    map, roughness: .78, alphaTest: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: glow }))
  sheet.position.z = .008
  part.add(sheet)
  for (const x of tacks) {
    const head = new T.Mesh(dome, rust)
    head.position.set(x * w / px - w / 2, h / 2 - 24 * h / H, .012)
    part.add(head)
  }
}

export function ratBait(o: T.Group) {
  const tacks = [24, 640 - 24]
  backing(o, .58, .42, 203)
  paper(o, .48, .31, 640, 201, (c, W, H, r) => {
    c.fillStyle = '#dbe5e2'; c.fillRect(0, 0, W, H)
    // Uneven paste behind the sheet: a few broad, pale damp patches.
    for (let i = 0; i < 26; i++) soft(c, r() * W, r() * H, 30 + r() * 110, i % 2 ? '150,170,168' : '250,250,238', i % 2 ? .13 : .3)
    c.save(); c.translate(-44, 0); c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
    c.filter = 'blur(.4px)'
    const sans = 'px Arial, Helvetica, sans-serif'
    const head = (t: string, x: number, y: number, size: number, color: string, width: number, heavy: number) => { print(c, t, x, y, 'bold ' + size + sans, color, width); c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(t, x, y, width) }
    head('URBAN SERVICES DEPARTMENT', 368, 46, 32, '#1f2230', 468, 1.2)
    head('WARNING', 366, 99, 60, '#b23527', 286, 2.4)
    head('POISONOUS RAT-BAIT', 364, 138, 28, '#1f2230', 318, 1)
    head('IS BEING LAID IN THIS VICINITY', 367, 172, 27, '#1f2230', 454, 1)
    c.restore()
    c.filter = 'none'; for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(90,110,106,.13)' : 'rgba(255,255,244,.35)'; c.fillRect(r() * W, r() * H, 2, 2) }
    // The Chinese goes over the grain so it stays as dark as the English.
    c.filter = 'blur(.3px)'; c.translate(-44, 0); c.translate(W / 2, H / 2); c.rotate(-.03); c.translate(-W / 2, -H / 2 - 8)
    const row = (t: string, y: number, size: number, step: number, color: string, heavy: number) => [...t].forEach((g, i) => {
      const x = 356 + (i - (t.length - 1) / 2) * step
      print(c, g, x, y, 'bold ' + size + 'px ' + han, color, size)
      c.strokeStyle = color; c.lineWidth = heavy; c.strokeText(g, x, y, size)
    })
    row('\u{5e02}\u{653f}\u{7e3d}\u{7f72}', 234, 31, 56, '#161720', .9)
    row('\u{8b66}\u{544a}', 299, 53, 154, '#a52c1c', 2)
    row('\u{6b64}\u{5730}\u{9644}\u{8fd1}\u{5df2}\u{653e}\u{7f6e}', 350, 32, 74, '#161720', .9)
    row('\u{6709}\u{6bd2}\u{9f20}\u{990c}', 392, 32, 66, '#161720', .9)
    c.setTransform(1, 0, 0, 1, 0, 0); c.filter = 'none'
    pastedAge(c, W, H, 223, tacks)
  }, .015, .05, tacks)
  o.scale.set(.9, .9, 1)
}

// Keep the previous stamp outline. Its internal design is unknown.
function wornStamp(c: CanvasRenderingContext2D) {
  const r = random(215)
  c.save()
  c.translate(482, 558)
  c.beginPath()
  c.moveTo(-4, -38)
  c.lineTo(14, 10)
  c.lineTo(28, 20)
  c.lineTo(22, 38)
  c.lineTo(-26, 36)
  c.lineTo(-20, 16)
  c.closePath()
  c.globalCompositeOperation = 'multiply'
  c.filter = 'blur(.65px)'
  const pressure = c.createLinearGradient(-22, 30, 20, -8)
  pressure.addColorStop(0, 'rgba(60,67,86,.55)')
  pressure.addColorStop(.52, 'rgba(60,67,86,.12)')
  pressure.addColorStop(1, 'rgba(60,67,86,.39)')
  c.fillStyle = pressure
  c.fill()
  c.strokeStyle = 'rgba(52,58,74,.48)'
  c.lineWidth = 1.8
  c.stroke()
  c.clip()
  c.filter = 'none'
  for (let i = 0; i < 55; i++) {
    const x = r() * 54 - 26, y = r() * 76 - 38
    soft(c, x, y, 2 + r() * 7, '52,58,74', .36)
    c.fillStyle = 'rgba(52,58,74,.32)'
    for (let k = 0; k < 12; k++) c.fillRect(x + r() * 8 - 4, y + r() * 8 - 4, 1 + r(), .8)
  }
  c.restore()
}

export function noTrespass(o: T.Group) {
  // Keep the left tack and its rust trail inboard of the turned corner.
  const tacks = [80, 560 - 24]
  backing(o, .46, .5, 209, true)
  paper(o, .36, .41, 560, 207, (c, W, H, r) => {
    c.fillStyle = '#dae4e1'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 20; i++) soft(c, r() * W, r() * H, 40 + r() * 120, i % 2 ? '150,170,168' : '250,250,238', i % 2 ? .12 : .32)
    c.filter = 'blur(.4px)'
    const serif = 'px "Times New Roman", serif'
    c.save(); c.translate(284, 140); c.rotate(.035)
    ;[...'\u{4e0d}\u{5f97}\u{64c5}\u{9032}'].forEach((g, i) => print(c, g, (i - 1.5) * 78, 0, 'bold 64px ' + han, '#93261b', 72))
    c.restore()
    c.save(); c.translate(278, 272); c.rotate(.02)
    const small = (t: string, x: number, y: number, width: number) => {
      print(c, t, x, y, '22px ' + han, '#343944', width)
    }
    small('\u{672c}\u{5ec8}\u{5b87}\u{7531}\u{5c08}\u{8cac}\u{4e8b}\u{52d9}\u{8655}\u{7ba1}\u{7406}', -2, -13, 324)
    small('\u{9592}\u{96dc}\u{4eba}\u{7b49}\u{ff0c}\u{9055}\u{8005}\u{5fc5}\u{7a76}', 2, 17, 320)
    c.restore()
    c.save(); c.translate(272, 384); c.rotate(.05)
    print(c, 'NO TRESPASSING', 0, 0, 'italic bold 52' + serif, '#8f2219', 404); c.restore()
    c.save(); c.translate(246, 468); c.rotate(.045)
    print(c, 'Premises Under Management of', 0, 0, 'italic 28' + serif, '#2f343d', 374)
    print(c, 'SPECIAL DUTIES OFFICE', 8, 42, '28' + serif, '#2b303a', 330)
    print(c, 'BLOCK 12, LOK FU', 4, 78, '28' + serif, '#2b303a', 260); c.restore()
    // Fine foxing, thick over the middle of the sheet and thin towards the edges.
    c.filter = 'blur(.5px)'
    for (let i = 0; i < 520; i++) {
      const x = W / 2 + (r() + r() - 1) * W * .5, y = H * .36 + (r() + r() + r() - 1.5) * H * .42
      blot(c, x, y, 1.2 + r() * r() * r() * 4.6, r, 'rgba(138,74,26,' + (.6 + r() * .4) + ')')
    }
    wornStamp(c)
    c.filter = 'none'
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? 'rgba(90,110,106,.14)' : 'rgba(255,255,244,.32)'
      c.fillRect(r() * W, r() * H, .6 + r() * 3, .6 + r())
    }
    pastedAge(c, W, H, 227, tacks)
  }, -.068, .05, tacks)
  // Follow the ripple at the foot, clear of the paper even at the bend.
  wire(o, [
    [.118, -.168, .0118], [.142, -.19, .013], [.152, -.212, .014],
    [.166, -.217, .014], [.157, -.196, .0138], [.13, -.178, .0124],
  ], .0026, new T.MeshStandardMaterial({ color: '#b9b29c', roughness: .9 }))
}
