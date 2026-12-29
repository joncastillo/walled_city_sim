import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { tracedRun, snaggedCloth, wallRun } from '../../../../components/plumbing/canopy/traced'
import { cableSheath } from '../../../../materials/service-finishes'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { tag } from '../../../../../engine/tag'

// Pipe and cable tangles traced from reference photographs, then hung in the lane. A trace is written in the pixels
// of the photo it came from and a depth in metres, so each run sits where the photo shows it when seen from the
// matching spot. Positions along the lane are inferred.

type P = [number, number, number] // u, v, depth
export type Trace = {
  // Camera that the trace was read from: position, focal length in trace pixels and the pixel it looks at.
  eye: XYZ
  focal: number
  centre: [number, number]
  // Draws the whole trace nearer or farther without changing what the matching spot sees.
  near?: number
}

// Stretches of the lane where a traced tangle hangs. The roofing sheets leave them open, as the photographs do.
export const spots = { p22: -2.6, p23: 3.8, p37: 7.6 }
export const openSpans: [number, number][] = [[-3, -6.6], [2.6, -.4], [6.6, 4.4]]

export function tracer(g: T.Group, { eye, focal, centre, near = 1 }: Trace, jacket?: (color: string) => T.Material) {
  const free = ([u, v, d]: P): XYZ => [eye[0] + (u - centre[0]) * d * near / focal, eye[1] + (centre[1] - v) * d * near / focal, eye[2] - d * near]
  // Overhead runs never dip into the headroom.
  const at = (p: P): XYZ => { const [x, y, z] = free(p); return [x, Math.max(2.04, y), z] }
  const size = (r: number, d: number) => r * d * near / focal
  const mean = (p: P[]) => p.reduce((s, q) => s + q[2], 0) / p.length
  return {
    at, free, size,
    // A pipe with tight elbows, r in pixels.
    pipe(points: P[], r: number, color: string, bend?: number) {
      const radius = size(r, mean(points))
      tracedRun(g, points.map(at), radius, color, bend ? size(bend, mean(points)) : radius * 2.4)
    },
    // A slack line.
    line(points: P[], r: number, color = '#14120f') {
      wire(g, points.map(at), Math.max(.0035, size(r, mean(points))), jacket?.(color) ?? color)
    },
    // A fitting: a short fat band across a run from one point to another.
    band(a: P, b: P, r: number, color = '#4b443c') {
      rod(g, at(a), at(b), size(r, a[2]), aged(color), 10)
    },
    block(u: number, v: number, d: number, w: number, h: number, deep: number, m: T.Material | string) {
      return box(g, at([u, v, d]), [size(w, d), size(h, d), deep * near], m)
    },
  }
}

const galv = '#6f6b62', dull = '#4c473f', dark = '#2e2924', rust = '#553727', cream = '#7f775f'

// The shared jacket expects vertex colours. These traced wires have plain tube geometry.
const jackets = new Map<string, T.MeshStandardMaterial>()
function p22Jacket(color: string) {
  const tint = new T.Color(color)
  const base = tint.r < .025 ? '#302d29' : tint.r < .1 ? '#574839' : tint.r < .25 ? '#95876d' : '#c4b99e'
  let material = jackets.get(base)
  if (!material) {
    material = cableSheath(base).clone()
    material.vertexColors = false
    material.roughness = tint.r < .1 ? .39 : .78
    jackets.set(base, material)
  }
  return material
}

// P22: a level rack out of the left wall, a swan neck over a bundle of risers, two crossing rails and a red beam.
export function canopyP22(eye: XYZ) {
  const g = new T.Group()
  // Trace pixels are those of the photo at 1400 wide. The lens is 72 degrees tall.
  const t = tracer(g, { eye, focal: 1440, centre: [733, 1047], near: .66 }, p22Jacket)
  // The level rack, out of the left wall and into the risers.
  const rows: [number, number, number, number, string][] = [
    [290, 290, 10, 450, dark], [335, 345, 11, 470, dull], [378, 382, 12, 500, dark], [402, 404, 8, 600, dull],
    [545, 575, 14, 680, galv], [590, 602, 9, 690, dull], [620, 618, 12, 420, dark], [660, 690, 9, 330, dull],
  ]
  rows.forEach(([v0, v1, r, end, color], i) => {
    const d = 3.45 + (i % 3) * .14
    t.pipe([[-260, v0 - (v1 - v0) * .2, d], [end, v1, d + .12]], r, color)
    if (i % 3 === 1) t.band([120 + i * 17, v0 + (v1 - v0) * .28, d], [142 + i * 17, v0 + (v1 - v0) * .3, d], r * 1.16)
  })
  // Fit sockets to the lower P22 runs and stop them at the west wall.
  const lower: [number, number, number, number, string, number, number][] = [
    [718, 735, 13, 345, galv, 3.7, .57], [758, 795, 14, 720, dark, 3.45, .39],
    [785, 822, 12, 560, dull, 3.59, .85], [816, 858, 13, 748, galv, 3.7, .68],
    [830, 915, 10, 640, galv, 3.45, .95],
  ]
  lower.forEach(([v0, v1, r, end, color, d, joint], i) => {
    const a = t.at([-260, v0 - (v1 - v0) * .2, d]), b = t.at([end, v1, d + .02])
    const wall = T.MathUtils.clamp((-1.495 - a[0]) / (b[0] - a[0]), 0, .99)
    const start = new T.Vector3(...a).lerp(new T.Vector3(...b), wall)
    wallRun(g, start.toArray(), b, t.size(r, d + .01), color, joint, 221 + i)
  })
  for (const [v0, v1, r] of [[312, 330, 7], [360, 372, 6], [425, 470, 8], [470, 505, 7], [640, 668, 8], [685, 712, 7], [740, 790, 9], [806, 838, 8]])
    t.pipe([[-260, v0 - 8, 4.05], [640, v1, 4.15]], r, dark)
  // Two heavier pipes lift from the lower left to the middle.
  t.pipe([[-60, 500, 3.2], [180, 470, 3.3], [520, 415, 3.55], [640, 395, 3.8]], 13, dull)
  t.pipe([[-40, 525, 3.3], [240, 490, 3.4], [560, 420, 3.7]], 9, dark)
  // The big swan neck: up out of the risers, along and up again.
  t.pipe([[620, 420, 3.3], [600, 320, 3.0], [578, 165, 2.9], [618, 118, 2.9], [760, 100, 2.9], [868, 96, 2.9], [918, 55, 2.9], [925, -60, 2.9]], 29, galv, 52)
  t.band([706, 82, 2.86], [708, 160, 2.86], 12, '#6e6a60')
  t.band([668, 100, 2.9], [700, 99, 2.9], 36, '#6e6a60')
  // The clamp's bolted lugs above and below the pipe.
  for (const v of [68, 133]) t.band([676, v, 2.84], [700, v, 2.84], 6, '#3a342c')
  // Risers bunched behind it.
  t.pipe([[700, -60, 3.2], [752, 90, 3.2], [775, 340, 3.2], [782, 620, 3.45], [770, 800, 4.1], [735, 930, 4.8]], 20, galv)
  t.pipe([[765, -60, 3.35], [800, 200, 3.35], [805, 420, 3.35], [830, 520, 3.6]], 15, dull)
  t.pipe([[858, -40, 3.15], [852, 90, 3.15], [890, 260, 3.2], [903, 400, 3.3], [870, 520, 3.6], [800, 700, 4.4]], 19, dull, 40)
  t.pipe([[655, 170, 3.3], [662, 330, 3.3], [668, 470, 3.4], [700, 640, 3.9], [720, 900, 5]], 17, galv)
  // Inferred offsets behind the rack. The dark elbows cross in the trace at separate depths.
  t.pipe([
    [480, -40, 4.45], [488, 142, 4.45], [566, 226, 4.45], [578, 446, 4.45],
    [624, 525, 4.55], [645, 702, 4.85], [700, 900, 5.6],
  ], 27, '#39332c', 78)
  t.pipe([
    [535, -40, 4.8], [542, 166, 4.8], [510, 258, 4.8], [520, 386, 4.8],
    [644, 468, 4.8], [665, 650, 5.09],
  ], 23, '#43382e', 66)
  t.pipe([
    [430, -40, 5.15], [442, 220, 5.15], [493, 304, 5.15], [498, 550, 5.15],
    [550, 620, 5.25], [560, 800, 5.6],
  ], 20, dark, 58)
  t.pipe([[598, -40, 3.5], [610, 130, 3.5], [640, 240, 3.45], [700, 360, 3.5], [730, 520, 3.9], [745, 700, 4.6]], 15, rust)
  t.pipe([[500, 110, 3.3], [492, 145, 3.3], [505, 215, 3.3], [515, 260, 3.35], [524, 430, 3.55], [545, 640, 4.1]], 19, cream)
  t.pipe([[640, 370, 3.15], [668, 450, 3.15], [672, 560, 3.5], [690, 640, 4]], 16, '#6f7178')
  // The long cream pipe that leans down on the right of the bundle.
  t.pipe([[1042, -60, 2.55], [990, 250, 2.65], [968, 460, 2.75], [935, 545, 2.9], [870, 700, 3.7], [815, 850, 4.8]], 17, cream)
  t.band([950, 476, 2.7], [938, 540, 2.76], 22, '#9a9078')
  // Two rails across the whole bundle.
  t.pipe([[248, 380, 2.7], [640, 345, 2.75], [760, 335, 2.8]], 14, cream)
  t.pipe([[690, 340, 2.9], [1000, 318, 2.9], [1365, 290, 2.9], [1450, 284, 2.9]], 11, galv)
  t.band([600, 349, 2.74], [660, 343, 2.76], 17)
  // A stay leaning down from the crossing rail, and a thin riser beside it.
  t.pipe([[255, 395, 2.75], [300, 450, 2.9], [398, 590, 3.3]], 12, dull)
  t.pipe([[478, 450, 3.1], [455, 540, 3.1], [405, 795, 3.2], [400, 820, 3.35]], 11, cream)
  t.pipe([[468, 470, 3.6], [462, 780, 3.8], [458, 800, 4]], 9, dull)
  // Hanging ends with elbows under the rack.
  t.pipe([[425, 700, 3.8], [430, 900, 3.8], [440, 942, 3.8], [470, 952, 3.8]], 15, cream, 24)
  t.pipe([[535, 610, 3.9], [538, 910, 3.9], [556, 948, 3.9], [590, 955, 3.9]], 14, cream, 24)
  t.pipe([[487, 640, 4.2], [486, 880, 4.2]], 11, dull)
  // Valve cluster on the rack.
  t.pipe([[300, 548, 3.3], [318, 560, 3.3], [318, 668, 3.3]], 16, galv, 20)
  const zinc = aged('#77756b')
  t.block(357, 690, 3.3, 72, 52, .09, zinc)
  t.block(362, 718, 3.28, 58, 20, .08, aged('#8b7a55'))
  t.band([368, 605, 3.22], [368, 645, 3.22], 24, '#b9b7ab')
  t.band([318, 650, 3.25], [318, 668, 3.25], 22)
  // Junction tin on the middle riser, and the red steel angle that carries the lot.
  t.block(822, 535, 2.95, 70, 48, .07, wallFinish('cement', 33, '#a89d82', .9))
  const beam = aged('#4a2a2a')
  t.pipe([[600, 662, 2.75], [900, 640, 2.75], [1340, 608, 2.75], [1420, 602, 2.75]], 13, '#4f2b2c')
  t.block(980, 650, 2.76, 760, 14, .09, beam).rotation.z = .071
  t.pipe([[745, 955, 4.2], [900, 952, 4.2]], 9, '#4f2b2c')
  t.pipe([[825, 860, 4.25], [826, 1020, 4.25]], 9, '#4f2b2c')
  // Concrete beam end over the right half, cracked and stained.
  const concrete = wallFinish('cement', 41, '#aaa79c', 1.3)
  t.block(1185, 95, 2.55, 470, 250, .3, concrete)
  t.block(1190, 240, 2.6, 500, 60, .5, wallFinish('cement', 43, '#6f6d66', .9))
  // The ragged grey plaster high on the left.
  t.block(170, 60, 4.6, 470, 420, .05, wallFinish('cement', 47, '#99968d', 1.5))
  t.line([[940, 130, 2.4], [1040, 170, 2.4], [1105, 150, 2.4], [1190, 205, 2.4], [1280, 185, 2.4], [1340, 240, 2.4]], 2.2, '#23201c')
  // Blue cloth stuffed among the pipes, one end hanging.
  for (const [u, v, d, w, h, seed] of [[462, 612, 3.45, 80, 100, 7], [500, 628, 3.52, 56, 72, 8]]) {
    const rag = snaggedCloth(t.size(w, d), t.size(h, d), seed % 2 ? '#1e2444' : '#181d36', seed)
    rag.position.set(...t.at([u, v, d]))
    g.add(rag)
  }
  // The white drum's rolled rims and the screws of the tin under it.
  for (const v of [607, 642]) t.band([368, v - 3, 3.22], [368, v + 3, 3.22], 26, '#8d8c84')
  for (const [u, v] of [[332, 674], [382, 674], [332, 706], [382, 706]]) t.band([u, v, 3.24], [u, v, 3.2], 3.5, '#2e2a24')
  // Black flex and pale string looping through everything.
  const black = '#0e0d0c', pale = '#8d8570'
  const lines: [P[], number, string][] = [
    [[[-20, 215, 3], [120, 90, 3.1], [200, -30, 3.2]], 6, black],
    [[[-20, 185, 3], [90, 80, 3], [150, -40, 3]], 3.5, black],
    [[[-20, 100, 3.2], [80, 40, 3.2], [130, -30, 3.2]], 4, black],
    [[[-20, 455, 3], [100, 410, 2.9], [225, 350, 2.85], [300, 250, 3], [360, 80, 3.2], [395, -30, 3.3]], 11, '#4a3b2a'],
    [[[-20, 440, 3.1], [180, 385, 3.1], [280, 300, 3.1], [350, 120, 3.3], [375, -20, 3.4]], 4, black],
    [[[245, 278, 2.8], [300, 262, 2.8], [430, 240, 2.8], [488, 130, 2.9], [462, 40, 3], [430, -10, 3]], 3.5, '#6a604c'],
    [[[1010, 25, 2.9], [1100, 75, 2.9], [1215, 165, 3], [1300, 205, 3.1], [1380, 218, 3.2]], 5, black],
    [[[1015, 345, 2.8], [1070, 455, 2.7], [1140, 525, 2.7], [1225, 520, 2.75], [1320, 478, 2.8], [1375, 415, 2.9]], 3.5, '#4d4a44'],
    [[[842, 420, 2.7], [900, 470, 2.6], [880, 545, 2.6], [925, 590, 2.65], [905, 610, 2.7]], 4, pale],
    [[[745, 640, 2.65], [770, 605, 2.6], [840, 590, 2.6], [895, 560, 2.62], [935, 580, 2.65], [990, 562, 2.7]], 4, pale],
    [[[760, 700, 3], [745, 800, 3], [790, 830, 3], [855, 790, 3.1], [900, 700, 3.3]], 3, pale],
    [[[940, 20, 3], [880, 180, 2.9], [820, 320, 2.8], [770, 380, 2.8]], 4, '#7b6d52'],
    [[[560, 360, 3.1], [600, 520, 3.0], [620, 640, 3.1], [640, 760, 3.6], [700, 870, 4.5]], 2.5, pale],
    [[[560, 500, 2.9], [500, 560, 3], [430, 600, 3.2], [330, 590, 3.3], [200, 600, 3.4], [60, 640, 3.4]], 2.5, '#6b6351'],
    [[[540, 720, 3.3], [560, 800, 3.2], [610, 860, 3.3], [650, 915, 3.6], [700, 960, 4.2]], 3, pale],
    [[[0, 660, 3.2], [60, 720, 3.2], [160, 740, 3.3], [250, 735, 3.4]], 2.5, black],
    [[[1380, 300, 3], [1300, 420, 3.2], [1150, 540, 3.4], [1000, 640, 3.8], [880, 800, 4.6], [760, 960, 5.5]], 5, black],
    [[[1390, 340, 3.2], [1250, 500, 3.5], [1060, 700, 4.2], [900, 880, 5]], 4, black],
  ]
  for (const [points, r, color] of lines) t.line(points, r, color)
  // Pale cords and old paired flex tied along the rack and hanging off it in loops, as across the foot of the print.
  const cord = random(19)
  for (let i = 0; i < 9; i++) {
    const v = 410 + cord() * 420, u = -40 + cord() * 420, long = 180 + cord() * 420, fall = 20 + cord() * 110
    t.line([[u, v, 3.36], [u + long * .3, v + fall * .7, 3.3], [u + long * .65, v + fall, 3.3], [u + long, v + fall * (cord() - .3), 3.36]],
      1.3 + cord() * 1.6, ['#8d8570', '#6b6049', '#4a4032'][i % 3])
  }
  // Old pale string knotted round the risers and trailing from the junction tin, as it hangs right of the big bend.
  const string: P[][] = [
    [[808, 420, 2.85], [848, 455, 2.8], [830, 492, 2.8], [868, 512, 2.78], [858, 548, 2.8], [902, 570, 2.82], [940, 540, 2.85]],
    [[840, 460, 2.78], [868, 480, 2.76], [850, 540, 2.76], [884, 556, 2.8], [874, 586, 2.82]],
    [[790, 560, 2.8], [748, 588, 2.75], [712, 586, 2.75], [706, 610, 2.8], [736, 590, 2.82], [760, 602, 2.85]],
    [[862, 545, 2.82], [905, 590, 2.9], [893, 640, 2.95], [918, 700, 3.0]],
  ]
  for (const points of string) t.line(points, 3.4, '#aba38c')
  // Turns of tie wire where a cord is made fast to a pipe.
  for (const [u, v, r] of [[140, 605, 16], [352, 612, 15], [236, 735, 17], [540, 795, 17], [600, 830, 15]])
    for (const k of [0, 9, 17]) t.line([[u + k, v - r, 3.3], [u + k + 5, v, 3.24], [u + k + 2, v + r, 3.32]], 2, '#77705f')
  // Thin flex sagging across the upper left and tied off among the rails.
  const s = random(31)
  for (let i = 0; i < 40; i++) {
    const u = -80 + s() * 260, v = -60 + s() * 420, d = 3 + s(), to = 330 + s() * 420, low = 180 + s() * 520
    t.line([[u, v, d], [(u * 2 + to) / 3, v + (low - v) * .6 + s() * 40, d + .1], [(u + to * 2) / 3, low + s() * 60, d + .2], [to, low - 60 - s() * 90, d + .3]],
      1.2 + s() * s() * 4.5, ['#0e0d0c', '#1c1612', '#4a3d30', '#8d8570'][Math.floor(s() * 4)])
  }
  // Leave a channel for flex between each pair of bends. Let the tails fall away down the lane.
  const r = random(22)
  const sheaths = ['#221b16', '#3a2e24', '#55493a', '#7a6d55', '#8d8570']
  for (const d of [4.32, 4.62, 4.97, 5.34]) {
    for (let i = 0; i < 11; i++) {
      const u = 422 + i * 42 + r() * 18, lean = (733 - u) * .25
      const end = 680 + r() * 210, bow = (r() - .5) * 26
      t.line([
        [u, -50, d], [u + bow, 290, d], [u + lean * .5, 530, d + .04],
        [u + lean, end, d + .28 + r() * .19],
      ], 1.4 + r() * r() * 4, sheaths[Math.floor(r() * sheaths.length)])
    }
  }
  return tag(g, 'pipe')
}

// P23: thick dark pipes crossing overhead every way, a lattice of small runs and cable bundles sliding down to the right.
export function canopyP23(eye: XYZ) {
  const g = new T.Group()
  const t = tracer(g, { eye, focal: 1440, centre: [700, 1160], near: .7 })
  const s23 = random(230)
  const black = '#151413', soot = '#23262a', steel = '#3b4248', brown = '#2b2523'
  const runs: [P[], number, string][] = [
    [[[215, 210, 2.9], [360, 110, 2.8], [600, -30, 2.6], [700, -90, 2.5]], 30, soot],
    [[[320, 310, 2.7], [520, 220, 2.6], [720, 155, 2.6], [790, 115, 2.6]], 22, steel],
    [[[790, 122, 2.55], [960, 55, 2.5], [1180, -40, 2.4]], 31, soot],
    [[[1070, 250, 2.9], [1250, 130, 2.6], [1440, 20, 2.4]], 23, black],
    [[[20, -40, 2.6], [200, 160, 3], [330, 300, 3.4]], 34, black],
    [[[60, 30, 2.8], [260, 330, 3.2], [430, 520, 3.8]], 18, black],
    [[[250, -40, 3], [330, 130, 3.2], [360, 280, 3.4]], 24, black],
    [[[370, -40, 3.3], [385, 100, 3.4], [330, 200, 3.4]], 14, soot],
    [[[840, -40, 2.7], [780, 120, 2.7], [745, 250, 2.8], [720, 430, 3]], 15, steel],
    [[[880, 130, 2.8], [960, 260, 2.9], [1000, 420, 3.1], [1080, 560, 3.3]], 30, black],
    [[[640, -40, 3.6], [600, 190, 3.6], [640, 320, 3.6], [650, 520, 3.8]], 10, black],
    [[[1440, 205, 2.6], [1150, 270, 3], [930, 290, 3.4], [750, 325, 3.8]], 10, soot],
    [[[1440, 250, 2.8], [1180, 300, 3.1], [960, 340, 3.6]], 8, black],
    [[[1440, 320, 2.7], [1210, 385, 3], [1040, 405, 3.4]], 14, brown],
    [[[1440, 345, 2.9], [1220, 420, 3.2], [1050, 460, 3.6]], 9, black],
    // The lattice of small runs under the bright gap.
    [[[120, 330, 3.3], [330, 385, 3.3], [520, 345, 3.3], [700, 330, 3.3]], 17, black],
    [[[250, 440, 3.5], [440, 420, 3.5], [660, 365, 3.5]], 11, black],
    [[[300, 420, 3.2], [380, 480, 3.2], [500, 530, 3.2], [640, 525, 3.3]], 12, soot],
    [[[310, 455, 3.4], [430, 540, 3.4], [560, 620, 3.4]], 8, black],
    [[[370, 300, 3.6], [430, 470, 3.6], [520, 600, 3.6], [640, 700, 4]], 11, black],
    [[[440, 290, 3.8], [500, 440, 3.8], [565, 505, 3.8]], 8, soot],
    [[[360, 590, 3.3], [480, 570, 3.4], [640, 520, 3.5]], 9, black],
    [[[520, 380, 3.4], [530, 450, 3.4], [480, 490, 3.4], [350, 500, 3.4]], 9, steel],
    [[[600, 440, 3.3], [612, 520, 3.3], [580, 545, 3.3], [440, 575, 3.3]], 8, soot],
    // Slanting bundle under the lattice, dropping towards the far doorway.
    [[[280, 430, 3.6], [450, 570, 3.9], [590, 720, 4.4], [700, 860, 5]], 9, brown],
    [[[330, 470, 3.8], [470, 600, 4.1], [620, 760, 4.6], [720, 880, 5.2]], 7, steel],
    [[[230, 410, 3.3], [300, 440, 3.3], [520, 640, 4], [610, 830, 4.6]], 8, black],
    [[[420, 540, 3.9], [500, 640, 4.2], [540, 730, 4.6], [650, 900, 5.2]], 6, '#7a5540'],
    // Risers down the left wall.
    [[[222, 340, 3], [208, 420, 3], [205, 700, 3], [203, 940, 3]], 14, black],
    [[[300, 470, 3.3], [292, 640, 3.3], [288, 940, 3.3]], 9, black],
    [[[45, 400, 2.8], [42, 940, 2.8]], 16, black],
    [[[655, 340, 3.4], [658, 560, 3.4], [668, 700, 3.6], [690, 780, 4]], 10, black],
    // Long members climbing from the lower middle to the right wall.
    [[[640, 880, 3.6], [820, 800, 3.2], [1060, 670, 2.9], [1380, 590, 2.5], [1450, 570, 2.4]], 17, black],
    [[[700, 870, 4], [900, 760, 3.6], [1100, 660, 3.2], [1420, 500, 2.8]], 10, soot],
    [[[660, 850, 4.4], [860, 730, 4], [1000, 650, 3.6], [1200, 560, 3.2], [1430, 430, 3]], 9, brown],
    [[[700, 800, 4.2], [830, 620, 4], [955, 430, 3.8], [1000, 340, 3.6]], 8, soot],
    [[[730, 760, 4.6], [800, 640, 4.4], [900, 500, 4.2]], 6, steel],
    [[[880, 500, 3.4], [1010, 520, 3.2], [1130, 560, 3], [1440, 620, 2.7]], 7, black],
    [[[1030, 850, 3.2], [1180, 790, 2.9], [1440, 690, 2.5]], 20, black],
  ]
  for (const [points, r, color] of runs) t.pipe(points, r, color)
  for (const [a, b, r] of [[[690, 160, 2.56], [735, 143, 2.56], 33], [[1035, 27, 2.45], [1075, 9, 2.45], 37], [[420, 62, 2.7], [455, 42, 2.7], 37]] as [P, P, number][]) t.band(a, b, r, '#2e2b28')
  // Dark rails on the right wall and the pale louvre under the lamp.
  const rusty = aged('#2f2824')
  t.block(1270, 745, 2.9, 420, 26, .06, rusty).rotation.z = .36
  const pale = wallFinish('cement', 57, '#b9c0bd', 1)
  for (let i = 0; i < 9; i++) t.block(1062 + i * 17, 690 - i * 9, 3.7, 9, 165, .03, pale)
  t.block(1125, 775, 3.68, 190, 16, .04, rusty).rotation.z = .42
  t.block(1125, 600, 3.68, 190, 14, .04, rusty).rotation.z = .42
  t.block(1400, 250, 4.3, 560, 720, .1, wallFinish('cement', 59, '#5a5d5c', 1.6))
  for (const [a, b, r] of [[[300, 260, 3], [640, 200, 3.2], 11], [[330, 360, 3.1], [600, 300, 3.3], 13], [[500, 60, 3.2], [470, 420, 3.5], 9], [[760, 330, 2.9], [1180, 210, 2.6], 16], [[820, 420, 3], [1300, 330, 2.6], 12]] as [P, P, number][]) t.pipe([a, b], r, black)
  for (let i = 0; i < 24; i++) {
    const v = 640 + s23() * 160, to = 420 + s23() * 200
    t.line([[1340, to, 3], [1100, to + 120 + s23() * 60, 3.3], [900, v + 30, 3.7], [640, v + s23() * 80, 4.4]], 1.2 + s23() * 3, s23() < .7 ? black : '#4a3f34')
  }
  const s = random(23), inks = [black, '#171310', '#3a302a', '#5a4d3f', '#77695a']
  // Knots of flex hung in the middle, and loose lines strung over everything.
  for (let i = 0; i < 90; i++) {
    const u = 380 + s() * 380, v = 430 + s() * 330, d = 3.4 + s() * 1.2
    t.line([[u + (s() - .5) * 200, v - 90 - s() * 160, d], [u + (s() - .5) * 90, v, d + .1], [u + (s() - .5) * 90, v + s() * 120, d + .2], [u + (s() - .3) * 190, v - 40 + s() * 90, d + .3]],
      1 + s() * s() * 4, inks[Math.floor(s() * 5)])
  }
  for (let i = 0; i < 46; i++) {
    const u = 80 + s() * 1200, v = -40 + s() * 560, d = 2.8 + s() * 1.4, du = (s() - .5) * 650, dv = (s() - .35) * 330
    t.line([[u, v, d], [u + du * .35, v + dv * .4 + 30 + s() * 60, d + .1], [u + du * .7, v + dv * .75 + 30 + s() * 60, d + .2], [u + du, v + dv, d + .3]], .8 + s() * s() * 5, inks[Math.floor(s() * 4)])
  }
  return tag(g, 'pipe')
}

// P37: a fan of thin bright pipes running down to the right over level runs, beside a big flanged main.
export function canopyP37(eye: XYZ) {
  const g = new T.Group()
  const t = tracer(g, { eye, focal: 1620, centre: [700, 1350], near: .72 })
  const zinc = '#8b897f', steel = '#6e6b63', soot = '#37332e'
  const runs: [P[], number, string][] = [
    [[[255, -40, 2.7], [330, 70, 2.75], [510, 235, 2.85], [640, 395, 2.95], [690, 455, 3]], 15, zinc],
    [[[300, 30, 2.6], [470, 260, 2.75], [595, 440, 2.9]], 13, zinc],
    [[[320, 110, 3], [450, 280, 3.05], [575, 500, 3.15]], 11, steel],
    [[[360, 210, 3.2], [460, 330, 3.2], [540, 490, 3.3]], 8, steel],
    [[[420, 260, 3.4], [500, 380, 3.4], [580, 510, 3.5]], 7, soot],
    [[[385, -40, 3], [520, 200, 3.1], [600, 280, 3.1], [740, 350, 3.2]], 7, zinc],
    [[[430, -40, 2.9], [560, 140, 3], [745, 365, 3.1]], 10, steel],
    [[[470, 90, 3.3], [650, 390, 3.35], [690, 420, 3.4]], 9, steel],
    [[[565, -40, 2.85], [700, 140, 2.9], [830, 300, 3]], 12, zinc],
    [[[585, 60, 3.2], [720, 240, 3.2], [800, 340, 3.3]], 8, steel],
    [[[905, -40, 2.7], [885, 160, 2.7], [848, 400, 2.75], [815, 485, 2.8], [690, 605, 3.1]], 24, soot],
    [[[842, -40, 3.1], [832, 140, 3.1], [828, 300, 3.1]], 9, zinc],
    [[[935, -40, 3], [885, 250, 3], [862, 420, 3]], 8, zinc],
    [[[245, 165, 3], [262, 260, 3], [370, 900, 3]], 11, zinc],
    [[[290, 200, 3.1], [320, 500, 3.1], [352, 680, 3.1]], 7, steel],
    [[[365, 240, 2.8], [385, 420, 2.8], [445, 985, 2.8]], 14, zinc],
    [[[215, 220, 3.3], [228, 690, 3.3]], 8, soot],
    [[[258, 190, 3.4], [268, 660, 3.4], [330, 700, 3.4], [440, 700, 3.4]], 10, steel],
    [[[520, 75, 3.6], [1000, 98, 3.6]], 8, steel],
    [[[640, 108, 3.4], [1000, 135, 3.4]], 10, zinc],
    [[[500, 140, 3.8], [1000, 215, 3.8]], 7, steel],
    [[[520, 215, 3.5], [1000, 230, 3.5]], 8, zinc],
    [[[420, 572, 3.2], [700, 590, 3.2], [1000, 612, 3.2]], 10, zinc],
    [[[640, 602, 3.05], [1000, 662, 3.05]], 11, zinc],
    [[[410, 665, 3], [1000, 728, 3]], 12, zinc],
    [[[300, 690, 3.4], [700, 720, 3.4], [1000, 752, 3.4]], 9, steel],
    [[[280, 772, 3.1], [640, 790, 3.1], [1000, 828, 3.1]], 10, zinc],
    [[[560, 745, 3.3], [800, 800, 3.3], [830, 806, 3.3]], 7, steel],
    [[[880, -40, 4], [860, 500, 4], [868, 1000, 4]], 26, soot],
    [[[700, -40, 4.2], [712, 450, 4.2], [700, 900, 4.2]], 18, soot],
    [[[500, 650, 3.6], [520, 900, 3.6]], 9, soot],
    [[[590, 780, 3.6], [585, 940, 3.6]], 12, steel],
  ]
  // No pipe stops in the open. A level run turns back into the dark at its left end and goes on into the right wall;
  // a slant knees over at its foot and goes back; a riser leaves the frame.
  const seated = (run: P[]): P[] => {
    // At the head a slant carries on out of the frame, and a pipe that starts lower turns back into the wall.
    const [a, b] = run, rise = b[1] - a[1]
    const points: P[] = rise < 40 || a[1] > 330 ? run : a[1] < 60 ? [[a[0] - (b[0] - a[0]) * 420 / rise, a[1] - 420, a[2]], ...run] : [[a[0] - 6, a[1] - 30, a[2] + .9], [a[0] - 2, a[1] - 10, a[2] + .08], ...run]
    const first = points[0], last = points[points.length - 1], du = last[0] - first[0], dv = last[1] - first[1]
    if (last[0] >= 990) return [...(first[0] > 0 ? [[first[0] - 25, first[1] - 6, first[2] + .7] as P] : []), ...points, [1850, last[1] + (last[1] - first[1]) * .7, last[2]]]
    if (last[1] > 1000 || last[0] < 0) return points
    if (du < 60 && dv > 250) return [...points, [last[0] + du * .5, 1420, last[2]]]
    return [...points, [last[0] + 22, last[1] + 26, last[2] + .12], [last[0] + 6, last[1] + 8, last[2] + 1.1]]
  }
  for (const [points, r, color] of runs) t.pipe(seated(points), r * 1.18, color, 34)
  // Return legs of the hairpins at the foot of the fan.
  for (const [u, v, to, up, d] of [[640, 395, 560, 180, 3.05], [575, 500, 500, 300, 3.2], [600, 440, 540, 250, 3.02], [690, 455, 612, 290, 3.1]])
    t.pipe([[u, v, d], [u + 4, v + 46, d + .05], [u - 36, v + 40, d + .1], [to, up, d + .5]], 9, steel, 26)
  // Inferred routes in front of the trace. Each bundle has its own depth so the
  // steep drops can cross the high bank. The last plug stops shy of x = 1.5 m.
  function bundle(depth: number, fall: number, path: [number, number][], strands: [number, number, string][]) {
    const wall = 700 + 1.49 / t.size(1, depth)
    const shift = path[1][0] < path[0][0] ? .45 : -.7
    for (const [offset, radius, finish] of strands) {
      const points: P[] = path.map(([u, v]) => [u + shift * offset, v + offset, depth])
      const start = points[points.length - 1]
      const end: P = [wall, start[1] + fall, depth]
      points.push(end)
      t.pipe(points, radius, finish, 52)
      if (radius < 8) continue
      const a = new T.Vector3(...t.at(start)), b = new T.Vector3(...t.at(end))
      const sleeve = new T.LatheGeometry([
        [1.03, -2], [1.32, -1.88], [1.32, -1.54], [1.2, -1.46],
        [1.2, 1.46], [1.32, 1.54], [1.32, 1.88], [1.03, 2],
      ].map(([r, y]) => new T.Vector2(r, y)), 16)
      const socket = new T.Mesh(sleeve, aged(finish === soot ? '#493727' : '#675244'))
      socket.scale.setScalar(t.size(radius, depth))
      socket.position.lerpVectors(a, b, .13 + offset / 390)
      socket.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
      g.add(socket)
    }
  }
  bundle(2.51, 81, [[302, -320], [398, 120], [599, 466], [682, 506]], [
    [0, 8, steel], [29, 5, zinc], [76, 9, soot],
  ])
  bundle(2.45, -44, [[310, -280], [528, 186], [734, 408], [846, 427]], [
    [0, 6, soot], [22, 7, steel], [57, 9, zinc],
  ])
  bundle(2.39, 172, [[462, -340], [595, 105], [768, 326], [948, 365]], [
    [0, 9, steel], [26, 5, zinc],
  ])
  bundle(2.33, 35, [[594, -350], [715, 162], [785, 244], [922, 275]], [
    [0, 7, zinc], [25, 6, soot], [67, 8, steel],
  ])
  bundle(2.27, -112, [[1060, -330], [980, 36], [927, 111], [1060, 167]], [
    [0, 8, steel], [32, 6, soot], [69, 9, zinc],
  ])
  bundle(2.21, 96, [[772, -320], [814, 72], [892, 143], [1120, 160]], [
    [0, 10, soot], [36, 7, steel],
  ])
  const q = random(3875012927) // Preserve the lower rails and rear risers after replacing the random fan.
  for (let i = 0; i < 8; i++) {
    const v = 540 + i * 36 + q() * 16, d = 3.5 + q() * .3
    t.pipe(seated([[330 + q() * 120, v, d], [1000, v + 30 + q() * 25, d]]), 4 + q() * 4, i % 3 ? steel : soot)
  }
  // The dim second layer behind: risers, and slants crossing the other way.
  for (let i = 0; i < 12; i++) {
    const u = 180 + i * 72 + q() * 40, d = 4.1 + q() * .5
    t.pipe([[u, -300, d], [u + (q() - .5) * 50, 500, d], [u + (q() - .3) * 70, 1500, d]], 5 + q() * 9, i % 4 ? soot : '#55514a')
  }
  for (let i = 0; i < 6; i++) {
    const v = -80 + i * 95 + q() * 50, d = 3.9 + q() * .2
    t.pipe([[1850, v - 200, d], [900 + q() * 80, v + 60, d], [300 + q() * 200, v + 330, d]], 5 + q() * 5, i % 2 ? soot : '#4a463f', 60)
  }
  // The photograph's dark background is not an object: a dark panel stood here across the lane, 3 m wide, from head
  // height up, beside the wash basin (owner, 2026-12-25). The lane's own walls and roof are the background now.
  // The flanged cast main at the left, with its elbow into the wall.
  const depth = 2.15, axis = 211
  const left = 700 - 1.49 / t.size(1, depth)
  t.pipe([[axis, -380, depth], [axis, 224, depth], [axis, 684, depth], [148, 760, depth],
    [-420, 793, depth], [left, 806, depth]], 46, '#4d4a46', 94)
  for (const v of [463, 596]) castJoint(g, t.at([axis, v, depth]), t.size(1, depth))
  t.pipe([[200, -40, 3.2], [218, 500, 3.2], [225, 700, 3.2]], 13, soot)
  // Dark timber post on the right.
  t.block(1022, 500, 2.9, 68, 1150, .08, aged('#2a221d'))
  const s = random(37)
  for (let i = 0; i < 60; i++) {
    const u = 240 + s() * 700, v = -40 + s() * 700, d = 3 + s() * 1.2, du = (s() - .4) * 260, dv = 80 + s() * 260
    t.line([[u, v, d], [u + du * .3, v + dv * .45, d + .1], [u + du * .7, v + dv * .8 + 30, d + .2], [u + du, v + dv, d + .3]], .8 + s() * s() * 3.5, ['#131210', '#2a2521', '#6d665a'][Math.floor(s() * 3)])
  }
  return tag(g, 'pipe')
}

// P37 main. The bolt count and stepped casting profile are inferred.
function castJoint(parent: T.Group, centre: XYZ, unit: number) {
  const joint = new T.Group()
  joint.position.set(...centre)
  joint.scale.setScalar(unit)
  parent.add(joint)
  const iron = aged('#57534e'), oxide = aged('#593d2e')
  // Open bore just outside the 46 pixel pipe. Recess the gasket between the lips.
  const profile = [
    [46.4, -34], [50, -33], [54, -18], [68, -18], [70, -16], [70, -4], [68, -2],
    [55, -2], [55, 2], [68, 2], [70, 4], [70, 16], [68, 18], [54, 18], [50, 33], [46.4, 34],
  ]
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 32)
  joint.add(new T.Mesh(shape, iron))
  for (let i = 0; i < 8; i++) {
    const angle = (i + .5) * Math.PI / 4
    const x = 62 * Math.cos(angle), z = 62 * Math.sin(angle)
    const finish = i % 3 ? oxide : aged('#39342e')
    rod(joint, [x, -25, z], [x, -18.1, z], 5.8, finish, 6)
    rod(joint, [x, 18.1, z], [x, 24, z], 5.8, finish, 6)
    rod(joint, [x, -1.9, z], [x, 1.9, z], 3.5, finish, 8)
  }
}
