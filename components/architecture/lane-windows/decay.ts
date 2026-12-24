import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// A broken lump of stone or plaster: a small solid with every corner pushed about, faceted where it snapped.
export function lump(o: T.Object3D, at: readonly [number, number, number], size: readonly [number, number, number], material: T.Material, r: () => number) {
  const g = new T.DodecahedronGeometry(.5, 0), p = g.attributes.position, pushed = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join()
    let k = pushed.get(key)
    if (k === undefined) pushed.set(key, k = .55 + r() * .9)
    p.setXYZ(i, p.getX(i) * k * size[0], p.getY(i) * k * size[1], p.getZ(i) * k * size[2])
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  m.rotation.set((r() - .5) * .8, (r() - .5) * .8, r() * 3)
  o.add(m)
  return m
}

// A roughly squared stone as it is laid: corners knocked off and every face hewn unevenly.
export function block(o: T.Object3D, at: readonly [number, number, number], size: readonly [number, number, number], material: T.Material, r: () => number) {
  const g = new T.BoxGeometry(...size, 3, 3, 2), p = g.attributes.position, moved = new Map<string, number[]>()
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], key = v.map(n => n.toFixed(4)).join()
    let to = moved.get(key)
    if (!to) {
      // The more faces meet at a point, the further it has been knocked back.
      const edges = v.filter((n, k) => Math.abs(n) > size[k] * .49).length
      moved.set(key, to = v.map((n, k) => n * (1 - Math.max(0, edges - 1) * .1 * r()) + (r() - .5) * size[k] * .11))
    }
    p.setXYZ(i, to[0], to[1], to[2])
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  o.add(m)
}

// The broken thickness of a knocked-through hole w by h: it slopes in unevenly from the face at 'front' to the
// back at 'deep', pale plaster at the arris, then brown bedding and brick, lost in the dark.
export function reveal(o: T.Object3D, w: number, h: number, front: number, deep: number, seed: number) {
  const r = random(seed), points: number[] = [], colors: number[] = []
  const loop: [number, number, number, number][] = []
  for (const [ax, ay, bx, by, nx, ny] of [[-1, -1, 1, -1, 0, 1], [1, -1, 1, 1, -1, 0], [1, 1, -1, 1, 0, -1], [-1, 1, -1, -1, 1, 0]]) {
    const n = Math.ceil((nx ? h : w) / .045)
    for (let i = 0; i < n; i++) loop.push([(ax + (bx - ax) * i / n) * w / 2, (ay + (by - ay) * i / n) * h / 2, i ? nx : (nx || (ax < 0 ? 1 : -1)), i ? ny : (ny || (ay < 0 ? 1 : -1))])
  }
  const rings = [[-.008, front, '#a8957a'], [.016, front * .75, '#6a5038'], [.026, front * .45, '#54301f'], [.048, deep, '#140d09']] as const
  const at = rings.map(([inset, z, tone]) => loop.map(([x, y, nx, ny]) => {
    const k = inset + (r() - .5) * .022
    return { p: [x + nx * k, y + ny * k, z + (r() - .5) * .012], c: new T.Color(tone).multiplyScalar(.6 + r() * .75) }
  }))
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < loop.length; i++) {
    const n = (i + 1) % loop.length
    for (const v of [at[j][i], at[j][n], at[j + 1][i], at[j][n], at[j + 1][n], at[j + 1][i]]) { points.push(...v.p); colors.push(v.c.r, v.c.g, v.c.b) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  o.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide })))
}

// A splinter torn up from a broken board: a thin flat spike from 'at', leaning 'turn' from straight up.
export function splinter(o: T.Object3D, at: readonly [number, number, number], long: number, turn: number, material: T.Material) {
  const g = new T.ConeGeometry(long * .09, long, 3)
  g.translate(0, long / 2, 0).scale(1, 1, .4)
  const m = new T.Mesh(g, material)
  m.position.set(...at)
  m.rotation.z = turn
  o.add(m)
}

// Old paint lifting off weathered timber: long grain and splits, bare patches along it and a pale edge to each.
export function peeling(base: string, bare: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 512, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 520; i++) { c.fillStyle = i % 3 ? 'rgba(52,38,42,' + r() * .32 + ')' : 'rgba(236,228,230,' + r() * .25 + ')'; c.fillRect(r() * 128, r() * 512, .8 + r() * 1.4, 8 + r() * r() * 90) }
    for (let i = 0; i < 70; i++) {
      const x = r() * 128, y = r() * 512, wide = 2 + r() * r() * 16, long = 5 + r() * r() * 70
      const flake = (dx: number, tone: string) => { const q = random(seed + i); c.fillStyle = tone; c.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2, d = .45 + q() * .8; c.lineTo(x + dx + Math.cos(a) * wide * d, y + Math.sin(a) * long * d) } c.fill() }
      flake(1.8, 'rgba(240,232,232,.7)'); flake(0, bare)
      c.fillStyle = 'rgba(30,20,18,.6)'; c.fillRect(x + (r() - .5) * wide, y - long * .4, 1, long * .8)
    }
    const foot = c.createLinearGradient(0, 360, 0, 512); foot.addColorStop(0, 'rgba(40,30,24,0)'); foot.addColorStop(1, 'rgba(40,30,24,.6)'); c.fillStyle = foot; c.fillRect(0, 360, 128, 152)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .88 })
}

// Dusty webs across the corners of an opening w by h, centred on the origin at depth z.
export function webs(o: T.Object3D, corners: readonly (readonly [number, number, number])[], z: number, seed: number) {
  const r = random(seed), threads: number[] = []
  for (const [cx, cy, reach] of corners) {
    const sx = cx < 0 ? 1 : -1, sy = cy < 0 ? 1 : -1
    const spokes = Array.from({ length: 7 }, (_, i) => { const a = i / 6 * Math.PI / 2, far = reach * (.6 + r() * .7); return [cx + sx * Math.cos(a) * far, cy + sy * Math.sin(a) * far] })
    for (const [x, y] of spokes) threads.push(cx, cy, z, x, y, z)
    for (const t of [.25, .45, .65, .85]) for (let i = 0; i < 6; i++) {
      const [ax, ay] = spokes[i], [bx, by] = spokes[i + 1], k = t + (r() - .5) * .14
      const a = [cx + (ax - cx) * k, cy + (ay - cy) * k], b = [cx + (bx - cx) * k, cy + (by - cy) * k]
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .01 * r()]
      threads.push(a[0], a[1], z, mid[0], mid[1], z, mid[0], mid[1], z, b[0], b[1], z)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(threads, 3))
  o.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#86818c', transparent: true, opacity: .45 })))
}
