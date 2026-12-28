import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { face, smooth, type Point, type Side } from './face'
import { bare, broken } from './finishes'
import { noise } from './noise'

// A wet cement damp course seen close to: an uneven trowelled face with thickness, a ragged top edge, pieces broken
// out to the rubble behind, algae and black damp at the foot and a salt bloom above it. Damage is invented.
const tile = .9

// Draws at x and again one width to each side, so that the tile joins itself.
const wrapped = (width: number, x: number, draw: (x: number) => void) => { for (const k of [-width, 0, width]) draw(x + k) }

function blot(c: CanvasRenderingContext2D, x: number, y: number, size: number, rgb: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
}

// The canvas runs one tile along the wall and from the foot (bottom) to the top of the course.
function paint(c: CanvasRenderingContext2D, soft = false) {
  const r = random(1511), { width: W, height: H } = c.canvas
  c.fillStyle = '#918a7b'; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 150; i++) {
    const y = r() * H, size = 8 + r() * 42, light = i % 3 === 0, alpha = .14 + r() * .2
    wrapped(W, r() * W, x => blot(c, x, y, size, light ? '188,178,156' : '66,55,40', alpha))
  }
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 3 ? `rgba(46,38,28,${.2 + r() * .4})` : `rgba(212,203,184,${.2 + r() * .35})`
    const size = .7 + r() * r() * 2.6
    c.fillRect(r() * W, r() * H, size, size)
  }
  // Black wet band, its upper edge wandering where the water has crept. Seen close, it has no line to it: the wet
  // fades up through the grain in tongues and blots.
  for (let x = 0; soft && x < W; x += 2) {
    const top = H * (.34 + .34 * noise(x / 37, 3) + .12 * noise(x / 9, 8))
    const g = c.createLinearGradient(0, top, 0, H)
    g.addColorStop(0, 'rgba(44,34,22,0)'); g.addColorStop(.45, 'rgba(42,35,23,.4)'); g.addColorStop(1, 'rgba(16,15,9,.8)')
    c.fillStyle = g; c.fillRect(x, top, 2, H - top)
  }
  if (soft) for (let i = 0; i < 420; i++) {
    const y = H * (.36 + .5 * r()), size = 2 + r() * r() * 17, pale = i % 5 === 0
    wrapped(W, r() * W, x => blot(c, x, y, size, pale ? '176,166,142' : '34,30,18', .12 + r() * .25))
  }
  for (let x = 0; !soft && x < W; x += 2) {
    const a = x / W * Math.PI * 2
    const top = H * (.64 + .09 * Math.sin(a * 2 + 1) + .05 * Math.sin(a * 5) + .025 * Math.sin(a * 13) + r() * .02)
    const g = c.createLinearGradient(0, top, 0, H)
    g.addColorStop(0, 'rgba(48,38,24,.5)'); g.addColorStop(.12, 'rgba(42,35,23,.34)'); g.addColorStop(1, 'rgba(16,15,9,.8)')
    c.fillStyle = g; c.fillRect(x, top, 2, H - top)
    // The salt the water leaves where it dries, crusted along that edge.
    for (let i = 0; i < 4; i++) {
      c.fillStyle = `rgba(218,212,196,${r() * r() * .8})`
      const size = .8 + r() * 2.6
      c.fillRect(x + r() * 2, top - r() * r() * H * .17, size, size)
    }
  }
  // Algae in the splash, thickest at the floor.
  for (let i = 0; i < 260; i++) {
    const y = H - r() * r() * H * .34, size = 2 + r() * 13, alpha = .18 + r() * .32
    wrapped(W, r() * W, x => blot(c, x, y, size, i % 3 ? '40,52,24' : '12,14,8', alpha))
  }
  // Shrinkage cracks running up from the foot and down from the top.
  // Close up, a painted line reads as drawn on, so that face goes without.
  for (let i = 0; i < (soft ? 0 : 6); i++) {
    let x = r() * W, y = i % 2 ? 0 : H
    const way = i % 2 ? 1 : -1, steps = 6 + Math.floor(r() * 10)
    const path = [[x, y]]
    for (let k = 0; k < steps; k++) path.push([x += (r() - .5) * 9, y += way * (4 + r() * 8)])
    for (const [shift, tone] of [[1.6, 'rgba(206,197,178,.45)'], [0, 'rgba(28,22,14,.8)']] as const) {
      c.strokeStyle = tone; c.lineWidth = 1.3; c.beginPath()
      for (const [px, py] of path) c.lineTo(px + shift, py)
      c.stroke()
    }
  }
}

// Green is read as roughness: dry and matt at the top, glossy where the foot stays wet.
function gloss(c: CanvasRenderingContext2D) {
  const r = random(1512), { width: W, height: H } = c.canvas
  const g = c.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, '#f2f2f2'); g.addColorStop(.55, '#dcdcdc'); g.addColorStop(1, '#666666')
  c.fillStyle = g; c.fillRect(0, 0, W, H)
  for (let i = 0; i < 50; i++) {
    const y = H * (.6 + r() * .4), size = 5 + r() * 22
    wrapped(W, r() * W, x => blot(c, x, y, size, '50,50,50', .5))
  }
}

const made = new Map<string, T.MeshStandardMaterial>()
function cement(tint: string, soft: boolean) {
  const key = tint + soft
  let material = made.get(key)
  if (material) return material
  const map = canvasMap(512, 192, c => paint(c, soft)), rough = canvasMap(256, 96, gloss)
  rough.colorSpace = T.NoColorSpace
  material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughnessMap: rough, roughness: 1, color: tint, vertexColors: true })
  made.set(key, material)
  return material
}

// from and to run along the face in metres, foot is the floor measured from the middle of the face. lift carries the
// whole course clear of anything already lying on the wall. closeUp is for a face a walker stands against: the top
// breaks in steps and runs out at the ends, more has fallen, and the holes are shaded under their upper edges.
export function dampCourse(wall: T.Mesh, side: Side, { from, to, foot, height, seed, lift = 0, tint = '#ffffff', closeUp = false }:
  { from: number, to: number, foot: number, height: number, seed: number, lift?: number, tint?: string, closeUp?: boolean }) {
  const f = face(wall, side), r = random(seed)
  const nu = Math.max(2, Math.round((to - from) / .013)), nv = Math.max(3, Math.round(height / .013))
  const du = (to - from) / nu, dv = height / nv
  // Where pieces have broken away: low knocks and bites out of the top.
  const holes = Array.from({ length: Math.max(2, Math.round((to - from) * (closeUp ? 5 : 4))) }, (_, i) => ({
    u: from + (to - from) * (.08 + .84 * r()), y: height * (i % 2 ? .95 : .15 + .45 * r()),
    wide: .03 + .06 * r(), high: .025 + .045 * r(),
  }))
  const grid = Array.from({ length: nu + 1 }, (_, i) => {
    const along = from + du * i
    let top = height * (.86 + .22 * noise(along * 9, seed)) * (noise(along * 27, seed + 5) > .72 ? .8 : 1)
    if (closeUp) {
      // Whole lengths have come off along the trowel joints, leaving steps with rough lips.
      const fallen = T.MathUtils.smoothstep(noise(along * 7, seed + 9), .5, .58)
      const end = T.MathUtils.smoothstep(Math.min(along - from, to - along) + .03 * noise(along * 40, seed), 0, .11)
      top = height * (.78 + .26 * noise(along * 6, seed) + .2 * (noise(along * 24, seed + 5) - .5)
        + .045 * (noise(along * 75, seed + 6) - .5) - .36 * fallen) * (.4 + .6 * end)
    }
    return Array.from({ length: nv + 1 }, (_, j) => {
      const inner = i > 0 && i < nu && j > 0 && j < nv
      let u = along + (inner ? (r() - .5) * du * .7 : 0)
      const y = top * j / nv + (inner ? (r() - .5) * dv * .5 : 0)
      // The two ends are broken off, not sawn.
      if (i === 0) u += .022 * noise(y * 40, seed + 1)
      if (i === nu) u -= .022 * noise(y * 40, seed + 2)
      // Close up the fine term would leave a scatter of single shards, so the break keeps to larger bites.
      const ragged = (noise(u * 55, y * 55 + seed) - .5) * (closeUp ? .9 : 1.3) + (noise(u * 140, y * 140) - .5) * (closeUp ? .12 : .6)
      const lost = holes.some(h => ((u - h.u) / h.wide) ** 2 + ((y - h.y) / h.high) ** 2 < 1 + ragged)
      const swell = closeUp ? .85 * noise(u * 17, y * 17 + seed) + .15 * noise(u * 45, y * 45)
        : .65 * noise(u * 17, y * 17 + seed) + .35 * noise(u * 70, y * 70)
      // Close up the course stands its full thickness at the top, and a broken ledge runs from there back to the wall.
      const out = lift + (lost ? .0015 + .002 * noise(u * 90, y * 90) : j === nv ? (closeUp ? .0065 + .004 * noise(u * 70, seed) : .0008)
        : .01 + .006 * swell - (!closeUp && j === nv - 1 ? .003 : 0))
      return { point: [u, foot + y, out] as Point, lost }
    })
  })
  type Part = { points: number[], shades: number[] }
  const part = (): Part => ({ points: [], shades: [] })
  const sound = part(), edge = part(), inside = part()
  const put = (list: Part, points: Point[], shades: number[]) => {
    for (const p of points) list.points.push(...p)
    list.shades.push(...shades)
  }
  // Under the upper edge of a break the bed is in shadow. The sound lip below one catches the light.
  const shadow = new Map<object, number>()
  if (closeUp) for (const column of grid) column.forEach((v, j) => {
    const above = [1, 2, 3].find(k => column[j + k] && !column[j + k].lost)
    shadow.set(v, v.lost ? (above ? .45 + .15 * above : .95) : column[j + 1]?.lost ? 1.08 : .96 + .1 * noise(v.point[0] * 30, v.point[1] * 30))
  })
  const shadeOf = (v: object) => shadow.get(v) ?? 1
  // Close up the coat breaks off square: whatever has lost a corner lies down on the bed, and a step of the coat's
  // full thickness stands along the sound side of it. Each entry is one side of a step, keyed by its two corners.
  type Corner = typeof grid[number][number]
  const steps = new Map<string, [Corner, Corner]>()
  const onBed = ({ point: [u, y, out] }: Corner): Point => [u, y, Math.min(out, lift + .0022 + .0012 * noise(u * 90, y * 90))]
  const step = (p: Corner, q: Corner) => {
    const key = [p.point, q.point].map(String).sort().join('|')
    // Broken away on both sides leaves no step.
    if (!steps.delete(key)) steps.set(key, [p, q])
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1]
    for (const corners of [[a, b, c], [a, c, d]]) {
      const lost = corners.filter(v => v.lost).length
      if (closeUp) {
        put(lost ? inside : sound, corners.map(v => lost ? onBed(v) : v.point), corners.map(shadeOf))
        if (lost === 1) corners.forEach((p, k) => {
          const q = corners[(k + 1) % 3]
          if (!p.lost && !q.lost) step(p, q)
        })
        continue
      }
      const list = lost === 0 ? sound : lost === 3 ? inside : edge
      // The lip of the top edge catches the light.
      put(list, corners.map(v => v.point), corners.map(v => v === c || v === d ? (j === nv - 1 ? 1.25 : 1) : 1))
    }
  }
  for (const [p, q] of steps.values()) {
    const du = q.point[0] - p.point[0], dv = q.point[1] - p.point[1]
    // A step that faces up catches the light; one under the sound coat is in its shadow.
    const lit = .75 + .4 * du / (Math.hypot(du, dv) || 1)
    const pb = onBed(p), qb = onBed(q)
    put(edge, [p.point, q.point, qb, p.point, qb, pb], Array(6).fill(lit))
  }
  // The broken ends show the thickness of the coat.
  const back = lift + .0006
  for (let j = 0; j < nv; j++) for (const i of [0, nu]) {
    const a = grid[i][j].point, b = grid[i][j + 1].point
    const wa: Point = [a[0], a[1], back], wb: Point = [b[0], b[1], back]
    const corners = i === 0 ? [wa, a, b, wa, b, wb] : [a, wa, wb, a, wb, b]
    put(edge, corners, [.75, .75, .75, .75, .75, .75])
  }
  if (closeUp) {
    // The ledge along the top catches the light from above, so the thickness shows.
    for (let i = 0; i < nu; i++) {
      const a = grid[i][nv], b = grid[i + 1][nv]
      const behind = ([u, y]: Point): Point => [u, y + .0015 + .004 * noise(u * 110, seed + 3), back]
      const aa = behind(a.point), bb = behind(b.point), lit = a.lost || b.lost ? .75 : 1.15 + .2 * noise(a.point[0] * 45, seed)
      put(edge, [a.point, b.point, bb, a.point, bb, aa], Array(6).fill(lit))
    }
    // Stones of the coarse bed stand in the holes. Each sits on the bed, only where all the coat round it is gone.
    const pick = random(seed + 31), bed = lift + .0037
    for (const hole of holes) for (let k = 0; k < 14; k++) {
      const u = hole.u + (pick() - .5) * hole.wide * 1.6, y = hole.y + (pick() - .5) * hole.high * 1.6
      const size = .0035 + .0055 * pick() * pick(), i = Math.round((u - from) / du)
      if (i < 1 || i >= nu) continue
      const j = grid[i].findIndex(v => v.point[1] - foot >= y)
      if (j < 1 || j >= nv || ![-1, 0, 1].every(x => [-1, 0, 1].every(z => grid[i + x][j + z].lost))) continue
      const ring = Array.from({ length: 6 }, (_, n): Point => {
        const turn = (n + .6 * pick()) / 6 * Math.PI * 2, far = size * (.7 + .5 * pick())
        return [u + Math.cos(turn) * far, foot + y + Math.sin(turn) * far * .75, bed]
      })
      const apex: Point = [u + (pick() - .5) * size * .6, foot + y + (pick() - .5) * size * .5, bed + size * .6]
      const tone = .6 + .55 * pick()
      ring.forEach((p, n) => {
        const q = ring[(n + 1) % 6], light = tone * (p[1] + q[1] > 2 * apex[1] ? 1.15 : .7)
        put(edge, [p, q, apex], [light, light, light])
      })
    }
  }
  const meshes: T.Mesh[] = []
  for (const [list, material] of [[sound, cement(tint, closeUp)], [edge, broken(tint)], [inside, bare(tint)]] as const) {
    if (!list.points.length) continue
    const mesh = f.add(list.points, material, undefined, list.shades)
    if (closeUp && list === sound) smooth(mesh.geometry)
    if (list === sound) {
      const uv = mesh.geometry.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / tile + seed * .137, (uv.getY(k) - foot) / (height * 1.08))
    }
    meshes.push(mesh)
  }
  return meshes
}

// The tide mark the wet leaves on the coat above a course: darkened wall fading upwards under a line of salt.
export function dampStain(wall: T.Mesh, side: Side, { from, to, foot, height, seed, closeUp = false }:
  { from: number, to: number, foot: number, height: number, seed: number, closeUp?: boolean }) {
  const map = canvasMap(512, 256, c => {
    const r = random(seed), { width: W, height: H } = c.canvas
    for (let x = 0; x < W; x += 2) {
      const top = H * (.12 + .42 * noise(x / 70, seed) + .12 * noise(x / 17, seed + 3))
      const g = c.createLinearGradient(0, top, 0, H)
      g.addColorStop(0, 'rgba(62,46,26,0)'); g.addColorStop(.08, 'rgba(62,46,26,.42)'); g.addColorStop(.45, 'rgba(48,40,24,.22)')
      g.addColorStop(1, 'rgba(24,22,12,.6)')
      c.fillStyle = g; c.fillRect(x, top, 2, H - top)
      for (let i = 0; !closeUp && i < 5; i++) {
        c.fillStyle = `rgba(226,220,204,${r() * r() * .75})`
        const size = .8 + r() * 3
        c.fillRect(x + r() * 2, top + (r() - .7) * H * .14, size, size)
      }
    }
    // Close up, the salt is a broken bloom of soft crusts and fine grain, not a row of square specks.
    if (closeUp) for (let i = 0; i < 1500; i++) {
      const x = r() * W, top = H * (.12 + .42 * noise(x / 70, seed) + .12 * noise(x / 17, seed + 3))
      const thick = T.MathUtils.smoothstep(noise(x / 23, seed + 6), .35, .75)
      const y = top + (r() - .6) * r() * H * .2
      if (i % 9) {
        c.fillStyle = `rgba(214,206,188,${r() * thick * .6})`
        c.beginPath(); c.ellipse(x, y, .5 + r() * 1.3, .4 + r(), r() * 3, 0, 7); c.fill()
      } else blot(c, x, y, 4 + r() * 11, '205,196,176', thick * .13)
    }
    // Fade out at both ends so that no straight edge shows.
    c.globalCompositeOperation = 'destination-in'
    const ends = c.createLinearGradient(0, 0, W, 0)
    ends.addColorStop(0, 'rgba(0,0,0,0)'); ends.addColorStop(.08, '#000'); ends.addColorStop(.92, '#000'); ends.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = ends; c.fillRect(0, 0, W, H)
  })
  const material = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .85,
    polygonOffset: true, polygonOffsetFactor: -1 })
  const out = .0004, top = foot + height
  const mesh = face(wall, side).add([from, foot, out, to, foot, out, to, top, out, from, foot, out, to, top, out, from, top, out], material)
  const uv = mesh.geometry.attributes.uv
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) - from) / (to - from), (uv.getY(k) - foot) / height)
  return mesh
}
