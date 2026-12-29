import { signFixings } from '../../signs/fixings'
import { pastedPaper } from '../../signs/pasted-paper'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../engine/objects'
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

// A flake of lifted paint or a bloom of rust: a ragged, rounded outline, never a star.
function chip(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, R: number, fill: string, wide = 1.3, tall = .8) {
  const p = q() * 6.3, s = q() * 6.3
  c.fillStyle = fill; c.beginPath()
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, d = R * (1 + .28 * Math.sin(a * 2 + p) + .18 * Math.sin(a * 5 + s) + (q() - .5) * .3)
    c.lineTo(x + Math.cos(a) * d * wide, y + Math.sin(a) * d * tall)
  }
  c.fill()
}

// The two lane signs have four courses of wood. Keep the lettering continuous across their bevelled edges.
function framedPlanks(part: T.Group, map: T.Texture, w: number, h: number, seed: number) {
  const paint = new T.MeshStandardMaterial({ map, roughness: .79 })
  const timber = new T.MeshStandardMaterial({ map: grime(seed + 80, '#604d39', 512, 48), roughness: .86 })
  const nail = new T.MeshStandardMaterial({ color: '#483326', roughness: .57, metalness: .48 })
  const inner = w - .032, pitch = (h - .032) / 4
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  for (let i = 0; i < 4; i++) {
    const y = (i - 1.5) * pitch
    const geo = new RoundedBoxGeometry(inner - .001, pitch - .001, .031, 2, .0018)
    const { position, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, .5 + position.getX(j) / inner, .5 + (position.getY(j) + y) / (4 * pitch))
    }
    const plank = new T.Mesh(geo, paint)
    plank.position.set(0, y, .0005)
    part.add(plank)
  }
  for (const s of [-1, 1]) {
    const rail = new T.Mesh(new RoundedBoxGeometry(w + .004, .018, .036, 2, .003), timber)
    rail.position.set(0, s * (h / 2 - .007), .003)
    const stile = new T.Mesh(new RoundedBoxGeometry(.018, h - .033, .036, 2, .003), timber)
    stile.position.set(s * (w / 2 - .007), 0, .003)
    part.add(rail, stile)
    for (const t of [-1, 1]) {
      const x = s * (w / 2 - .009), y = t * (h / 2 - .007)
      rod(part, [x, y, .0212], [x, y, .0235], .0045, nail, 10)
    }
  }
}

// A painted board: characters spread along its long side, then weathered, in a nailed timber surround.
function painted(o: T.Object3D, text: string, w: number, h: number, x: number, y: number, z: number, color: string, seed: number, tilt = 0, name = '') {
  const planks = name === 'sign' || name === 'neighbour'
  const down = h > w, px = 640, r = random(seed + 40)
  // Lettered in the picture's first paint: a second pass after it was lost and left the board blank.
  const map = grime(seed, '#e9e4d2', Math.round(w * px), Math.round(h * px), .7, c => {
  const cw = c.canvas.width, ch = c.canvas.height
  const step = (down ? ch : cw) / text.length, size = Math.min(step * (planks ? .85 : .93), (down ? cw : ch) * .8)
  c.fillStyle = c.strokeStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han; c.lineWidth = size * .035
  ;[...text].forEach((t, i) => {
    const at = step * (i + .5), u = (down ? cw / 2 : at) + (r() - .5) * size * .05, v = (down ? at : ch / 2) + (r() - .5) * size * .06
    c.fillText(t, u, v); c.strokeText(t, u, v)
  })
  // Sun and rain lift the paint in flecks and craze it along the grain of the boards.
  for (let i = 0; i < cw * ch / 320; i++) chip(c, r, r() * cw, r() * ch, .5 + r() * r() * r() * 5, i % 4 ? 'rgba(222,215,194,.8)' : 'rgba(92,68,44,.6)', 1, down ? 1.7 : 1)
  // Chalky fading in broad patches takes the strength out of the lettering unevenly.
  for (let i = 0; i < 16; i++) {
    const x = r() * cw, y = r() * ch, R = Math.min(cw, ch) * (.12 + r() * .3), bloom = c.createRadialGradient(x, y, 0, x, y, R)
    bloom.addColorStop(0, 'rgba(226,218,196,.13)'); bloom.addColorStop(1, 'rgba(226,218,196,0)')
    c.fillStyle = bloom; c.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // Rain has carried soot and nail rust down the face from its top edge.
  for (let i = 0; i < 46; i++) {
    const x = r() * cw, length = ch * (.06 + r() * r() * .6), run = c.createLinearGradient(0, 0, 0, length)
    run.addColorStop(0, i % 5 ? 'rgba(62,50,34,.38)' : 'rgba(116,60,24,.55)'); run.addColorStop(1, 'rgba(80,60,36,0)')
    c.fillStyle = run; c.fillRect(x, 0, 1 + r() * r() * 6, length)
  }
  if (planks) {
    for (let i = 0; i < ch * .9; i++) {
      c.fillStyle = i % 3 ? 'rgba(94,57,30,.09)' : 'rgba(255,248,221,.14)'
      c.fillRect(r() * cw, r() * ch, r() * cw * .38, .4 + r())
    }
    return
  }
  for (let k = 1; k < 4; k++) {
    c.fillStyle = 'rgba(70,54,36,.34)'
    if (down) c.fillRect(cw * k / 4 + (r() - .5) * 6, 0, 2, ch); else c.fillRect(0, ch * k / 4 + (r() - .5) * 6, cw, 2)
  }
  })
  const part = new T.Group(); part.name = name; part.position.set(x, y, z); part.rotation.z = tilt; o.add(part)
  if (planks) return framedPlanks(part, map, w, h, seed)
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

// A plank board painted in slanting stripes, the paint flaked and the joints open, in a nailed timber frame.
function stripedBoard(o: T.Object3D, x: number, y: number, z: number, seed: number) {
  const map = grime(seed, '#dcd7c6', 320, 540, 1.2, c => {
    const q = random(seed + 1)
    c.strokeStyle = '#2b2a27'; c.lineWidth = 30
    for (let at = -200; at < 540; at += 92) { c.beginPath(); c.moveTo(-10, at + 182); c.lineTo(330, at); c.stroke() }
    for (let i = 0; i < 900; i++) chip(c, q, q() * 320, q() * 540, .6 + q() * q() * q() * 9, i % 4 ? 'rgba(214,206,184,.75)' : 'rgba(96,66,40,.65)', 1.5, .7)
    c.fillStyle = 'rgba(48,36,22,.55)'
    for (let k = 1; k < 5; k++) c.fillRect(0, k * 108 + (q() - .5) * 8, 320, 2.5)
  })
  const part = new T.Group(); part.position.set(x, y, z); o.add(part)
  const face = new T.Mesh(new T.BoxGeometry(.58, .98, .018), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .75 }))
  part.add(face)
  const timber = new T.MeshStandardMaterial({ map: grime(seed + 2, '#5d4a36', 64, 512, 2), roughness: .88 })
  const nail = new T.MeshStandardMaterial({ color: '#3a302a', roughness: .5, metalness: .5 })
  for (const s of [-1, 1]) {
    const rail = new T.Mesh(new RoundedBoxGeometry(.624, .03, .032, 2, .006), timber)
    rail.position.set(0, s * .505, .007)
    const stile = new T.Mesh(new RoundedBoxGeometry(.03, .978, .03, 2, .006), timber)
    stile.position.set(s * .306, 0, .006)
    part.add(rail, stile)
    for (const t of [-1, 1]) rod(part, [s * .292, t * .505, .022], [s * .292, t * .505, .028], .007, nail, 8)
  }
}

// A work cloth knotted to the gate head: two tails of different lengths, gathered at the knot, hanging in folds
// with torn hems. The weave is faded along the ridges, so it does not read as a black cut-out.
function knottedRag(o: T.Object3D, x: number, y: number, z: number) {
  const weave = grime(91, '#4a4b47', 128, 256, 1.2, c => {
    const q = random(92)
    for (let i = 0; i < 128; i += 3) { c.fillStyle = i % 2 ? 'rgba(20,18,14,.28)' : 'rgba(176,170,150,.16)'; c.fillRect(i, 0, 1, 256) }
    for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(24,20,16,.2)'; c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 9; i++) {
      const at = q() * 128, fade = c.createLinearGradient(at - 9, 0, at + 9, 0)
      fade.addColorStop(0, 'rgba(150,142,120,0)'); fade.addColorStop(.5, 'rgba(150,142,120,.3)'); fade.addColorStop(1, 'rgba(150,142,120,0)')
      c.fillStyle = fade; c.fillRect(at - 9, q() * 100, 18, 80 + q() * 150)
    }
  })
  const cloth = new T.MeshStandardMaterial({ map: weave, bumpMap: weave, bumpScale: .3, roughness: 1, side: T.DoubleSide })
  // Each tail: offset, length, width, depth and where its folds start. They hang one behind the other.
  for (const [dx, length, wide, dz, phase] of [[.012, .34, .12, .007, .4], [-.022, .25, .085, -.008, 2.3]]) {
    const g = new T.PlaneGeometry(wide, length, 20, 24), p = g.attributes.position, uv = g.attributes.uv, r = random(Math.round(length * 100))
    const torn = Array.from({ length: 21 }, (_, i) => r() * .03 + (i % 7 === 3 ? .035 : 0))
    for (let i = 0; i < p.count; i++) {
      const col = i % 21, u = uv.getX(i) - .5, drop = 1 - uv.getY(i)
      const spread = .22 + .78 * Math.sin(Math.min(1, drop * 1.6) * Math.PI / 2) - .28 * drop * drop
      p.setXYZ(i, u * wide * spread + dx * Math.min(1, drop * 2.5) + .006 * Math.sin(drop * 7 + phase),
        -drop * (length - torn[col]), dz + .0065 * spread * Math.sin(u * 17 + drop * 2.5 + phase))
    }
    g.computeVertexNormals()
    const tail = new T.Mesh(g, cloth)
    tail.position.set(x, y, z)
    o.add(tail)
  }
  // The knot is two turns of the same cloth round the bar.
  for (const [dy, tilt, radius] of [[.006, .35, .017], [-.008, -.45, .014]]) {
    const turn = new T.Mesh(new T.TorusGeometry(radius, .0095, 8, 16), cloth)
    turn.position.set(x, y + dy, z)
    turn.rotation.set(.5, 0, tilt)
    turn.scale.z = .8
    o.add(turn)
  }
}

// A plain painted block. The shared colour finish of box() is too dark for pale street paint.
function slab(o: T.Object3D, at: [number, number, number], size: [number, number, number], tone: string) {
  const m = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ color: tone, roughness: .8 }))
  m.position.set(...at)
  o.add(m)
  return m
}

// Centres and radii in metres on the narrow lane shutter. The same blows break the paint on the folded edges.
const knocks = [
  { x: -.15, y: .41, rx: .105, ry: .075, slope: .32, rust: .38 },
  { x: .16, y: .66, rx: .084, ry: .055, slope: -.48, rust: .8 },
  { x: .08, y: .22, rx: .074, ry: .06, slope: .18, rust: 1 },
]

function buckle(x: number, y: number) {
  let crush = 0
  for (const hit of knocks) {
    const v = (y - hit.y) / hit.ry
    const u = (x - hit.x - hit.slope * (y - hit.y)) / hit.rx
    crush += Math.exp(-u * u - v * v) * (.5 + .5 * Math.exp(-12 * u * u))
  }
  return crush
}

function brokenPaint(c: CanvasRenderingContext2D, q: () => number, width: number, n: number, course: number) {
  const scale = c.canvas.width / width, pitch = c.canvas.height / n
  for (let i = 0; i < n; i++) {
    const y = (i + .52) * course
    for (const hit of knocks) {
      if (Math.abs(y - hit.y) > hit.ry * 1.5) continue
      const centre = hit.x + hit.slope * (y - hit.y)
      for (let k = 0; k < 54; k++) {
        const x = centre + (q() - q()) * hit.rx
        const damage = buckle(x, y)
        if (q() > damage * 1.6) continue
        const u = (x + width / 2) * scale
        const v = (n - i - (k % 3 ? .23 : .78) + (q() - .5) * .2) * pitch
        const size = 1 + q() ** 2 * 6 * damage
        if (q() > hit.rust) {
          chip(c, q, u, v, size, 'rgba(91,86,73,.76)', 2.4, .4)
          chip(c, q, u, v - .6, size, 'rgba(209,204,186,.7)', 1.8, .18)
          continue
        }
        chip(c, q, u, v, size * 1.5, 'rgba(176,93,35,.56)', 2, .72)
        chip(c, q, u, v, size, 'rgba(82,39,19,.88)', 1.8, .54)
        chip(c, q, u, v - size * .52, size, 'rgba(219,199,159,.64)', 1.1, .13)
        if (size < 3) continue
        const end = v + pitch * (.3 + q() * 2.7 * hit.rust)
        const run = c.createLinearGradient(0, v, 0, end)
        run.addColorStop(0, 'rgba(142,64,21,.68)')
        run.addColorStop(1, 'rgba(123,59,24,0)')
        c.fillStyle = run
        c.beginPath()
        c.moveTo(u - size, v)
        c.lineTo(u + size, v)
        c.lineTo(u + (q() - .5) * size, end)
        c.fill()
      }
    }
  }
}

// Interlocked slats: each course swells out to a rounded crown and turns back into the hook of the next, so the
// joints catch real shade. Years of shoves from carts have left the lower courses dented.
function curtain(width: number, n: number, course: number, seed: number, compact: boolean) {
  const r = random(seed + 3), columns = compact ? 48 : 32
  const profile = [[0, .001], [.07, .0015], [.13, .009], [.28, .0135], [.52, .0158], [.76, .0138], [.9, .0095], [1, .001]]
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let i = 0; i < n; i++) {
    const swell = .9 + r() * .2, shift = (r() - .5) * .0016, first = position.length / 3
    for (const [t, deep] of profile) for (let k = 0; k <= columns; k++) {
      const x = (k / columns - .5) * width, h = (i + t) * course
      if (compact) {
        // Close both ends of each fold on the same joint. A blow flattens the crown and pulls the joint down.
        const crush = buckle(x, h)
        const crown = (deep - .001) / .0148
        const depth = .001 + crown * (.0148 * swell + shift) - crush * (.009 + .012 * crown)
        // Clear the backing, stone sill, lift rail and lock plate.
        const limit = h < .05 ? .015 : h < .15 ? .016 : .0175
        position.push(x, h - .009 * crush, Math.min(limit, depth))
        uv.push(k / columns, (i + t) / n)
        continue
      }
      let dent = 0
      for (const [dx, dh, rx, rh, d] of [[-.19, .42, .1, .09, .012], [.16, .66, .13, .07, .009], [.08, .22, .08, .1, .011]]) dent += d * Math.exp(-(((x - dx * width / .66) / rx) ** 2 + ((h - dh) / rh) ** 2))
      position.push(x, h, deep * swell + shift - dent)
      uv.push(k / columns, (i + t) / n)
    }
    for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < columns; k++) {
      const a = first + j * (columns + 1) + k, b = a + columns + 1
      index.push(a, a + 1, b + 1, a, b + 1, b)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  // Every course has its own vertices, so the crease at each joint stays sharp.
  g.computeVertexNormals()
  return g
}

// The two steel channels the curtain runs in, screwed to pale painted jambs, rust bleeding from each screw.
function guides(o: T.Object3D, width: number, height: number, seed: number) {
  const screws = Array.from({ length: Math.ceil((height - .12) / .29) }, (_, i) => .12 + i * .29)
  const runs = (tone: string, at: number) => new T.MeshStandardMaterial({ map: grime(seed + at, tone, 64, 1024, 2.4, c => {
    const q = random(seed + at + 1)
    for (const y of screws) {
      const v = (1 - y / height) * 1024, run = c.createLinearGradient(0, v, 0, v + 70)
      run.addColorStop(0, 'rgba(110,56,22,.85)'); run.addColorStop(1, 'rgba(110,56,22,0)')
      // The run wanders and thins to a point below the screw.
      const x = 26 + q() * 12, wide = 4 + q() * 7
      c.fillStyle = run; c.beginPath(); c.moveTo(x - wide, v - 3); c.lineTo(x, v - 9); c.lineTo(x + wide, v - 2)
      for (let k = 1; k <= 7; k++) c.lineTo(x + wide * (1 - k / 7) * (.5 + q()), v + k * 10)
      for (let k = 6; k >= 0; k--) c.lineTo(x - wide * (1 - k / 7) * (.5 + q()), v + k * 10)
      c.fill()
    }
    for (let i = 0; i < 110; i++) {
      const x = q() < .5 ? q() * q() * 22 : 64 - q() * q() * 22, y = q() * 1024, R = 1 + q() * q() * 9
      c.fillStyle = i % 3 ? 'rgba(94,54,30,.7)' : 'rgba(58,50,40,.6)'; c.beginPath()
      for (let a = 0; a < 13; a++) { const d = R * (.3 + q()); c.lineTo(x + Math.cos(a * .483) * d, y + Math.sin(a * .483) * d * 1.8) }
      c.fill()
      if (i % 4) continue
      const run = c.createLinearGradient(0, y, 0, y + R * 8)
      run.addColorStop(0, 'rgba(104,56,24,.45)'); run.addColorStop(1, 'rgba(104,56,24,0)')
      c.fillStyle = run; c.fillRect(x - R * .3, y, R * .6, R * 8)
    }
  }), roughness: .55, metalness: .3 })
  const jamb = runs('#c6c3b6', 61), steel = runs('#8d8b82', 63)
  const iron = new T.MeshStandardMaterial({ color: '#4a4238', roughness: .45, metalness: .7 })
  const part = (x: number, y: number, z: number, w: number, h: number, d: number, finish: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, d) * .3), finish)
    m.position.set(x, y, z)
    o.add(m)
  }
  for (const s of [-1, 1]) {
    part(s * (width / 2 + .037), height / 2 - .002, .01, .05, height - .004, .08, jamb)
    part(s * (width / 2 + .007), height / 2, .016, .008, height, .044, steel)
    part(s * (width / 2 - .002), height / 2, .035, .026, height - .006, .008, steel)
    for (const y of screws) {
      const x = s * (width / 2 + .001)
      rod(o, [x, y, .038], [x, y, .044], .0075, iron, 12)
      box(o, [x, y, .0446], [.01, .0018, .001], '#17120d')
    }
  }
}

// The box the curtain rolls into: folded sheet with rounded edges, its end plates and joint screws.
function hood(o: T.Object3D, width: number, height: number, seed: number) {
  const tin = new T.MeshStandardMaterial({ map: grime(seed + 2, '#4a463d', 1024, 128, 2.2), roughness: .6, metalness: .4 })
  const iron = new T.MeshStandardMaterial({ color: '#2f2a23', roughness: .5, metalness: .65 })
  const part = (x: number, y: number, z: number, w: number, h: number, d: number, radius: number, finish: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), finish)
    m.position.set(x, y, z)
    o.add(m)
  }
  // It stays behind the drawn gate, which hangs in front of it.
  part(0, height + .062, .036, width + .11, .128, .072, .024, tin)
  for (const s of [-1, 1]) {
    part(s * (width / 2 + .06), height + .062, .037, .012, .14, .074, .005, iron)
    for (const x of [width * .17, width * .46]) rod(o, [s * x, height + .025, .07], [s * x, height + .025, .0765], .006, iron, 8)
  }
  // The lip the curtain comes out of.
  part(0, height + .002, .052, width, .012, .024, .004, iron)
}

// A lock or handle plate with its keyhole and two screws, facing +z.
function keyPlate(o: T.Object3D, x: number, y: number, z: number, radius = .024) {
  const worn = new T.MeshStandardMaterial({ color: '#76654a', roughness: .38, metalness: .8 })
  rod(o, [x, y, z - .004], [x, y, z + .003], radius, worn, 20)
  rod(o, [x, y + radius * .15, z + .002], [x, y + radius * .15, z + .0042], radius * .24, '#0f0c09', 12)
  box(o, [x, y - radius * .22, z + .0036], [radius * .2, radius * .6, .0012], '#0f0c09')
  for (const s of [-1, 1]) rod(o, [x + s * radius * .7, y, z + .002], [x + s * radius * .7, y, z + .0048], radius * .11, worn, 8)
}

// Striped canvas hung by its head: it falls in soft folds, spreads a little and ends in a frayed hem.
function stripedFlap(o: T.Object3D, map: T.Texture, x: number, y: number, z: number) {
  const g = new T.PlaneGeometry(.13, .4, 24, 20), at = g.attributes.position, uv = g.attributes.uv, r = random(83)
  const fray = Array.from({ length: 25 }, () => r() * r() * .022)
  for (let i = 0; i < at.count; i++) {
    const u = uv.getX(i) - .5, drop = 1 - uv.getY(i)
    at.setXYZ(i, u * .13 * (.86 + .2 * drop), -drop * (.4 - fray[i % 25]) - .006 * drop * Math.cos(u * 9),
      .008 * Math.min(1, drop * 3) * Math.sin(u * 17 + drop * 2.2))
  }
  g.computeVertexNormals()
  const flap = new T.Mesh(g, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide }))
  flap.position.set(x, y, z)
  o.add(flap)
}

// Triangulated steel brackets carry the awning sheet off the wall (U02 shows such brackets on this front).
function awningBrackets(o: T.Object3D, height: number) {
  const iron = new T.MeshStandardMaterial({ color: '#4d3a2c', roughness: .6, metalness: .55 })
  for (const x of [-.6, -.27, .59]) {
    rod(o, [x, height + .34, .006], [x, height + .49, .006], .006, iron, 6)
    rod(o, [x, height + .478, .006], [x, height + .436, .19], .006, iron, 6)
    rod(o, [x, height + .355, .006], [x, height + .462, .085], .005, iron, 6)
  }
}

export function rollerShutter(o: T.Object3D, { width = 1.27, height = 2.35, gate = .74, sign = '科牙界世', board = '陳發牙醫', neighbour = '療所', seed = 17, compact = false }: RollerShutter = {}) {
  const r = random(seed)
  // One curtain of interlocked slats sharing a weathered sheet: the joints, the rubbed crowns, the rust that
  // starts in the hooks and weeps from them are painted where the metal has them.
  const n = Math.round(height / .042), course = height / n
  const sheet = grime(seed + 1, compact ? '#a9aaa4' : '#cfcfc8', 1024, 1024, compact ? 1.6 : 1, c => {
    const q = random(seed + 2)
    // Rust has eaten in from the foot and the guides; the old olive coat shows where the grey has lifted.
    for (let i = 0; i < 520; i++) {
      const edge = i % 3 === 0, x = edge ? (q() < .5 ? q() * q() * 90 : 1024 - q() * q() * 90) : q() * 1024, y = edge ? q() * 1024 : 1024 - q() ** 3 * 330, R = 1.2 + q() * q() * q() * 16
      const bloom = R * .8
      chip(c, q, x, y, bloom * 1.45, 'rgba(122,120,88,.5)', 1.4, .7)
      chip(c, q, x, y, bloom, 'rgba(128,70,32,.82)', 1.4, .7)
      chip(c, q, x + (q() - .5) * bloom, y, bloom * .48, i % 4 ? 'rgba(84,46,26,.9)' : 'rgba(52,32,20,.9)', 1.3, .7)
      for (let k = 0; k < 4; k++) chip(c, q, x + (q() - .5) * bloom * 6, y + (q() - .5) * bloom * 2.4, .5 + q() * 1.3, 'rgba(108,60,30,.75)', 1, 1)
    }
    const tall = 1024 / n
    for (let i = 0; i < n; i++) {
      const foot = 1024 - i * tall
      // Each slat has faded and been touched up a little differently.
      c.fillStyle = q() < .5 ? `rgba(40,34,26,${q() * .1})` : `rgba(236,234,224,${q() * .09})`
      c.fillRect(0, foot - tall, 1024, tall)
      // Dirt lies in the hook joint; above it the crown is rubbed paler.
      c.fillStyle = 'rgba(30,22,14,.5)'; c.fillRect(0, foot - 3, 1024, 3)
      c.fillStyle = 'rgba(44,32,20,.22)'; c.fillRect(0, foot - 7, 1024, 4)
      c.fillStyle = 'rgba(232,230,220,.16)'; c.fillRect(0, foot - tall * .68, 1024, 2)
      for (let k = 0; k < 26; k++) {
        c.fillStyle = k % 3 ? 'rgba(104,56,26,.7)' : 'rgba(46,28,18,.75)'
        c.fillRect(k < 8 ? (k % 2 ? q() * 50 : 974 + q() * 50) : q() * 1024, foot - 2 - q() * q() * 9, 1 + q() * q() * 16, 1 + q() * 3)
      }
    }
    for (let i = 0; i < 70; i++) {
      const x = q() * 1024, y = 1024 - (1 + Math.floor(q() * n)) * tall, length = 20 + q() * q() * 230
      const run = c.createLinearGradient(0, y, 0, y + length)
      run.addColorStop(0, 'rgba(104,54,24,.55)'); run.addColorStop(1, 'rgba(104,54,24,0)')
      c.fillStyle = run; c.fillRect(x, y, 2 + q() * q() * 9, length)
    }
    // Hands pull it down by the middle: a black, greasy patch with rubbed metal inside it.
    for (let i = 0; i < 46; i++) {
      const x = 512 + (q() - .5) * 420 * q(), y = 800 + (q() - .5) * 120, R = 14 + q() * 46, smear = c.createRadialGradient(x, y, 0, x, y, R)
      smear.addColorStop(0, `rgba(52,40,28,${.05 + q() * .09})`); smear.addColorStop(1, 'rgba(30,23,16,0)')
      c.fillStyle = smear; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    c.lineCap = 'round'
    for (let i = 0; i < 90; i++) {
      const x = 512 + (q() - .5) * 400 * q(), y = 790 + (q() - .5) * 110
      c.strokeStyle = i % 4 ? `rgba(48,36,24,${.07 + q() * .12})` : 'rgba(218,216,204,.24)'; c.lineWidth = 1 + q() * 3
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (q() - .5) * 10, y + 5, x + (q() - .5) * 20, y + 5 + q() * 16); c.stroke()
    }
    if (compact) brokenPaint(c, q, width, n, course)
  })
  const steel = new T.MeshStandardMaterial({ map: sheet, bumpMap: sheet, bumpScale: .5, roughness: .46, metalness: .35 })
  o.add(new T.Mesh(curtain(width, n, course, seed, compact), steel))
  slab(o, [0, height / 2, -.02], [width, height, .012], '#6a6962')
  // A worn stone sill, between the guides.
  const stone = new T.Mesh(new RoundedBoxGeometry(width - .034, .042, .056, 2, .012), grimeMaterial(seed + 9, '#77736a'))
  stone.position.set(0, .021, .044)
  o.add(stone)
  ironmongery(o, width, seed)
  keyPlate(o, 0, height * .3, .022)
  guides(o, width, height, seed)
  hood(o, width, height, seed)
  // The expanding gate: uprights in pairs with crossed flats, bunched toward its free edge.
  const span = compact ? gate + .08 : gate, left = -width / 2 - .13 - gate + (compact ? .13 : 0), bays = compact ? 5 : 7, top = height + .28
  // The shop's interior, dark behind the drawn gate.
  // Narrow and open in the lane, the bars stand against the curtain and the shop beside it.
  // Set close behind in the lane, so the shallow fitting there is not squashed by an unseen depth.
  const dim = canvasMap(128, 512, c => {
    const q = random(seed + 55)
    c.fillStyle = '#29231d'; c.fillRect(0, 0, 128, 512)
    // The boards of the inner door, barely seen: uneven tone, dark joints and dust low down.
    for (let x = 0; x < 128;) {
      const w = 18 + q() * 16
      c.fillStyle = `rgba(${q() < .5 ? '96,78,56' : '0,0,0'},${.08 + q() * .2})`; c.fillRect(x, 0, w, 512)
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x, 0, 2, 512)
      x += w
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.3)' : 'rgba(150,130,100,.14)'; c.fillRect(q() * 128, q() * 512, 1 + q() * 2, 2 + q() * 14) }
    const dust = c.createLinearGradient(0, 390, 0, 512)
    dust.addColorStop(0, 'rgba(120,104,80,0)'); dust.addColorStop(1, 'rgba(120,104,80,.4)')
    c.fillStyle = dust; c.fillRect(0, 390, 128, 122)
  })
  const inside = new T.Mesh(new T.BoxGeometry(gate, top, compact ? .006 : .02), new T.MeshStandardMaterial({ map: dim, roughness: 1 }))
  inside.position.set(left + gate / 2, top / 2, compact ? -.036 : -.06)
  o.add(inside)
  // In the lane the white of the sunlit photo would shine out, so the compact gate is old grey paint, chipped to
  // rust and darkened by hands.
  const paint = (tone: string, at: number) => {
    const map = grime(seed + at, tone, 128, 512, 1.6, c => {
      const q = random(seed + at + 1)
      for (let i = 0; i < 150; i++) chip(c, q, q() * 128, q() * 512, 1 + q() * q() * 8, i % 3 ? 'rgba(96,56,32,.8)' : 'rgba(40,30,22,.75)', 1.2, 1)
    })
    const made = new T.MeshStandardMaterial({ map, roughness: .46, metalness: .35, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
    made.userData.grain = .5
    return made
  }
  const bar = paint(compact ? '#8a877d' : '#f2efe6', 51), flat = paint(compact ? '#706d64' : '#cfccc0', 53)
  // A rolled flat: thin from front to back, so crossing pairs pass each other.
  const strip = (from: [number, number, number], to: [number, number, number], half: number, finish: T.Material) => { rod(o, from, to, half, finish, 8).scale.z = .3 }
  const iron = new T.MeshStandardMaterial({ map: grime(seed + 57, '#5b5449', 128, 128, 2.4), roughness: .48, metalness: .6 })
  const rubbed = new T.MeshStandardMaterial({ color: '#8d877a', roughness: .34, metalness: .75 })
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, finish: T.Material) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), finish)
    m.position.set(x, y, z)
    o.add(m)
  }
  for (let i = 0; i <= bays; i++) {
    const x = left + i / bays * span + (r() - .5) * .006
    // Each upright is a pair of angles with the slot the pivots ride in.
    for (const s of [-1, 1]) rod(o, [x + s * (compact ? .0048 : .007), .04, .085], [x + s * (compact ? .0048 : .007), top, .085], compact ? .0036 : .0055, i % 3 ? bar : flat, 8)
    // A small wheel under every other upright runs in the floor track.
    if (i % 2 === 0) {
      rod(o, [x, .0225, .079], [x, .0225, .091], .0162, iron, 20)
      rod(o, [x, .0225, .0906], [x, .0225, .0946], .0105, rubbed, 20)
      block(x, .036, .0978, .009, .04, .003, iron)
      rod(o, [x, .0225, .0993], [x, .0225, .1015], .0036, rubbed, 8)
    }
    if (compact && i < bays) rod(o, [x + span / bays / 2, .04, .09], [x + span / bays / 2, top, .09], .0022, bar, 6)
    if (i === bays) break
    const next = left + (i + 1) / bays * span
    for (let y = .1; y < top - .3; y += .27) {
      strip([x, y, .095], [next, y + .27, .095], compact ? .0062 : .01, flat)
      strip([x, y + .27, .1], [next, y, .1], compact ? .0062 : .01, bar)
    }
  }
  for (const y of [.05, top]) box(o, [left + span / 2, y, .085], [span + .02, .022, .02], bar)
  block(left + span / 2, .003, .086, span + .05, .006, .034, iron)
  for (const z of [.073, .104]) block(left + span / 2, .0083, z, span + .046, .005, .003, rubbed)
  block(left + span + .016, height * .45, .09, .016, .09, .03, iron)
  // Every crossing and every end turns on a riveted pin with a washer under its head.
  const head = new T.SphereGeometry(.0052, 10, 6).scale(1, 1, .7)
  const pin = (x: number, y: number, z: number) => {
    rod(o, [x, y, z], [x, y, z + .0022], .0078, iron, 12)
    const stud = new T.Mesh(head, rubbed)
    stud.position.set(x, y, z + .0026)
    o.add(stud)
  }
  // The flats meet on each upright once per level, and cross half way between.
  let level = .1
  for (; level < top - .3; level += .27) for (let i = 0; i <= bays; i++) {
    pin(left + i / bays * span, level, .1025)
    if (i < bays) pin(left + (i + .5) / bays * span, level + .135, .1025)
  }
  for (let i = 0; i <= bays; i++) pin(left + i / bays * span, level, .1025)
  // Against a lane wall there is only room for the name board over the door and the tall one on the jamb.
  if (compact) {
    painted(o, sign, .76, .36, .17, height + .24, .12, '#a82a1e', seed + 3, 0, 'sign')
    const jamb = timberBoard({ text: board, width: .15, height: 1.34, seed: seed + 4 })
    jamb.name = 'board'; jamb.position.set(width / 2 + .15, 1.2, .08); o.add(jamb)
    painted(o, neighbour, .32, .38, left + .04, height + .24, .13, '#161514', seed + 6, .04, 'neighbour')
    // A striped canvas flap hangs between the two boards, over a dark cloth knotted to the head of the shutter.
    const mid = -width / 2 - .02
    const stripes = canvasMap(128, 160, c => {
      c.fillStyle = '#d8d3c4'; c.fillRect(0, 0, 128, 160)
      c.strokeStyle = '#242320'; c.lineWidth = 11
      for (let x = -160; x < 140; x += 26) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 110, 160); c.stroke() }
      // Weave, soot from above and the damp that has crept up from the hem.
      const q = random(seed + 16)
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(48,38,24,.22)' : 'rgba(228,220,200,.18)'; c.fillRect(q() * 128, q() * 160, i % 3 ? 1 : 4, i % 3 ? 4 : 1) }
      for (const [from, to] of [[0, 50], [160, 90]]) {
        const soil = c.createLinearGradient(0, from, 0, to)
        soil.addColorStop(0, 'rgba(70,52,30,.55)'); soil.addColorStop(1, 'rgba(70,52,30,0)')
        c.fillStyle = soil; c.fillRect(0, Math.min(from, to), 128, Math.abs(to - from))
      }
    })
    stripedFlap(o, stripes, left + .25, height + .425, .164)
    rod(o, [left + .17, height + .427, .157], [left + .33, height + .423, .157], .006, '#3a3026', 8)
    knottedRag(o, -width / 2 - .035, height + .02, .13)
    // Someone has pasted a removal man's bill on the curtain, and it has been half torn off again.
    const bill = pastedPaper(.15, .2, seed + 12, '#c6a65c', c => {
      const W = c.canvas.width, H = c.canvas.height
      c.fillStyle = '#231a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + W * .34 + 'px ' + han
      ;[...'\u642c\u5c4b\u904b\u8ca8'].forEach((t, i) => c.fillText(t, W * (i < 2 ? .7 : .3), H * (.2 + (i % 2) * .27)))
      c.font = 'bold ' + W * .12 + 'px Arial, sans-serif'; c.fillText('3-829174', W / 2, H * .84)
      c.clearRect(W * .62, H * .9, W, H)
    })
    bill.position.set(.13, 1.34, .026); bill.rotation.z = -.05; o.add(bill)
    // Loose wire curls off the gate head, and the pull and hasp show dark on the bars.
    // A length of tie wire, kinked by hand, hangs from the head; its end is twisted back on itself.
    wire(o, [[left + .27, height + .1, .108], [left + .305, height + .01, .134], [left + .332, height - .07, .134], [left + .318, height - .15, .14], [left + .322, height - .25, .137],
      [left + .348, height - .31, .14], [left + .338, height - .345, .136], [left + .322, height - .33, .141], [left + .332, height - .3, .144]], .0017,
      new T.MeshStandardMaterial({ color: '#8a7a66', roughness: .45, metalness: .7 }))
    const lock = new T.Mesh(new RoundedBoxGeometry(.046, .1, .022, 3, .009), new T.MeshStandardMaterial({ map: grime(seed + 14, '#47423a', 64, 128, 2), roughness: .42, metalness: .65 }))
    lock.position.set(left + gate + .02, height * .48, .12)
    o.add(lock)
    keyPlate(o, left + gate + .02, height * .465, .1325, .012)
    rod(o, [left + gate - .02, height * .5, .137], [left + gate + .056, height * .5, .137], .006, rubbed)
    for (const x of [left + gate - .02, left + gate + .056]) rod(o, [x, height * .5, .137], [x, height * .485, .137], .006, rubbed)
    // Corrugated sheet roofs the frontage.
    o.add(corrugatedSheet(-.62, .62, height + .5, .02, .22, .05,
      new T.MeshStandardMaterial({ map: grime(seed + 8, '#77736a', 512, 128, 2.4), roughness: .55, metalness: .45 }), { seed: seed + 8 }))
    // The lane under the slabs gets almost no sky, so the front carries a little light of its own, and the
    // painted boards more, as pale paint does beside dirty iron.
    awningBrackets(o, height)
    gateJamb(o, left - .022, top, seed)
    awningFrame(o, height)
    footGrit(o, width, seed)
    // Short iron stays hold each board off the wall.
    const stays = [
      [-.14, .36, .1045], [.48, .36, .1045], [-.14, .15, .1045], [.48, .15, .1045],
      [-.565, .37, .1145], [-.38, .37, .1145],
      [width / 2 + .15, .6 - height, .07], [width / 2 + .15, -.5, .07],
    ]
    for (const [x, y, z] of stays) rod(o, [x, height + y, -.004], [x, height + y, z], .007, '#3a3026', 8)
    selfLight(o, .035)
    for (const part of o.children) if (part.name === 'sign' || part.name === 'board' || part.name === 'neighbour') selfLight(part, .12)
    return
  }
  // Boards: the name over the door, a neighbour's at the left, a striped one between and a tall one on the jamb.
  painted(o, sign, width * 1.26, .84, .24, height + .62, .15, '#a82a1e', seed + 3, -.07)
  painted(o, neighbour, .68, .58, left + .2, height + .75, .13, '#161514', seed + 6, .03)
  stripedBoard(o, -width / 2 - .18, height + .82, .06, seed + 8)
  painted(o, board, .2, height * .68, width / 2 + .17, height * .6, .1, '#181614', seed + 4)
  box(o, [width / 2 + .17, height / 2, -.01], [.26, height, .06], grimeMaterial(seed + 5, '#a5a294'))
}

// The fixed end of the gate: a rusted channel from paving to top rail, screwed back to the wall by flat lugs.
function gateJamb(o: T.Object3D, x: number, top: number, seed: number) {
  const steel = new T.MeshStandardMaterial({ map: grime(seed + 41, '#5c554a', 64, 1024, 2.6), roughness: .55, metalness: .5 })
  const post = new T.Mesh(new RoundedBoxGeometry(.018, top + .016, .022, 2, .004), steel)
  post.position.set(x, .006 + (top + .016) / 2, .085)
  o.add(post)
  for (const y of [.18, top * .5, top - .14]) {
    const lugs: [[number, number, number], [number, number, number]][] = [[[x, y, .0405], [.008, .034, .067]], [[x - .012, y, .004], [.036, .05, .006]]]
    for (const [at, size] of lugs) {
      const lug = new T.Mesh(new T.BoxGeometry(...size), steel)
      lug.position.set(...at)
      o.add(lug)
    }
    rod(o, [x - .022, y, .006], [x - .022, y, .012], .006, '#2c241d', 8)
  }
}

// The sheet roof rests on a weathered timber batten at its eave and is flashed to the wall at its back.
function awningFrame(o: T.Object3D, height: number) {
  const timber = new T.MeshStandardMaterial({ map: grime(77, '#5a4835', 512, 32, 2), roughness: .9 })
  const batten = new T.Mesh(new RoundedBoxGeometry(1.2, .022, .026, 2, .005), timber)
  batten.position.set(0, height + .447, .188)
  const flashing = new T.Mesh(new RoundedBoxGeometry(1.22, .038, .012, 2, .004),
    new T.MeshStandardMaterial({ map: grime(78, '#5e5346', 512, 32, 2.6), roughness: .65, metalness: .4 }))
  flashing.position.set(0, height + .525, .006)
  o.add(batten, flashing)
  for (let x = -.55; x <= .56; x += .22) rod(o, [x, height + .537, .012], [x, height + .537, .017], .005, '#2c241d', 8)
}

// Grit, crumbs of render and a few scraps that the broom leaves lying against the sill and the gate track.
function footGrit(o: T.Object3D, width: number, seed: number) {
  const r = random(seed + 51)
  const tones = ['#4d463b', '#6b6354', '#35302a', '#77705f'].map(color => new T.MeshStandardMaterial({ color, roughness: 1 }))
  const stone = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 90; i++) {
    const size = .003 + r() * r() * r() * .014, m = new T.Mesh(stone, tones[i % 4])
    // Thickest against the sill and in the corners.
    const x = i % 3 ? (r() - .5) * (width + .5) : (r() < .5 ? -1 : 1) * (width / 2 - r() * r() * .12)
    m.scale.set(size * (1 + r()), size * .55, size)
    m.position.set(x, size * .5 + .001, .122 + r() * r() * .07)
    m.rotation.y = r() * 3
    o.add(m)
  }
}

// The bottom rail with its lift handles, floor hasp and padlock.
function ironmongery(o: T.Object3D, width: number, seed: number) {
  const iron = new T.MeshStandardMaterial({ color: '#4a4238', roughness: .5, metalness: .65 })
  const rail = new T.Mesh(new RoundedBoxGeometry(width - .032, .085, .03, 2, .008), new T.MeshStandardMaterial({ map: grime(seed + 31, '#777368', 512, 64, 2), roughness: .55, metalness: .5 }))
  rail.position.set(0, .1, .032)
  o.add(rail)
  for (const x of [-.18, .18]) {
    const grip = new T.Mesh(new T.TorusGeometry(.04, .007, 8, 20, Math.PI), iron)
    grip.position.set(x, .11, .06)
    grip.rotation.x = Math.PI * .65
    o.add(grip)
    for (const dx of [-.04, .04]) rod(o, [x + dx, .112, .045], [x + dx, .112, .062], .011, iron, 8)
  }
  // Backplates under the handles, screw heads along the rail, and the hasp.
  const plate = (x: number, y: number, w: number, h: number) => {
    const m = new T.Mesh(new RoundedBoxGeometry(w, h, .003, 1, .0012), iron)
    m.position.set(x, y, .0488)
    o.add(m)
  }
  for (const x of [-.18, .18]) plate(x, .114, .118, .024)
  plate(0, .112, .034, .046)
  for (let i = 0; i <= 6; i++) rod(o, [(i / 6 - .5) * (width - .08), .076, .047], [(i / 6 - .5) * (width - .08), .076, .05], .0048, iron, 8)
  const staple = new T.Mesh(new T.TorusGeometry(.0085, .0026, 6, 14), iron)
  // Its eye lies flat round the top of the shackle, on a short tongue from the rail.
  staple.position.set(0, .109, .064)
  staple.rotation.x = Math.PI / 2
  o.add(staple)
  box(o, [0, .109, .0515], [.008, .004, .0084], iron)
  const steel = new T.MeshStandardMaterial({ color: '#8a867c', roughness: .3, metalness: .85 })
  const shackle = new T.Mesh(new T.TorusGeometry(.0145, .0042, 8, 18, Math.PI), steel)
  shackle.position.set(0, .0945, .064)
  o.add(shackle)
  for (const x of [-.0145, .0145]) rod(o, [x, .083, .064], [x, .0945, .064], .0042, steel, 8)
  // The body is square at the shoulders and round at the foot.
  const outline = new T.Shape()
  outline.moveTo(-.022, .086); outline.lineTo(.022, .086); outline.lineTo(.022, .064)
  outline.absarc(0, .064, .022, 0, -Math.PI, true); outline.lineTo(-.022, .086)
  const cast = new T.ExtrudeGeometry(outline, { depth: .016, bevelThickness: .003, bevelSize: .0025, bevelOffset: -.0025, bevelSegments: 2, curveSegments: 16 })
  // Extruded faces take their picture coordinates in metres.
  const tarnish = grime(seed + 33, '#8f7440', 128, 128, 2.6)
  tarnish.wrapS = tarnish.wrapT = T.RepeatWrapping; tarnish.repeat.set(18, 18)
  const body = new T.Mesh(cast, new T.MeshStandardMaterial({ map: tarnish, roughness: .42, metalness: .75 }))
  body.position.z = .056
  o.add(body)
  rod(o, [0, .06, .0745], [0, .06, .0762], .0052, '#171109', 12)
  box(o, [0, .0525, .0756], [.0028, .011, .001], '#171109')
}

function grimeMaterial(seed: number, tone: string) {
  return new T.MeshStandardMaterial({ map: grime(seed, tone, 256, 512), roughness: .9 })
}
