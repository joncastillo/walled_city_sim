import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/surfaces'

const W = 2048, H = 1024

type Point = [number, number]
type Run = { path: Point[], wide: number, rgb: string }
type Chip = { edge: Point[], x: number, y: number, size: number }

const at = (v: number) => (1 - v) * H

// Everything that marks the glaze, placed once so that colour, relief and gloss agree.
function wearMarks() {
  const r = random(171)
  // A run wanders as it goes and thins toward its end. `down` is 1 outside the basin, -1 in the bowl.
  const run = (x: number, y: number, long: number, wide: number, rgb: string, down: 1 | -1): Run => {
    const path: Point[] = [[x, y]]
    for (let i = 1; i <= 12; i++) path.push([x += (r() - .5) * Math.min(4, long / 32), y + long * down * i / 12])
    return { path, wide, rgb }
  }
  const runs: Run[] = []
  // Down the outside from the rim, gathered in a few places where water slops over.
  for (const u of [.04, .21, .38, .47, .56, .72, .9])
    for (let i = 0; i < 6; i++) runs.push(run(u * W + (r() - .5) * 110, at(.445) + r() * 24, 40 + r() ** 2 * 210, 1.5 + r() ** 2 * 7, i % 4 ? '96,76,42' : '122,66,30', 1))
  // Rust under the tap on the wall side, and verdigris and lime where the spout's water strikes.
  for (let i = 0; i < 9; i++) runs.push(run(W * (.055 + r() * .045), at(.57) + r() * 16, 80 + r() * 240, 2 + r() * 7, i % 3 ? '136,86,36' : '78,112,82', -1))
  for (let i = 0; i < 11; i++) runs.push(run(W * (.245 + r() * .06), at(.63) + r() * 40, 90 + r() * 170, 2 + r() * 8, i % 3 ? '140,108,58' : '86,116,90', -1))

  // Knocks have broken the glaze on the rim, most on the lane front and the corners, where buckets strike.
  const chips: Chip[] = []
  for (let i = 0; i < 26; i++) {
    const u = i < 10 ? .41 + r() * .18 : i < 22 ? [.17, .33, .67, .83][i % 4] + (r() - .5) * .05 : r()
    const x = u * W, y = at(i % 5 === 4 ? .37 + r() * .06 : .47 + r() * .09), size = 3 + r() ** 3 * 19
    const edge: Point[] = Array.from({ length: 22 }, (_, k) => {
      const a = k / 22 * 6.283, d = size * (.62 + r() * .55 + (k % 7 === 3 ? .35 : 0))
      return [x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d * .8]
    })
    chips.push({ edge, x, y, size })
  }

  // Fractures run to an older break. Split each patch across its long axis, then lose
  // the outer ends in intact enamel. The perimeter itself is never drawn.
  const cracks: Point[][] = []
  function split(cell: Point[], depth: number) {
    const xs = cell.map(p => p[0]), ys = cell.map(p => p[1])
    const width = Math.max(...xs) - Math.min(...xs), height = Math.max(...ys) - Math.min(...ys)
    if (!depth || width * height < 220 + r() * 620) return
    const angle = (width > height ? 0 : Math.PI / 2) + (r() - .5) * 1.65
    const d = cell.map(([x, y]) => x * Math.cos(angle) + y * Math.sin(angle))
    const cut = T.MathUtils.lerp(Math.min(...d), Math.max(...d), .32 + r() * .36)
    const left: Point[] = [], right: Point[] = [], ends: Point[] = []
    cell.forEach((p, i) => {
      const j = (i + 1) % cell.length
      const below = d[i] < cut
      const side = below ? left : right
      side.push(p)
      if (below === (d[j] < cut)) return
      const t = (cut - d[i]) / (d[j] - d[i])
      const hit: Point = [T.MathUtils.lerp(p[0], cell[j][0], t), T.MathUtils.lerp(p[1], cell[j][1], t)]
      left.push(hit)
      right.push(hit)
      ends.push(hit)
    })
    if (ends.length !== 2) return
    const [a, b] = ends
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)
    const path: Point[] = [a]
    for (let i = 1; i < steps; i++) {
      path.push([T.MathUtils.lerp(a[0], b[0], i / steps) + r() * 2 - 1, T.MathUtils.lerp(a[1], b[1], i / steps) + r() * 2 - 1])
    }
    path.push(b)
    cracks.push(path)
    split(left, depth - 1)
    split(right, depth - 1)
  }
  for (const [u, v, rx, ry] of [[.09, .7, 98, 52], [.29, .76, 88, 48], [.5, .62, 112, 36],
    [.46, .29, 79, 39], [.66, .73, 63, 36], [.84, .31, 66, 32]]) {
    split(Array.from({ length: 11 }, (_, i) => {
      const a = i * Math.PI * 2 / 11
      return [u * W + Math.cos(a) * rx, at(v) + Math.sin(a) * ry]
    }), 7)
  }
  return { runs, chips, cracks }
}

// The u coordinate runs round the basin, so anything near one edge is drawn again beyond the other.
function around(c: CanvasRenderingContext2D, draw: () => void) {
  for (const dx of [-W, 0, W]) {
    c.save()
    c.translate(dx, 0)
    draw()
    c.restore()
  }
}
function dot(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) {
  c.fillStyle = fill
  for (const dx of x < rx ? [0, W] : x > W - rx ? [-W, 0] : [0]) {
    c.beginPath()
    c.ellipse(x + dx, y, rx, ry, 0, 0, 7)
    c.fill()
  }
}
function line(c: CanvasRenderingContext2D, path: Point[], wide: number, stroke: string) {
  c.strokeStyle = stroke
  c.lineWidth = wide
  c.beginPath()
  for (const [x, y] of path) c.lineTo(x, y)
  c.stroke()
}
function shape(c: CanvasRenderingContext2D, chip: Chip, scale: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  for (const [x, y] of chip.edge) c.lineTo(chip.x + (x - chip.x) * scale, chip.y + (y - chip.y) * scale)
  c.closePath()
  c.fill()
}
// A faint wash between two mineral edges. Vary the width and break the crust
// at the same places in both maps, including the bead left at the lower end.
function trail(c: CanvasRenderingContext2D, { path, wide, rgb }: Run, relief: boolean) {
  const r = random(Math.floor(path[0][0] * 100))
  const left: Point[] = [], right: Point[] = []
  path.forEach(([x, y], i) => {
    const radius = wide * (.4 + .48 * r()) * (1 - .68 * i / 12)
    left.push([x - radius, y])
    right.push([x + radius, y])
  })
  const tint = (alpha: number) => `rgba(${relief ? '150,164,0' : rgb},${alpha})`
  around(c, () => {
    c.beginPath()
    for (const [x, y] of [...left, ...right.slice().reverse()]) c.lineTo(x, y)
    c.fillStyle = tint(.085)
    c.fill()
  })
  for (const edge of [left, right]) {
    for (let i = 1; i < edge.length; i++) {
      if (r() < .24) continue
      const stroke = tint(.09 + r() * .24)
      around(c, () => line(c, [edge[i - 1], edge[i]], 1.1, stroke))
    }
  }
  const [x, y] = path[path.length - 1]
  dot(c, x, y, wide * .45, wide * .62, tint(.23))
}

function paintColour(c: CanvasRenderingContext2D, { runs, chips, cracks }: ReturnType<typeof wearMarks>) {
  const r = random(29)
  const glaze = c.createLinearGradient(0, H, 0, 0)
  for (const [v, tone] of [[0, '#6f6650'], [.2, '#a39b80'], [.34, '#c3bca3'], [.5, '#d8d3bd'], [.62, '#cbc5ac'], [.74, '#c6c1a9'], [.9, '#a9a288'], [1, '#877d62']] as const)
    glaze.addColorStop(v, tone)
  c.fillStyle = glaze
  c.fillRect(0, 0, W, H)
  // Uneven dipping of the enamel, then pinholes and grit.
  for (let i = 0; i < 260; i++) {
    const size = 20 + r() * 70
    dot(c, r() * W, r() * H, size, size * .6, i % 2 ? 'rgba(120,108,74,.035)' : 'rgba(240,238,224,.045)')
  }
  for (let i = 0; i < 9000; i++) dot(c, r() * W, r() * H, .5 + r() * 1.1, .5 + r() * 1.1, i % 3 ? 'rgba(74,62,38,.24)' : 'rgba(250,246,226,.3)')
  c.lineCap = 'round'
  for (const crack of cracks) around(c, () => line(c, crack, .75, 'rgba(92,70,36,.26)'))
  // The tide line where water stands: a thin dark edge over a wider milky film, broken here and there.
  for (let x = 0; x < W; x += 2) {
    const y = at(.722) + Math.sin(x * .0092) * 5 + Math.sin(x * .043) * 2
    dot(c, x, y + r() * 5 - 9, 4, 4 + r() * 5, 'rgba(232,228,208,.07)')
    if (Math.sin(x * .017) + r() > -.2) dot(c, x, y + r() * 3, 2.5, 1 + r() * 1.8, 'rgba(100,88,54,.24)')
    // Soap dirt round the waste, and hand grime along the underside of the rolled rim.
    if (x % 6 === 0) dot(c, x, at(.97) + r() * 24, 4 + r() * 10, 5 + r() * 12, 'rgba(84,72,44,.17)')
    if (x % 4 === 0) dot(c, x, at(.385) + r() * 16, 3 + r() * 8, 2 + r() * 6, 'rgba(90,76,46,.11)')
  }
  for (const each of runs) trail(c, each, false)
  for (const chip of chips) {
    // Rust bleeds under the glaze round each break, which shows the dark ground coat and then iron.
    around(c, () => {
      shape(c, chip, 1.9, 'rgba(150,98,44,.14)')
      shape(c, chip, 1.4, 'rgba(146,88,36,.3)')
      shape(c, chip, 1.08, '#ece8da')
      shape(c, chip, .93, '#3a3834')
      shape(c, chip, .6, '#211d19')
    })
    for (let k = 0; k < chip.size * 2; k++) dot(c, chip.x + (r() - .5) * chip.size * 1.8, chip.y + (r() - .5) * chip.size, .8 + r() * 1.6, .8 + r() * 1.4, 'rgba(142,74,30,.6)')
  }
  // Algae in the damp underside.
  for (const [u, size] of [[.02, 68], [.3, 44], [.71, 54], [.93, 40]]) for (let i = 0; i < 520; i++) {
    const a = r() * 6.283, d = r() ** 1.4 * size
    dot(c, u * W + Math.cos(a) * d * 1.8, at(.2) + Math.sin(a) * d * .7, 1 + r() * 3.6, 1 + r() * 3, 'rgba(52,62,34,.34)')
  }
}

// Red carries height for the bump map and green carries roughness: wet glaze shines, lime and bare iron do not.
function paintRelief(c: CanvasRenderingContext2D, { runs, chips, cracks }: ReturnType<typeof wearMarks>) {
  const r = random(53)
  c.fillStyle = 'rgb(128,40,0)'
  c.fillRect(0, 0, W, H)
  // Fired enamel is never flat: low ripples bend the highlights.
  for (let i = 0; i < 1100; i++) {
    const x = r() * W, y = r() * H, size = 14 + r() * 34, tone = i % 2 ? '170,40,0' : '86,40,0'
    around(c, () => {
      const swell = c.createRadialGradient(x, y, 0, x, y, size)
      swell.addColorStop(0, `rgba(${tone},.2)`)
      swell.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = swell
      c.fillRect(x - size, y - size, size * 2, size * 2)
    })
  }
  // Dull, dry blotches where soap has dried on.
  for (let i = 0; i < 500; i++) dot(c, r() * W, r() * H, 6 + r() * 26, 4 + r() * 18, 'rgba(128,120,0,.14)')
  c.lineCap = 'round'
  for (const crack of cracks) around(c, () => line(c, crack, 1, 'rgba(96,90,0,.36)'))
  for (let x = 0; x < W; x += 2) dot(c, x, at(.722) + Math.sin(x * .0092) * 5 + Math.sin(x * .043) * 2, 3, 3, 'rgba(142,140,0,.3)')
  for (const each of runs) trail(c, each, true)
  for (const chip of chips) around(c, () => {
    shape(c, chip, 1.2, 'rgb(150,56,0)')
    shape(c, chip, 1.02, 'rgb(96,120,0)')
    shape(c, chip, .88, 'rgb(62,185,0)')
  })
}

// The picture wraps once round the basin. u = 0 is the wall side, .25 the tap end and .5 the lane front.
// From the bottom up: the underside, the outer wall, the rim at mid height, then the bowl to its waste.
export function basinGlaze() {
  const marks = wearMarks()
  const map = canvasMap(W, H, c => paintColour(c, marks))
  const relief = canvasMap(W, H, c => paintRelief(c, marks))
  relief.colorSpace = T.NoColorSpace
  // A standard material takes the scene's light as its neighbours do.
  const glaze = new T.MeshStandardMaterial({ map, color: '#cbc7b8', roughnessMap: relief, roughness: 1, bumpMap: relief, bumpScale: 1.2, metalness: 0,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .025, side: T.DoubleSide })
  return glaze
}
