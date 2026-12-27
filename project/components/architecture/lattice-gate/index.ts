import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Old paint on forged bar: scale, rust blooms that eat through it and a few edges rubbed bright. The bar's own
// colour tints it.
export function barRust(seed = 5) {
  return canvasMap(64, 512, c => {
    const q = random(seed)
    c.fillStyle = '#d6d2ca'; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 70; i++) { const x = q() * 64, y = q() * 512, R = 4 + q() * q() * 34, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(196,96,40,.85)' : 'rgba(30,24,20,.6)'); g.addColorStop(1, 'rgba(150,100,60,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(40,20,8,.65)', 'rgba(255,255,250,.6)', 'rgba(168,84,34,.6)'][i % 3]; c.fillRect(q() * 64, q() * 512, 1 + q() * 3, 1 + q() * q() * 9) }
  })
}

// A leaf of a folding lattice gate: uprights set in pairs, pinched by small crossed ties, under a flat iron
// frame (P40). It faces +z, stands on y = 0 with its left edge at x = 0. `lashes` adds repairs of twisted wire,
// wound round the uprights themselves at uneven heights.
export type LatticeLeaf = { width?: number, height?: number, rise?: number, pairs?: number, frame?: boolean, seed?: number, lashes?: number }

export function latticeLeaf(o: T.Object3D, { width = 1, height = 1.5, rise = 0, pairs = 7, frame = true, seed = 5, lashes = 0 }: LatticeLeaf = {}) {
  const r = random(seed)
  const scale = barRust(seed)
  const metal = (color: string, rough = .45) => new T.MeshStandardMaterial({ color, map: scale, bumpMap: scale, bumpScale: 1.4, roughness: rough, metalness: .15 })
  const iron = [metal('#4a4944'), metal('#6a685f'), metal('#8a867c', .38)], tie = metal('#8a867b', .35), dark = metal('#35332f', .6)
  const bar = (a: [number, number, number], b: [number, number, number], thick: number, finish: T.Material, deep = thick) => {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a))
    const m = new T.Mesh(new T.BoxGeometry(thick, d.length(), deep), finish)
    m.position.set(...a).addScaledVector(d, .5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    o.add(m)
  }
  const top = (x: number) => height + rise * x / width, pitch = width / pairs
  // Where each upright runs, as its bends from the foot up.
  const uprights: [number, number][][] = []
  // The heights the ties stand at, pair by pair, so that later repairs keep clear of them.
  const taken: number[][] = []
  const wires = wireFinishes(seed)
  for (let i = 0; i < pairs; i++) {
    const x = (i + .5) * pitch, gap = pitch * .2
    // A plain rod stands between the pairs.
    if (i) bar([x - pitch / 2, 0, -.008], [x - pitch / 2, top(x - pitch / 2), -.008], .014, iron[0])
    // Each pair bows in at the ties and out between them.
    for (const s of [-1, 1]) {
      let y = 0, at = x + s * gap, k = 0
      const bends: [number, number][] = [[at, 0]]
      uprights.push(bends)
      while (y < top(x) - .02) {
        const next = Math.min(top(x), y + .17), to = x + s * gap * (k % 2 ? 1.08 : .82) + (r() - .5) * .006
        y = next; at = to; k++
        bends.push([at, y])
      }
      upright(o, bends, iron[(i + (s > 0 ? 1 : 0)) % 3], tie, r)
    }
    const pair = uprights.length - 2, heights: number[] = []
    taken.push(heights)
    for (let level = .17 + (i % 2) * .17; level < top(x) - .1; level += .34) {
      // No two sit alike: years of dragging have walked them out of line, some have opened and some closed up.
      const y = level + (r() - .5) * .055, half = .02 + r() * .022, lean = (r() - .5) * .016
      heights.push(y)
      const fate = r()
      // Where a tie has sheared off, the pair has been drawn together with wire instead.
      if (fate < .16) {
        bind(o, uprights, pair, true, y, 3 + Math.floor(r() * 2), (r() - .5) * .05, wires[Math.floor(r() * 3)], r)
        continue
      }
      // A few have lost an arm, leaving only its rivet.
      const lost = fate < .28 ? (r() < .5 ? -1 : 1) : 0
      const wide = .0095 + r() * .003, finish = r() < .4 ? tie : iron[1 + Math.floor(r() * 2)]
      for (const s of [-1, 1]) {
        const from: [number, number] = [across(uprights[pair], y - half * s + lean), y - half * s + lean]
        const to: [number, number] = [across(uprights[pair + 1], y + half * s - lean), y + half * s - lean]
        // The second strap lies on top of the first.
        const z = s > 0 ? .019 : .0142
        if (s !== lost) strap(o, from, to, wide, z, finish)
        for (const [px, py] of [from, to]) rivet(o, px, py, s === lost ? .0112 : z + .0042, .0036, s === lost ? dark : tie)
      }
      rivet(o, x + (r() - .5) * .003, y, .0232, .0052 + r() * .0012, r() < .5 ? tie : iron[0])
    }
  }
  if (lashes) lash(o, uprights, taken, lashes, seed)
  if (!frame) return
  for (const x of [0, width]) bar([x, 0, .01], [x, top(x), .01], .045, dark, .04)
  bar([-.03, top(0), .03], [width + .03, top(width), .03], .085, dark, .05)
  bar([-.03, top(0) + .03, .058], [width + .03, top(width) + .03, .058], .012, iron[1], .008)
  bar([0, .05, .02], [width, .05, .02], .05, dark, .03)
}

// Where an upright stands at a height.
function across(bends: [number, number][], y: number) {
  const i = Math.max(1, bends.findIndex(b => b[1] >= y)), [ax, ay] = bends[i - 1], [bx, by] = bends[i] ?? bends[i - 1]
  return by === ay ? ax : ax + (bx - ax) * (y - ay) / (by - ay)
}

// One upright, forged in a single length: a flat bar with its front arrises eased, mitred at each bend. Here and
// there a hand has rubbed an arris bright.
function upright(o: T.Object3D, bends: [number, number][], finish: T.Material, worn: T.Material, r: () => number) {
  // Round the section: back edge, side, eased arris, face, eased arris, side.
  const section = [[-.0085, -.011], [-.0085, .0085], [-.006, .011], [.006, .011], [.0085, .0085], [.0085, -.011]]
  // How far round the section each corner lies.
  const round = [0]
  section.forEach(([x, z], i) => { const [nx, nz] = section[(i + 1) % section.length]; round.push(round[i] + Math.hypot(nx - x, nz - z)) })
  const sheets = new Map<T.Material, { at: number[], uv: number[] }>()
  for (let k = 1; k < bends.length; k++) {
    const rubbed = r() < .4
    for (let f = 0; f < section.length; f++) {
      const g = (f + 1) % section.length, m = rubbed && f === 1 ? worn : finish
      if (!sheets.has(m)) sheets.set(m, { at: [], uv: [] })
      const sheet = sheets.get(m)!
      const corner = (end: number, side: number) => {
        const [x, y] = bends[end], [dx, dz] = section[side]
        return { p: [x + dx, y, dz], uv: [round[side === f ? f : f + 1] * 40, y * 6 + k * .37] }
      }
      const a = corner(k - 1, f), b = corner(k - 1, g), c = corner(k, g), d = corner(k, f)
      for (const v of [a, c, b, a, d, c]) { sheet.at.push(...v.p); sheet.uv.push(...v.uv) }
    }
  }
  // The sawn head.
  const [x, y] = bends[bends.length - 1], sheet = sheets.get(finish)!
  for (let f = 1; f < section.length - 1; f++) for (const i of [0, f, f + 1]) {
    sheet.at.push(x + section[i][0], y, section[i][1]); sheet.uv.push(section[i][0] * 8, section[i][1] * 8)
  }
  for (const [m, { at, uv }] of sheets) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.computeVertexNormals()
    o.add(new T.Mesh(geometry, m))
  }
}

// A tie cut from thin flat: rounded ends, a little waisted, its back at z.
function strap(o: T.Object3D, from: [number, number], to: [number, number], wide: number, z: number, finish: T.Material) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), h = wide / 2, shape = new T.Shape()
  shape.moveTo(0, -h)
  shape.quadraticCurveTo(long / 2, -h * .68, long, -h)
  shape.absarc(long, 0, h, -Math.PI / 2, Math.PI / 2, false)
  shape.quadraticCurveTo(long / 2, h * .68, 0, h)
  shape.absarc(0, 0, h, Math.PI / 2, Math.PI * 1.5, false)
  const geometry = new T.ExtrudeGeometry(shape, { depth: .0028, bevelThickness: .0007, bevelSize: .0007, bevelOffset: -.0007, bevelSegments: 1, curveSegments: 5 })
  // Extrusions map in metres; stretch that over the rust sheet.
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 3 + z * 40)
  const m = new T.Mesh(geometry, finish)
  m.position.set(from[0], from[1], z + .0007)
  m.rotation.z = Math.atan2(to[1] - from[1], to[0] - from[0])
  o.add(m)
}

// A peened rivet head: a low dome.
function rivet(o: T.Object3D, x: number, y: number, z: number, radius: number, finish: T.Material) {
  const m = new T.Mesh(new T.SphereGeometry(radius, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), finish)
  m.rotation.x = Math.PI / 2
  m.scale.y = .55
  m.position.set(x, y, z)
  o.add(m)
}

function wireFinishes(seed: number) {
  const skin = barRust(seed + 2)
  return ['#8d877b', '#76543c', '#55514a'].map(color => new T.MeshStandardMaterial({ color, map: skin, roughness: .42, metalness: .55 }))
}

// Soft iron wire: a few uneven turns round one upright, or both of a pair drawn together, the ends twisted and
// left sticking out.
function bind(o: T.Object3D, uprights: [number, number][][], first: number, both: boolean, y: number, turns: number, tilt: number, finish: T.Material, r: () => number) {
  const run = (points: T.Vector3[], radius: number) =>
    o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, radius, 5), finish))
  const left = across(uprights[first], y), right = both ? across(uprights[first + 1], y) : left
  const mid = (left + right) / 2, wide = (right - left) / 2 + .0112
  const points = Array.from({ length: turns * 10 + 1 }, (_, k) => {
    const a = k / 10 * Math.PI * 2
    // A flattened loop that hugs the flats of the bar.
    const c = Math.cos(a), s = Math.sin(a)
    return new T.Vector3(mid + wide * Math.sign(c) * Math.abs(c) ** .5, y + k * .0007 + tilt * c, .0142 * Math.sign(s) * Math.abs(s) ** .5)
  })
  run(points, .0019)
  const end = points[points.length - 1], out = r() < .5 ? -1 : 1
  const tail = new T.Vector3(end.x, end.y, .0175)
  run([end, tail, tail.clone().add(new T.Vector3(out * .008, -.012 - r() * .012, .006)), tail.clone().add(new T.Vector3(out * (.012 + r() * .018), -.028 - r() * .022, .002 + r() * .01))], .0016)
}

// Later repairs, wound round the uprights between the ties.
function lash(o: T.Object3D, uprights: [number, number][][], taken: number[][], count: number, seed: number) {
  const r = random(seed * 53 + 1), wires = wireFinishes(seed)
  for (let n = 0; n < count; n++) {
    // Spread over the leaf without falling into rows.
    const i = Math.floor(r() * uprights.length), both = r() < .4, first = both ? i - i % 2 : i
    const bends = uprights[first], top = bends[bends.length - 1][1]
    let y = .1 + (((n * .618 + r() * .25) % 1) * (top - .25))
    for (const tie of taken[Math.floor(first / 2)]) if (Math.abs(y - tie) < .07) y = tie + (y < tie ? -.07 : .07)
    bind(o, uprights, first, both, y, 2 + Math.floor(r() * 3), (r() - .5) * .03, wires[Math.floor(r() * 3)], r)
  }
}
