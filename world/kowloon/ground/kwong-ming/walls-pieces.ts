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
import { leafBlade, leafFinishes, sprig } from './walls-plants'
import { fanCage } from './walls-fan-cage'

// Walls, doors and balcony pieces built from P25, P46 and P43. Each faces +z with its back on a wall.
// Positions are inferred; the chalk number is copied from the photo's door as a plain tally.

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

// A chalk line through [x, y, ...]: grains scattered across its width, heavier at the sides, skipping on rust.
function chalk(c: CanvasRenderingContext2D, r: () => number, p: number[], wide: number) {
  for (let i = 0; i + 3 < p.length; i += 2) {
    const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], len = Math.hypot(dx, dy) || 1
    for (let n = 0; n < wide * len * .5; n++) {
      const t = r(), side = r() < .6 ? (r() < .5 ? -1 : 1) * (.2 + r() * .3) : (r() - .5) * .7
      c.fillStyle = 'rgba(218,218,206,' + (.25 + r() * .65) + ')'
      c.fillRect(p[i] + dx * t - dy / len * side * wide, p[i + 1] + dy * t + dx / len * side * wide, 1 + r() * 2, 1 + r() * 2)
    }
  }
}

// The plate door with three flat bars, chalk tally, torn paper and worn step (P25).
export function plateDoor() {
  const o = new T.Group()
  const plate = scanned('rusty_metal_02', '#2e2b2a', 1)
  const angle = scanned('rusty_metal_02', '#4c4440', .6)
  const jamb = painted('barecement', '#2e2c29', .9)
  box(o, [0, 1.16, .012], [.94, 2.28, .024], plate)
  for (const x of [-.45, .45]) box(o, [x, 1.16, .034], [.045, 2.28, .022], angle)
  for (const y of [.08, .77, 1.22, 1.7, 2.28]) {
    box(o, [0, y, .034], [.855, .048, .02], angle)
    box(o, [0, y + .027, .0452], [.855, .006, .003], '#8d8880')
    for (let x = -.38; x < .4; x += .19) rod(o, [x, y, .044], [x, y, .05], .008, angle, 8)
  }
  for (const [x, w] of [[-.56, .16], [.53, .1]]) box(o, [x, 1.2, .032], [w, 2.4, .064], jamb)
  box(o, [-.015, 2.37, .032], [.99, .12, .064], jamb)
  // A round conduit and a flat strip run down the near jamb.
  rod(o, [-.56, .02, .09], [-.56, 2.56, .09], .024, angle)
  rod(o, [-.505, .02, .072], [-.505, 2.4, .072], .008, '#1c1a18')
  for (const y of [.45, 1.35, 2.1]) box(o, [-.56, y, .09], [.075, .03, .062], angle)
  for (const y of [.35, 1.15, 2]) rod(o, [-.47, y - .06, .055], [-.47, y + .06, .055], .016, angle)
  // Latch and hasp.
  box(o, [-.34, 1.08, .032], [.14, .05, .016], angle)
  for (const x of [-.37, -.31]) rod(o, [x, 1.08, .03], [x, 1.08, .066], .007, '#8d887c')
  rod(o, [-.37, 1.08, .066], [-.31, 1.08, .066], .007, '#8d887c')
  // A brass padlock hangs through the hasp, and a welded gusset stiffens each corner of the leaf.
  const brass = new T.MeshStandardMaterial({ color: '#9a7a38', roughness: .4, metalness: .85 })
  const shackle = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 18), brass)
  shackle.position.set(-.34, 1.047, .068)
  o.add(shackle)
  box(o, [-.34, .998, .07], [.058, .056, .028], brass)
  for (const [x, y, turn] of [[-.42, .11, 0], [.42, .11, 1], [.42, 2.25, 2], [-.42, 2.25, 3]]) {
    const gusset = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(.13, 0), new T.Vector2(0, .13)]), { depth: .006, bevelEnabled: false }), angle)
    gusset.position.set(x, y, .044)
    gusset.rotation.z = turn * Math.PI / 2
    o.add(gusset)
    rod(o, [x + [1, -1, -1, 1][turn] * .03, y + [1, 1, -1, -1][turn] * .03, .044], [x + [1, -1, -1, 1][turn] * .03, y + [1, 1, -1, -1][turn] * .03, .057], .008, '#8d887c', 8)
  }
  // A New Year wish on red paper across the head of the frame.
  const wish = pastedPaper(.5, .1, 4107, '#a8342a', c => {
    c.fillStyle = '#e8c56a'; c.font = 'bold 74px KaiTi,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u5b89\u5e73\u5165\u51fa'].forEach((ch, i) => c.fillText(ch, 74 + i * 122, 54))
  })
  wish.position.set(-.02, 2.37, .066)
  o.add(wish)
  // The collector's chalk: a flat number over two more, then months counted off in five-stroke characters.
  decal(o, [-.27, 1.95, .0462], .26, .44, 520, 880, c => {
    const r = random(4101)
    const glyph: Record<string, number[][]> = {
      '0': [[30, 4, 8, 22, 4, 62, 16, 94, 40, 96, 52, 66, 52, 26, 30, 4]], '1': [[12, 22, 34, 4, 30, 96]], '2': [[8, 22, 26, 4, 48, 14, 46, 38, 6, 94, 54, 90]],
      '4': [[40, 4, 4, 66, 58, 62], [42, 34, 38, 98]], '6': [[42, 4, 14, 36, 6, 76, 24, 96, 48, 84, 44, 58, 24, 52, 10, 66]],
    }
    const write = (text: string, x: number, y: number, k: number) => [...text].forEach((ch, i) => { for (const line of glyph[ch]) chalk(c, r, line.map((v, n) => n % 2 ? y + v * k : x + (i * 68 + v) * k), 11) })
    write('2', 206, 40, 1.45)
    chalk(c, r, [110, 224, 250, 214, 400, 202], 10)
    write('46', 168, 262, 1.45)
    chalk(c, r, [106, 454, 260, 440, 410, 434], 10)
    write('104', 112, 490, 1.45)
  })
  decal(o, [.05, 1.5, .0462], .42, .15, 840, 300, c => {
    const r = random(4102)
    // \u6b63 is one stroke a month: two filled and the third begun.
    const strokes = [[10, 22, 190, 12], [100, 20, 96, 250], [102, 130, 178, 124], [42, 140, 40, 250], [4, 258, 200, 244]]
    for (const [i, count] of [5, 5, 3].entries()) for (const [x0, y0, x1, y1] of strokes.slice(0, count))
      chalk(c, r, [40 + i * 270 + x0, 16 + y0, 40 + i * 270 + (x0 + x1) / 2 + (r() - .5) * 12, 16 + (y0 + y1) / 2 + (r() - .5) * 12, 40 + i * 270 + x1, 16 + y1], 9)
  })
  // What is left of a pasted notice: paste stains, a ragged fibrous remnant and two corners still stuck.
  decal(o, [.24, 1.93, .0285], .24, .34, 480, 680, c => {
    const r = random(4103)
    const scrap = (pts: number[][], tone: string) => {
      const edge: number[][] = []
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length], n = Math.ceil(Math.hypot(nx - x, ny - y) / 9)
        for (let k = 0; k < n; k++) edge.push([x + (nx - x) * k / n + (r() - .5) * 13, y + (ny - y) * k / n + (r() - .5) * 13])
      })
      const trace = (dx: number, dy: number) => { c.beginPath(); for (const [x, y] of edge) c.lineTo(x + dx, y + dy); c.closePath() }
      c.fillStyle = 'rgba(14,10,8,.5)'; trace(4, 6); c.fill()
      c.fillStyle = '#d2cab2'; trace(0, 0); c.fill()
      c.fillStyle = tone; trace(2, 3); c.fill()
      c.save(); trace(0, 0); c.clip()
      c.fillStyle = 'rgba(44,32,24,.6)'
      for (let y = 64; y < 620; y += 34) for (let x = 60; x < 420; x += 28) if (r() < .75) for (let k = 0; k < 4; k++) c.fillRect(x + r() * 14, y + r() * 16, 3 + r() * 12, 2 + r() * 3)
      for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(96,66,34,' + r() * .3 + ')'; c.fillRect(r() * 480, r() * 680, 2 + r() * 20, 2 + r() * 9) }
      c.restore()
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = 'rgba(150,132,98,' + (.08 + r() * .2) + ')'; c.beginPath(); c.ellipse(60 + r() * 360, 60 + r() * 520, 8 + r() * 46, 6 + r() * 34, r() * 3, 0, 7); c.fill() }
    scrap([[60, 40], [390, 52], [352, 170], [420, 250], [300, 300], [318, 470], [210, 380], [150, 420], [132, 262], [48, 210]], '#b3ab93')
    scrap([[70, 560], [160, 600], [120, 640], [58, 636]], '#a8a08a')
    scrap([[350, 590], [420, 566], [428, 646], [372, 640]], '#aaa28c')
  })
  stains(o, [0, 1.16, .0262], .9, 2.26, 4104, ['70,44,28', '10,8,8', '110,104,96'], 70, .4)
  stains(o, [0, .3, .0465], .94, .56, 4105, ['18,14,10', '96,74,50'], 90, .5)
  // Rust blooms where the paint has gone: thickest low down and under each bar, bleeding downward.
  decal(o, [0, 1.16, .0266], .9, 2.26, 256, 640, c => {
    const q = random(4107)
    for (let i = 0; i < 150; i++) {
      const x = q() * 256, bar = [.08, .77, 1.22, 1.7][i % 4], y = i < 90 ? (2.29 - bar) / 2.26 * 640 + q() * q() * 50 : 640 - q() * q() * 240, R = 2 + q() * q() * 15
      // Each bloom is a ragged crust of fine flakes, not a round spot.
      for (let k = 0; k < R * 14; k++) { const a = q() * 6.3, d = q() * R * (1 + .7 * Math.sin(a * 3 + i)); c.fillStyle = ['rgba(128,62,26,.45)', 'rgba(70,36,20,.5)', 'rgba(160,90,40,.32)'][k % 3]; c.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * .7, 1 + q() * 2, 1 + q() * 2.5) }
      const run = c.createLinearGradient(0, y, 0, y + 20 + q() * 70); run.addColorStop(0, 'rgba(112,56,24,.45)'); run.addColorStop(1, 'rgba(112,56,24,0)'); c.fillStyle = run; c.fillRect(x, y, 1 + q() * 3, 90)
    }
  })
  decal(o, [.02, .0915, .09], 1.0, .13, 256, 64, c => {
    const f = c.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(6,5,4,.85)'); f.addColorStop(1, 'rgba(6,5,4,0)')
    c.fillStyle = f; c.fillRect(0, 0, 256, 64)
  }).rotation.x = -Math.PI / 2
  // No tube of its own: the barber's, next door, lights this step.
  const step = painted('barecement', '#8a857c', .8)
  box(o, [.02, .045, .075], [1.16, .09, .15], step)
  const r = random(4106)
  for (let i = 0; i < 16; i++) box(o, [-.54 + r() * 1.1, .09, .06 + r() * .08], [.02 + r() * .08, .008 + r() * .012, .015 + r() * .04], step).rotation.y = r() * 3
  return o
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
    c.fillStyle = '#bcaa88'; c.fillRect(0, 0, 256, 256)
    // Coarse stone in the mix, each with a shadowed side, then sand and pits.
    for (let i = 0; i < 260; i++) {
      const x = q() * 256, y = q() * 256, a = 2 + q() * q() * 12, b = a * (.5 + q() * .5), turn = q() * 3
      for (const [dy, fill] of [[2, 'rgba(36,28,18,.6)'], [0, ['#8c8474', '#cfc4a8', '#6e6454', '#a49478'][i % 4]]] as const) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y + dy, a, b, turn, 0, 7); c.fill() }
    }
    for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(40,30,18,.45)' : 'rgba(240,232,206,.35)'; c.fillRect(q() * 256, q() * 256, 1 + q() * 2, 1 + q() * 2) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, vertexColors: true, roughness: 1 })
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
    return { x: -half + (i + .1 + q() * .8) * wide / 4, y: low ? foot + b * .45 : -.175 + q() * .045, a: .05 + q() ** 2 * .23, b, deep: .032 + q() * .016 }
  })
  const chips = Array.from({ length: 2 }, (_, i) => ({ x: -half + (i + .2 + q() * .6) * half, y: step, a: .025 + q() * .05, b: .022, deep: .022 }))
  const hollow = (x: number, v: number, list: typeof breaks) => {
    let depth = 0
    for (const p of list) {
      const d = Math.hypot((x - p.x) / p.a, (v - p.y) / p.b) + noise(x, v, .045) * .9 + noise(x, v, .016) * .45
      if (d < 1) depth = Math.max(depth, p.deep * T.MathUtils.smoothstep(1 - d, 0, .22) * (1 + noise(x, v, .026) * .7 + noise(x, v, .011) * .35))
    }
    return depth
  }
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
    tint.setScalar(1 - Math.min(.5, p.depth * 9)).lerp(rust, T.MathUtils.clamp((noise(p.x, p.v, .06) + .12) * 1.6, 0, .75))
    if (p.depth < .004) tint.setRGB(1.05, 1.02, .96)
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

// Two floors of an open stair landing: cast slabs, a pale pier, the underside of the flight above and X-braced rail (P46).
export function stairLandings() {
  const o = new T.Group()
  const slab = scanned('cracked_concrete_wall', '#e4d8b4', 1.3)
  const pier = new T.MeshStandardMaterial({ map: painted('plaster').map, color: '#fff8e0', emissive: '#807a60', emissiveIntensity: .14, roughness: .95 })
  const soffit = new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 256, c => {
    const q = random(4603)
    c.fillStyle = '#c8b27c'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) { const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 60, s = c.createRadialGradient(x, y, 0, x, y, R); s.addColorStop(0, i % 3 ? 'rgba(96,76,40,.22)' : 'rgba(240,226,180,.3)'); s.addColorStop(1, 'rgba(150,130,80,0)'); c.fillStyle = s; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 2200; i++) { c.fillStyle = i % 2 ? 'rgba(60,48,26,.25)' : 'rgba(250,240,205,.3)'; c.fillRect(q() * 256, q() * 256, 1.5, 1.5) }
  }) })
  const coat = canvasMap(64, 512, c => {
    const q = random(4604)
    c.fillStyle = '#c4bd92'; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 140; i++) {
      const x = q() * 64, y = q() * 512, R = 1 + q() * q() * 9
      for (const [fill, k] of [['#8c5a30', 1.5], [i % 3 ? '#4c2a14' : '#66391a', 1]] as const) { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, R * k, R * k * (1 + q() * 2), 0, 0, 7); c.fill() }
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(56,42,20,.45)' : 'rgba(240,232,196,.3)'; c.fillRect(q() * 64, q() * 512, 1.5, 1 + q() * 7) }
  })
  coat.wrapS = coat.wrapT = T.RepeatWrapping
  const rail = new T.MeshStandardMaterial({ map: coat, bumpMap: coat, bumpScale: 1.5, roughness: .55, metalness: .3 })
  const step = new T.MeshStandardMaterial({ map: painted('barecement').map, color: '#c8bc9c', emissive: '#6a6048', emissiveIntensity: .16, roughness: .95 })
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
    for (let k = 0; k < 24; k++) box(o, [-1.3 + r() * .28, y + r() * 2.3, .161], [.012 + r() * .03, .015 + r() * r() * .08, .004], ['#5c5440', '#8a8066', '#3c3628'][k % 3]).rotation.z = (r() - .5) * .8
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
    o.add(flight)
    box(o, [.72, y + 1.2, .02], [.76, 2.34, .012], painted('plaster', '#6e6856', 1.2))
    box(o, [.9, y + 1.66, .03], [.3, 1.3, .012], '#14120e')
    // The next flight climbs behind the rail on the right.
    for (let i = 0; i < 8; i++) {
      box(o, [.72, y + .07 + i * .14, .3 - i * .033], [.74, .035, .08], step)
      box(o, [.72, y + i * .07 + .005, .27 - i * .033], [.74, i * .14 + .1, .02], new T.MeshStandardMaterial({ map: painted('stairplaster').map, color: '#a8a088', emissive: '#56503c', emissiveIntensity: .2, roughness: .95 }))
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
    for (let i = 0; i <= 20; i++) rod(o, [-1.31 + i * .131, y, z], [-1.31 + i * .131, hi, z], i % 4 ? .009 : .016, rail, 8)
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
  for (let i = 0; i < 11; i++) {
    const x = -1.2 + i * .235 + (r() - .5) * .05, h = .13 + r() * .1
    const pot = new T.Mesh(new T.CylinderGeometry(.085, .062, h, 12), clay)
    pot.position.set(x, 5.44 + h / 2 + .006, .6); o.add(pot)
    for (let k = 0; k < 26; k++) {
      const leaf = box(o, [x + (r() - .5) * .24, 5.44 + h + r() * r() * .42, .6 + (r() - .5) * .18], [.02 + r() * .05, .008, .03 + r() * .03], ['#4d6428', '#64762e', '#36501f', '#7a8038'][k % 4])
      leaf.rotation.set(r() * 3, r() * 3, r() * 3)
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

// What a household leaves on a shelf from x0 to x1: tins, jars with lids, bottles, stacked bowls, boxes and folded cloth.
function household(o: T.Object3D, r: () => number, x0: number, x1: number, y: number) {
  const made = (color: string, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const tins = ['#8a7f68', '#7a3c2c', '#3c5a60', '#9a8a4c'].map(c => made(c, .45, .5)), glass = ['#3c5a3c', '#6a4420', '#98a8a0'].map(c => made(c, .12, .2))
  const bowl = made('#b8b4a4', .3), card = made('#8a6c48', .95), lid = made('#8c2c20', .4, .4)
  const turned = (profile: number[][], m: T.Material, x: number, z: number) => {
    const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 12), m)
    mesh.position.set(x, y, z); o.add(mesh)
  }
  for (let x = x0 + .05; x < x1 - .04; x += .085 + r() * .06) {
    const z = .14 + r() * .12, kind = Math.floor(r() * 5), h = .07 + r() * .1, w = .028 + r() * .018
    if (kind === 0) { turned([[0, 0], [w, 0], [w, h], [w * .9, h + .004], [0, h + .004]], tins[Math.floor(r() * 4)], x, z); turned([[w * 1.03, h * .25], [w * 1.03, h * .72]], card, x, z) }
    else if (kind === 1) { turned([[0, 0], [w, 0], [w * 1.08, h * .3], [w, h * .55], [w * .34, h * .75], [w * .3, h * 1.15], [0, h * 1.15]], glass[Math.floor(r() * 3)], x, z) }
    else if (kind === 2) for (let k = 0; k < 3; k++) turned([[0, k * .022], [w * .8, k * .022], [w * 1.7, k * .022 + .03], [w * 1.55, k * .022 + .032], [0, k * .022 + .012]], bowl, x, z)
    else if (kind === 3) { turned([[0, 0], [w * 1.2, 0], [w * 1.3, h * .7], [w, h * .82], [0, h * .82]], glass[2], x, z); turned([[0, h * .82], [w, h * .82], [w, h * .95], [0, h * .95]], lid, x, z) }
    else {
      const wide = .07 + r() * .05
      box(o, [x, y + h * .3, z], [wide, h * .6, .09], card).rotation.y = (r() - .5) * .5
      box(o, [x, y + h * .6 + .012, z], [wide * .9, .024, .085], ['#54405c', '#7c8490', '#a08878'][Math.floor(r() * 3)]).rotation.y = (r() - .5) * .4
    }
  }
}

// A green cage with three round-headed bays, a shelf of pots and washing (P43).
export function archedCage() {
  const o = new T.Group()
  const green = painted('grimycream', '#e4ffff', .5), rusty = scanned('rusty_metal_02', '#b08a70', .4)
  const r = random(4301)
  const W = 3.04, D = .56, z = D
  const room = canvasMap(384, 256, c => {
    c.fillStyle = '#15100c'; c.fillRect(0, 0, 384, 256)
    c.fillStyle = '#3c2418'; c.fillRect(0, 60, 130, 196)
    for (let i = 0; i < 200; i++) { c.fillStyle = i % 4 ? 'rgba(0,0,0,.4)' : ['rgba(160,80,44,.5)', 'rgba(180,150,110,.3)', 'rgba(70,90,120,.4)'][i % 3]; c.fillRect(r() * 384, r() * 256, 3 + r() * 22, 4 + r() * 34) }
  })
  const back = new T.Mesh(new T.PlaneGeometry(W, 2.06), new T.MeshStandardMaterial({ map: room, roughness: 1 }))
  back.position.set(0, 1.07, .012); o.add(back)
  // Blue door at the right, pale board lining along the foot.
  box(o, [1.12, .72, .036], [.56, 1.36, .03], new T.MeshStandardMaterial({ map: painted('teal').map, color: '#a8b8f0', emissive: '#2a3a70', emissiveIntensity: .25, roughness: .8 }))
  // Green cupboard and pale tins beside the door.
  box(o, [.93, .34, z - .14], [.36, .6, .1], new T.MeshStandardMaterial({ map: painted('teal').map, color: '#8ac8a8', emissive: '#1c4a38', emissiveIntensity: .25 }))
  for (const [x, y] of [[-1.3, .2], [-1.3, .46], [-1.16, .2]]) rod(o, [x, y, z - .12], [x, y + .2, z - .12], .075, painted('grimycream', '#c8b0a0', .3), 12)
  for (const x of [.98, 1.26]) box(o, [x, .72, .055], [.2, 1.18, .008], painted('teal', '#5c74aa', .9))
  for (let i = 0; i < 17; i++) {
    const h = .5 + (i > 8 && i < 13 ? .1 : 0) + r() * .04
    box(o, [-1.12 + i * .112, h / 2 + .06, z - .09 + r() * .01], [.108, h, .018], new T.MeshStandardMaterial({ map: painted('grimycream').map, color: ['#ffe4b0', '#f2d29c', '#fff0c8'][i % 3], emissive: '#c09a68', emissiveIntensity: .3, roughness: .9 }))
  }
  // Nails and a damp tide on the lining; the door has ledges and a knob, the cupboard two leaves.
  for (let i = 0; i < 17; i++) for (const y of [.14, .42]) rod(o, [-1.12 + i * .112, y, z - .08], [-1.12 + i * .112, y, z - .068], .005, '#4a3424', 6)
  stains(o, [-.22, .29, z - .066], 1.88, .52, 4303, ['90,62,34', '50,38,24'], 26, .35).rotation.z = Math.PI
  for (const y of [.14, .74, 1.3]) box(o, [1.12, y, .058], [.54, .045, .012], '#4a5688')
  rod(o, [.9, .72, .05], [.9, .72, .09], .016, '#b09a60', 8)
  box(o, [.93, .34, z - .087], [.008, .58, .004], '#1c3a2c')
  for (const x of [.89, .97]) rod(o, [x, .36, z - .09], [x, .36, z - .07], .01, '#c8b890', 8)
  // A blue checked curtain and household clutter fill the back.
  const check = canvasMap(128, 160, c => {
    c.fillStyle = '#5a6c9c'; c.fillRect(0, 0, 128, 160)
    for (let x = 0; x < 128; x += 16) { c.fillStyle = 'rgba(214,218,232,.45)'; c.fillRect(x, 0, 5, 160) }
    for (let y = 0; y < 160; y += 16) { c.fillStyle = 'rgba(20,26,60,.45)'; c.fillRect(0, y, 128, 5) }
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(16,14,20,.3)'; c.fillRect(r() * 128, r() * 160, 3, 5) }
  })
  box(o, [.68, .92, .08], [.44, .9, .012], new T.MeshStandardMaterial({ map: check, emissive: '#ffffff', emissiveMap: check, emissiveIntensity: .12 }))
  household(o, r, -1.45, -.75, .69)
  household(o, r, -.6, .5, .69)
  household(o, r, -1.45, -.75, 1.02)
  household(o, r, -.6, .5, 1.02)
  for (const y of [.67, 1.01]) box(o, [-.45, y, .2], [2.1, .02, .26], '#4a3a2c')
  // Floor slab, rusty drip edge and a low hood.
  box(o, [0, -.02, D / 2 + .02], [W + .14, .12, D + .06], painted('barecement', '#4a4438', 1))
  box(o, [0, -.065, D + .056], [W + .12, .035, .012], rusty)
  box(o, [0, 2.16, D / 2 + .03], [W + .16, .05, D + .1], rusty)
  const bar = (a: XYZ, b: XYZ, rad = .009, m: T.Material = green) => rod(o, a, b, rad, m, 6)
  for (let i = 0; i <= 26; i++) { const x = -W / 2 + i * W / 26; bar([x, .04, z], [x, 2.08, z], .0085) }
  for (const x of [-W / 2, -.5, .52, W / 2]) box(o, [x, 1.07, z + .008], [.045, 2.1, .03], green)
  for (const y of [.06, .56, .66, 1.12, 2.08]) box(o, [0, y, z + .012], [W + .04, y === .56 || y === .66 ? .022 : .038, .022], green)
  for (const [a, b] of [[-W / 2, -.5], [-.5, .52], [.52, W / 2]]) {
    const mid = (a + b) / 2, half = (b - a) / 2 - .03
    const arc = (drop: number, rad: number) => wire(o, Array.from({ length: 13 }, (_, i) => {
      const t = i / 12 * Math.PI
      return [mid - Math.cos(t) * (half - drop), 1.56 + Math.sin(t) * (.47 - drop), z + .022] as XYZ
    }), rad, green)
    arc(0, .017); arc(.1, .009)
    bar([a, 1.56, z + .02], [b, 1.56, z + .02], .011)
    for (let x = a + .11; x < b - .05; x += .2) {
      const ring = new T.Mesh(new T.TorusGeometry(.045, .007, 5, 14), green)
      ring.position.set(x, 1.46, z + .022); o.add(ring)
    }
    // Scrolls in the spandrels.
    for (const s of [-1, 1]) {
      const ring = new T.Mesh(new T.TorusGeometry(.065, .007, 5, 14, 5), green)
      ring.position.set(mid + s * (half - .09), 1.95, z + .022); o.add(ring)
    }
  }
  for (let x = -W / 2; x < W / 2 - .1; x += W / 26 * 2) {
    bar([x, .08, z + .006], [x + W / 13, .55, z + .006], .006)
    bar([x + W / 13, .08, z + .006], [x, .55, z + .006], .006)
  }
  for (const x of [-W / 2, W / 2]) {
    for (const y of [.06, .62, 1.12, 2.08]) bar([x, y, .02], [x, y, z], .014)
    for (let k = 1; k < 4; k++) bar([x, .06, k * D / 4], [x, 2.08, k * D / 4])
  }
  stains(o, [0, 1.07, z - .1], W, 2, 4302, ['120,70,36', '40,30,20'], 24, .25)
  // Shelf of pots, a plant trailing above and a small red lamp.
  box(o, [.1, 1.19, z + .07], [1.16, .025, .15], rusty)
  const clays = ['#c8704c', '#a8603e', '#b98468', '#8c5640', '#4e6a62'].map(color => new T.MeshStandardMaterial({ map: painted('barecement').map, color, emissive: color, emissiveIntensity: .07, roughness: color === '#4e6a62' ? .35 : .92 }))
  const soil = new T.MeshStandardMaterial({ color: '#2a1e14', roughness: 1 })
  for (const [x, h, wide, tone, grown] of [[-.37, .2, .095, 0, 1], [-.15, .16, .078, 2, 2], [.08, .22, .105, 1, 0], [.3, .12, .09, 4, 2], [.52, .17, .072, 3, 1]] as const) {
    const pot = new T.Mesh(new T.LatheGeometry([[0, 0], [.62, 0], [.94, .32], [1, .62], [.8, .9], [.92, .93], [.92, 1], [.8, 1], [.76, .86]].map(([a, b]) => new T.Vector2(a * wide, b * h)), 18), clays[tone])
    pot.position.set(x, 1.205, z + .08); o.add(pot)
    const earth = new T.Mesh(new T.CircleGeometry(wide * .77, 14).rotateX(-Math.PI / 2), soil)
    earth.position.set(x, 1.205 + h * .88, z + .08); o.add(earth)
    // Lime bloom and green damp creep up from the saucerless foot.
    for (let k = 0; k < 14; k++) { const a = -1.4 + r() * 2.8, y = r() * r() * h * .5; box(o, [x + Math.sin(a) * wide * (.66 + y / h * .5), 1.21 + y, z + .08 + Math.cos(a) * wide * (.66 + y / h * .5)], [.008 + r() * .014, .006 + r() * .016, .003], k % 3 ? '#b8ac98' : '#46523a').rotation.y = a }
    if (grown === 1) sprig(o, r, x, 1.205 + h * .88, z + .08, 26, .2, .06)
    if (grown === 2) sprig(o, r, x, 1.205 + h * .88, z + .08, 14, .08, .035)
  }
  const leaves = leafFinishes()
  for (let k = 0; k < 150; k++) {
    const leaf = new T.Mesh(leafBlade, leaves[k % 3])
    leaf.position.set(.26 + (r() - .5) * .44, 1.72 + (r() - .5) * .36, z - .08 + (r() - .5) * .12)
    leaf.rotation.set((r() - .5) * 2.2, (r() - .5) * 2.2, r() * 6.3); leaf.scale.setScalar(.035 + r() * .025); o.add(leaf)
  }
  for (let k = 0; k < 18; k++) { const x = -1.05 + k * .072, y = 2.06 - k * .034; wire(o, [[x, y, z + .045], [x + (r() - .5) * .2, y - r() * .2, z + .05]], .004, '#3a281a') }
  wire(o, [[-1.1, 2.1, z + .04], [-.6, 1.86, z + .06], [-.1, 1.62, z], [.2, 1.55, z - .08]], .01, '#4a3420')
  box(o, [.48, 2.0, z + .06], [.08, .13, .08], new T.MeshStandardMaterial({ color: '#b8301c', emissive: '#801808', emissiveIntensity: .6 }))
  // Washing hung just inside the bars.
  const cloth = (x: number, y: number, w: number, h: number, color: string, depth = z - .16) => {
    const g = new T.PlaneGeometry(w, h, 10, 8), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w, v = p.getY(i) / h + .5
      p.setXYZ(i, p.getX(i) * (.82 + .18 * v), p.getY(i) + (v === 0 ? (r() - .5) * .16 : v === 1 ? -Math.abs(u) * .09 : 0), Math.sin(u * 17 + x * 9) * .022 * (1.2 - v))
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: painted('sacking').map, color, side: T.DoubleSide, roughness: 1, emissive: color, emissiveIntensity: .1 }))
    m.position.set(x, y - h / 2, depth); o.add(m)
  }
  // Small scrolls fill the head of the cage between the bars.
  for (let x = -W / 2 + .06; x < W / 2; x += W / 26) for (const [y, a] of [[1.78, 0], [1.99, Math.PI]] as const) {
    const curl = new T.Mesh(new T.TorusGeometry(.038, .0045, 4, 10, 4.4), green)
    curl.position.set(x, y, z + .018); curl.rotation.z = a; o.add(curl)
  }
  for (const [x, w, h, c] of [[-.9, .26, .5, '#f0b0a0'], [-.62, .34, .72, '#e8a896'], [.62, .2, .56, '#d89884'], [.84, .26, .7, '#ecc4ac'], [1.36, .14, .7, '#c8a4a8']] as const) {
    cloth(x, 1.68, w, h, c)
    // Sleeves hang out from the shoulders.
    for (const s of [-1, 1]) cloth(x + s * w * .56, 1.66, w * .3, h * .46, c, z - .165)
    wire(o, [[x - .04, 1.7, z - .16], [x, 1.76, z - .16], [x + .04, 1.7, z - .16]], .004, '#6a665c')
  }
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
