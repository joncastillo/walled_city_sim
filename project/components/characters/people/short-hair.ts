import * as T from 'three'
import { tiedHair } from './tied-hair'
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
    const back = .51 * smoothstep(side, 1.59, 2.05) + .49 * smoothstep(side, 1.92, 2.88)
    const divide = Math.exp(-((Math.sin((angle + .52) * .5) / .143) ** 2))
    const temple = Math.exp(-(((side - 1.27) / .19) ** 2))
    const fringe = short ? 1102 + 2.55 * Math.sin(angle * 7)
      : part ? 1093 + 16 * divide + 5 * Math.sin(angle * 3 + .36)
        : 1090 + 4.1 * Math.sin(angle * 4)
    const end = lerp(1075 - 19 * temple - 80 * back, fringe, front) + 1.4 * Math.sin(angle * 14 + .8)
    const drop = t * Math.acos((end - 1080) / (end < 1080 ? 104 : 77))
    const cowlick = 1 - smoothstep(t, 0, .89)
    const a = angle - sweep * (1 - t ** 1.9) * (.41 + front) + .026 * Math.sin(3 * t + 5 * angle)
    const taper = smoothstep(t, .67, 1)
    const high = Math.cos(drop)
    const depth = Math.max(0, -high) * 104
    const radius = high > 0 ? Math.sin(drop) : 1 - (.000018 + .000000277 * depth) * depth ** 2
    const lift = (short ? 3.4 : 6) + front * (part ? 4 - 7 * divide : short ? 6.3 : 2)
    // The skull widens behind the ears. Fall back towards the
    // temple before the tips, then turn in at the nape.
    const rear = smoothstep(side, 1.35, 1.78)
    const occiput = (2.6 + 5.66 * Math.exp(-(((side - 2.16) / .53) ** 2))) * rear
    const curve = occiput * smoothstep(t, .32, .83) - taper * (6.3 - 4.8 * front) * (1 - rear)
    const nape = smoothstep(depth, 39, 78) * back
    const volume = lift * (1 - taper * .38) + offset + curve - 9.2 * nape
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
  const fall = smoothstep(Math.abs(angle), .66, 1.53)
  const angleAt = angle * (1 + .18 * (1 - t) ** 2 - .13 * t * t * fall) + .34 * Math.sin(Math.PI * t) * (1 - fall)
  const side = smoothstep(Math.abs(angle) + .062 * Math.cos(angle * 36), 1.02, 1.71)
  const swell = Math.sin(drop) * (1 - .186 * side ** 2)
  const x = 3 * (1 - t) ** 2 + (73 + lift) * swell * Math.sin(angleAt)
  const high = 94 + 10 * Math.sin(t * Math.PI) + lift - 6 * side ** 2
  const y = 1220 + high * Math.cos(drop) - tip * smoothstep(t, .76, 1)
  const z = 34 - (88 + lift) * swell * Math.cos(angleAt)
  return new T.Vector3(x, y, z)
}

function sideburns(batch: ReturnType<typeof locks>, rand: () => number) {
  for (const sign of [-1, 1]) for (let i = 0; i < 59; i++) {
    const off = 2 * rand() - 1, lift = rand() * 1.25
    const end = 1045 + 18 * rand() - 3 * off
    const path = [[36,1126,-41], [47,1107,-41], [52.6 + off,1086,-30], [52.1 + off,1066,-26],
      [52 + off + lift,end,-22 + off * 4]].map(([x,y,z]) => new T.Vector3(sign * (x + lift), y, z + 7 * off))
    const r = i < 10 ? .21 + .23 * rand() : .063 + .06 * rand()
    batch.lock(path, t => r * (1 - t ** 2), 11, 3, .8 + rand() * .32)
  }
}

export function shortHair(head: T.SkinnedMesh, bone: T.Bone, cut: Cut) {
  const swept = cut === 'sweep'
  for (const name of swept ? ['meiFringe', 'meiLocks', 'meiStrands'] : ['boyStrands'])
    head.parent!.getObjectByName(name)?.removeFromParent()
  const rand = random({ part: 4321, fringe: 4424, crop: 4527, sweep: 4630 }[cut])
  const batch = locks(), point = swept ? fringe : guides(cut)
  const arc = (u: number) => swept ? (2 * u - 1) * 1.67 : tau * u
  const rows = 22, columns = 160
  for (let j = 0; j <= rows; j++) for (let k = 0; k <= columns; k++) {
    const angle = arc(k / columns), t = j / rows
    const ridge = .60 * Math.sin(angle * 18 + t) + .32 * Math.sin(angle * 31 - 2 * t)
    const dip = (swept ? 6.2 : 2.7) * smoothstep(t, .923, 1)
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
    const width = fine ? .0011 + rand() ** 2 * .0024 : .028 + rand() * .025
    const tip = (short || swept ? 4 : 6) * rand() ** 1.5 * (.43 + front) + (fine ? rand() * 8.77 + 1.95 : -.8)
    const bend = (rand() - .5) * .12 + (cut === 'part' ? -.16 : .021)
    const lift = rand() * (fine ? 4.1 : 2.25) + .73
    const shade = (fine ? 1.03 : .79) + rand() * .39
    const start = batch.count(), edges = fine ? 1 : 5, length = fine ? 9 : 13
    for (let j = 0; j <= length; j++) {
      const v = j / length, t = lerp(at, 1, v)
      const ridge = Math.sin(v * Math.PI * .8)
      const axis = angle + bend * ridge + .029 * Math.sin(8 * angle) * v
      for (let k = 0; k <= edges; k++) {
        const u = k / edges * 2 - 1
        const drift = width * u * (1 - .995 * smoothstep(v, .12, 1))
        const height = lift * Math.sin(v * 2.48) - 2 * (1 - smoothstep(v, 0, .28))
        const p = point(axis + drift, t, height - (fine ? 0 : .65 * u * u), tip * (1 - .27 * u * u))
        batch.point(p, angle * 2 + u * width * .49, fine ? .07 + .84 * v : .12 + .864 * v, shade,
          0, fine ? .72 * (1 - v ** 4) : 1 - .7 * v ** 6)
      }
    }
    batch.connect(start, length, edges)
  }
  // Small irregular groups break the clean curve at the crown and temples.
  for (let i = 0; i < 94; i++) {
    const a = arc(rand()), start = .06 + rand() * .68
    const lean = rand() * .23 - .13, rise = (short ? 5 : 2) + rand() * 4
    const end = Math.min(1.02, start + .24 + .27 * rand())
    const r = rand() * .087 + .061
    const path = Array.from({ length: 8 }, (_, j) => {
      const v = j / 7, drift = Math.sin(v * 2.68)
      return point(a + lean * v, lerp(start, end, v), rise * drift - 1)
    })
    batch.lock(path, t => r * (1 - t ** 1.86), 9, 3, 1 + rand() * .53)
  }
  if (swept) tiedHair(batch, rand)
  else sideburns(batch, rand)
  const material = hairMaterial(true)
  material.specularIntensity = .171
  material.roughness = .54
  const hair = new T.Mesh(batch.finish(), material)
  hair.name = swept ? 'meiFringe' : 'boyHair'
  hair.position.setFromMatrixPosition(head.skeleton.boneInverses[head.skeleton.bones.indexOf(bone)])
  bone.add(hair)
}
