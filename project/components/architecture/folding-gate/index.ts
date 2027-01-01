import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A tall steel folding shutter gate (P10): pleated leaves with pierced rosettes near the head, a lock rod and a
// post at the near end. It faces +z, stands on y = 0 and is centred on x = 0.
export type FoldingGate = { width?: number, height?: number, leaves?: number, seed?: number, band?: boolean }

// Where the hinge straps cross the leaves, as fractions of the height.
const STRAPS = [.09, .44, .66, .93]

// One face of a pleat: old paint over steel, rubbed pale at the fold, rusty and dark at the foot. A `valley`
// (0 for the left edge, 1 for the right) gives the finer sheet of a gate seen close up: shade only in the inner
// fold, since the shape of the leaf does the rest, with paint worn and chipped along the outer one. `close` alone
// gives the same soft-edged grime and grain to a flat part of that gate.
function skin(seed: number, tone: string, holes: Hole[] = [], height = 1, valley?: 0 | 1, close = valley !== undefined) {
  const fine = close ? 2 : 1
  return canvasMap(64 * fine, 1024 * fine, c => {
    const r = random(seed)
    c.scale(fine, fine)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 1024)
    // Close up, a run of dirt has no cut ends: it gathers and thins out.
    const streak = (x: number, y: number, wide: number, long: number, rgb: string, alpha: number) => {
      if (!close) { c.fillStyle = `rgba(${rgb},${alpha})`; c.fillRect(x, y, wide, long); return }
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, `rgba(${rgb},0)`); run.addColorStop(.3, `rgba(${rgb},${alpha * .75})`); run.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = run; c.fillRect(x, y, wide, long)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * 64, y = r() * 1024, R = 6 + r() * r() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(14,16,22,.2)', 'rgba(190,196,210,.16)', 'rgba(60,44,36,.3)'][i % 3]); g.addColorStop(1, 'rgba(60,60,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 34; i++) streak(r() * 64, r() * 1024, 1 + r() * 2, 8 + r() * r() * 70, i % 3 ? '10,12,18' : '200,205,220', i % 3 ? .3 : .2)
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? 'rgba(8,8,12,.4)' : 'rgba(215,215,225,.22)'; c.fillRect(r() * 64, r() * 1024, 1.5, 1.5) }
    // Each face is rolled: a dark hollow, then a rubbed ridge.
    const roll = valley === undefined ? c.createLinearGradient(0, 0, 64, 0) : c.createLinearGradient(valley * 64, 0, 64 - valley * 64, 0)
    if (valley === undefined) { roll.addColorStop(0, 'rgba(4,5,8,.7)'); roll.addColorStop(.3, 'rgba(4,5,8,.15)'); roll.addColorStop(.72, 'rgba(214,220,234,.32)'); roll.addColorStop(.86, 'rgba(214,220,234,.05)'); roll.addColorStop(1, 'rgba(4,5,8,.55)') }
    else { roll.addColorStop(0, 'rgba(4,5,8,.48)'); roll.addColorStop(.28, 'rgba(4,5,8,.1)'); roll.addColorStop(.6, 'rgba(4,5,8,0)'); roll.addColorStop(1, 'rgba(214,220,234,.14)') }
    c.fillStyle = roll; c.fillRect(0, 0, 64, 1024)
    // Grime rubbed in by hands and years, heavier low down.
    for (let i = 0; i < 380; i++) { const y = 1024 * Math.sqrt(r()), alpha = .1 + r() * .35; streak(r() * 64, y, 1 + r() * 1.6, 4 + r() * r() * 50, '6,5,6', alpha) }
    // The grain of brushed paint: fine pits and pale flecks, too small to read as marks.
    if (close) {
      const q = random(seed + 7)
      for (let i = 0; i < 5000; i++) { c.fillStyle = ['rgba(8,8,10,.18)', 'rgba(220,222,230,.09)', 'rgba(92,60,40,.14)'][i % 3]; c.fillRect(q() * 64, q() * 1024, .5 + q() * .7, .5 + q() * .5) }
    }
    const foot = c.createLinearGradient(0, 760, 0, 1024)
    foot.addColorStop(0, 'rgba(18,12,8,0)'); foot.addColorStop(1, 'rgba(18,12,8,.75)')
    c.fillStyle = foot; c.fillRect(0, 760, 64, 264)
    // Water sits in each punched hole, rusts its cut edge and runs down the paint below.
    for (const { u, y, ry } of holes) {
      const x = u * 64, under = (1 - (y - ry) / height) * 1024
      // Scale the stain in metres so the short post panel weathers like the full leaves.
      const wet = r() ** 2, long = (.005 + wet * .073) * 1024 / height
      const drift = (r() - .5) * 4, width = 1 + r() * 2
      const lip = c.createRadialGradient(x, under, 0, x, under, width * 2.5)
      lip.addColorStop(0, 'rgba(91,38,15,.65)')
      lip.addColorStop(1, 'rgba(116,55,22,0)')
      c.fillStyle = lip
      c.fillRect(x - 8, under - 8, 16, 16)
      for (let i = 0; i < 3; i++) {
        const start = x + (r() - .5) * width, end = under + long * (.4 + .6 * r())
        const run = c.createLinearGradient(0, under, 0, end)
        run.addColorStop(0, 'rgba(100,46,17,' + (.1 + wet * .25) + ')')
        run.addColorStop(1, 'rgba(100,46,17,0)')
        c.fillStyle = run
        c.beginPath()
        c.moveTo(start - width / 2, under - 1)
        c.lineTo(start + width / 2, under - 1)
        c.quadraticCurveTo(start + width, (under + end) / 2, start + drift, end)
        c.fill()
      }
    }
    if (valley !== undefined) wornPaint(c, r, 64 - valley * 64, valley ? 1 : -1)
  })
}

// Close wear on a 64 by 1024 face whose outer fold is at `edge`, with `inward` pointing onto the face.
function wornPaint(c: CanvasRenderingContext2D, r: () => number, edge: number, inward: number) {
  const patch = (x: number, y: number, wide: number, long: number, tone: string) => {
    c.fillStyle = tone; c.beginPath()
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, d = .5 + r() * .7; c.lineTo(x + Math.cos(a) * wide * d, y + Math.sin(a) * long * d) }
    c.fill()
  }
  // Rust weeps from under each hinge strap.
  for (const v of STRAPS) for (let i = 0; i < 14; i++) {
    const x = r() * 64, y = (1 - v) * 1024 + 4 + r() * 4, long = 8 + r() * r() * 70, run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(104,50,20,' + (.2 + r() * .45) + ')'); run.addColorStop(1, 'rgba(104,50,20,0)')
    c.fillStyle = run; c.fillRect(x, y, .7 + r() * 2.2, long)
  }
  // Paint chipped down to brown steel, thick low down and along the fold, each chip lit on its lower lip.
  for (let i = 0; i < 90; i++) {
    const x = i % 2 ? edge + inward * r() * r() * 14 : r() * 64, y = 1024 * (i % 3 ? Math.sqrt(r()) : r()), wide = .6 + r() * r() * 4, long = wide * (.6 + r())
    patch(x, y + .5, wide, long, 'rgba(208,212,222,.24)')
    patch(x, y, wide * 1.7, long * 1.5, 'rgba(112,62,30,.2)')
    patch(x, y, wide, long, i % 4 ? 'rgba(70,38,24,.85)' : 'rgba(30,24,24,.85)')
  }
  // The outer fold is rubbed to bare steel in broken lengths, brightest where hands drag the gate.
  for (let y = 0; y < 1024; y += 6 + r() * 22) {
    const hand = Math.exp(-(((y - 570) / 110) ** 2))
    c.fillStyle = `rgba(226,228,234,${.1 + r() * .3 + hand * .4})`
    c.fillRect(edge + inward * (r() * 1.5) - 1, y, 1.4 + r() * 2 + hand * 3, 4 + r() * 18)
  }
  // Fine scratches, mostly across, where barrows and crates have brushed by.
  c.lineWidth = .45
  for (let i = 0; i < 120; i++) {
    const x = r() * 64, y = 1024 * (i % 2 ? r() : .55 + r() * .4), a = (r() - .5) * .9, long = 3 + r() * r() * 26
    c.strokeStyle = i % 3 ? 'rgba(214,218,226,.2)' : 'rgba(12,10,12,.35)'
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
  }
}

// Old painted steel for the head track and floor sill, run along their length: rust in patches, scuffs and dirt.
function channel(seed: number, tone: string) {
  return canvasMap(1024, 64, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 260; i++) {
      const x = r() * 1024, y = r() * 64, R = 2 + r() * r() * 34, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(108,58,28,.6)', 'rgba(12,10,10,.45)', 'rgba(168,166,160,.25)'][i % 3]); g.addColorStop(1, 'rgba(70,50,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 2 ? 'rgba(10,8,8,.45)' : 'rgba(196,192,184,.25)'; c.fillRect(r() * 1024, r() * 64, 1 + r() * r() * 7, 1 + r()) }
  })
}

// Ornament pierced through the leaf: square cells, each a pinwheel of holes round a ring.
function rosettes(count: number) {
  return canvasMap(64, 64 * count, c => {
    for (let k = 0; k < count; k++) {
      const x = 32, y = 32 + k * 64
      c.fillStyle = '#747986'; c.fillRect(2, y - 30, 60, 60)
      c.fillStyle = '#04050a'
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; c.beginPath(); c.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 9.5, 6, a + 1.1, 0, 7); c.fill() }
      for (const [dx, dy] of [[-23, -23], [23, -23], [-23, 23], [23, 23]]) c.fillRect(x + dx - 5, y + dy - 5, 10, 10)
      c.strokeStyle = '#a8aebe'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke()
      c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill()
    }
  })
}

type Hole = { u: number, y: number, rx: number, ry: number }

// A stamped head: round and pointed holes by turns, two staggered columns on a broad face and one on a narrow one.
const ROWS = 14, ROW = .042
function stamped(columns: number, top: number): Hole[] {
  return Array.from({ length: columns }, (_, col) => Array.from({ length: ROWS }, (_, row) => {
    const round = (row + col) % 2 === 1
    return { u: (col + .5) / columns, y: top - (row + .5) * ROW - col * ROW / 2, rx: round ? .0072 : .0052, ry: round ? .0072 : .0135 }
  })).flat()
}

// One face of a leaf as rolled sheet, `span` wide, with holes cut right through it. Each hole has the raised lip
// and turned-in edge a punch leaves. The face stands on y = 0, centred on x = 0, and swells toward +z.
function rolled(span: number, height: number, roll: number, columns: number, holes: Hole[], seed: number, dented = false, foot = 0) {
  const q = random(seed)
  const at: number[] = [], normal: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  // Old knocks, all pushed inward, below the punched head.
  const knocks = Array.from({ length: dented ? 3 : 0 }, () => ({ y: .22 + q() * 1.05, long: .035 + q() * .07, deep: .0015 + q() * .0035 }))
  const vertex = (u: number, y: number, proud = 0, tone = [1, 1, 1], tip = [0, 0]) => {
    let dent = 0, fall = 0
    for (const k of knocks) { const d = k.deep * Math.exp(-(((y - k.y) / k.long) ** 2)); dent -= d; fall += d * 2 * (y - k.y) / k.long ** 2 }
    const slope = roll * Math.PI * Math.cos(Math.PI * u) / span, n = new T.Vector3(tip[0] - slope, tip[1] - fall, 1).normalize()
    at.push((u - .5) * span, y, roll * Math.sin(Math.PI * u) + proud + dent)
    normal.push(n.x, n.y, n.z); uv.push(u, y / height); color.push(...tone)
    return at.length / 3 - 1
  }
  const plain = (from: number, to: number, low: number, high: number) => {
    if (high - low < 1e-5) return
    // Cut at the same heights in every column, so dented neighbours still meet.
    const cuts = [low]
    if (dented) for (let y = .025; y < high - .002; y += .025) if (y > low + .002) cuts.push(y)
    cuts.push(high)
    for (let j = 1; j < cuts.length; j++) for (let i = 0; i < 4; i++) {
      const u = from + (to - from) * i / 4, v = from + (to - from) * (i + 1) / 4
      const a = vertex(u, cuts[j - 1]), b = vertex(v, cuts[j - 1]), c = vertex(v, cuts[j]), d = vertex(u, cuts[j])
      index.push(a, b, c, a, c, d)
    }
  }
  for (let col = 0; col < columns; col++) {
    const from = col / columns, to = (col + 1) / columns, half = span / columns / 2
    const mine = holes.slice(col * ROWS, (col + 1) * ROWS)
    plain(from, to, foot, mine[ROWS - 1].y - ROW / 2)
    plain(from, to, mine[0].y + ROW / 2, height)
    for (const h of mine) {
      // Spokes run from the hole to the edge of its cell, with one to each corner.
      const corner = Math.atan2(ROW / 2, half)
      const angles = [corner, Math.PI - corner, Math.PI + corner, Math.PI * 2 - corner, ...Array.from({ length: 12 }, (_, k) => k * Math.PI / 6)].sort((a, b) => a - b)
      const choked = q() < .1
      const wear = random(seed + 313 * (1 + holes.indexOf(h)))
      const phase = wear() * Math.PI * 2, depth = .0017 + wear() * .0005
      const loops = angles.map(a => {
        const c = Math.cos(a), s = Math.sin(a)
        const out = Math.min(half / Math.max(1e-9, Math.abs(c)), ROW / 2 / Math.max(1e-9, Math.abs(s)))
        // A pointed die narrows towards both tips. Keep the shoulder inside its cell.
        const taper = h.ry > h.rx ? 1 / (Math.hypot(c, s / 2) + Math.abs(s) / 2) : 1
        const dx = h.rx * c * taper, dy = h.ry * s * taper
        const length = Math.hypot(dx, dy)
        const nx = dx / length, ny = dy / length
        // Paint survives in arcs. Water collects on the lower return of the punch.
        const rust = T.MathUtils.clamp(.24 - .36 * s + .32 * Math.sin(2 * a + phase) + wear() * .2, 0, 1)
        const rise = depth * (1 - .46 * rust)
        const rim = (k: number, z: number, tone: number[], lean: number) =>
          vertex(h.u + dx * k / span, h.y + dy * k, z, tone, [nx * lean, ny * lean])
        return [
          vertex(h.u + c * out / span, h.y + s * out),
          rim(1.38, 0, [1, 1, 1], 0),
          rim(1.22, rise * .64, [1, 1 - .43 * rust, 1 - .65 * rust], .65),
          rim(1.1, rise, [1.46 - .66 * rust, 1.46 - 1.1 * rust, 1.5 - 1.32 * rust], 0),
          rim(1, .0006, [.8, .68 - .39 * rust, .58 - .46 * rust], -.9),
          rim(.9, -.0035, [.3, .2, .15], -1.4),
          // A few holes are choked with rust and soot.
          ...(choked ? [vertex(h.u, h.y, -.0035, [.34, .2, .13])] : []),
        ]
      })
      loops.forEach((one, i) => {
        const next = loops[(i + 1) % loops.length]
        for (let k = 0; k < 5; k++) index.push(one[k + 1], one[k], next[k], one[k + 1], next[k], next[k + 1])
        if (choked) index.push(one[5], next[5], one[6])
      })
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', color, 3]] as const) g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  return g
}

// The lock rod of the punched gate, on a post whose face is at z = .045: flat straps bent round the rod and screwed
// down, a screwed lock case, and a sliding bolt that shoots into a staple on the first fold.
function lockGear(o: T.Object3D, post: number, height: number, iron: T.Material, bright: T.Material) {
  const x = post + .02, z = .064, level = height * .6
  const dark = new T.MeshStandardMaterial({ color: '#141114', roughness: .8 })
  // Leave the screwdriver slot open to a dark recess.
  const halves = [0, Math.PI].map(angle => {
    const half = new T.Shape()
    half.absarc(0, 0, .0043, angle + .19, angle + Math.PI - .19, false)
    half.closePath()
    return half
  })
  const dome = new T.ExtrudeGeometry(halves, { depth: .0009, bevelSize: .00035, bevelThickness: .0004, bevelSegments: 2 })
  const screw = (px: number, py: number, pz: number) => {
    rod(o, [px, py, pz + .0001], [px, py, pz + .0007], .0047, dark, 20)
    const head = new T.Mesh(dome, bright)
    head.position.set(px, py, pz + .0012)
    head.rotation.z = px * 97 + py * 13
    o.add(head)
  }
  rod(o, [x, .2, z], [x, level - .0332, z], .009, bright)
  // A turned-down end drops into a socket near the floor.
  rod(o, [x, .1998, z], [x, .185, z], .012, iron)
  // Each strap's outline, seen from above: foot, leg, half a turn round the rod, leg, foot.
  const bent = (r: number, foot: number) => [[-.034, foot], [-r, foot], ...Array.from({ length: 9 }, (_, k) => { const a = Math.PI - k * Math.PI / 8; return [Math.cos(a) * r, z + Math.sin(a) * r] }), [r, foot], [.034, foot]].map(([a, b]) => new T.Vector2(a, b))
  const shape = new T.Shape([...bent(.0122, .0478), ...bent(.0095, .0452).reverse()])
  const strap = new T.ExtrudeGeometry(shape, { depth: .02, bevelEnabled: false }).rotateX(Math.PI / 2)
  for (const v of [.25, .38, .48, .555]) {
    const part = new T.Mesh(strap, iron); part.position.set(x, height * v + .01, 0); o.add(part)
    for (const side of [-.026, .026]) screw(x + side, height * v, .0478)
  }
  const shell = new T.Mesh(new RoundedBoxGeometry(.092, .066, .032, 3, .006), iron)
  shell.position.set(post + .026, level, .062); o.add(shell)
  for (const dx of [-.034, .034]) for (const dy of [-.022, .022]) screw(post + .026 + dx, level + dy, .0782)
  // Cut the keyway through a bevelled escutcheon over a dark recess.
  const key = post + .016, centre = level - .004
  rod(o, [key, centre, .0782], [key, centre, .079], .013, dark, 32)
  const face = new T.Shape()
  face.absarc(0, 0, .0118, 0, Math.PI * 2, false)
  const slot = new T.Path()
  slot.absarc(0, .003, .0036, -Math.PI / 3, Math.PI * 4 / 3, false)
  slot.lineTo(-.0024, -.0068)
  slot.lineTo(.0024, -.0068)
  slot.closePath()
  face.holes.push(slot)
  const rim = new T.ExtrudeGeometry(face, { depth: .002, bevelThickness: .0005, bevelSize: .0005, bevelSegments: 3 })
  const plate = new T.Mesh(rim, bright)
  plate.position.set(key, centre, .0797)
  o.add(plate)

  const bolt = level + .006
  rod(o, [post + .0722, bolt, z], [post + .16, bolt, z], .0085, bright, 24)
  // A single bent pull with a rounded elbow and a flat worn end.
  const pull = new T.CurvePath<T.Vector3>()
  const point = (down: number, out: number) => new T.Vector3(post + .098, bolt - down, z + out)
  pull.add(new T.LineCurve3(point(0, .0087), point(0, .016)))
  pull.add(new T.QuadraticBezierCurve3(point(0, .016), point(0, .026), point(.01, .026)))
  pull.add(new T.LineCurve3(point(.01, .026), point(.035, .026)))
  o.add(new T.Mesh(new T.TubeGeometry(pull, 24, .0045, 12), iron))
  const end = new T.Mesh(new T.CircleGeometry(.0045, 12), bright)
  end.rotation.x = Math.PI / 2
  end.position.copy(point(.035, .026))
  o.add(end)

  // Seat the keeper on the first rolled bead. The bore clears the bolt by 1.5 mm.
  const keeper = post + .142
  const foot = new T.Mesh(new RoundedBoxGeometry(.021, .062, .004, 2, .0015), iron)
  foot.position.set(keeper, bolt, .0343)
  o.add(foot)
  for (const dy of [-.023, .023]) screw(keeper, bolt + dy, .0363)
  // In section the flat back flares into a half round nose. Local X points toward the gate.
  const section = new T.Shape()
  section.absarc(0, 0, .014, Math.PI / 2, Math.PI * 1.5, false)
  section.lineTo(.0265, -.015)
  section.lineTo(.0265, .015)
  section.closePath()
  const bore = new T.Path()
  bore.absarc(0, 0, .0108, 0, Math.PI * 2, true)
  section.holes.push(bore)
  const sleeve = new T.ExtrudeGeometry(section, { depth: .012, bevelThickness: .0008, bevelSize: .0008, bevelSegments: 2 })
  // Sample the pitted paint across the whole casting, including the curved nose.
  const { position, uv } = sleeve.attributes
  for (let i = 0; i < position.count; i++) {
    const u = .5 + (position.getX(i) - .006) * 14 + (position.getZ(i) - .006) * 24
    uv.setXY(i, u, .5 + position.getY(i) * 30)
  }
  const eye = new T.Mesh(sleeve, iron)
  eye.rotation.y = Math.PI / 2
  eye.position.set(keeper - .006, bolt, z)
  o.add(eye)
}

export function foldingGate(o: T.Object3D, { width = 1.3, height = 2.5, leaves = 8, seed = 7, band = false }: FoldingGate = {}) {
  const r = random(seed), pitch = width / leaves, fold = pitch * .55
  const steel = (map: T.Texture) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .52, metalness: .45 })
  const faces = [0, 1, 2].map(i => [steel(skin(seed + i, '#55575e')), steel(skin(seed + 10 + i, '#34363c'))])
  const top = height - .07
  // The leaf or post behind a punched head is dark inside.
  const hollow = new T.MeshStandardMaterial({ color: '#050406', roughness: 1 })
  const punch = (map: T.Texture) => Object.assign(steel(map), { vertexColors: true, side: T.DoubleSide })
  const flowers = new T.MeshStandardMaterial({ map: rosettes(5), alphaTest: .5, roughness: .5, metalness: .3 })
  const dark = '#15161b', edge = '#4a4e58'
  const bead = band ? steel(skin(seed + 60, '#666a74', [], height, 0)) : edge
  // The inner fold of the punched gate is the same old paint, dirtier, not a black rod.
  const inner = band ? steel(skin(seed + 61, '#3c3e46', [], height, undefined, true)) : dark
  // The punched gate's leaves and rods stop just clear of the top of its sill.
  const sillTop = .036, foot = band ? sillTop + .001 : .03
  // Each leaf is a broad face turned a little one way and a narrow one turned back.
  for (let i = 0; i < leaves; i++) {
    const x = -width / 2 + i * pitch
    for (const [at, w, z, turn, finish] of [[x + pitch * .31, pitch * .62, 0, -1, faces[i % 3][0]], [x + pitch * .81, pitch * .38, 0, 1, faces[(i + 1) % 3][1]]] as const) {
      const span = Math.hypot(w, fold), columns = w > pitch / 2 ? 2 : 1
      let m: T.Mesh
      if (band) {
        const holes = stamped(columns, top), s = seed + 90 + i * 2 + columns
        // The broad face has its inner fold on the left, the narrow one on the right.
        const map = skin(s, columns === 2 ? '#55575e' : '#41444b', holes, height, turn < 0 ? 0 : 1)
        m = new T.Mesh(rolled(span, height, columns === 2 ? .006 : .004, columns, holes, s, true, foot), punch(map))
      } else m = new T.Mesh(new T.PlaneGeometry(span, height), finish)
      m.position.set(at, band ? 0 : height / 2, z)
      m.rotation.y = turn * Math.atan2(fold, w)
      o.add(m)
    }
    // Seen close up the fold is a rolled bead of the same worn steel.
    rod(o, [x + pitch * .62, foot, fold / 2], [x + pitch * .62, height, fold / 2], band ? .0045 : .006, bead)
    rod(o, [x, foot, -fold / 2], [x, height, -fold / 2], band ? .0035 : .008, inner)
    // Pierced head, on the broad face and lying with it.
    if (!band) {
      const panel = new T.Mesh(new T.PlaneGeometry(pitch * .46, pitch * .46 * 5), flowers)
      panel.position.set(x + pitch * .31, height - pitch * .46 * 2.5 - .09 - r() * .02, .004)
      panel.rotation.y = -Math.atan2(fold, pitch * .62)
      o.add(panel)
    }
    // Rivets on the fold at three heights.
    for (const v of [.18, .52, .83]) {
      if (!band) { box(o, [x + pitch * .62, height * v, fold / 2 + .006], [.012, .012, .008], '#8b8f9c'); continue }
      const rivet = new T.Mesh(new T.SphereGeometry(.0068, 12, 8), bead as T.Material)
      rivet.position.set(x + pitch * .62, height * v, fold / 2 + .0035); rivet.scale.z = .6
      o.add(rivet)
    }
  }
  // Hinge straps pin neighbouring leaves together across every other fold, with a stud at each end.
  const strap = new T.MeshStandardMaterial({ color: '#5d626d', roughness: .42, metalness: .6 })
  const stud = band
    ? new T.SphereGeometry(.007, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
    : new T.SphereGeometry(.009, 12, 8)
  // Pitted, rusting iron for the fittings of the punched gate.
  let pitted: T.MeshStandardMaterial = strap
  if (band) {
    const rusting = canvasMap(128, 64, c => {
      const q = random(seed + 50)
      c.fillStyle = '#4c4f57'; c.fillRect(0, 0, 128, 64)
      // Rust gathers toward the riveted ends; the rest is fine pitting.
      for (let i = 0; i < 90; i++) { const x = q() < .5 ? q() * q() * 44 : 128 - q() * q() * 44; c.fillStyle = 'rgba(104,54,26,' + (.15 + q() * .35) + ')'; c.beginPath(); c.arc(x, q() * 64, 1 + q() * q() * 9, 0, 7); c.fill() }
      for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(16,14,16,.35)' : 'rgba(168,172,184,.2)'; c.fillRect(q() * 128, q() * 64, 1 + q() * 2, 1 + q() * 2) }
    })
    pitted = new T.MeshStandardMaterial({ map: rusting, bumpMap: rusting, bumpScale: 1.2, roughness: .5, metalness: .55 })
  }
  for (let i = 1; i < leaves; i += 2) for (const v of STRAPS) {
    // On a punched gate the strap spans two raised beads. Keep its back just clear of both.
    const centre = -width / 2 + i * pitch + (band ? .12 * pitch : 0)
    const y = height * v + (r() - .5) * .012
    const tilt = band ? (r() - .5) * .07 : 0
    const reach = band ? pitch / 2 : pitch * .26
    const plate = new T.Mesh(band
      ? new RoundedBoxGeometry(pitch + .026, .028, .007, 2, .003)
      : new T.BoxGeometry(pitch * .66, .028, .007), pitted)
    plate.position.set(centre, y, fold / 2 + (band ? .0083 : .007))
    plate.rotation.z = tilt
    o.add(plate)
    for (const side of [-1, 1]) {
      const head = new T.Mesh(stud, pitted)
      head.position.set(centre + side * reach, y + side * reach * Math.tan(tilt), fold / 2 + (band ? .0121 : .012))
      if (band) head.scale.z = .58
      o.add(head)
    }
  }
  // Behind a punched head the holes open on the dark of the shop.
  if (band) {
    const m = new T.Mesh(new T.PlaneGeometry(width, (ROWS + 1) * ROW), hollow)
    m.position.set(0, top - ROWS * ROW / 2 - ROW / 4, -fold / 2 - .012)
    o.add(m)
  }
  // Each leaf hangs from a pin in the head track and runs on a small shoe in the sill.
  if (band) for (let i = 0; i < leaves; i++) {
    const x = -width / 2 + i * pitch + pitch * .62
    for (const y of [.0375 + .011, height - .019]) {
      const shoe = new T.Mesh(new RoundedBoxGeometry(.017, .022, .012, 2, .004), pitted)
      shoe.position.set(x, y, fold / 2 + .0108)
      o.add(shoe)
    }
  }
  // The end stile closes the slot between the post and the first leaf.
  if (band) {
    const stile = new T.Mesh(new T.BoxGeometry(.0102, height - foot, .008), inner as T.Material)
    stile.position.set(-width / 2 - .0092, (height + foot) / 2, -.022)
    o.add(stile)
  }
  // Head track and sill.
  if (!band) {
    box(o, [0, height + .03, 0], [width + .1, .07, .12], dark)
    box(o, [0, .018, .01], [width + .06, .036, .11], '#14151a')
  } else {
    // A rusting channel just above the leaves, with a turned lip and its fixing bolts.
    const head = steel(channel(seed + 70, '#3c3c3e')), sill = steel(channel(seed + 71, '#38332e'))
    box(o, [0, height + .0145, 0], [width + .1, .027, .12], head)
    box(o, [0, height + .0065, .0632], [width + .096, .009, .007], head)
    for (let k = 0; k < 4; k++) {
      const bolt = new T.Mesh(new T.SphereGeometry(.0055, 10, 8), pitted)
      bolt.position.set((k / 3 - .5) * width * .9, height + .019, .0605); bolt.scale.z = .6
      o.add(bolt)
    }
    // The sill fits between the post and the jamb; a worn guide rail runs in front of the shoes and one behind.
    box(o, [0, sillTop / 2, .01], [width + .012, sillTop, .11], sill)
    for (const z of [-.04, .056]) box(o, [0, sillTop + .0028, z], [width + .006, .006, .007], sill)
  }
  // The near post with its lock rod, keepers and padlock.
  const post = -width / 2 - .08
  const metal = (color: string, roughness = .45) => new T.MeshStandardMaterial({ color, roughness, metalness: .35 })
  box(o, [post, height / 2, 0], [.13, height, .09], steel(skin(seed + 30, '#3e4048', [], height, undefined, band)))
  box(o, [post - .07, height / 2, .02], [.02, height, .11], metal('#3a3c44'))
  // The post has its own pierced head, pressed round like the leaves.
  if (band) {
    const holes = stamped(2, top), long = (ROWS + 1) * ROW, low = top - ROWS * ROW - ROW / 2
    const inside = new T.Mesh(new T.PlaneGeometry(.085, long), hollow); inside.position.set(post, low + long / 2, .0465); o.add(inside)
    const local = holes.map(h => ({ ...h, y: h.y - low }))
    const plate = new T.Mesh(rolled(.09, long, .006, 2, local, seed + 33), punch(skin(seed + 34, '#3e4048', local, long, undefined, true)))
    plate.position.set(post, low, .0505); o.add(plate)
    // Folded edges close the gap between the punched plate and the post.
    for (const s of [-1, 1]) box(o, [post + s * .0435, low + long / 2, .04775], [.003, long, .0049], edge)
    for (const y of [low + .0015, low + long - .0015]) box(o, [post, y, .04775], [.083, .003, .0049], edge)
  } else {
    const crown = new T.Mesh(new T.PlaneGeometry(.085, .425), flowers); crown.position.set(post, height - .31, .047); o.add(crown)
  }
  const bright = metal('#80848f', .25), black = metal('#1d1e24', .5)
  if (band) lockGear(o, post, height, pitted, bright)
  else {
    rod(o, [post + .02, .2, .065], [post + .02, height * .58, .065], .011, bright)
    for (const v of [.25, .38, .48, .57]) { box(o, [post + .02, height * v, .062], [.055, .022, .024], black); box(o, [post + .042, height * v + .012, .074], [.014, .014, .012], bright) }
    box(o, [post + .03, height * .6, .075], [.09, .06, .035], metal('#5a5c66'))
    rod(o, [post + .07, height * .6, .09], [post + .12, height * .6, .09], .012, bright)
  }
  box(o, [width / 2 + .05, height / 2, -.01], [.08, height, .08], band ? steel(skin(seed + 31, '#33353b', [], height, undefined, true)) : '#24262d')
}
