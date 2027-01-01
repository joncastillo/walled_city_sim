import * as T from 'three'
import { cockle } from '../../signs/pasted-paper'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Old bills pasted over one another on the wall and torn back. Every scrap is its own sheet with a ragged outline,
// a pale fibrous edge and a lifted lip, laid over whatever is already there, so the layers have real depth.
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
      for (let k = 0; k < 240; k++) c.fillRect(X + r() * C, Y + r() * C, 1 + r() * r() * 14, 1 + r() * 3)
      c.globalAlpha = 1
      for (let k = 0; k < 180; k++) { c.fillStyle = k % 3 ? 'rgba(40,28,14,.16)' : 'rgba(255,248,228,.18)'; c.fillRect(X + r() * C, Y + r() * C, 1 + r() * 2, k % 9 ? 1 : 6 * r()) }
      // Streaks of dried paste run through the faded print.
      const grain = random(seed + 310 + i)
      for (let k = 0; k < 540; k++) {
        const x = X + grain() * C, y = Y + grain() * C
        c.strokeStyle = k % 3 ? 'rgba(71,46,19,.055)' : 'rgba(255,244,212,.12)'
        c.lineWidth = .4 + grain()
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x - 2, y + 9, x + grain() * 5, y + 8 + grain() * 30)
        c.stroke()
      }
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
  // Keep the cut sides of a bill. Tear across the grain from below, leaving a sloping
  // tongue. Sample the print in sheet coordinates so the tear cuts through the type.
  const sheet = (cx: number, cy: number, w: number, h: number, stock: number, curl = 0, profile?: number[]) => {
    const N = Math.ceil(w / (curl ? .0016 : .004)), M = Math.ceil(h / (stock >= 8 ? .003 : .007))
    const bottom = ragged(r, Math.min(.004, h * .05)), top = ragged(r, Math.min(.0018, h * .025))
    const turn = (r() - .5) * .11, cos = Math.cos(turn), sin = Math.sin(turn)
    const side = r() < .5, dull = .78 + r() * .18, hinge = .18 + r() * .6
    const u0 = (stock % 4 + .04) / 4, v0 = 1 - (Math.floor(stock / 4) + .04) / 3
    const start = paper.p.length / 3, fibre = edge.p.length / 3
    // Fractions lost at intervals across the sheet. A pull follows the grain, then tears across it.
    const loss = (u: number) => {
      if (!profile) return Math.max(0, .13 * (side ? u : 1 - u) + .055 * Math.sin(u * 12 + stock))
      const t = u * (profile.length - 1), i = Math.min(profile.length - 2, Math.floor(t))
      return T.MathUtils.lerp(profile[i], profile[i + 1], t - i)
    }
    const torn = (u: number) => -h / 2 + bottom(u) + loss(u) * h
    // Shade the underlying sheets along the actual cut without adding a shadow plane.
    if (curl) for (const { p, c } of [paper, edge]) {
      for (let i = 0; i < p.length; i += 3) {
        const dx = p[i] - cx, dy = p[i + 1] - cy
        const u = (dx * cos + dy * sin) / w + .5
        if (u < 0 || u > 1) continue
        const gap = torn(u) - (dy * cos - dx * sin)
        if (gap < -.008 || gap > .018) continue
        const shade = 1 - .64 * (1 - T.MathUtils.smoothstep(gap, 0, .006 + curl))
        for (let j = i; j < i + 3; j++) c[j] *= shade
      }
    }
    for (let n = 0; n <= N; n++) {
      const u = n / N, x = (u - .5) * w
      const low = torn(u), high = h / 2 - top(u)
      const split = low + .0004 + r() ** 2 * (curl ? .0045 : .0028)
      const loose = T.MathUtils.smoothstep(u, hinge - .28, hinge + .28)
      const fold = .5 + .5 * Math.cos(u * 21 + stock)
      const lift = curl * (.22 + .52 * (side ? 1 - loose : loose) + .26 * fold)
      // The fibre strip shares its inner edge with the print. Both follow the same bend.
      for (let k = -1; k <= M; k++) {
        const y = k < 0 ? low : T.MathUtils.lerp(split, high, k / M)
        const X = cx + x * cos - y * sin, Y = cy + x * sin + y * cos
        const bend = Math.max(0, 1 - (y - low) / Math.min(.034, high - low))
        const ripple = .00025 * (1 + Math.sin(X * 140 + Math.sin(Y * 90) * 2))
        const z = reach(X, Y, .012) + STEP + ripple + lift * bend ** 2
        const tide = .011 + .006 * Math.sin(u * 9 + stock) + .002 * Math.sin(u * 34)
        const stain = Math.exp(-(((y - low - tide) / .003) ** 2))
        const wet = 1 - .21 * stain - .18 * bend - .12 * fold * bend
        const tone = dull * wet * (1 - .5 * T.MathUtils.smoothstep(-Y, .15, .65))
        if (k <= 0) {
          edge.p.push(X, Y, z)
          const pulp = tone * (k < 0 ? .74 : .49)
          edge.c.push(pulp, pulp * .92, pulp * .74)
        }
        if (k < 0) continue
        paper.p.push(X, Y, z)
        paper.uv.push(u0 + (x + w / 2) * .94, v0 - (h / 2 - y) * 1.25)
        paper.c.push(tone, tone * (1 - .06 * stain), tone * (.96 - .16 * stain))
      }
      if (!n) continue
      const e = fibre + 2 * n
      edge.i.push(e - 2, e, e + 1, e - 2, e + 1, e - 1)
      for (let k = 0; k < M; k++) {
        const b = start + n * (M + 1) + k, a = b - M - 1
        paper.i.push(a, b, b + 1, a, b + 1, a + 1)
      }
    }
    // Record the sheet only after forming it, so it cannot push up its own neighbours.
    for (const [points, first] of [[paper.p, start], [edge.p, fibre]] as const)
      for (let i = first * 3; i < points.length; i += 3) reach(points[i], points[i + 1], .006, points[i + 2])
  }

  // Broad remnants under the newer bills. Leave bare plaster between runs and
  // keep the ends inside the pipe clips and below the vent sill.
  sheet(-.135, .29, .21, .196, 1)
  sheet(.047, .265, .19, .19, 6)
  sheet(-.155, .064, .199, .185, 0)
  sheet(.027, -.045, .216, .21, 4)
  sheet(-.093, -.238, .19, .19, 7)
  // Exposed paste, then strips of print with the bottom edge pulling away.
  sheet(-.024, .145, .208, .157, 8)
  sheet(-.035, .174, .192, .119, 2, .012, [.12, .16, .14, .21, .48, .45, .52, .53, .31, .28, .32, .33, .57, .56, .65])
  sheet(-.11, .047, .171, .088, 11)
  sheet(-.127, .067, .152, .072, 3, .008, [.5, .47, .42, .43, .22, .29, .32, .15, .08, .07, .24, .22])
  sheet(-.02, -.325, .159, .083, 9)
  sheet(-.048, -.312, .133, .059, 1, .005, [.16, .2, .12, .21, .24, .51, .46, .32, .41])
  // Short, water-darkened traces of backing below the last row.
  sheet(.067, -.444, .124, .053, 10)
  sheet(-.164, -.498, .064, .036, 9)
  sheet(-.139, -.546, .034, .04, 10)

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
  // The ink is flat. Only the wet paper wrinkles. Skip the lane's second coat of grit.
  const finish = { vertexColors: true, side: T.DoubleSide, userData: { weathered: true } }
  mesh(paper, 3, new T.MeshStandardMaterial({
    ...finish, map: printed(seed + 9), bumpMap: cockle(192, seed), bumpScale: .32, roughness: .9,
  }))
  mesh(edge, 3, new T.MeshStandardMaterial({ ...finish, roughness: 1 }))

  // For what is pasted on top: the height of the layers under a w by h sheet at (x, y).
  const height = (x: number, y: number, w: number, h: number) => {
    let top = 0
    for (let u = -.5; u <= .5; u += .0625) for (let v = -.5; v <= .5; v += .0625) top = Math.max(top, reach(x + u * w, y + v * h, .018))
    return top
  }
  // Whether any of these sheets lies within 6 mm or so of a point.
  const covered = (x: number, y: number) => {
    const [i, k] = cell(x, y)
    return [-2, -1, 0, 1, 2].some(a => [-2, -1, 0, 1, 2].some(b => papered[(k + b) * COLS + i + a]))
  }
  return { height, covered }
}
