import * as T from 'three'
import { longSleeve } from './long-sleeve'
import { ribs } from './crew-neck'
import { collar, fasten, crewBand } from './blouse-collar'
import { cotton, shirtPanel, type Panel } from './shirt-panel'

const { smoothstep, damp, lerp } = T.MathUtils
const { abs, PI, sin, cos } = Math
const segments = 80, span = 6
const bell = (v: number) => Math.exp(-v * v)

// Cross sections measured on Mum's bind pose, in millimetres. Height,
// half width, front and back. At the neck the front dips to the top button.
const cut = [
  [795, 167, -115, 147], [790, 168, -116, 148], [789, 171, -119, 151],
  [793, 172, -119, 151], [796, 171, -118, 151], [807, 170, -117, 150],
  [825, 168, -116, 148], [844, 165, -115, 144], [865, 160, -111, 139],
  [884, 154, -109, 133], [905, 150, -107, 128], [921, 146, -106, 124],
  [940, 144, -106, 122], [958, 142, -103, 118], [978, 139, -99, 116],
  [996, 136, -97, 115], [1014, 133, -94, 113], [1035, 132, -92, 113],
  [1056, 131, -91, 115], [1075, 131, -92, 118], [1092, 133, -95, 121],
  [1111, 135, -100, 125], [1133, 138, -104, 129], [1150, 140, -105, 133],
  [1168, 141, -105, 136], [1183, 143, -100, 138], [1199, 146, -94, 141],
  [1214, 149, -83, 141], [1230, 153, -69, 141], [1245, 156, -58, 140],
  [1260, 158, -47, 138], [1273, 158, -38, 136], [1285, 156, -31, 133],
  [1296, 151, -24, 131], [1306, 143, -19, 129], [1315, 130, -15, 127],
  [1323, 111, -12, 123], [1330, 93, -8, 119], [1335, 72, -4, 116],
  [1339, 53, 4, 110],
]
const bottom = 24, top = 33

function torso(panel: Panel, knit: boolean) {
  const rows: number[][] = []
  for (const [row, [h, w, front, back]] of cut.entries()) {
    const line: number[] = []
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments - .5) * PI * 2, f = cos(a)
      const close = smoothstep(h, 1250, 1340)
      const drop = close * (knit ? 21 : 65) * Math.max(f, 0) ** 4
      const y = h - drop + (1 - smoothstep(h, 790, 895)) * (4 * sin(5 * a) + 3 * cos(3 * a))
      const drape = sin(11 * a + h * .013) + .55 * sin(18 * a - h * .007 + .3)
      const arm = smoothstep(h, 1130, 1230) * (1 - smoothstep(h, 1285, 1335)) * smoothstep(abs(sin(a)), .68, 1)
      const waist = bell((h - 950) / 110) * sin(h * .105 + a * 2.3 + sin(4 * a))
      const side = 1 - bell(a / .24)
      const extra = knit ? (1 - close) * (7 + 8 * bell((h - 1050) / 135)) : 0
      const fold = side * (waist * 2.84 + drape * (1.19 + 1.41 * bell((h - 829) / 104)))
      const x = (w + fold + extra) * sin(a)
      const round = (.5 * (front + back) - f * (.5 * (back - front) + fold + extra))
      const placket = knit ? Infinity : abs(i - segments / 2)
      const z = round - 15 * close * Math.max(f, 0) ** 4 - (placket <= 1 ? 3 : 0)
        - 11 * bell((h - 1157) / 47) * f * bell((abs(x) - 72) / 48)
      const seam = placket === 2 ? .74 : placket === 1 ? 1.08 : 1
      const tone = (row < 3 ? .69 : row === 4 ? .83 : 1 + .054 * fold) * seam * (1 - .22 * close)
      line.push(panel.point(new T.Vector3(x, y, z), a * w, h, tone, .22 * arm))
    }
    if (row > bottom && row <= top) {
      const prior = rows[row - 1]
      // Leave both armholes open. Each sleeve starts on these exact points.
      for (const [lo, hi] of [[0, 20 - span], [20 + span, 60 - span], [60 + span, segments]]) {
        panel.join(prior.slice(lo, hi + 1), line.slice(lo, hi + 1))
      }
    } else if (row) panel.join(rows[row - 1], line)
    rows.push(line)
  }
  return rows
}

// Walk once round the armhole from the front of the armpit. Ease those
// four arcs into a round sleeve, and turn its stitched hem back inside.
function sleeve(panel: Panel, rows: number[][], side: number, cut: Sleeve) {
  const middle = 40 + 20 * side
  const seam: number[] = []
  const index = (j: number) => middle + j * side
  for (let j = -span; j < span; j++) seam.push(rows[bottom][index(j)])
  for (let r = bottom; r < top; r++) seam.push(rows[r][index(span)])
  for (let j = span; j > -span; j--) seam.push(rows[top][index(j)])
  for (let r = top; r < bottom; r++) seam.push(rows[r][index(-span)])
  const profile = [
    [4, 65, .23], [13, 65, .41], [26, 62, .65], [39, 59, .84], [56, 58, 1],
    [71, 56, 1], [88, 54, 1], [102, 54, 1], [115, 55, 1], [127, 54, 1],
    [141, 54, 1], [151, 55, 1], [154, 54, 1], [156, 55, 1], [163, 55, 1],
    [165, 54, 1], [165, 52, 1], [161, 51, 1], [151, 51, 1],
  ]
  let last = [...seam, seam[0]]
  for (const [row, [d, rad, turn]] of profile.entries()) {
    if (cut !== 'short' && d > 127) return longSleeve(panel, side, last, cut === 'knit')
    const edge = last.map((_, j) => {
      const a = -PI * (.75 + 2 * j / seam.length)
      const fold = 2.1 * sin(6 * a + d * .027) + 1.38 * sin(9 * a - d * .021 + side)
      const radius = rad + fold
      const shift = .673 * radius * cos(a), length = d + 1.8 * cos(3 * a + .24)
      const x = side * (152 + .739 * length + shift)
      const y = 1250 - .673 * length + .739 * radius * cos(a)
      const z = 64 - d * .025 + radius * sin(a)
      const target = panel.at(seam[j % seam.length]).lerp(new T.Vector3(x, y, z), turn)
      const lift = sin(a * 3 + d * .06) * turn * (1 + 1.8 * smoothstep(d, 100, 160))
      const shade = row > 15 ? .48 : row === 12 ? .64 : .97 + fold * .045
      return panel.point(target, a * 54, d, shade, lerp(.22, 1, turn), lift)
    })
    panel.join(last, edge, side < 0)
    last = edge
  }
}

// Remove the old dress and its covered skin. The cuffs start well above
// the remaining forearm mesh, including when she reaches for the fridge.
function forearms(model: T.Group, cut: Sleeve) {
  const limbs = model.getObjectByName('mumLimbs') as T.SkinnedMesh
  const g = limbs.geometry.clone(), p = g.attributes.position, keep: number[] = []
  const index = g.index!.array
  const covered = cut === 'knit' ? .29 : cut === 'long' ? .33 : .086
  function outside(i: number) {
    const x = Math.abs(p.getX(i)), y = p.getY(i)
    return y < .56 || (x > .165 && (x - .156) * .739 + (1.254 - y) * .673 > covered)
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (outside(a) || outside(b) || outside(c)) keep.push(a, b, c)
  }
  g.setIndex(keep)
  limbs.geometry = g
}

export type Sleeve = 'short' | 'long' | 'knit'

export function blouse(model: T.Group, colour?: string, cut: Sleeve = 'short') {
  const top = model.getObjectByName('mumTop') as T.SkinnedMesh
  const panel = shirtPanel(top.skeleton, colour)
  const rows = torso(panel, cut === 'knit')
  for (const side of [-1, 1]) sleeve(panel, rows, side, cut)
  if (cut === 'knit') crewBand(panel, rows[rows.length - 1])
  else {
    collar(panel, rows[rows.length - 1])
    fasten(panel, rows)
  }
  forearms(model, cut)
  top.geometry = panel.finish()
  top.material = cotton(cut === 'knit' ? ribs() : undefined)
  top.updateMorphTargets()
  const folds = top.morphTargetInfluences!
  const arms = ['armL', 'armR'].map(name => model.getObjectByName(name)!)
  const last = arms.map(arm => arm.quaternion.clone())
  return (time: number, dt: number) => {
    folds[0] = .41 + sin(time * 1.55 + .35 * sin(time * .31)) * .32
    for (const [i, arm] of arms.entries()) {
      const speed = Math.min(1, arm.quaternion.angleTo(last[i]) / Math.max(.001, 2.15 * dt))
      folds[i + 1] = damp(folds[i + 1], Math.min(1, .27 + .68 * speed + .21 * sin(arm.rotation.x)), 10, dt)
      last[i].copy(arm.quaternion)
    }
  }
}
