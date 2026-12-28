import * as T from 'three'
import { random } from '../../../../engine/objects'
import { hairMaterial, locks } from './hair-locks'

export type Cut = 'part' | 'fringe' | 'crop'
const { smoothstep, lerp } = T.MathUtils
const tau = Math.PI * 2

// Boy bind pose, in mm. Follow the dome down to the temples and behind
// the ears. Each section runs from the cowlick to its own uneven tip.
function guides(cut: Cut) {
  const part = cut === 'part', short = cut === 'crop'
  const sweep = short ? -.13 : part ? .69 : -.27
  const peak = short ? -.6 : part ? 4.5 : 6
  return (angle: number, t: number, offset = 0, tip = 0) => {
    const side = Math.acos(Math.cos(angle))
    const front = 1 - smoothstep(side, .64, 1.37)
    const back = smoothstep(side, 1.77, 2.73)
    const divide = Math.exp(-((Math.sin((angle + .52) * .5) / .143) ** 2))
    const temple = Math.exp(-(((side - 1.27) / .19) ** 2))
    const fringe = short ? 1103 + 2.8 * Math.cos(angle * 7)
      : part ? 1093 + 16 * divide + 5 * Math.sin(angle * 3 + .36)
        : 1090 + 4.1 * Math.sin(angle * 4)
    const end = lerp(1076 - 19 * temple - 57 * back, fringe, front)
    const drop = t * Math.acos((end - 1080) / (end < 1080 ? 104 : 77))
    const cowlick = 1 - smoothstep(t, 0, .89)
    const a = angle - sweep * (1 - t ** 1.9) * (.41 + front) + .026 * Math.sin(3 * t + 5 * angle)
    const taper = smoothstep(t, .67, 1)
    const radius = Math.sin(drop)
    const high = Math.cos(drop)
    const lift = (short ? 2.6 : 6) + front * (part ? 4 - 7 * divide : 2)
    const volume = lift * (1 - taper * .5) + offset
    const x = radius * Math.sin(a) * (57 + volume) - (part ? 5 : -3) * cowlick
    const y = 1080 + high * (high < 0 ? 104 : 77 + peak + offset + 4.6 * (1 - high * high)) - tip * taper
    const z = -9 - radius * Math.cos(a) * (74 + volume + .54 * front) - 6 * cowlick
    return new T.Vector3(x, y, z)
  }
}

export function shortHair(head: T.SkinnedMesh, bone: T.Bone, cut: Cut) {
  head.parent!.getObjectByName('boyStrands')?.removeFromParent()
  const rand = random(cut === 'part' ? 4321 : cut === 'fringe' ? 4424 : 4527)
  const batch = locks(), point = guides(cut)
  const rows = 22, columns = 160
  for (let j = 0; j <= rows; j++) for (let k = 0; k <= columns; k++) {
    const angle = tau * k / columns, t = j / rows
    const ridge = .60 * Math.sin(angle * 18 + t) + .32 * Math.sin(angle * 31 - 2 * t)
    const dip = 6.2 * smoothstep(t, .855, 1)
    const p = point(angle, t, ridge * t - dip, .64 * Math.cos(angle * 43))
    batch.point(p, k / columns * 2, .061 + .834 * t, 1 + .15 * ridge)
  }
  batch.connect(0, rows, columns)
  // Overlapping locks, then fine hairs. Let the ends separate above
  // the brow instead of cutting a straight edge through the silhouette.
  const short = cut === 'crop'
  for (let i = 0; i < 414; i++) {
    const fine = i >= 143
    const angle = fine ? (rand() * 2 - 1) * 1.64 : tau * (i + .53 * rand()) / 143
    const front = smoothstep(Math.cos(angle), .24, .96)
    const at = .12 + rand() * .38
    const width = fine ? .0017 + rand() ** 2 * .005 : .034 + rand() * .037
    const tip = (short ? 3.7 : 5.8) * rand() ** 1.5 * (.43 + front) + (fine ? rand() * 5.7 + 2.1 : .97)
    const bend = (rand() - .5) * .12 + (cut === 'part' ? -.16 : .021)
    const lift = rand() * (fine ? 4.5 : 2.31) + .55
    const shade = (fine ? 1.03 : .79) + rand() * .39
    const start = batch.count(), edges = fine ? 1 : 5, length = fine ? 9 : 13
    for (let j = 0; j <= length; j++) {
      const v = j / length, t = lerp(at, 1, v)
      const ridge = Math.sin(v * Math.PI * .8)
      const axis = angle + bend * ridge + .029 * Math.sin(8 * angle) * v
      for (let k = 0; k <= edges; k++) {
        const u = k / edges * 2 - 1
        const drift = width * u * (1 - .995 * smoothstep(v, .38, 1))
        const height = lift * Math.sin(v * 2.24) - 2 * (1 - smoothstep(v, 0, .28))
        const p = point(axis + drift, t, height - (fine ? 0 : .65 * u * u), tip * (1 - .27 * u * u))
        batch.point(p, angle * 2 + u * width * .49, fine ? .07 + .62 * v : .12 + .818 * v, shade)
      }
    }
    batch.connect(start, length, edges)
  }
  // Small irregular groups break the clean curve at the crown and temples.
  for (let i = 0; i < 110; i++) {
    const a = rand() * tau, start = .06 + rand() * .68
    const lean = rand() * .23 - .13, rise = (short ? 6 : 2) + rand() * 4
    const end = Math.min(1.02, start + .24 + .27 * rand())
    const r = rand() * .087 + .061
    const path = Array.from({ length: 8 }, (_, j) => {
      const v = j / 7, drift = Math.sin(v * 2.68)
      return point(a + lean * v, lerp(start, end, v), rise * drift - 1)
    })
    batch.lock(path, t => r * (1 - t ** 1.86), 9, 3, 1 + rand() * .53)
  }
  const hair = new T.Mesh(batch.finish(), hairMaterial(true))
  hair.name = 'boyHair'
  hair.position.setFromMatrixPosition(head.skeleton.boneInverses[head.skeleton.bones.indexOf(bone)])
  bone.add(hair)
}
