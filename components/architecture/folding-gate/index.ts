import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A tall steel folding shutter gate (P10): pleated leaves with pierced rosettes near the head, a lock rod and a
// post at the near end. It faces +z, stands on y = 0 and is centred on x = 0.
export type FoldingGate = { width?: number, height?: number, leaves?: number, seed?: number, band?: boolean }

// One face of a pleat: old paint over steel, rubbed pale at the fold, rusty and dark at the foot.
function skin(seed: number, tone: string, holes: Hole[] = [], height = 1) {
  return canvasMap(64, 1024, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 46; i++) {
      const x = r() * 64, y = r() * 1024, R = 6 + r() * r() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(14,16,22,.2)', 'rgba(190,196,210,.16)', 'rgba(60,44,36,.3)'][i % 3]); g.addColorStop(1, 'rgba(60,60,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = i % 3 ? 'rgba(10,12,18,.3)' : 'rgba(200,205,220,.2)'; c.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 8 + r() * r() * 70) }
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? 'rgba(8,8,12,.4)' : 'rgba(215,215,225,.22)'; c.fillRect(r() * 64, r() * 1024, 1.5, 1.5) }
    // Each face is rolled: a dark hollow, then a rubbed ridge.
    const roll = c.createLinearGradient(0, 0, 64, 0)
    roll.addColorStop(0, 'rgba(4,5,8,.7)'); roll.addColorStop(.3, 'rgba(4,5,8,.15)'); roll.addColorStop(.72, 'rgba(214,220,234,.32)'); roll.addColorStop(.86, 'rgba(214,220,234,.05)'); roll.addColorStop(1, 'rgba(4,5,8,.55)')
    c.fillStyle = roll; c.fillRect(0, 0, 64, 1024)
    // Grime rubbed in by hands and years, heavier low down.
    for (let i = 0; i < 380; i++) { const y = 1024 * Math.sqrt(r()); c.fillStyle = 'rgba(6,5,6,' + (.1 + r() * .35) + ')'; c.fillRect(r() * 64, y, 1 + r() * 1.6, 4 + r() * r() * 50) }
    const foot = c.createLinearGradient(0, 760, 0, 1024)
    foot.addColorStop(0, 'rgba(18,12,8,0)'); foot.addColorStop(1, 'rgba(18,12,8,.75)')
    c.fillStyle = foot; c.fillRect(0, 760, 64, 264)
    // Water sits in each punched hole, rusts its cut edge and runs down the paint below.
    for (const { u, y, ry } of holes) {
      const x = u * 64, under = (1 - (y - ry) / height) * 1024, long = 6 + r() * r() * 46
      const run = c.createLinearGradient(0, under, 0, under + long)
      run.addColorStop(0, 'rgba(92,44,18,' + (.25 + r() * .5) + ')'); run.addColorStop(1, 'rgba(92,44,18,0)')
      c.fillStyle = run; c.fillRect(x - 2 + r() * 2, under - 3, 2 + r() * 5, long)
    }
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
function rolled(span: number, height: number, roll: number, columns: number, holes: Hole[], seed: number) {
  const q = random(seed)
  const at: number[] = [], normal: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  const vertex = (u: number, y: number, proud = 0, tone = [1, 1, 1], tip = [0, 0]) => {
    const slope = roll * Math.PI * Math.cos(Math.PI * u) / span, n = new T.Vector3(tip[0] - slope, tip[1], 1).normalize()
    at.push((u - .5) * span, y, roll * Math.sin(Math.PI * u) + proud)
    normal.push(n.x, n.y, n.z); uv.push(u, y / height); color.push(...tone)
    return at.length / 3 - 1
  }
  const plain = (from: number, to: number, low: number, high: number) => {
    if (high - low < 1e-5) return
    for (let i = 0; i < 4; i++) {
      const u = from + (to - from) * i / 4, v = from + (to - from) * (i + 1) / 4
      const a = vertex(u, low), b = vertex(v, low), c = vertex(v, high), d = vertex(u, high)
      index.push(a, b, c, a, c, d)
    }
  }
  for (let col = 0; col < columns; col++) {
    const from = col / columns, to = (col + 1) / columns, half = span / columns / 2
    const mine = holes.slice(col * ROWS, (col + 1) * ROWS)
    plain(from, to, 0, mine[ROWS - 1].y - ROW / 2)
    plain(from, to, mine[0].y + ROW / 2, height)
    for (const h of mine) {
      // Spokes run from the hole to the edge of its cell, with one to each corner.
      const corner = Math.atan2(ROW / 2, half)
      const angles = [corner, Math.PI - corner, Math.PI + corner, Math.PI * 2 - corner, ...Array.from({ length: 12 }, (_, k) => k * Math.PI / 6)].sort((a, b) => a - b)
      const choked = q() < .1
      const loops = angles.map(a => {
        const c = Math.cos(a), s = Math.sin(a), out = Math.min(half / Math.max(1e-9, Math.abs(c)), ROW / 2 / Math.max(1e-9, Math.abs(s)))
        const oval = (k: number, proud: number, tone: number[], lean: number) => vertex(h.u + c * h.rx * k / span, h.y + s * h.ry * k, proud, tone, [c * lean, s * lean])
        return [
          vertex(h.u + c * out / span, h.y + s * out),
          oval(1.38, 0, [1, 1, 1], 0),
          oval(1.12, .0022, [1.35, 1.35, 1.4], 0),
          oval(1, .0008, [.8, .62, .5], -.9),
          oval(.9, -.0035, [.3, .2, .15], -1.4),
          // A few holes are choked with rust and soot.
          ...(choked ? [vertex(h.u, h.y, -.0035, [.34, .2, .13])] : []),
        ]
      })
      loops.forEach((one, i) => {
        const next = loops[(i + 1) % loops.length]
        for (let k = 0; k < 4; k++) index.push(one[k + 1], one[k], next[k], one[k + 1], next[k], next[k + 1])
        if (choked) index.push(one[4], next[4], one[5])
      })
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', color, 3]] as const) g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  return g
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
  // Each leaf is a broad face turned a little one way and a narrow one turned back.
  for (let i = 0; i < leaves; i++) {
    const x = -width / 2 + i * pitch
    for (const [at, w, z, turn, finish] of [[x + pitch * .31, pitch * .62, 0, -1, faces[i % 3][0]], [x + pitch * .81, pitch * .38, 0, 1, faces[(i + 1) % 3][1]]] as const) {
      const span = Math.hypot(w, fold), columns = w > pitch / 2 ? 2 : 1
      let m: T.Mesh
      if (band) {
        const holes = stamped(columns, top), s = seed + 90 + i * 2 + columns
        const map = skin(s, columns === 2 ? '#55575e' : '#34363c', holes, height)
        m = new T.Mesh(rolled(span, height, columns === 2 ? .006 : .004, columns, holes, s), punch(map))
      } else m = new T.Mesh(new T.PlaneGeometry(span, height), finish)
      m.position.set(at, band ? 0 : height / 2, z)
      m.rotation.y = turn * Math.atan2(fold, w)
      o.add(m)
    }
    rod(o, [x + pitch * .62, .03, fold / 2], [x + pitch * .62, height, fold / 2], .006, edge)
    rod(o, [x, .03, -fold / 2], [x, height, -fold / 2], .008, dark)
    // Pierced head, on the broad face and lying with it.
    if (!band) {
      const panel = new T.Mesh(new T.PlaneGeometry(pitch * .46, pitch * .46 * 5), flowers)
      panel.position.set(x + pitch * .31, height - pitch * .46 * 2.5 - .09 - r() * .02, .004)
      panel.rotation.y = -Math.atan2(fold, pitch * .62)
      o.add(panel)
    }
    // Rivets on the fold at three heights.
    for (const v of [.18, .52, .83]) box(o, [x + pitch * .62, height * v, fold / 2 + .006], [.012, .012, .008], '#8b8f9c')
  }
  // Hinge straps pin neighbouring leaves together across every other fold, with a stud at each end.
  const strap = new T.MeshStandardMaterial({ color: '#5d626d', roughness: .42, metalness: .6 })
  const stud = new T.SphereGeometry(.009, 8, 6)
  for (let i = 1; i < leaves; i += 2) for (const v of [.09, .44, .66, .93]) {
    const x = -width / 2 + i * pitch, y = height * v + (r() - .5) * .012
    const plate = new T.Mesh(new T.BoxGeometry(pitch * .66, .028, .007), strap)
    plate.position.set(x, y, fold / 2 + .007)
    o.add(plate)
    for (const s of [-1, 1]) {
      const head = new T.Mesh(stud, strap)
      head.position.set(x + s * pitch * .26, y, fold / 2 + .012)
      o.add(head)
    }
  }
  // Behind a punched head the holes open on the dark of the shop.
  if (band) {
    const m = new T.Mesh(new T.PlaneGeometry(width, (ROWS + 1) * ROW), hollow)
    m.position.set(0, top - ROWS * ROW / 2 - ROW / 4, -fold / 2 - .012)
    o.add(m)
  }
  // Head track and sill.
  box(o, [0, height + .03, 0], [width + .1, .07, .12], dark)
  box(o, [0, .018, .01], [width + .06, .036, .11], '#14151a')
  // The near post with its lock rod, keepers and padlock.
  const post = -width / 2 - .08
  const metal = (color: string, roughness = .45) => new T.MeshStandardMaterial({ color, roughness, metalness: .35 })
  box(o, [post, height / 2, 0], [.13, height, .09], steel(skin(seed + 30, '#3e4048')))
  box(o, [post - .07, height / 2, .02], [.02, height, .11], metal('#3a3c44'))
  // The post has its own pierced head, like the leaves.
  if (band) {
    const holes = stamped(2, top), long = (ROWS + 1) * ROW, low = top - ROWS * ROW - ROW / 2
    const inside = new T.Mesh(new T.PlaneGeometry(.085, long), hollow); inside.position.set(post, low + long / 2, .0465); o.add(inside)
    const local = holes.map(h => ({ ...h, y: h.y - low }))
    const plate = new T.Mesh(rolled(.09, long, 0, 2, local, seed + 33), punch(skin(seed + 34, '#3e4048', local, long)))
    plate.position.set(post, low, .0505); o.add(plate)
    // Folded edges close the gap between the punched plate and the post.
    for (const s of [-1, 1]) box(o, [post + s * .0435, low + long / 2, .04775], [.003, long, .0049], edge)
    for (const y of [low + .0015, low + long - .0015]) box(o, [post, y, .04775], [.083, .003, .0049], edge)
  } else {
    const crown = new T.Mesh(new T.PlaneGeometry(.085, .425), flowers); crown.position.set(post, height - .31, .047); o.add(crown)
  }
  const bright = metal('#80848f', .25), black = metal('#1d1e24', .5)
  rod(o, [post + .02, .2, .065], [post + .02, height * .58, .065], .011, bright)
  // On the punched gate the keepers are rubbed iron seated on the post.
  const keeper = band ? metal('#4c4e57', .38) : black
  for (const v of [.25, .38, .48, .57]) { box(o, [post + .02, height * v, band ? .0598 : .062], [.055, .022, band ? .029 : .024], keeper); box(o, [post + .042, height * v + .012, .074], [.014, .014, .012], bright) }
  box(o, [post + .03, height * .6, .075], [.09, .06, .035], metal('#5a5c66'))
  rod(o, [post + .07, height * .6, .09], [post + .12, height * .6, .09], .012, bright)
  box(o, [width / 2 + .05, height / 2, -.01], [.08, height, .08], '#24262d')
}
