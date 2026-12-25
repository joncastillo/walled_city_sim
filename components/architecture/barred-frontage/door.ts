import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The narrow framed and panelled door of the frontage: painted timber in a painted frame on a worn sill,
// a welcome on red paper, butt hinges, a knob and keyplate, and an iron-barred vent over the head.
// It faces +z, stands on y = 0 and is centred on x. All sizes are invented.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

const LEAF = .31, FOOT = .034, TOP = 1.532
// Leaf-local edges: hinge stile, lock stile, and the bottom, lock and top rails.
const HINGE = -LEAF / 2 + .042, LOCK = LEAF / 2 - .056, BOTTOM = .15, RAIL = [.7, .805], HEAD = 1.462
const PANELS = [[BOTTOM, RAIL[0]], [RAIL[1], HEAD]]
const KNOB = { x: LEAF / 2 - .03, y: .775 }

type Ctx = CanvasRenderingContext2D

// Soft round stain or rubbed patch.
function blot(c: Ctx, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
}

// A flake: an older coat round the edge and bare wood within.
function chip(c: Ctx, x: number, y: number, size: number, q: () => number) {
  for (const [fill, k] of [['#b9ad8c', 1.5], [q() < .5 ? '#5a4330' : '#786044', 1]] as const) {
    c.fillStyle = fill; c.beginPath()
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, R = size * k * (.5 + q() * .7); c.lineTo(x + Math.cos(a) * R * .7, y + Math.sin(a) * R * 1.4) }
    c.fill()
  }
}

// The whole leaf is painted as one sheet, so wear runs across rails, mouldings and panels.
function leafPaint(base: string, seed: number) {
  const S = 800
  return canvasMap(Math.round(LEAF * S), Math.round(TOP * S), c => {
    const q = random(seed), W = c.canvas.width, H = c.canvas.height
    const px = (x: number) => (x + LEAF / 2) * S, py = (y: number) => H - y * S
    c.fillStyle = base; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 70; i++) blot(c, q() * W, q() * H, 8 + q() * 60, 14 + q() * 130, i % 3 ? '48,50,36' : '200,204,182', .16)
    // Brush marks and grain: upright on stiles and panels, level across the rails.
    const streaks = (x0: number, x1: number, y0: number, y1: number, level: boolean, n: number) => {
      c.save(); c.beginPath(); c.rect(px(x0), py(y1), (x1 - x0) * S, (y1 - y0) * S); c.clip()
      for (let i = 0; i < n; i++) {
        c.fillStyle = q() < .6 ? 'rgba(34,36,24,.12)' : 'rgba(214,218,196,.09)'
        const x = px(x0 + q() * (x1 - x0)), y = py(y0 + q() * (y1 - y0)), long = 12 + q() * 90, thick = .6 + q() * 1.6
        c.fillRect(level ? x - long / 2 : x, level ? y : y - long / 2, level ? long : thick, level ? thick : long)
      }
      c.restore()
    }
    streaks(-LEAF / 2, LEAF / 2, FOOT, TOP, false, 900)
    for (const [y0, y1] of [[FOOT, BOTTOM], RAIL, [HEAD, TOP]]) {
      c.fillStyle = base; c.globalAlpha = .55; c.fillRect(px(HINGE), py(y1), (LOCK - HINGE) * S, (y1 - y0) * S); c.globalAlpha = 1
      streaks(HINGE, LOCK, y0, y1, true, 90)
    }
    // Grime lines the foot of every moulding, where no cloth reaches.
    c.strokeStyle = 'rgba(30,26,16,.5)'; c.lineWidth = 3
    for (const [y0, y1] of PANELS) c.strokeRect(px(HINGE + .02), py(y1 - .02), (LOCK - HINGE - .04) * S, (y1 - y0 - .04) * S)
    // Open joints where each rail is tenoned into the stiles.
    c.fillStyle = 'rgba(28,24,16,.7)'
    for (const y of [BOTTOM, ...RAIL, HEAD]) for (const x of [HINGE, LOCK]) c.fillRect(px(x) - 1, py(y) - 9, 1.5, 18)
    // Dirt settles in the panel corners and on the lower moulding of each panel.
    for (const [y0, y1] of PANELS) {
      for (const x of [HINGE, LOCK]) for (const y of [y0, y1]) blot(c, px(x), py(y), 20, 28, '36,28,16', .28)
      blot(c, px((HINGE + LOCK) / 2), py(y0 + .012), (LOCK - HINGE) * S * .6, 16, '70,58,34', .6)
    }
    // Years of hands round the knob have darkened the paint, then worn it through.
    blot(c, px(KNOB.x - .012), py(KNOB.y + .02), 46, 100, '42,30,18', .75)
    blot(c, px(KNOB.x - .02), py(KNOB.y + .05), 16, 34, '132,104,70', .55)
    // Key scratches under the keyhole.
    c.strokeStyle = 'rgba(208,200,170,.55)'; c.lineWidth = 1
    for (let i = 0; i < 16; i++) { const x = px(KNOB.x - .02 + q() * .034), y = py(.7 - q() * .03); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - .5) * 16, y + 4 + q() * 14); c.stroke() }
    // Kicks, mop water and splash from the lane at the foot.
    const damp = c.createLinearGradient(0, py(.36), 0, H)
    damp.addColorStop(0, 'rgba(52,40,22,0)'); damp.addColorStop(1, 'rgba(36,28,16,.8)')
    c.fillStyle = damp; c.fillRect(0, py(.36), W, H - py(.36))
    for (let i = 0; i < 110; i++) {
      c.strokeStyle = i % 3 ? 'rgba(20,16,10,.4)' : 'rgba(178,168,138,.25)'; c.lineWidth = .5 + q()
      const x = q() * W, y = py(.04 + q() * q() * .2); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (q() - .5) * 14, y - q() * 6, x + (q() - .5) * 28, y + (q() - .5) * 12); c.stroke()
    }
    for (let i = 0; i < 60; i++) chip(c, q() * W, py(FOOT + q() * q() * q() * .15), .8 + q() * q() * q() * 7, q)
    for (let i = 0; i < 22; i++) chip(c, px(i % 2 ? -LEAF / 2 + q() * .012 : LEAF / 2 - q() * .012), py(FOOT + q() * 1.45), 1 + q() * 4.5, q)
    for (let i = 0; i < 2600; i++) { c.fillStyle = 'rgba(28,24,14,' + q() * .5 + ')'; c.fillRect(q() * W, q() * H, 1.4, 1.4) }
  })
}

// The welcome, brushed down a strip of red paper that has faded, cockled and torn at the foot.
function couplet(text: string, w: number, h: number, seed: number) {
  return canvasMap(Math.round(w * 1400), Math.round(h * 1400), c => {
    const q = random(seed), W = c.canvas.width, H = c.canvas.height
    c.beginPath(); c.moveTo(2, 5); c.lineTo(W - 4, 1); c.lineTo(W - 1, H - 34)
    for (let x = W - 1; x > 0; x -= 14) c.lineTo(x, H - 6 - q() * 26)
    c.closePath(); c.save(); c.clip()
    c.fillStyle = '#b0483c'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 60; i++) blot(c, q() * W, q() * H, 8 + q() * 50, 10 + q() * 80, i % 2 ? '222,190,150' : '92,30,22', .3)
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? 'rgba(246,214,176,.25)' : 'rgba(70,22,14,.25)'; c.fillRect(q() * W, q() * H, 1 + q() * 2, 1) }
    const step = (H - 66) / text.length, size = Math.min(W * .72, step * .92)
    c.fillStyle = 'rgba(26,16,12,.93)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han
    ;[...text].forEach((t, i) => c.fillText(t, W / 2, 22 + step * (i + .5)))
    // Paste has browned the corners and water has run down from the top edge.
    for (const [x, y] of [[0, 0], [W, 0], [0, H - 30], [W, H - 30]]) blot(c, x, y, 34, 34, '96,66,34', .7)
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(232,206,170,.07)'; c.fillRect(q() * W, 0, 3 + q() * 9, 60 + q() * H * .6) }
    c.restore()
  })
}

// Frame, sill and ironwork finishes.
function timberPaint(base: string, seed: number) {
  return canvasMap(64, 512, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < .6 ? 'rgba(36,34,22,.22)' : 'rgba(222,222,200,.18)'; c.fillRect(q() * 64, q() * 512, .8 + q(), 8 + q() * 60) }
    for (let i = 0; i < 30; i++) blot(c, q() * 64, q() * 512, 4 + q() * 20, 8 + q() * 50, '40,30,16', .28)
    for (let i = 0; i < 20; i++) chip(c, q() < .5 ? q() * 8 : 64 - q() * 8, 512 - q() * q() * 512, 1 + q() * 4, q)
    const foot = c.createLinearGradient(0, 400, 0, 512); foot.addColorStop(0, 'rgba(32,24,12,0)'); foot.addColorStop(1, 'rgba(26,20,10,.85)')
    c.fillStyle = foot; c.fillRect(0, 400, 64, 112)
  })
}

function brassPaint(seed: number) {
  return canvasMap(128, 128, c => {
    const q = random(seed)
    c.fillStyle = '#9c7c42'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 46; i++) blot(c, q() * 128, q() * 128, 5 + q() * 24, 5 + q() * 24, i % 3 ? '54,44,22' : '226,194,120', .55)
    for (let i = 0; i < 300; i++) { c.fillStyle = i % 2 ? 'rgba(40,34,18,.35)' : 'rgba(250,226,160,.25)'; c.fillRect(q() * 128, q() * 128, 1 + q(), 1 + q()) }
  })
}

// Soot and dust in an unlit gap.
function dark(seed: number) {
  const map = canvasMap(128, 128, c => {
    const q = random(seed)
    c.fillStyle = '#17140f'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 4 ? 'rgba(0,0,0,.5)' : 'rgba(120,108,86,.2)'; c.fillRect(q() * 128, q() * 128, 1 + q(), 1 + q()) }
  })
  return new T.MeshStandardMaterial({ map, roughness: 1 })
}

// A box given by its edges.
function block(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  return new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
}

// A mitred moulding sloping from the face of the framing down to the panel.
function moulding(x0: number, x1: number, y0: number, y1: number, wide: number, back: number, front: number) {
  const ring = (d: number, z: number) => [[x0 + d, y0 + d, z], [x1 - d, y0 + d, z], [x1 - d, y1 - d, z], [x0 + d, y1 - d, z]]
  // A quirk and a rounded shoulder, so the edge catches a line of light.
  const steps = [ring(0, front), ring(wide * .35, front + .002), ring(wide, back)]
  const at: number[] = [], index: number[] = []
  for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) {
    const n = at.length / 3, j = (i + 1) % 4
    at.push(...steps[s][i], ...steps[s][j], ...steps[s + 1][j], ...steps[s + 1][i])
    index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function frontageDoor(o: T.Object3D, { x, text, seed, paint, iron }: { x: number, text: string, seed: number, paint: string, iron: T.Material }) {
  const painted = (map: T.Texture, rough = .55) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: rough })
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.x = x
    o.add(mesh)
    return mesh
  }
  const join = (parts: T.BufferGeometry[], material: T.Material) => {
    const merged = mergeGeometries(parts)!
    parts.forEach(p => p.dispose())
    return add(merged, material)
  }
  const bar = (from: [number, number, number], to: [number, number, number], radius: number, material: T.Material, sides = 10) => {
    rod(o, [x + from[0], from[1], from[2]], [x + to[0], to[1], to[2]], radius, material, sides)
  }

  // Dark in the joint between leaf and frame.
  add(block(-.16, .16, 0, 1.54, -.0195, -.0185), dark(seed + 1))

  // The leaf: thin panels set back in stiles and rails, each bordered by a moulding.
  const woodwork = [
    block(-LEAF / 2, LEAF / 2, FOOT, TOP, -.018, .002),
    block(-LEAF / 2, HINGE, FOOT, TOP, .002, .012),
    block(LOCK, LEAF / 2, FOOT, TOP, .002, .012),
    ...[[FOOT, BOTTOM], RAIL, [HEAD, TOP]].map(([y0, y1]) => block(HINGE, LOCK, y0, y1, .002, .012)),
    ...PANELS.map(([y0, y1]) => moulding(HINGE, LOCK, y0, y1, .02, .0025, .012)),
  ]
  // One projection over the whole leaf.
  for (const g of woodwork) {
    const at = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / LEAF + .5, at.getY(i) / TOP)
  }
  join(woodwork, painted(leafPaint(paint, seed)))

  const strip = .132, high = .6
  const paper = couplet(text, strip, high, seed + 2)
  const sheet = add(new T.PlaneGeometry(strip, high), new T.MeshStandardMaterial({ map: paper, alphaTest: .5, roughness: .9 }))
  sheet.position.set(x + (HINGE + LOCK) / 2, (RAIL[1] + HEAD) / 2, .0042)
  sheet.rotation.z = -.012

  // Jambs and head, with a stop bead standing proud of each.
  join([
    ...[-1, 1].flatMap(s => [
      block(s * .18 - .0225, s * .18 + .0225, 0, 1.56, -.015, .03),
      block(s * .188 - .012, s * .188 + .012, 0, 1.56, .03, .037),
    ]),
    block(-.205, .205, 1.535, 1.585, -.015, .035),
  ], painted(timberPaint('#8a8a76', seed + 3), .6))

  // A stone sill, its nosing polished by feet and its ends left gritty.
  add(block(-.158, .158, 0, FOOT - .003, -.018, .042), painted(canvasMap(256, 48, c => {
    const q = random(seed + 4)
    c.fillStyle = '#77736a'; c.fillRect(0, 0, 256, 48)
    for (let i = 0; i < 1100; i++) { c.fillStyle = q() < .5 ? 'rgba(30,26,20,.35)' : 'rgba(210,204,186,.25)'; c.fillRect(q() * 256, q() * 48, 1 + q() * 2, 1 + q() * 2) }
    blot(c, 138, 20, 80, 40, '190,182,160', .45)
    for (const at of [0, 256]) blot(c, at, 24, 60, 40, '24,20,12', .75)
  }), .8))

  // Three butt hinges, each a plate on the stile and a knuckle at the joint.
  const plates: T.BufferGeometry[] = []
  for (const y of [.2, .752, 1.34]) {
    plates.push(block(-LEAF / 2, -LEAF / 2 + .024, y - .045, y + .045, .012, .0135))
    for (const u of [.007, .018]) for (const v of [-.028, 0, .028]) plates.push(block(-LEAF / 2 + u - .0022, -LEAF / 2 + u + .0022, y + v - .0022, y + v + .0022, .0135, .0148))
    for (const k of [-1, 0, 1]) bar([-LEAF / 2 - .002, y + k * .031 - .0145, .016], [-LEAF / 2 - .002, y + k * .031 + .0145, .016], .0075, iron)
  }
  join(plates, iron)

  // Keyplate, rose and knob in tarnished brass.
  const brass = new T.MeshStandardMaterial({ map: brassPaint(seed + 5), metalness: .65, roughness: .36 })
  add(block(KNOB.x - .017, KNOB.x + .017, KNOB.y - .085, KNOB.y + .028, .012, .0155), brass)
  bar([KNOB.x, KNOB.y, .015], [KNOB.x, KNOB.y, .021], .018, brass, 18)
  bar([KNOB.x, KNOB.y, .021], [KNOB.x, KNOB.y, .046], .008, brass, 12)
  const knob = add(new T.SphereGeometry(.023, 20, 12).scale(1, 1, .72), brass)
  knob.position.set(x + KNOB.x, KNOB.y, .0475)
  join([
    new T.CircleGeometry(.0045, 10).translate(KNOB.x, KNOB.y - .058, .0158),
    new T.PlaneGeometry(.0042, .014).translate(KNOB.x, KNOB.y - .067, .0158),
  ], dark(seed + 6))

  // The vent over the head stays clear of the name painted above it.
  add(block(-.15, .15, 1.59, 1.705, -.02, -.008), dark(seed + 7))
  for (let k = 0; k < 6; k++) bar([-.125 + k * .05, 1.59, .004], [-.125 + k * .05, 1.71, .004], .006, iron, 8)
  join([
    block(-.17, .17, 1.585, 1.598, -.015, .016), block(-.17, .17, 1.702, 1.718, -.015, .016),
    block(-.17, -.148, 1.598, 1.702, -.015, .012), block(.148, .17, 1.598, 1.702, -.015, .012),
  ], painted(timberPaint('#6e6e5e', seed + 8), .6))
}
