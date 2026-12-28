import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Old bills pasted over one another on the wall and torn back. Every scrap is its own sheet with a ragged outline,
// a pale fibrous edge and a thin shadow, laid over whatever is already there, so the layers have real depth.
// Positions are metres on a wall facing +z.

// Twelve stocks, four to a row in one sheet of pictures: paper colour, ink. The last row is bare backing, what is
// left where the printed face has ripped off and only the pasted underside stays on the wall.
const stocks = [['#c4b794', '#2b251d'], ['#a9a699', '#2e2d29'], ['#9d6c59', '#2a1410'], ['#a8925e', '#2a2115'],
  ['#c9c5b6', '#3a3732'], ['#ac917f', '#4a1c14'], ['#776b55', '#251f17'], ['#8d9480', '#20251d'],
  ['#bfb7a2', ''], ['#a89d86', ''], ['#8c7f66', ''], ['#c8c2b0', '']] as const

function printed(seed: number) {
  const C = 256
  return canvasMap(C * 4, C * 3, c => {
    const r = random(seed)
    // Common characters in no order: what is left reads as print, and says nothing.
    const words = '\u7684\u4e00\u662f\u5728\u4e0d\u4e86\u6709\u548c\u4eba\u9019\u4e2d\u5927\u70ba\u4e0a\u500b\u570b\u6211\u4ee5\u8981\u4ed6\u6642\u4f86\u7528\u5011\u751f\u5230\u4f5c\u5730\u65bc\u51fa\u5c31\u5206\u5c0d\u6210\u6703\u53ef\u4e3b\u767c\u5e74\u52d5'
    const glyph = (x: number, y: number, s: number) => {
      c.font = 'bold ' + s + 'px "Noto Serif CJK TC", "MingLiU", serif'; c.textBaseline = 'top'
      c.fillText(words[Math.floor(r() * words.length)], x, y)
    }
    stocks.forEach(([paper, ink], i) => {
      const X = i % 4 * C, Y = Math.floor(i / 4) * C
      c.save(); c.beginPath(); c.rect(X, Y, C, C); c.clip()
      c.fillStyle = paper; c.fillRect(X, Y, C, C)
      // Uneven paste and damp under the paper.
      for (let k = 0; k < 22; k++) {
        const x = X + r() * C, y = Y + r() * C, R = 20 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, k % 3 ? 'rgba(70,52,26,.2)' : 'rgba(240,232,208,.2)'); g.addColorStop(1, 'rgba(70,52,26,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      const bare = i >= 8
      // Backing is matted: blotches of old paste and short fibres lying every way.
      if (bare) for (let k = 0; k < 1300; k++) {
        const x = X + r() * C, y = Y + r() * C, turn = r() * 7, long = 1 + r() * r() * 9
        c.strokeStyle = k % 2 ? 'rgba(74,56,30,.16)' : 'rgba(255,248,226,.14)'; c.lineWidth = .5 + r() * 1.3
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long); c.stroke()
      }
      c.fillStyle = ink
      c.globalAlpha = .6
      if (!bare && i % 3 !== 1) for (let k = 0; k < 3; k++) glyph(X + 24 + k * 72, Y + 26, 54)
      c.globalAlpha = .5
      if (!bare) for (let col = 22; col < C - 20; col += 24) for (let row = i % 3 !== 1 ? 100 : 22; row < C - 24; row += 21) if (r() > .12) glyph(X + col, Y + row, 15)
      // Ink and paper rubbed away, and the fibres that show.
      c.globalAlpha = .45; c.fillStyle = paper
      for (let k = 0; k < 500; k++) c.fillRect(X + r() * C, Y + r() * C, 1 + r() * r() * 14, 1 + r() * 3)
      c.globalAlpha = 1
      for (let k = 0; k < 900; k++) { c.fillStyle = k % 3 ? 'rgba(40,28,14,.16)' : 'rgba(255,248,228,.18)'; c.fillRect(X + r() * C, Y + r() * C, 1 + r() * 2, k % 9 ? 1 : 6 * r()) }
      c.restore()
    })
  })
}

// A torn line: broad wander, small teeth and now and then a deep bite. Returns how far in it runs at t.
function ragged(r: () => number, deep: number) {
  const coarse = Array.from({ length: 6 }, () => r()), fine = Array.from({ length: 41 }, () => r())
  const at = (list: number[], t: number) => {
    const p = t * (list.length - 1), i = Math.min(list.length - 2, Math.floor(p))
    return T.MathUtils.lerp(list[i], list[i + 1], p - i)
  }
  const bite = r(), where = .15 + r() * .7
  return (t: number) => deep * (at(coarse, t) * 1.3 + at(fine, t) * .3 + (bite < .4 ? Math.max(0, 1 - Math.abs(t - where) * 6) * 2 : 0))
}

// 'ground' is how high the wall itself stands at a point. Returns what is pasted: its height, and where it lies.
export function tornPaper(o: T.Object3D, seed: number, ground: (x: number, y: number) => number = () => 0) {
  const r = random(seed), STEP = .0009, CELL = .006, COLS = 200, ROWS = 260
  // How high the pasted layers already stand, so each new sheet goes over them and none pass through.
  const stack = new Float32Array(COLS * ROWS), papered = new Uint8Array(COLS * ROWS)
  for (let k = 0; k < ROWS; k++) for (let i = 0; i < COLS; i++) stack[k * COLS + i] = ground((i - COLS / 2) * CELL, (k - ROWS / 2) * CELL)
  const cell = (x: number, y: number) => [Math.round(x / CELL) + COLS / 2, Math.round(y / CELL) + ROWS / 2] as const
  const reach = (x: number, y: number, radius: number, raise?: number) => {
    const [i, k] = cell(x, y), n = Math.ceil(radius / CELL)
    let top = 0
    for (let a = Math.max(0, i - n); a <= Math.min(COLS - 1, i + n); a++) for (let b = Math.max(0, k - n); b <= Math.min(ROWS - 1, k + n); b++) {
      if (raise !== undefined) { stack[b * COLS + a] = Math.max(stack[b * COLS + a], raise); papered[b * COLS + a] = 1 }
      top = Math.max(top, stack[b * COLS + a])
    }
    return top
  }
  const paper = { p: [] as number[], uv: [] as number[], c: [] as number[], i: [] as number[] }
  const edge = { p: [] as number[], c: [] as number[], i: [] as number[] }
  const shade = { p: [] as number[], c: [] as number[], i: [] as number[] }

  // One scrap, w by h about (cx, cy), of one stock. 'curl' lifts a lower corner clear of the wall.
  const sheet = (cx: number, cy: number, w: number, h: number, stock: number, curl = 0) => {
    // Small leftovers have mostly lost their face; a few still carry print.
    if (Math.max(w, h) < .1 && (Math.floor(Math.abs(cx * 977 + cy * 613)) % 4)) stock = 8 + stock % 4
    const N = Math.max(6, Math.ceil(w / .011)), M = Math.max(6, Math.ceil(h / .011)), deep = Math.min(w, h) * .11
    const [bottom, top, left, right] = [ragged(r, deep), ragged(r, deep), ragged(r, deep), ragged(r, deep)]
    const turn = (r() - .5) * .14, cos = Math.cos(turn), sin = Math.sin(turn), side = r() < .5 ? 0 : 1, dull = .72 + r() * .28
    const u0 = (stock % 4 + .02 + r() * .2) / 4, v0 = 1 - (Math.floor(stock / 4) + .98 - r() * .2) / 3
    const spot: number[][] = []
    for (let k = 0; k <= M; k++) for (let n = 0; n <= N; n++) {
      const u = n / N, v = k / M
      const x = T.MathUtils.lerp(-w / 2 + left(v), w / 2 - right(v), u), y = T.MathUtils.lerp(-h / 2 + bottom(u), h / 2 - top(u), v)
      const X = cx + x * cos - y * sin, Y = cy + x * sin + y * cos
      const corner = Math.max(0, (side ? u : 1 - u) + (1 - v) - 1.25) / .75
      // Paste holds unevenly, so the paper cockles a little.
      const z = reach(X, Y, .012) + STEP + .00025 * (1 + Math.sin(X * 140 + Math.sin(Y * 90) * 2)) + corner * corner * curl
      spot.push([X, Y + corner * corner * curl * .5, z, u, v])
    }
    for (const [X, Y, z] of spot) reach(X, Y, .006, z)
    const base = paper.p.length / 3
    for (const [X, Y, z, u, v] of spot) {
      paper.p.push(X, Y, z)
      paper.uv.push(u0 + u * Math.min(.2, w * .9), v0 + v * Math.min(.266, h * 1.2))
      // Damp darkens the foot of the wall.
      const tone = dull * (1 - .5 * T.MathUtils.smoothstep(-Y, .15, .65))
      paper.c.push(tone, tone, tone * .96)
    }
    for (let k = 0; k < M; k++) for (let n = 0; n < N; n++) {
      const a = base + k * (N + 1) + n, b = a + N + 1
      paper.i.push(a, a + 1, b + 1, a, b + 1, b)
    }
    // Round the outline, anticlockwise: each boundary point and its neighbour inward.
    const ring: [number, number][] = []
    for (let n = 0; n < N; n++) ring.push([n, n + N + 1])
    for (let k = 0; k < M; k++) ring.push([k * (N + 1) + N, k * (N + 1) + N - 1])
    for (let n = N; n > 0; n--) ring.push([M * (N + 1) + n, (M - 1) * (N + 1) + n])
    for (let k = M; k > 0; k--) ring.push([k * (N + 1), k * (N + 1) + 1])
    const fibre = edge.p.length / 3, cast = shade.p.length / 3
    ring.forEach(([out, inward]) => {
      const [x, y, z] = spot[out], [ix, iy, iz] = spot[inward]
      const t = Math.min(.7, (.0002 + r() * r() * .0034) / (Math.hypot(ix - x, iy - y) || 1)), tone = .8 + r() * .2
      const dim = 1 - .5 * T.MathUtils.smoothstep(-y, .15, .65)
      edge.p.push(x, y, z + .0002, T.MathUtils.lerp(x, ix, t), T.MathUtils.lerp(y, iy, t), T.MathUtils.lerp(z, iz, t) + .0002)
      for (let k = 0; k < 2; k++) edge.c.push(.56 * tone * dim, .52 * tone * dim, .42 * tone * dim)
      shade.p.push(x, y, z - .0004, x + .0008, y - .0016, z - .0005)
      shade.c.push(0, 0, 0, .3, 0, 0, 0, 0)
    })
    for (let n = 0; n < ring.length; n++) {
      const m = (n + 1) % ring.length
      for (const [list, at] of [[edge.i, fibre], [shade.i, cast]] as const) {
        const a = at + n * 2, b = at + m * 2
        list.push(a, a + 1, b + 1, a, b + 1, b)
      }
    }
  }

  // The older, bigger bills first, in loose rows as a bill poster works, then what is left of the newer ones.
  for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++)
    sheet(-.085 + col * .16 + (r() - .5) * .08, .31 - row * .19 + (r() - .5) * .07, .12 + r() * .11, .13 + r() * .11, [1, 6, 0, 4, 6, 1, 3, 4][row * 2 + col])
  for (let i = 0; i < 13; i++) sheet(-.02 + (r() - .5) * .34, .03 + (r() - .5) * .66, .05 + r() * .11, .05 + r() * .12, (i * 3 + 1) % 8, i % 5 === 2 ? .012 : 0)
  // Where bills were ripped hardest, a crowd of small leftovers from every layer.
  for (let i = 0; i < 14; i++) {
    const a = r() * 7, d = Math.sqrt(r())
    sheet(Math.cos(a) * d * .13 - .005, .1 + Math.sin(a) * d * .15, .03 + r() * r() * .07, .028 + r() * r() * .08, [6, 6, 1, 4, 0, 2, 6, 7][i % 8], i % 11 === 3 ? .008 : 0)
  }
  // Stray ends clinging low and by the fittings.
  for (let i = 0; i < 11; i++) sheet((r() - .5) * .42, -.38 - r() * .24, .025 + r() * .06, .02 + r() * .07, [6, 1, 0, 6, 4][i % 5])

  const mesh = (data: { p: number[]; uv?: number[]; c: number[]; i: number[] }, size: number, material: T.Material) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(data.p, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(data.c, size))
    if (data.uv) g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
    g.setIndex(data.i)
    g.computeVertexNormals()
    const m = new T.Mesh(g, material)
    o.add(m)
    return m
  }
  const map = printed(seed + 9)
  mesh(paper, 3, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .9, vertexColors: true, side: T.DoubleSide }))
  mesh(edge, 3, new T.MeshStandardMaterial({ roughness: 1, vertexColors: true, side: T.DoubleSide }))
  mesh(shade, 4, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })).raycast = () => {}

  // For what is pasted on top: the height of the layers under a w by h sheet at (x, y).
  const height = (x: number, y: number, w: number, h: number) => {
    let top = 0
    for (let u = -.5; u <= .5; u += .125) for (let v = -.5; v <= .5; v += .125) top = Math.max(top, reach(x + u * w, y + v * h, .006))
    return top
  }
  // Whether any of these sheets lies within 6 mm or so of a point.
  const covered = (x: number, y: number) => {
    const [i, k] = cell(x, y)
    return [-2, -1, 0, 1, 2].some(a => [-2, -1, 0, 1, 2].some(b => papered[(k + b) * COLS + i + a]))
  }
  return { height, covered }
}
