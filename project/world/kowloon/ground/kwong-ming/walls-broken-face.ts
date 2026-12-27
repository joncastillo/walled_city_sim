import * as T from 'three'
import { random, wire, type XYZ } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'

// Concrete whose cover has been thrown off by rusting bars, modelled as real hollows, with the bars and the painted
// wear that go with it. Used by the stair landings' slab edges and piers (walls-pieces.ts).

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

export type Break = { x: number, y: number, a: number, b: number, deep: number }
// One flat run of the face, from one height to another, at depth z, with the breaks that reach it.
type Run = { from: number, to: number, z: number, breaks: Break[], limit: number }

// The front of a concrete member as one skin over its core, standing from the core out to each run's plane: front,
// ends, top and underside. Where cover has been thrown off, the break is a real hollow with a ragged outline and a
// rough floor. `skin` is paint and dirt laid over the sound part of the front, one picture for the whole face.
export function brokenFace(o: T.Object3D, at: XYZ, half: number, core: number, runs: Run[], seed: number, finish: {
  sound: T.Material, broken: T.Material, skin: T.Texture, uv?: (x: number, v: number) => [number, number], cell?: number, rough?: number
}) {
  const [cx, y, cz] = at, wide = half * 2, noise = lumps(seed)
  const foot = runs[0].from, top = runs[runs.length - 1].to
  const hollow = (x: number, v: number, list: Break[]) => {
    let depth = 0
    for (const p of list) {
      const d = Math.hypot((x - p.x) / p.a, (v - p.y) / p.b) + (noise(x, v, .045) * .9 + noise(x, v, .016) * .45) * (finish.rough ?? 1)
      if (d < 1) depth = Math.max(depth, p.deep * T.MathUtils.smoothstep(1 - d, 0, .13) * (1 + noise(x, v, .03) * .3 + noise(x, v, .012) * .12))
    }
    return depth
  }
  const every = runs.flatMap(run => run.breaks)
  const cell = (finish.cell ?? .011) * (tier === 'low' ? 2 : 1)
  const columns = Math.round(wide / cell)
  const split = (from: number, to: number) => { const n = Math.max(2, Math.round((to - from) / cell)); return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n) }
  // Only the rows by a break need to be close set. Away from them, one in six will do.
  const near = (v: number, run: Run) => run.breaks.some(p => Math.abs(v - p.y) < p.b * 1.7 + .02)
  const needed = (run: Run) => split(run.from, run.to).filter((v, i, all) => i % 6 === 0 || i === all.length - 1 || near(v, run))
  // Rows up the face: where one run steps to the next, the row is there twice, once on each plane.
  const rows = runs.flatMap(run => needed(run).map(v => [v, run] as const))
  type Point = { x: number, v: number, z: number, depth: number }
  const grid: Point[][] = rows.map(([row, run], j) => Array.from({ length: columns + 1 }, (_, i) => {
    // Points are shaken off the grid so that a break's edge is ragged and not stepped. The arrises stay true.
    const straight = wide * i / columns - half, inner = rows[j - 1]?.[1] === run && rows[j + 1]?.[1] === run
    const x = straight + (i > 0 && i < columns ? noise(straight, row + j, .007) * cell * 1.1 : 0)
    const v = row + (inner ? noise(straight + 7, row, .007) * cell * 1.1 : 0), depth = hollow(x, v, run.breaks)
    return { x, v, z: run.z - Math.min(depth, run.limit), depth }
  }))
  const sheet = () => ({ at: [] as number[], uv: [] as number[], color: [] as number[] })
  const sound = sheet(), raw = sheet(), skin = sheet()
  const tint = new T.Color(), rust = new T.Color('#b0663a')
  const push = (s: ReturnType<typeof sheet>, p: Point, [u, w]: [number, number], lift = 0) => {
    s.at.push(cx + p.x, y + p.v, cz + p.z + lift); s.uv.push(u, w)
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
      for (const p of tri) {
        const x = front ? p.x : p.x + p.z, v = front ? p.v : p.v + p.z
        if (bare) push(raw, p, [x / .3, v / .3])
        else push(sound, p, finish.uv?.(x, v) ?? [x / 1.3, v / 1.3])
      }
      // Paint and runs lie on what is left of the face, never across a break.
      if (front && !bare) for (const p of tri) push(skin, p, [(p.x + half) / wide, (p.v - foot) / (top - foot)], .0015)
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
    if (!s.at.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(s.at, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(s.uv, 2))
    if (coloured) g.setAttribute('color', new T.Float32BufferAttribute(s.color, 3))
    g.computeVertexNormals()
    o.add(new T.Mesh(g, m))
  }
  add(sound, finish.sound); add(raw, finish.broken, true)
  add(skin, new T.MeshStandardMaterial({ map: finish.skin, transparent: true, depthWrite: false, roughness: .9 }))
}

// A reinforcing bar gone to rust: the scale swells it unevenly, so it is never a clean round rod.
export function rebar(o: T.Object3D, points: XYZ[], radius: number, m: T.Material, seed: number) {
  const bar = wire(o, points, radius, m), noise = lumps(seed)
  const { position, normal } = bar.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), v = position.getY(i), z = position.getZ(i)
    const swell = radius * (noise(x + z, v, .018) * .8 + noise(x - z, v, .006) * .5)
    position.setXYZ(i, x + normal.getX(i) * swell, v + normal.getY(i) * swell, z + normal.getZ(i) * swell)
  }
  bar.geometry.computeVertexNormals()
}

// A run of dirty water or rust wanders and thins as it goes, built from soft overlapping dabs.
export function trickle(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, long: number, wide: number, tone: string, strength: number) {
  for (let d = 0; d < long && y + d < c.canvas.height; d += 2) {
    const left = 1 - d / long
    x += (q() - .5) * 2.4
    for (const [k, share] of [[2.2, .25], [1, .7]]) { c.fillStyle = 'rgba(' + tone + ',' + strength * share * left * (.6 + q() * .4) + ')'; c.beginPath(); c.ellipse(x, y + d, Math.max(.6, wide * k * (.4 + left * .6)), 2.2, 0, 0, 7); c.fill() }
  }
}

// The outline of a flake of paint or limewash: torn, with bites out of it, never a ring of circles.
export function ragged(c: CanvasRenderingContext2D, q: () => number, x: number, y: number, rx: number, ry: number) {
  let drift = 1
  c.beginPath()
  for (let i = 0; i < 46; i++) {
    const turn = i / 46 * Math.PI * 2
    drift = T.MathUtils.clamp(drift + (q() - .5) * .42, .45, 1.3)
    const out = drift * (.82 + q() * .36)
    c.lineTo(x + Math.cos(turn) * rx * out, y + Math.sin(turn) * ry * out)
  }
  c.closePath()
}
