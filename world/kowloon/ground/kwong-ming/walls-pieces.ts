import { pastedPaper } from '../../../../components/signs/pasted-paper'
import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'
import { weather } from '../../../../materials/weathering'
import { about, tag } from '../../../../engine/tag'
import { tier } from '../../../../engine/quality'
import { shadeLift } from '../../../../components/architecture/self-light'
import { archedCage } from './walls-arched-cage'
import { fanCage } from './walls-fan-cage'
import { plateDoor } from './walls-plate-door'

// Walls, doors and balcony pieces built from P25, P46 and P43. Each faces +z with its back on a wall.
// Positions are inferred.

function scanned(name: 'rusty_metal_02' | 'cracked_concrete_wall' | 'peeling_painted_wall' | 'green_metal_rust', color: string, tile: number) {
  const m = new T.MeshStandardMaterial({ ...scan(name), color, roughness: 1, envMapIntensity: .35 })
  m.userData.grain = tile
  return m
}

// A transparent sheet of runs, rust blooms and rubbed edges laid just over a surface.
function stains(o: T.Object3D, at: XYZ, w: number, h: number, seed: number, tones: string[], n = 40, drop = .5) {
  const W = 256, H = Math.max(64, Math.min(1024, Math.round(256 * h / w)))
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    for (let i = 0; i < n; i++) {
      const x = r() * W, y = r() * H, tone = tones[Math.floor(r() * tones.length)]
      const g = c.createLinearGradient(0, y, 0, y + H * drop * (.2 + r()))
      g.addColorStop(0, 'rgba(' + tone + ',' + (.2 + r() * .4) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 9, H * drop * (.2 + r()))
      c.fillStyle = 'rgba(' + tone + ',' + r() * .5 + ')'
      for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(x + (r() - .5) * 26, y + (r() - .5) * 22, r() * r() * 4, 0, 7); c.fill() }
    }
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 }))
  m.position.set(...at)
  o.add(m)
  return m
}

function decal(o: T.Object3D, at: XYZ, w: number, h: number, px: number, py: number, draw: (c: CanvasRenderingContext2D) => void) {
  const map = canvasMap(px, py, draw)
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .04, roughness: .92 }))
  m.position.set(...at)
  o.add(m)
  return m
}

// The landing's slab edge, where rain gets into the concrete. The front of the slab and its projecting lip are one
// skin over the core, so that where the bars have swollen and thrown off the cover the break is a real hollow, with
// a ragged outline, a rough floor and the reinforcement standing in it.
const SLAB = { half: 1.37, core: .72, face: .78, nose: .8, foot: -.27, step: -.035, top: .005 }

// Smooth value noise on the slab face, in metres.
function lumps(seed: number) {
  const q = random(seed), grid = Array.from({ length: 256 }, q)
  const at = (i: number, j: number) => grid[(i * 37 + j * 101) & 255]
  return (x: number, y: number, size: number) => {
    const u = x / size + 400, v = y / size + 400, i = Math.floor(u), j = Math.floor(v)
    const s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j))
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i + 1, j), s), T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), s), t) - .5
  }
}

function brokenFinish() {
  const map = canvasMap(256, 256, c => {
    const q = random(4611)
    c.fillStyle = '#a99d86'; c.fillRect(0, 0, 256, 256)
    // Coarse stone in the mix, each with a shadowed side, then sand and pits.
    for (let i = 0; i < 420; i++) {
      const x = q() * 256, y = q() * 256, a = 1.5 + q() * q() * 8, b = a * (.5 + q() * .5), turn = q() * 3
      for (const [dy, fill] of [[1.6, 'rgba(36,28,18,.5)'], [0, ['#948c7c', '#bdb298', '#7a705f', '#a2957c'][i % 4]]] as const) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + dy, a, b, turn, 0, 7); c.fill() }
    }
    for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(40,30,18,.45)' : 'rgba(240,232,206,.35)'; c.fillRect(q() * 256, q() * 256, 1 + q() * 2, 1 + q() * 2) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, vertexColors: true, roughness: 1 })
}

function barFinish(seed: number) {
  const q = random(seed)
  const map = canvasMap(32, 128, c => {
    c.fillStyle = '#6a3618'; c.fillRect(0, 0, 32, 128)
    for (let i = 0; i < 300; i++) { c.fillStyle = ['#a0521f', '#2a140a', '#bc7434'][i % 3]; c.fillRect(q() * 32, q() * 128, 1 + q() * 4, 1 + q() * 3) }
    for (let v = 0; v < 128; v += 8) { c.fillStyle = 'rgba(20,8,2,.55)'; c.fillRect(0, v, 32, 2.5) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .75, metalness: .3 })
}

function slabEdge(o: T.Object3D, y: number, seed: number, render: T.Material, broken: T.Material) {
  const { half, core, face, nose, foot, step, top } = SLAB
  const q = random(seed), noise = lumps(seed + 1), wide = half * 2
  // Four breaks along the lower bars, one or two of them taking the bottom arris with them; two small chips in the lip.
  const breaks = Array.from({ length: 4 }, (_, i) => {
    const b = .03 + q() * .042, low = i === seed % 4 || q() < .2
    // Uneven in length and spacing: the rust does not work at one rate along a bar.
    return { x: -half + (i + .1 + q() * .8) * wide / 4, y: low ? foot + b * .45 : -.175 + q() * .045, a: .05 + q() ** 2 * .23, b, deep: .043 + q() * .013 }
  })
  const chips = Array.from({ length: 2 }, (_, i) => ({ x: -half + (i + .2 + q() * .6) * half, y: step, a: .025 + q() * .05, b: .022, deep: .022 }))
  const hollow = (x: number, v: number, list: typeof breaks) => {
    let depth = 0
    for (const p of list) {
      const d = Math.hypot((x - p.x) / p.a, (v - p.y) / p.b) + noise(x, v, .045) * .9 + noise(x, v, .016) * .45
      if (d < 1) depth = Math.max(depth, p.deep * T.MathUtils.smoothstep(1 - d, 0, .13) * (1 + noise(x, v, .03) * .3 + noise(x, v, .012) * .12))
    }
    return depth
  }
  const every = [...breaks, ...chips]
  const cell = tier === 'low' ? .022 : .011
  const columns = Math.round(wide / cell)
  const run = (from: number, to: number) => { const n = Math.max(2, Math.round((to - from) / cell)); return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n) }
  // Rows up the face, then up the lip: the row at the step is there twice, once on each plane.
  const rows = [...run(foot, step).map(v => [v, face]), ...run(step, top).map(v => [v, nose])]
  type Point = { x: number, v: number, z: number, depth: number }
  const grid: Point[][] = rows.map(([row, plane], j) => Array.from({ length: columns + 1 }, (_, i) => {
    // Points are shaken off the grid so that a break's edge is ragged and not stepped. The arrises stay true.
    const straight = wide * i / columns - half, inner = rows[j - 1]?.[1] === plane && rows[j + 1]?.[1] === plane
    const x = straight + (i > 0 && i < columns ? noise(straight, row + j, .007) * cell * 1.1 : 0)
    const v = row + (inner ? noise(straight + 7, row, .007) * cell * 1.1 : 0), depth = hollow(x, v, plane === face ? breaks : [...breaks, ...chips])
    // No break in the lip reaches back to the rail posts.
    return { x, v, z: plane - Math.min(depth, plane === face ? face - core - .004 : .028), depth }
  }))
  const sheet = () => ({ at: [] as number[], uv: [] as number[], color: [] as number[] })
  const sound = sheet(), raw = sheet(), skin = sheet()
  const tint = new T.Color(), rust = new T.Color('#b0663a')
  const push = (s: ReturnType<typeof sheet>, p: Point, u: number, w: number, lift = 0) => {
    s.at.push(p.x, y + p.v, p.z + lift); s.uv.push(u, w)
    // Light falls off into the hollow, and rust from the bars has soaked into its floor.
    tint.setScalar(1 - Math.min(.45, p.depth * 8)).lerp(rust, T.MathUtils.clamp((noise(p.x, p.v, .06) + .08) * 1.4, 0, .6))
    if (p.depth < .004) tint.setRGB(1.05, 1.02, .96)
    else {
      // The overhanging top edge shades what lies under it; the bottom edge is a fresh pale fracture that catches the sky.
      if (!hollow(p.x, p.v + .016, every)) tint.multiplyScalar(.6)
      else if (!hollow(p.x, p.v - .012, every)) tint.multiplyScalar(1.3)
    }
    s.color.push(tint.r, tint.g, tint.b)
  }
  const quad = (a: Point, b: Point, c: Point, d: Point, front: boolean) => {
    // Split along the flatter diagonal, so that the edge of a hollow follows its own line.
    for (const tri of Math.abs(a.z - c.z) <= Math.abs(b.z - d.z) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) {
      const bare = Math.max(...tri.map(p => p.depth)) > .003
      // Ends, top and underside take their texture from depth as well, so that nothing smears.
      for (const p of tri) push(bare ? raw : sound, p, (front ? p.x : p.x + p.z) / (bare ? .3 : 1.3), (front ? p.v : p.v + p.z) / (bare ? .3 : 1.3))
      // Paint and runs lie on what is left of the face, never across a break.
      if (front && !bare) for (const p of tri) push(skin, p, (p.x + half) / wide, (p.v - foot) / (top - foot), .0015)
    }
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < columns; i++) quad(grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i], true)
  const back = (p: Point): Point => ({ x: p.x, v: p.v, z: core, depth: 0 })
  const low = grid[0], high = grid[grid.length - 1]
  for (let i = 0; i < columns; i++) {
    quad(back(low[i]), back(low[i + 1]), low[i + 1], low[i], false)
    quad(high[i], high[i + 1], back(high[i + 1]), back(high[i]), false)
  }
  for (let j = 0; j + 1 < rows.length; j++) {
    quad(back(grid[j][0]), grid[j][0], grid[j + 1][0], back(grid[j + 1][0]), false)
    quad(grid[j][columns], back(grid[j][columns]), back(grid[j + 1][columns]), grid[j + 1][columns], false)
  }
  const add = (s: ReturnType<typeof sheet>, m: T.Material, coloured = false) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(s.at, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
    if (coloured) g.setAttribute('color', new T.Float32BufferAttribute(s.color, 3))
    g.computeVertexNormals()
    o.add(new T.Mesh(g, m))
  }
  add(sound, render); add(raw, broken, true)
  add(skin, new T.MeshStandardMaterial({ map: slabRuns(seed + 2, breaks), transparent: true, depthWrite: false, roughness: .9 }))

  // Two round bars lie along each break, their ends running on into sound concrete; one has sprung outward. A rusted
  // link crosses behind them.
  const bar = barFinish(seed + 3)
  for (const p of breaks) {
    const z = face - .019, end = face - .046, from = Math.max(-half + .01, p.x - p.a * 1.2), to = Math.min(half - .01, p.x + p.a * 1.2)
    const v = y + Math.max(p.y, foot + .035)
    wire(o, [[from, v + .012, end], [p.x - p.a * .4, v + .016, z], [p.x + p.a * .3, v + .013, z + .007], [to, v + .012, end]], .0048, bar)
    wire(o, [[from, v - .016, end], [p.x, v - .019 + (q() - .5) * .008, z - .004], [to, v - .015, end]], .0042, bar)
    for (const dx of [-.4, .35]) rod(o, [p.x + dx * p.a, v - .027, z - .017], [p.x + dx * p.a + .006, v + .029, z - .017], .0028, bar, 6)
  }
}

// Dirt, rust weeps from the post feet and hairline cracks along the bars, painted for the whole slab edge.
function slabRuns(seed: number, breaks: { x: number, y: number, a: number, b: number }[]) {
  const W = 2048, H = 205, { half, foot, top } = SLAB, q = random(seed)
  const px = (x: number) => (x + half) / (half * 2) * W, py = (v: number) => (top - v) / (top - foot) * H
  return canvasMap(W, H, c => {
    // A run wanders and thins as it goes, built from soft overlapping dabs.
    const trickle = (x: number, y: number, long: number, wide: number, tone: string, strength: number) => {
      for (let d = 0; d < long && y + d < H; d += 2) {
        const left = 1 - d / long
        x += (q() - .5) * 2.4
        for (const [k, share] of [[2.2, .25], [1, .7]]) { c.fillStyle = 'rgba(' + tone + ',' + strength * share * left * (.6 + q() * .4) + ')'; c.beginPath(); c.ellipse(x, y + d, Math.max(.6, wide * k * (.4 + left * .6)), 2.2, 0, 0, 7); c.fill() }
      }
    }
    for (let i = 0; i < 130; i++) trickle(q() * W, q() < .7 ? py(SLAB.step) : q() * H, 30 + q() * 150, 1 + q() * q() * 9, i % 3 ? '70,56,32' : '34,30,20', .22)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(54,42,22,' + q() * .4 + ')' : 'rgba(246,238,208,' + q() * .35 + ')'; c.beginPath(); c.arc(q() * W, q() * H, .5 + q() * q() * 3.5, 0, 7); c.fill() }
    // Damp held under the lip.
    const under = c.createLinearGradient(0, py(SLAB.step), 0, py(SLAB.step) + 34)
    under.addColorStop(0, 'rgba(34,26,14,.6)'); under.addColorStop(1, 'rgba(34,26,14,0)')
    c.fillStyle = under; c.fillRect(0, py(SLAB.step), W, 34)
    for (let k = 0; k <= 20; k++) {
      if (q() < .3) continue
      const x = px(-1.31 + k * .131), long = 40 + q() * 150
      for (let n = 0; n < 3; n++) trickle(x + (q() - .5) * 14, n ? py(SLAB.step) : 0, long * (.4 + q() * .6), 1.5 + q() * 4, '118,58,22', .7)
    }
    for (const p of breaks) {
      const cx = px(p.x), cy = py(p.y), rx = p.a * W / (half * 2), ry = p.b * H / (top - foot)
      c.save(); c.translate(cx, cy); c.scale(rx * 1.45, ry * 1.8)
      const halo = c.createRadialGradient(0, 0, .45, 0, 0, 1)
      halo.addColorStop(0, 'rgba(116,62,24,.6)'); halo.addColorStop(.6, 'rgba(132,88,44,.3)'); halo.addColorStop(1, 'rgba(132,88,44,0)')
      c.fillStyle = halo; c.fillRect(-1, -1, 2, 2); c.restore()
      // The edge of the cover that is still hanging on has lifted: a broken dark line with a pale lip below it.
      for (const [dy, tone] of [[0, 'rgba(40,28,14,.75)'], [2.5, 'rgba(240,230,200,.6)']] as const) {
        const e = random(Math.round(cx * 13))
        c.strokeStyle = tone; c.lineWidth = 2; c.beginPath()
        for (let n = 0; n <= 28; n++) {
          const turn = n / 28 * Math.PI * 2, out = 1.02 + e() * .28
          const x = cx + Math.cos(turn) * rx * out, v = cy + Math.sin(turn) * ry * out + dy
          if (n && e() < .72) c.lineTo(x, v); else c.moveTo(x, v)
        }
        c.stroke()
      }
      for (let n = 0; n < 9; n++) trickle(px(p.x) + (q() - .5) * p.a * 500, py(p.y - p.b * .7), 30 + q() * 80, 2 + q() * 6, '108,50,18', .65)
      // The crack that will take the next piece runs on from each end, forking once.
      for (const s of [-1, 1]) {
        let x = px(p.x + s * p.a * .7), v = py(p.y), width = 2
        c.strokeStyle = 'rgba(52,38,18,.62)'
        for (let n = 0; n < 16; n++) {
          c.lineWidth = width *= .93
          c.beginPath(); c.moveTo(x, v); c.lineTo(x += s * (6 + q() * 11), v += (q() - .5) * 9); c.stroke()
          if (n === 5) { c.beginPath(); c.moveTo(x, v); c.lineTo(x + s * 14, v + 9); c.lineTo(x + s * 22, v + 22); c.stroke() }
        }
      }
    }
  })
}

// A pointed blade one unit long, folded along its midrib and drooping at the tip.
function leafShape() {
  const g = new T.BufferGeometry()
  const at = [0, 0, 0, -.28, .3, .08, 0, .35, 0, .28, .3, .08, -.23, .68, .04, 0, .7, -.04, .23, .68, .04, 0, 1, -.2]
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(at.filter((_, i) => i % 3 < 2), 2))
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7])
  g.computeVertexNormals()
  return g
}

// Two floors of an open stair landing: cast slabs, a pale pier, the underside of the flight above and X-braced rail (P46).
export function stairLandings() {
  const o = new T.Group()
  const slab = scanned('cracked_concrete_wall', '#e4d8b4', 1.3)
  const pier = new T.MeshStandardMaterial({ map: painted('plaster').map, color: '#fff8e0', emissive: '#807a60', emissiveIntensity: .14, roughness: .95 })
  const cast = canvasMap(512, 512, c => {
    const q = random(4603)
    c.fillStyle = '#b9a57a'; c.fillRect(0, 0, 512, 512)
    // Damp blotches, repeated over the edges so that the tile has no join.
    for (let i = 0; i < 110; i++) {
      const x = q() * 512, y = q() * 512, R = 8 + q() * q() * 90, tone = i % 3 ? 'rgba(84,66,34,.26)' : 'rgba(232,218,176,.28)'
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R)
        g.addColorStop(0, tone); g.addColorStop(1, 'rgba(150,130,80,0)'); c.fillStyle = g; c.fillRect(x + dx - R, y + dy - R, R * 2, R * 2)
      }
    }
    // Ragged islands of old limewash, each lifting from its lower edge.
    for (let i = 0; i < 9; i++) {
      const x = 80 + q() * 352, y = 60 + q() * 392, broad = 16 + q() * q() * 110
      const dabs = Array.from({ length: Math.round(broad) }, () => [x + (q() - .5) * broad, y + (q() - .5) * broad * .5, 1 + q() * q() * 9] as const)
      for (const [dy, fill] of [[2, 'rgba(48,36,18,.45)'], [0, '#c9bb90']] as const) {
        c.fillStyle = fill; c.beginPath()
        for (const [u, v, R] of dabs) { c.moveTo(u + R, v + dy); c.arc(u, v + dy, R, 0, 7) }
        c.fill()
      }
    }
    // Marks left by the boards of the formwork.
    for (let y = 30; y < 512; y += 96) for (let x = 0; x < 512; x += 4) {
      c.fillStyle = 'rgba(66,50,26,' + (.2 + q() * .35) + ')'; c.fillRect(x, y + (q() - .5) * 2, 4, 1.5)
      c.fillStyle = 'rgba(240,228,190,.3)'; c.fillRect(x, y + 2.5, 4, 1)
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(52,40,20,.22)' : 'rgba(250,240,205,.18)'; c.fillRect(q() * 512, q() * 512, 1 + q() * 1.5, 1 + q() * 1.5) }
  })
  cast.wrapS = cast.wrapT = T.RepeatWrapping
  const soffit = new T.MeshStandardMaterial({ roughness: .95, map: cast, bumpMap: cast, bumpScale: 1.2 })
  soffit.userData.grain = 1
  const coat = canvasMap(256, 256, c => {
    const q = random(4604)
    c.fillStyle = '#a8a185'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1400; i++) { c.fillStyle = ['rgba(92,80,52,.3)', 'rgba(212,204,170,.35)', 'rgba(138,92,46,.28)'][i % 3]; c.fillRect(q() * 256, q() * 256, 2 + q() * 9, 1 + q() * 4) }
    // Rust breaks through in clusters of small pits, each with a stained margin.
    for (let i = 0; i < 150; i++) {
      const x = q() * 256, y = q() * 256, spread = 2 + q() ** 3 * 34
      for (let k = 0; k < 3 + spread / 2; k++) {
        const u = x + (q() - .5) * spread * 1.8, v = y + (q() - .5) * spread, R = .5 + q() * q() * 2.4
        for (const [fill, grow] of [['rgba(150,94,44,.5)', 1.9], [['#5a3218', '#74401c', '#3a2212'][k % 3], 1]] as const) { c.fillStyle = fill; c.beginPath(); c.arc(u, v, R * grow, 0, 7); c.fill() }
      }
    }
  })
  coat.wrapS = coat.wrapT = T.RepeatWrapping
  const rail = new T.MeshStandardMaterial({ map: coat, bumpMap: coat, bumpScale: 1.5, roughness: .6, metalness: .3 })
  rail.userData.grain = .8
  // Treads and risers share one worn concrete: trodden grit, pits and blotches of damp, at true scale.
  const trodden = canvasMap(256, 256, c => {
    const q = random(4605)
    c.fillStyle = '#c4baa0'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) {
      const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 44, tone = i % 3 ? 'rgba(66,54,30,.24)' : 'rgba(236,228,200,.28)'
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R)
        g.addColorStop(0, tone); g.addColorStop(1, 'rgba(150,136,100,0)'); c.fillStyle = g; c.fillRect(x + dx - R, y + dy - R, R * 2, R * 2)
      }
    }
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 2 ? 'rgba(60,48,28,.3)' : 'rgba(240,232,204,.28)'; c.beginPath(); c.arc(q() * 256, q() * 256, .5 + q() * q() * 2.2, 0, 7); c.fill() }
  })
  trodden.wrapS = trodden.wrapT = T.RepeatWrapping
  const step = new T.MeshStandardMaterial({ map: trodden, bumpMap: trodden, bumpScale: 1, color: '#d8ceb0', emissive: '#6a6048', emissiveIntensity: .1, roughness: .95 })
  const riser = new T.MeshStandardMaterial({ map: trodden, bumpMap: trodden, bumpScale: 1, color: '#a8a088', emissive: '#56503c', emissiveIntensity: .12, roughness: .95 })
  step.userData.grain = riser.userData.grain = .6
  const pipeFinish = scanned('rusty_metal_02', '#c0b890', .5)
  const inner = canvasMap(256, 320, c => {
    const g = c.createLinearGradient(0, 0, 256, 320); g.addColorStop(0, '#2a241a'); g.addColorStop(.55, '#0d0c0a'); g.addColorStop(1, '#25221a')
    c.fillStyle = g; c.fillRect(0, 0, 256, 320)
    c.fillStyle = '#4a4434'; c.fillRect(156, 10, 92, 310)
    c.fillStyle = '#070605'; c.fillRect(34, 120, 74, 200)
    const r = random(4601)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(0,0,0,.35)' : 'rgba(150,134,96,.14)'; c.fillRect(r() * 256, r() * 320, 2 + r() * 12, 4 + r() * 40) }
  })
  const dark = new T.MeshStandardMaterial({ map: inner, roughness: 1 })
  const r = random(4602)
  const broken = brokenFinish()
  const bare = broken.clone()
  bare.vertexColors = false
  const hole = new T.MeshStandardMaterial({ color: '#3a3222', roughness: 1 })
  const nosing = new T.MeshStandardMaterial({ map: painted('barecement').map, color: '#948a70', roughness: .7 })
  const cap = (y: number) => {
    // The core stands back from the skin that slabEdge() lays over its front.
    const back = SLAB.core
    box(o, [0, y + (SLAB.foot + SLAB.step) / 2, back / 2], [SLAB.half * 2, SLAB.step - SLAB.foot, back], slab)
    box(o, [0, y + (SLAB.step + SLAB.top) / 2, back / 2], [SLAB.half * 2, SLAB.top - SLAB.step, back], slab)
    // The beam under the slab is deep enough to take the head of the flight's string.
    box(o, [0, y - .33, .39], [2.5, .12, .72], soffit)
    slabEdge(o, y, 4640 + Math.round(y * 7), slab, broken)
  }
  for (const level of [0, 1]) {
    const y = level * 2.72
    cap(y)
    const back = new T.Mesh(new T.PlaneGeometry(2.2, 2.34), dark)
    back.position.set(.1, y + 1.19, .012); o.add(back)
    box(o, [-1.16, y + 1.18, .08], [.34, 2.36, .16], pier)
    // Broken render shows darker coarse fill along the pier and slab.
    // One to a band up the pier, so that no two breaks lie over each other. The shadow shows along the top edge.
    for (let k = 0; k < 13; k++) {
      const x = -1.27 + r() * .22, up = y + .1 + k * .168, wide = .014 + r() * r() * .045, tall = .014 + r() * .044
      const rim = Array.from({ length: 13 }, (_, i) => {
        const turn = i / 13 * Math.PI * 2, out = .55 + r() * .45
        return new T.Vector2(Math.cos(turn) * wide * out, Math.sin(turn) * tall * out)
      })
      const g = new T.ShapeGeometry(new T.Shape(rim))
      const { uv } = g.attributes
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / .3 + k * .37, uv.getY(i) / .3)
      const shade = new T.Mesh(g, hole), floor = new T.Mesh(g, bare)
      shade.position.set(x, up + .004, .1608); floor.position.set(x, up - .001, .1618)
      floor.scale.setScalar(.92)
      o.add(shade, floor)
    }
    for (const x of [-1.27, -1.21]) wire(o, [[x, y, .19], [x + .03, y + .8, .2], [x - .02, y + 1.6, .19], [x + .01, y + 2.38, .2]], .009, '#6e6a44')
    box(o, [1.27, y + 1.18, .08], [.13, 2.36, .16], pier)
    stains(o, [-1.16, y + 1.18, .163], .33, 2.3, 4620 + level, ['88,66,36', '40,34,24'], 34, .5)
    // The flight above crosses the opening as a broad sloping underside with a dark stringer.
    const flight = new T.Group()
    flight.position.set(-.47, y + 1.72, .36)
    flight.rotation.x = .46
    const outline = new T.Shape()
    outline.moveTo(-.51, .75); outline.lineTo(.36, .75); outline.bezierCurveTo(.44, .3, .56, -.2, .55, -.72)
    outline.lineTo(-.14, -.73); outline.bezierCurveTo(-.36, -.62, -.46, -.42, -.51, -.1); outline.closePath()
    const under = new T.Mesh(new T.ExtrudeGeometry(outline, { depth: .08, bevelEnabled: false }), soffit)
    under.position.z = -.04
    flight.add(under)
    wire(flight, [[.37, .76, 0], [.45, .25, .01], [.54, -.25, .01], [.56, -.74, .01]], .058, painted('barecement', '#5a5140', .9))
    stains(flight, [0, .1, .043], .96, 1.2, 4630 + level, ['70,52,28', '30,24,16', '200,180,130'], 14, .4)
    // Soot gathers where the underside meets the wall below.
    decal(flight, [0, -.4, .046], .93, .68, 64, 64, c => { const s = c.createLinearGradient(0, 0, 0, 64); s.addColorStop(0, 'rgba(24,18,10,0)'); s.addColorStop(.6, 'rgba(24,18,10,.7)'); s.addColorStop(1, 'rgba(14,10,6,.97)'); c.fillStyle = s; c.beginPath(); c.moveTo(0, 0); c.lineTo(62, 0); c.lineTo(64, 56); c.lineTo(20, 64); c.quadraticCurveTo(4, 52, 0, 30); c.fill() })
    const conduit: XYZ[] = [[-.3, .72, .057], [-.3, .42, .057], [-.29, .12, .057], [-.24, -.08, .057], [.02, -.12, .057], [.34, -.15, .057]]
    wire(flight, conduit, .007, pipeFinish)
    for (const [x, v] of [[-.3, .57], [-.295, .27]] as const) {
      const saddle = new T.Mesh(new T.TorusGeometry(.0095, .0025, 4, 8, Math.PI), pipeFinish)
      saddle.position.set(x, v, .057); saddle.rotation.x = Math.PI / 2
      flight.add(saddle)
    }
    o.add(flight)
    box(o, [.72, y + 1.2, .02], [.76, 2.34, .012], painted('plaster', '#6e6856', 1.2))
    box(o, [.9, y + 1.66, .03], [.3, 1.3, .012], '#14120e')
    for (const x of [.737, 1.063]) box(o, [x, y + 1.71, .046], [.026, 1.21, .018], soffit)
    box(o, [.9, y + 2.33, .046], [.352, .03, .018], soffit)
    for (let i = 0; i < 4; i++) rod(o, [.792 + i * .072, y + 1.1, .045], [.792 + i * .072, y + 2.315, .045], .0045, rail, 6)
    for (const h of [1.14, 1.72, 2.26]) box(o, [.9, y + h, .0525], [.3, .016, .004], rail)
    // The next flight climbs behind the rail on the right.
    for (let i = 0; i < 8; i++) {
      box(o, [.72, y + .07 + i * .14, .3 - i * .033], [.74, .035, .08], step)
      // The front arris is trodden dark, and broken away for a short length on each step.
      const gap = .45 + r() * .45, front = .3434 - i * .033, edge = y + .082 + i * .14
      box(o, [(.35 + gap) / 2, edge, front], [gap - .35, .006, .006], nosing)
      box(o, [(gap + .05 + 1.09) / 2, edge + .002, front], [1.04 - gap, .005, .006], nosing)
      box(o, [.72, y + i * .07 + .005, .27 - i * .033], [.74, i * .14 + .1, .02], riser)
    }
    rod(o, [1.035, y + .84, .34], [1.035, y + 1.9, .085], .016, rail)
    for (const i of [1, 4, 6]) {
      const z = .3 - i * .033
      rod(o, [1.035, y + .089 + i * .14, z], [1.035, y + .84 + (.34 - z) / .255 * 1.06, z], .009, rail, 8)
    }
    for (const [x, rad] of [[.2, .022], [.27, .012], [.31, .016]]) rod(o, [x, y, .06], [x, y + 2.38, .06], rad, pipeFinish)
    // A pale door post and a second dim doorway stand in the dark, with conduit down the right of the well.
    box(o, [-.02, y + .5, .07], [.13, 1.0, .1], pier)
    box(o, [-.4, y + .5, .03], [.42, 1.0, .02], painted('teal', '#3c4438', .8))
    for (const [x, m] of [[.14, pier], [.4, pipeFinish], [1.14, pipeFinish]] as const) rod(o, [x, y, .1], [x + .02, y + 2.36, .1], .014, m)
    for (let k = 0; k < 5; k++) wire(o, [[.14 + r() * .3, y + 2.36, .12], [.2 + r() * .3, y + 1.7, .14], [.14 + r() * .2, y + 1.0, .11]], .006, '#8a8262')
    // Rail: top and foot, round bars, crossed flats in alternate panels.
    const z = .74, lo = y + .09, hi = y + 1.1
    for (const h of [lo, hi]) box(o, [0, h, z], [2.66, .035, .035], rail)
    for (let i = 0; i <= 20; i++) {
      const x = -1.31 + i * .131, thick = i % 4 ? .009 : .016
      rod(o, [x, y, z], [x, hi, z], thick, rail, 8)
      rod(o, [x, y + .006, z], [x, y + .014 + r() * .005, z], thick + .006, rail, 10)
    }
    for (let i = 1; i < 20; i += 4) {
      const a = -1.31 + i * .131, b = a + .262
      rod(o, [a, lo, z + .012], [b, hi - .02, z + .012], .006, rail, 6)
      rod(o, [b, lo, z + .012], [a, hi - .02, z + .012], .006, rail, 6)
    }
    for (const x of [-1.32, 1.32]) for (const h of [lo, hi]) rod(o, [x, h, .03], [x, h, z], .014, rail)
  }
  cap(5.44)
  // The roof of the stack is a potted garden behind its own rail.
  const clay = painted('barecement', '#b0603c', .4)
  const soil = new T.MeshStandardMaterial({ map: painted('barecement').map, color: '#3a2c1c', roughness: 1 })
  const greens = ['#4d6428', '#64762e', '#36501f', '#7a8038'].map(color => new T.MeshStandardMaterial({ color, map: painted('plaster').map, roughness: .65, side: T.DoubleSide }))
  const leaf = leafShape()
  for (let i = 0; i < 11; i++) {
    const x = -1.2 + i * .235 + (r() - .5) * .05, h = .13 + r() * .1, mouth = 5.44 + h + .006
    const pot = new T.Mesh(new T.CylinderGeometry(.085, .062, h, 14), clay)
    pot.position.set(x, 5.44 + h / 2 + .006, .6); o.add(pot)
    const lip = new T.Mesh(new T.TorusGeometry(.082, .008, 6, 16), clay)
    lip.position.set(x, mouth, .6); lip.rotation.x = Math.PI / 2; o.add(lip)
    const bed = new T.Mesh(new T.CircleGeometry(.074, 14), soil)
    bed.position.set(x, mouth + .002, .6); bed.rotation.x = -Math.PI / 2; o.add(bed)
    // A few stems, each with leaves set along it.
    for (let s = 0; s < 5; s++) {
      const tip = new T.Vector3(x + (r() - .5) * .2, mouth + .08 + r() * r() * .34, .6 + (r() - .5) * .13)
      const root = new T.Vector3(x + (r() - .5) * .06, mouth, .6 + (r() - .5) * .05)
      const bend = root.clone().lerp(tip, .5).add(new T.Vector3(0, .04, 0))
      wire(o, [root.toArray(), bend.toArray(), tip.toArray()], .0025, greens[2])
      for (let k = 0; k < 7; k++) {
        const blade = new T.Mesh(leaf, greens[(s + k + i) % 4])
        blade.position.copy(k < 4 ? root.clone().lerp(bend, .3 + k * .23) : bend.clone().lerp(tip, (k - 3) / 3))
        blade.scale.setScalar(.04 + r() * .035)
        blade.rotation.set(-.9 + r() * .9, r() * 6.3, (r() - .5) * 1.4, 'YXZ')
        o.add(blade)
      }
    }
  }
  for (const h of [5.52, 6.45]) box(o, [0, h, .75], [2.66, .028, .028], rail)
  for (let i = 0; i <= 20; i++) rod(o, [-1.31 + i * .131, 5.44, .75], [-1.31 + i * .131, 6.45, .75], .008, rail, 6)
  // Pipes and slack cables climb both outer corners, and an aerial pokes out.
  for (const s of [-1, 1]) {
    for (const [dx, rad] of [[0, .026], [.07, .012]]) rod(o, [s * (1.4 + dx), -.4, .79], [s * (1.4 + dx), 6.5, .79], rad, pipeFinish)
    for (let k = 0; k < 3; k++) wire(o, [0, 1, 2, 3, 4, 5].map(i => [s * (1.36 + r() * .14), -.3 + i * 1.3, .815 + r() * .04] as XYZ), .008, k ? '#3a352a' : '#7d7458')
  }
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = s * (1.28 + r() * .2)
    wire(o, [0, 1, 2, 3, 4, 5, 6].map(i => [x + (r() - .5) * .09, .1 + i * .95, .82 + r() * .03] as XYZ), .006 + r() * .008, ['#a49c6c', '#6e7048', '#c4bc94', '#3a352a'][k % 4])
    box(o, [x, .5 + r() * 4.4, .83], [.09, .035, .05], pipeFinish)
  }
  wire(o, [[-1.38, .9, .82], [-.5, .98, .85], [.4, .86, .85], [1.38, 1.02, .82]], .011, '#4a4534')
  rod(o, [1.4, 4.3, .8], [2.05, 4.45, .82], .009, pipeFinish)
  for (let i = 0; i < 5; i++) rod(o, [1.55 + i * .11, 4.27 + i * .025, .81], [1.55 + i * .11, 4.45 + i * .025, .81], .005, pipeFinish, 6)
  return o
}

// Front cells given over to these pieces, so the usual cage is left off them: bay index and floor.
export const takenCells = new Set(['1:0', '1:1', '7:0', '7:1', '8:0'])

export function roadPieces(g: T.Group, cells: { x: number, y: number, z: number, bay: number, level: number }[]) {
  // Capture only: ?wallsfill=n lights the road front, which is too dark to compare.
  const fill = import.meta.env.DEV ? Number(new URLSearchParams(location.search).get('wallsfill')) : 0
  if (fill) g.add(new T.HemisphereLight('#fff4e0', '#8a7a66', fill))
  for (const [key, build] of [['1:0', stairLandings], ['7:1', archedCage]] as const) {
    const cell = cells.find(c => c.bay + ':' + c.level === key)!
    const piece = build()
    weather(piece, { grime: .7, wet: .25 })
    const hung = new T.Group()
    hung.position.set(cell.x, cell.y + (build === archedCage ? .22 : .0), cell.z)
    hung.rotation.y = Math.PI
    hung.add(piece)
    about(g, 'road-walled-city-block', () => { g.add(hung) })
  }
  // The fan cage spans two ground-floor bays, standing on the further out of their two walls.
  const [a, b] = ['7:0', '8:0'].map(key => cells.find(c => c.bay + ':' + c.level === key)!)
  const cage = fanCage()
  weather(cage, { grime: .6, wet: .2 })
  cage.position.set((a.x + b.x) / 2, Math.max(a.y, b.y) + .3, Math.min(a.z, b.z))
  cage.rotation.y = Math.PI
  about(g, 'road-walled-city-block', () => { g.add(cage) })
  if (import.meta.env.DEV) { g.updateMatrixWorld(true); console.debug('fancage ' + JSON.stringify(cage.getWorldPosition(new T.Vector3()))) }
}

// The lane door goes on the bare run of the west wall.
export function lanePieces(g: T.Group) {
  g.updateMatrixWorld(true)
  const z = 1.35
  const door = plateDoor()
  weather(door, { grime: .8, wet: .4 })
  shadeLift(door, .16, true)
  door.position.set(-1.446, 0, z)
  door.rotation.y = Math.PI / 2
  g.add(tag(door, 'lane-door'))
  // The back of the same door, seen from inside Mei's building: the plate on its angle frame, hinges and a bolt.
  const back = new T.Group(), angle = scanned('rusty_metal_02', '#4c4440', .6)
  back.position.set(-1.606, 0, z)
  back.rotation.y = -Math.PI / 2
  box(back, [0, 1.16, .012], [.94, 2.28, .024], scanned('rusty_metal_02', '#2e2b2a', 1))
  for (const x of [-.45, .45]) box(back, [x, 1.16, .034], [.045, 2.28, .022], angle)
  for (const y of [.08, 1.22, 2.28]) box(back, [0, y, .034], [.855, .048, .02], angle)
  for (const y of [.35, 1.15, 2]) rod(back, [.47, y - .06, .045], [.47, y + .06, .045], .016, angle)
  box(back, [-.3, 1.08, .036], [.2, .034, .024], angle)
  g.add(tag(back, 'lane-door'))
}
