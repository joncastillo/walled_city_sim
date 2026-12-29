import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { dentedHood } from './hood'

// Two hooded steel letter boxes on a wall beside a gate post, the lower one padlocked (P10, left edge).
// It faces +z with the wall face at z = 0; y = 0 is midway between the boxes and x = 0 their centre.
type LetterBoxOptions = {
  seed?: number
  label?: string
  post?: boolean
  upper?: string
  lift?: number
  // Optional jamb canvas in local metres, with positive y pointing down.
  backing?: CanvasRenderingContext2D
}

export function letterBoxes(o: T.Object3D, {
  seed = 73, label = '\u4fe1\u7bb1', post = true, upper = '', lift = .1, backing
}: LetterBoxOptions = {}) {
  const r = random(seed)
  const paint = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 384, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 384)
      for (let i = 0; i < 80; i++) {
        const x = q() * 256, y = q() * 384, R = 4 + q() * q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, i % 3 ? 'rgba(16,14,24,.3)' : 'rgba(214,216,236,.2)'); g.addColorStop(1, 'rgba(80,80,90,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(12,10,18,.4)' : 'rgba(225,225,245,.22)'; c.fillRect(q() * 256, q() * 384, 2, 2) }
      mark?.(c)
    })
    // A low self-lit floor: these fronts face a wall that takes almost no light.
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .5, metalness: .25,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
  }
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  const steel = paint(seed, '#6c716f'), dark = new T.MeshStandardMaterial({ color: '#15131c', roughness: .7 }), bright = new T.MeshStandardMaterial({ color: '#8d8b86', roughness: .42, metalness: .65, emissive: '#8d8b86', emissiveIntensity: lift * .5 })
  const rusted = new T.MeshStandardMaterial({ color: '#63351c', roughness: .8, metalness: .3, emissive: '#63351c', emissiveIntensity: lift })
  const iron = paint(seed + 3, '#57514a', c => {
    const q = random(seed + 13)
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 3 ? 'rgba(104,54,22,.7)' : 'rgba(36,20,12,.7)'; c.fillRect((q() * q() * 300 + i % 4 * 70) % 256, q() * 384, 1 + q() * 4, 1 + q() * 6) }
  })
  const add = (geometry: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const part = new T.Mesh(geometry, m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  // A pan-headed screw, its slot turned however it was last driven.
  const screwHead = (x: number, y: number, z: number, size: number) => {
    add(new T.CylinderGeometry(size * .8, size, .003, 12).rotateX(Math.PI / 2), r() < .6 ? iron : bright, x, y, z)
    slab(x, y, z + .0021, size * 1.3, size * .28, .0008, dark).rotation.z = r() * 3
  }
  // A door painted by its tenant: thin in places, chipped through primer to rust round the edges and foot.
  const door = (s: number, base: string, h: number, mark: (c: CanvasRenderingContext2D, q: () => number) => void) => {
    const map = canvasMap(256, 512, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 512)
      const soft = (x: number, y: number, R: number, inner: string) => {
        const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, inner); g.addColorStop(1, 'rgba(90,84,80,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 90; i++) soft(q() * 256, q() * 512, 8 + q() * q() * 90, i % 3 ? 'rgba(14,10,14,.34)' : 'rgba(212,206,196,.17)')
      // Brush marks left in the coat.
      for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.09)' : 'rgba(255,245,230,.07)'; c.fillRect(q() * 256, q() * 512, 1 + q() * 2, 10 + q() * 50) }
      mark(c, q)
      // A chip is a ragged cluster: pale primer shows first, rust and bare dark steel inside it.
      const chip = (x: number, y: number, R: number) => {
        for (const [fill, k, count] of [['rgba(172,164,142,.8)', 1.35, 1], ['#6d3a1c', 1, 1], ['#2b1a14', .5, .5]] as const) {
          c.fillStyle = fill
          for (let i = 0; i < R * 3 * count; i++) {
            const a = q() * 7, d = q() * R * k
            c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.3, .7 + q() * R * .22, 0, 7); c.fill()
          }
        }
      }
      for (let i = 0; i < 34; i++) chip(i % 2 ? q() * 256 : q() < .5 ? q() * 10 : 256 - q() * 10, q() * 512, 2 + q() * q() * 9)
      for (let i = 0; i < 12; i++) chip(q() * 256, 512 - q() * q() * 50, 3 + q() * 11)
      for (let i = 0; i < 4; i++) chip(q() * 256, q() * 512, 2 + q() * 5)
      for (let i = 0; i < 40; i++) {
        const x = q() * 256, y = q() * 420, long = 20 + q() * 110, g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, i % 3 ? 'rgba(96,48,18,.6)' : 'rgba(20,14,10,.55)'); g.addColorStop(1, 'rgba(96,48,18,0)')
        c.fillStyle = g; c.fillRect(x, y, 1 + q() * 3, long)
      }
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(12,10,14,.45)' : 'rgba(222,214,200,.2)'; c.fillRect(q() * 256, q() * 512, 1.5, 1.5) }
      // The hood's shade across the head of the door, and splashed dirt at its foot.
      const shade = c.createLinearGradient(0, 0, 0, 120); shade.addColorStop(0, 'rgba(4,4,6,.75)'); shade.addColorStop(1, 'rgba(4,4,6,0)')
      c.fillStyle = shade; c.fillRect(0, 0, 256, 120)
      const foot = c.createLinearGradient(0, 420, 0, 512); foot.addColorStop(0, 'rgba(58,46,30,0)'); foot.addColorStop(1, 'rgba(58,46,30,.7)')
      c.fillStyle = foot; c.fillRect(0, 420, 256, 92)
    })
    const m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .46, metalness: .25, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
    // Thin sheet, so it has been pushed in here and there and no longer lies flat.
    const geometry = new T.BoxGeometry(.152, h - .016, .004, 16, 24, 1), at = geometry.attributes.position
    const q = random(s + 7), cx = (q() - .5) * .08, cy = (q() - .5) * h * .5
    for (let i = 0; i < at.count; i++) if (at.getZ(i) > 0) {
      const x = at.getX(i), y = at.getY(i)
      at.setZ(i, at.getZ(i) - .0028 * Math.max(0, 1 - Math.hypot(x - cx, y - cy) / .055) + .0012 * Math.sin(x * 34 + s) * Math.sin(y * 23))
    }
    geometry.computeVertexNormals()
    return { geometry, m, tone: base }
  }
  // Brushed characters, rubbed and flaked so the coat under them shows through.
  const lettering = (c: CanvasRenderingContext2D, q: () => number, text: string, y: number, base: string) => {
    c.textAlign = 'center'; c.font = 'bold 96px "KaiTi", "DFKai-SB", "Noto Serif CJK TC", serif'
    // An older coat of the same number shows faintly, a little out of register.
    c.fillStyle = 'rgba(214,204,172,.18)'; c.fillText(text, 122, y - 9, 214)
    c.fillStyle = 'rgba(20,16,10,.55)'; c.fillText(text, 132, y + 4, 214)
    c.fillStyle = '#d8cfb0'; c.fillText(text, 129, y, 214)
    c.fillStyle = base
    for (let i = 0; i < 380; i++) { c.beginPath(); c.arc(24 + q() * 210, y - 82 + q() * 92, .4 + q() * q() * 2.8, 0, 7); c.fill() }
    for (let i = 0; i < 10; i++) c.fillRect(24 + q() * 200, y - 82 + q() * 92, 6 + q() * 26, 1 + q() * 1.6)
    // Whole patches of the strokes have come away, ragged, with rust showing in some.
    for (let i = 0; i < 9; i++) {
      const px = 36 + q() * 190, py = y - 74 + q() * 78
      c.fillStyle = i % 3 ? base : '#5a3019'
      for (let k = 0; k < 26; k++) c.fillRect(px + (q() - .5) * q() * 24, py + (q() - .5) * q() * 20, 1 + q() * 3, 1 + q() * 3)
    }
  }
  const box = (y: number, h: number, coat: ReturnType<typeof door>, s: number) => {
    add(new RoundedBoxGeometry(.166, h, .09, 2, .006), steel, 0, y, .045)
    // The dark gap round the door.
    slab(0, y, .0901, .157, h - .011, .0006, dark)
    add(coat.geometry, coat.m, 0, y, .0927)
    const { hood, at } = dentedHood(s, lift)
    hood.position.set(-.006, y + h / 2 - .004, .004); hood.rotation.z = -.13; o.add(hood)
    // Two rivets hold the folded ends.
    for (const x of [-.086, .082]) {
      const p = at(x).applyEuler(hood.rotation).add(hood.position)
      add(new T.SphereGeometry(.0055, 8, 6), rusted, p.x, p.y + .004, p.z + .002)
    }
    for (const x of [-.066, .066]) for (const up of [.41, -.44]) screwHead(x, y + up * h, .0958, .0068)
    // Flakes of the coat standing off the rusted foot of the door, each curling up from one edge, with the
    // bare rusted patch it has come away from beside it.
    const tone = new T.Color(coat.tone).multiplyScalar(.55)
    const q = random(s + 31), skin = new T.MeshStandardMaterial({ color: tone, roughness: .6, side: T.DoubleSide, emissive: tone, emissiveIntensity: lift })
    for (let i = 0; i < 9; i++) {
      const R = .0028 + q() * .0045, n = 9
      const flake = new T.ShapeGeometry(new T.Shape(Array.from({ length: n }, (_, k) => {
        const a = k / n * Math.PI * 2, far = R * (.45 + q() * .8)
        return new T.Vector2(Math.cos(a) * far, Math.sin(a) * far * .7)
      })))
      const bare = flake.clone(), at = flake.attributes.position
      for (let k = 0; k < at.count; k++) at.setZ(k, Math.max(0, -at.getY(k) / R) ** 2 * .0032)
      flake.computeVertexNormals()
      const x = (i % 2 ? -1 : 1) * (.012 + q() * .04), up = y - h / 2 + .012 + q() * q() * .06, turn = (q() - .5) * 2.4
      add(bare, rusted, x, up, .096).rotation.z = turn
      add(flake, skin, x + (q() - .5) * R * .7, up + R * .5, .0968).rotation.z = turn
    }
  }
  // Each tenant paints their own door: faded green above, old red oxide below.
  const green = '#56705f', red = '#7e453a'
  box(.245, .31, door(seed + 1, green, .31, (c, q) => { if (upper) lettering(c, q, upper, 310, green) }), seed + 3)
  box(-.215, .34, door(seed + 2, red, .34, (c, q) => lettering(c, q, label, 462, red)), seed + 17)
  // Two squares of holes punched to see whether anything has come: each one torn a little differently, its
  // edge dragged out into a ragged burr.
  for (const cx of [-.019, .019]) for (const dx of [-.0094, .0094]) for (const dy of [-.012, .012]) {
    const x = cx + dx + (r() - .5) * .0028, y = -.238 + dy + (r() - .5) * .0028
    const n = 14, rim = Array.from({ length: n }, () => .0056 + r() * .0017)
    const hole = new T.Shape(rim.map((R, i) => new T.Vector2(Math.cos(i / n * Math.PI * 2) * R, Math.sin(i / n * Math.PI * 2) * R)))
    add(new T.ShapeGeometry(hole), dark, x, y, .0962)
    const burr = new T.TorusGeometry(1, .17, 5, n), at = burr.attributes.position, tall = .0006 + r() * .0016
    for (let i = 0; i < at.count; i++) {
      const u = i % (n + 1) % n, R = rim[u] * (Math.hypot(at.getX(i), at.getY(i)) + .06)
      const a = u / n * Math.PI * 2
      at.setXYZ(i, Math.cos(a) * R, Math.sin(a) * R, at.getZ(i) * .0055 + Math.max(0, at.getZ(i)) * tall * 3 * ((u * 5) % 3) / 2)
    }
    burr.computeVertexNormals()
    add(burr, iron, x, y, .0962)
  }
  // Posting slots under riveted brass plates with their sprung flaps.
  const tarnish = canvasMap(128, 128, c => {
    const q = random(seed + 29)
    c.fillStyle = '#8a7040'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      const x = q() * 128, y = q() * 128, R = 3 + q() * q() * 30, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(40,28,16,.6)', 'rgba(58,44,24,.55)', 'rgba(178,150,92,.4)', 'rgba(62,92,70,.45)'][i % 4]); g.addColorStop(1, 'rgba(80,64,36,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(30,20,10,.5)' : 'rgba(214,190,130,.35)'; c.fillRect(q() * 128, q() * 128, 1, 1) }
    c.strokeStyle = 'rgba(206,182,126,.4)'; c.lineWidth = .7
    for (let i = 0; i < 30; i++) { const x = q() * 128, y = q() * 128; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 + q() * 20, y + (q() - .5) * 7); c.stroke() }
  })
  const brassed = new T.MeshStandardMaterial({ map: tarnish, bumpMap: tarnish, bumpScale: .5, roughness: .48, metalness: .6, emissive: '#ffffff', emissiveMap: tarnish, emissiveIntensity: lift })
  const slot = (x: number, y: number, w: number) => {
    slab(x, y, .0965, w, .032, .005, brassed)
    slab(x, y + .002, .0995, w - .018, .009, .002, dark)
    const flap = slab(x, y + .011, .103, w - .014, .013, .003, brassed)
    flap.rotation.x = -.5
    for (const s of [-1, 1]) { const rivet = new T.Mesh(new T.SphereGeometry(.0042, 8, 6), bright); rivet.position.set(x + s * (w / 2 - .005), y, .099); o.add(rivet) }
  }
  slot(0, .325, .122)
  slot(.038, -.108, .08)
  // A letter and a folded bill left half posted.
  const paper = (c: string) => new T.MeshStandardMaterial({ roughness: .8, color: '#c8c4b8', map: canvasMap(256, 192, g => {
    g.fillStyle = c; g.fillRect(0, 0, 256, 192)
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 192, R = 10 + r() * 50, stain = g.createRadialGradient(x, y, 0, x, y, R)
      stain.addColorStop(0, 'rgba(118,92,48,.2)'); stain.addColorStop(1, 'rgba(118,92,48,0)')
      g.fillStyle = stain; g.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Brush and ball-pen writing in columns: square characters of crossing strokes, too small and hurried to read.
    g.strokeStyle = 'rgba(28,32,58,.78)'; g.lineCap = 'round'
    for (const [x, top, size, count] of [[158, 38, 15, 7], [112, 30, 25, 5], [70, 76, 14, 6]]) for (let i = 0; i < count; i++) {
      const y = top + i * size * 1.08 + r() * 2
      for (let k = 0; k < 8; k++) {
        const flat = k % 2 === 0, from = x + r() * size * .5 - size * .1, down = y + r() * size * .8
        g.lineWidth = .8 + r() * size * .07; g.beginPath(); g.moveTo(from, down)
        g.quadraticCurveTo(from + (flat ? size * .25 : (r() - .5) * 4), down + (flat ? (r() - .5) * 3 : size * .2),
          from + (flat ? size * (.3 + r() * .35) : (r() - .5) * size * .6), down + (flat ? (r() - .6) * 3 : size * (.2 + r() * .3)))
        g.stroke()
      }
    }
    // A perforated stamp under its round postmark.
    g.fillStyle = '#d8d0bc'; g.fillRect(200, 12, 40, 48)
    g.fillStyle = c; for (let i = 0; i <= 40; i += 8) for (const [px, py] of [[200 + i, 12], [200 + i, 60]]) { g.beginPath(); g.arc(px, py, 2.6, 0, 7); g.fill() }
    for (let i = 8; i < 48; i += 8) for (const px of [200, 240]) { g.beginPath(); g.arc(px, 12 + i, 2.6, 0, 7); g.fill() }
    g.fillStyle = '#80392f'; g.fillRect(205, 17, 30, 38)
    g.fillStyle = 'rgba(224,206,180,.5)'; g.beginPath(); g.ellipse(220, 34, 8, 11, 0, 0, 7); g.fill()
    g.strokeStyle = 'rgba(40,36,40,.55)'; g.lineWidth = 2
    for (const R of [18, 24]) { g.beginPath(); g.arc(196, 52, R, .3, 5.6); g.stroke() }
    // The fold it took going in.
    g.fillStyle = 'rgba(60,46,28,.2)'; g.fillRect(0, 128, 256, 3); g.fillStyle = 'rgba(255,250,232,.25)'; g.fillRect(0, 131, 256, 2)
    g.fillStyle = 'rgba(70,58,38,.45)'
    for (let i = 0; i < 500; i++) g.fillRect(r() * 256, r() * 192, 2, 2)
  }) })
  // Damp paper bows and turns up at one corner.
  const sheetOf = (w: number, h: number, m: T.Material, x: number, y: number, z: number) => {
    const geometry = new T.BoxGeometry(w, h, .0012, 10, 6, 1), at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / w, v = at.getY(i) / h
      at.setZ(i, at.getZ(i) + .0035 * u * u + .007 * Math.max(0, u - v - .5) ** 2 + .001 * Math.sin(u * 9 + v * 4))
    }
    geometry.computeVertexNormals()
    return add(geometry, m, x, y, z)
  }
  sheetOf(.085, .05, paper('#d9d2bc'), -.012, .298, .107).rotation.set(.28, 0, -.09)
  sheetOf(.042, .046, paper('#b9c4c2'), .047, -.132, .108).rotation.set(.3, 0, .14)
  // Card holder for the tenant's flat number, a keyhole, and the hinges of each door.
  slab(0, .205, .0965, .09, .048, .004, brassed)
  const card = new T.Mesh(new T.PlaneGeometry(.076, .036), new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(152, 72, g => {
    g.fillStyle = '#d5ccae'; g.fillRect(0, 0, 152, 72)
    g.fillStyle = '#26210f'; g.textAlign = 'center'; g.font = 'bold 40px "KaiTi", "Noto Serif CJK TC", serif'; g.fillText('\u4e8c\u6a13 B', 76, 50)
  }) }))
  card.position.set(0, .205, .0992); o.add(card)
  // The upper door keeps a keyhole; the lower one has lost its lock and wears the hasp instead.
  add(new T.CylinderGeometry(.012, .013, .006, 16).rotateX(Math.PI / 2), brassed, .045, .14, .097)
  slab(.045, .138, .1005, .003, .011, .001, dark)
  for (const y of [.15, .34, -.13, -.31]) {
    const knuckle = new T.Mesh(new T.CylinderGeometry(.0055, .0055, .045, 8), steel)
    knuckle.position.set(-.082, y, .096); o.add(knuckle)
  }
  // Hasp, a short chain and the padlock, down the opening side of the lower door.
  // The hasp: a strap screwed to the door, its staple standing out through the first link.
  add(new RoundedBoxGeometry(.036, .019, .005, 2, .002), steel, .068, -.17, .098)
  screwHead(.058, -.17, .1018, .0045)
  add(new T.TorusGeometry(.007, .0026, 6, 12).rotateY(Math.PI / 2), bright, .075, -.172, .104)
  for (let i = 0; i < 4; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.008, .0026, 6, 12), bright)
    link.position.set(.072 + (r() - .5) * .006, -.184 - i * .013, .108)
    link.rotation.y = i % 2 ? 1.3 : 0
    o.add(link)
  }
  // The padlock: a cast brass body with a rounded foot, its shackle down through the last link.
  const lock = new T.Shape()
  lock.moveTo(-.019, .014); lock.lineTo(.019, .014); lock.lineTo(.019, -.006)
  lock.bezierCurveTo(.018, -.024, -.018, -.024, -.019, -.006); lock.closePath()
  add(new T.ExtrudeGeometry(lock, { depth: .011, bevelThickness: .0035, bevelSize: .0025, bevelSegments: 2 }), brassed, .072, -.254, .106)
  const bow = [[-.011, -.012], [-.011, .006], [0, .018], [.011, .006], [.011, -.012]].map(([x, y]) => new T.Vector3(x, y, 0))
  add(new T.TubeGeometry(new T.CatmullRomCurve3(bow), 20, .0034, 7), bright, .072, -.232, .112)
  add(new T.CircleGeometry(.0045, 10), dark, .072, -.258, .1212)
  slab(.072, -.263, .1216, .0028, .008, .0006, dark)
  // A red rubber band of old circulars tucked behind the hasp.
  slab(-.052, -.112, .104, .036, .09, .006, paper('#c9b98e')).rotation.z = .16
  slab(-.047, -.118, .11, .032, .082, .004, paper('#d6cfbd')).rotation.z = .06
  slab(-.05, -.122, .114, .044, .008, .003, new T.MeshStandardMaterial({ color: '#8c2e24', roughness: .6 }))
  // The chalked figure on the wall above.
  const chalked = new T.Mesh(new T.PlaneGeometry(.08, .12), new T.MeshStandardMaterial({ transparent: true, map: canvasMap(64, 96, c => { c.font = '80px "Segoe Print", cursive'; c.fillStyle = 'rgba(206,208,224,.3)'; c.fillText('9', 14, 74) }) }))
  chalked.position.set(-.07, .52, .004); o.add(chalked)
  // Contact with the jamb: the shade each hood and box throws on it, and the rust its fixings have wept.
  const wall = (w: number, h: number, x: number, y: number, z: number, paint: (c: CanvasRenderingContext2D, q: () => number) => void) => {
    const q = random(seed + 40 + Math.round(y * 100))
    if (backing) {
      backing.save()
      backing.translate(x - w / 2, -y - h / 2)
      backing.scale(w / 128, h / 256)
      paint(backing, q)
      backing.restore()
      return
    }
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({
      transparent: true, depthWrite: false, roughness: .85, map: canvasMap(128, 256, c => paint(c, q))
    }))
    m.position.set(x, y, z)
    o.add(m)
  }
  for (const [y, h] of [[.245, .31], [-.215, .34]]) {
    // Canvas pixels for metres on the jamb: the shade follows the box and hood and dies out just below them.
    const tall = h + .19, px = (x: number) => (x - .016 + .145) / .29 * 128, py = (v: number) => (y - .03 + tall / 2 - v) / tall * 256
    wall(.29, tall, .016, y - .03, .0012, c => {
      c.filter = 'blur(6px)'; c.fillStyle = 'rgba(2,2,5,.6)'
      c.fillRect(px(-.072), py(y + h / 2), px(.096) - px(-.072), py(y - h / 2 - .014) - py(y + h / 2))
      c.beginPath(); c.moveTo(px(-.12), py(y + h / 2 + .02)); c.lineTo(px(.125), py(y + h / 2 - .012)); c.lineTo(px(.13), py(y + h / 2 - .07)); c.lineTo(px(-.108), py(y + h / 2 - .045)); c.fill()
    })
    wall(.17, .14, 0, y - h / 2 - .07, .0016, (c, q) => {
      for (const x of [13, 22, 31, 74, 103, 114]) {
        let at = x + q() * 8, wide = 2.5 + q() * 6
        const long = 70 + q() * q() * 180, bloom = c.createRadialGradient(at, 0, 0, at, 0, 8 + q() * 12)
        bloom.addColorStop(0, 'rgba(120,62,26,.7)'); bloom.addColorStop(1, 'rgba(120,62,26,0)')
        c.fillStyle = bloom; c.fillRect(at - 22, 0, 44, 22)
        for (let d = 0; d < long; d += 3) {
          at += (q() - .5) * 1.8; wide = Math.max(.8, wide * (.975 + q() * .035))
          c.fillStyle = 'rgba(' + (q() < .3 ? '88,40,14' : '160,86,36') + ',' + (.9 * (1 - d / long) * (.5 + q() * .5)).toFixed(3) + ')'
          c.fillRect(at - wide / 2, d, wide * (.6 + q() * .5), 3.4)
        }
      }
    })
  }
  // A bell lead is stapled down the jamb, slack between the staples.
  const lead = [[-.135, .72, .012], [-.132, .45, .02], [-.138, .2, .01], [-.132, -.06, .022], [-.134, -.34, .01], [-.108, -.55, .016], [-.128, -.8, .01]]
  o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(lead.map(p => new T.Vector3(...p))), 60, .0055, 7), new T.MeshStandardMaterial({ color: '#6d6a62', roughness: .55 })))
  for (const [x, y] of [[-.138, .2], [-.134, -.34], [-.132, .45]]) slab(x, y, .016, .022, .008, .008, bright)
  // A rusted strap between the boxes, screwed to the jamb, a little off plumb.
  add(new RoundedBoxGeometry(.042, .06, .011, 2, .004), iron, .002, .055, .016).rotation.z = .05
  screwHead(.003, .04, .023, .0075); screwHead(0, .072, .023, .0075)
  if (!post) return
  // The post and lock rail of the gate to the right: rounded, painted iron with its rivets and bolt keepers.
  const bar = (x: number, w: number, d: number, z: number, m: T.Material) => {
    // The paint is laid several times up the length, or it stretches into something like wood grain.
    const geometry = new RoundedBoxGeometry(w, 1.7, d, 2, .006), uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .4, uv.getY(i) * 7)
    return add(geometry, m, x, 0, z)
  }
  // Keep the backs clear of the wall and leave a narrow seam between adjacent rails.
  bar(.144, .057, .03, .017, iron)
  bar(.185, .022, .04, .022, steel)
  bar(.225, .05, .03, .017, iron)
  for (let y = -.74; y < .8; y += .21) {
    const cap = new T.SphereGeometry(.0085, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
    add(cap, rusted, .148 + (r() - .5) * .004, y + r() * .02, .0323)
  }
  // Half hoops bridge the bolt, with both feet on the face of the outer rail.
  for (const y of [-.36, -.45, -.56]) {
    const keeper = new T.TorusGeometry(.0165, .0035, 8, 16, Math.PI).rotateX(Math.PI / 2)
    add(keeper, iron, .225, y, .0324)
  }
  add(new T.CylinderGeometry(.0058, .0058, .27, 10), bright, .225, -.455, .041)
  add(new T.SphereGeometry(.0085, 10, 6), iron, .225, -.3112, .041)
}
