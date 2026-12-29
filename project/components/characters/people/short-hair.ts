import * as T from 'three'
import { random } from '../../../../engine/objects'
import { hairMaterial, locks } from './hair-locks'

export type Cut = 'part' | 'fringe' | 'crop' | 'sweep'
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

// A shorter fringe in front of the sweet wrapper's tied hair. Tuck the
// sides into the scalp above the ears, leaving her back and tie in place.
function fringe(angle: number, t: number, lift = 0, tip = 0) {
  const end = 1248 + 9 * Math.sin(angle * 2.65) - 22 * smoothstep(Math.abs(angle), .65, 1.39)
  const drop = t * Math.acos((end - 1220) / 95)
  const angleAt = angle * (1 + .27 * (1 - t) ** 2) + .34 * Math.sin(Math.PI * t) * (1 - smoothstep(Math.abs(angle), .51, 1.53))
  const side = smoothstep(Math.abs(angle) + .025 * Math.cos(angle * 46), 1.03, 1.68)
  const swell = Math.sin(drop) * (1 - .18 * side ** 2)
  const x = 3 * (1 - t) ** 2 + (73 + lift) * swell * Math.sin(angleAt)
  const y = 1220 + (85 + 10 * smoothstep(t, .09, .39) + lift - 6 * side ** 2) * Math.cos(drop) - tip * smoothstep(t, .76, 1)
  const z = 34 - (85 + lift) * swell * Math.cos(angleAt)
  return new T.Vector3(x, y, z)
}

function temples(batch: ReturnType<typeof locks>, rand: () => number) {
  // Comb the outside locks over the junction with the knot.
  for (const side of [-1, 1]) for (let i = 0; i < 54; i++) {
    const t = rand(), edge = (rand() - .35) * 2.5
    const path = [[11,1308,27], [37,1300,20 + t * 30], [55 + 2 * t,1280,14 + t * 32],
      [65 + t * 3,1251,23 + t * 37], [68 - t * 4,1236,43 + t * 33], [60 - t * 7,1232,83 + t * 15],
      [43 - t * 8,1232,106 + t * 5], [14,1240,114]].map(([x,y,z]) => new T.Vector3(side * (x + edge), y + edge, z))
    const radius = i < 24 ? .57 + rand() * .78 : .1
    batch.lock(path, v => radius * Math.sin(v * Math.PI) ** .61, 18, 4, .63 + .57 * rand())
  }
  for (const side of [-1, 1]) for (let i = 0; i < 39; i++) {
    const lift = rand() * 4.2, off = 9 * rand() - 4.5, end = 1134 + 62 * rand()
    const path = [[28,1275,-16], [50,1242,-10], [59,1216,0], [61.5,1191,7],
      [62,(end + 1191) / 2,10], [56 + lift,end,15 + off * 1.6]].map(([x,y,z]) => new T.Vector3(side * (x + lift), y, z + off))
    const radius = i < 12 ? .55 + rand() * .56 : .064 + rand() * .12
    batch.lock(path, t => radius * (1 - t ** 1.35), 16, 4, .95 + rand() * .45)
  }
}

export function shortHair(head: T.SkinnedMesh, bone: T.Bone, cut: Cut) {
  const swept = cut === 'sweep'
  for (const name of swept ? ['meiFringe', 'meiLocks'] : ['boyStrands'])
    head.parent!.getObjectByName(name)?.removeFromParent()
  const rand = random({ part: 4321, fringe: 4424, crop: 4527, sweep: 4630 }[cut])
  const batch = locks(), point = swept ? fringe : guides(cut)
  const arc = (u: number) => swept ? (2 * u - 1) * 1.71 : tau * u
  const rows = 22, columns = 160
  for (let j = 0; j <= rows; j++) for (let k = 0; k <= columns; k++) {
    const angle = arc(k / columns), t = j / rows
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
    const angle = fine ? (rand() * 2 - 1) * 1.64 : arc((i + .53 * rand()) / 143)
    const front = smoothstep(Math.cos(angle), .24, .96)
    const at = .12 + rand() * .38
    const width = fine ? .0017 + rand() ** 2 * .005 : .034 + rand() * .037
    const tip = (short || swept ? 3.7 : 5.8) * rand() ** 1.5 * (.43 + front) + (fine ? rand() * 5.7 + 2.1 : .97)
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
    const a = arc(rand()), start = .06 + rand() * .68
    const lean = rand() * .23 - .13, rise = (short ? 6 : 2) + rand() * 4
    const end = Math.min(1.02, start + .24 + .27 * rand())
    const r = rand() * .087 + .061
    const path = Array.from({ length: 8 }, (_, j) => {
      const v = j / 7, drift = Math.sin(v * 2.68)
      return point(a + lean * v, lerp(start, end, v), rise * drift - 1)
    })
    batch.lock(path, t => r * (1 - t ** 1.86), 9, 3, 1 + rand() * .53)
  }
  if (swept) temples(batch, rand)
  const hair = new T.Mesh(batch.finish(), hairMaterial(true))
  hair.name = swept ? 'meiFringe' : 'boyHair'
  hair.position.setFromMatrixPosition(head.skeleton.boneInverses[head.skeleton.bones.indexOf(bone)])
  bone.add(hair)
}
