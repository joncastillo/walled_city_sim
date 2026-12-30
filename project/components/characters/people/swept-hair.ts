import * as T from 'three'
import { random } from '../../../../engine/objects'
import { hairMaterial, locks, type Locks } from './hair-locks'
import { bobCut, looseWaves } from './bob'
import { roundCut, croppedCut, brushedEnds } from './round-bob'
import { rolls, taper, type Guides } from './swept-cuts'

const { smoothstep } = T.MathUtils
const { sin, cos, PI } = Math
const rows = 104, steps = 36

// Fit both sides to the same part. Evaluate across the guides once per
// column. A fine strand can then follow the surface between any two rows.
function panel(guides: Guides, side: number, mum: boolean) {
  const curves = guides.map(path => new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z))))
  const cross = Array.from({ length: steps + 1 }, (_, j) =>
    new T.CatmullRomCurve3(curves.map(row => row.getPointAt(j / steps)), false, 'catmullrom'))
  const centre = new T.Vector3(0, 6, mum ? 73 : 83), n = new T.Vector3()
  return (u: number, j: number, lift = 0) => {
    const t = j / steps, width = u * (guides.length - 1)
    const bend = sin(PI * t) * smoothstep(width, 0, 2.9) * (1 - smoothstep(width, 4, 8))
    const p = cross[j].getPoint(u + bend * (side < 0 ? .035 : .063))
    const root = 1 - smoothstep(t, 0, .14)
    const edge = (.68 * sin(u * 83 + side) + .42 * sin(u * 158) + .36 * sin(u * 203)) * root
    const mid = smoothstep(width, 3, 3.8)
    p.x += side * mid * edge
    p.y += .8 * mid * edge
    p.z += mid * edge * .5
    const temple = smoothstep(width, 4.3, 6.9) * (1 - smoothstep(width, 8, 10.4))
    const curl = sin(PI * smoothstep(t, 0, .65)) * smoothstep(width, 1, 2.7) * (1 - smoothstep(width, 5, 7))
    if (mum) {
      // The two rolls turn back on themselves above the temples.
      const roll = curl * cos(1.49 * (width - 3.45) + 1.8 * t)
      p.y += 6.2 * roll - 6 * temple * (1 - smoothstep(t, .12, .43))
      p.z -= .92 * roll
      p.x += side * (3.1 * curl - 2.2 * temple)
    } else {
      const wave = curl * sin(2.4 * width - 2.8 * t)
      p.y += 3.5 * wave - 6.8 * temple * root
      p.x -= side * 5.5 * temple * (1 - smoothstep(t, 0, .48))
      p.z += 2.4 * wave
    }
    if (guides === bobCut[side < 0 ? 0 : 1]) {
      const turn = smoothstep(t, .55, 1) * smoothstep(width, 0, 4) * (1 - smoothstep(width, 12, 14))
      p.x += 5.9 * turn * sin(1.2 * width - 2.81 * t + .73)
      p.y += 1.43 * turn * sin(width * 1.3)
      p.z += turn * sin(width * 1.77 + 2.7 * t) * .63
    }
    // Fine ridging on the part catches light in broken groups.
    const lock = sin(PI * smoothstep(t, 0, .38)) * smoothstep(width, 0, 1.3) * (1 - smoothstep(width, 5.5, 8))
    p.y += lock * (.82 * cos(width * 14) + 1.34 * sin(width * 6.8 - 3 * t))
    // Turn away from the shared part in small uneven groups.
    p.x += sin(width * 8.1) * root * (1 - mid)
    n.subVectors(p, centre).normalize()
    const wave = .31 * sin(62 * u + 3.1 * t + side) + .22 * cos(104 * u - 1.4 * t) + .1 * sin(238 * u)
    return p.addScaledVector(n, (lift + wave) * sin(PI * t) ** .55 * smoothstep(width, 0, 1))
  }
}

function brush(batch: Locks, cut: Guides[], mum: boolean, bob: boolean) {
  const part = rows * 3 / (cut[0].length - 1)
  const surfaces = cut.map((rows, i) => panel(rows, i ? 1 : -1, mum))
  const next = random(mum ? 716143 : 236753)
  for (const [i, sample] of surfaces.entries()) {
    const start = batch.count(), side = i ? 1 : -1
    for (let row = 0; row <= rows; row++) {
      const u = row / rows
      const shade = .87 + .107 * cos(u * 55 + 2 * i) + .078 * sin(219 * u)
      const root = .042 * (1 - smoothstep(row, part * .52, part * 1.1))
      const centre = bob ? sample(u, steps) : undefined
      for (let j = 0; j <= steps; j++) {
        const p = sample(u, j)
        if (j === 0 && row <= part) p.lerp(surfaces[1 - i](u, j), .5)
        // Turn both surfaces onto a single rear arc. Match the comb
        // direction and grain where the waves meet behind the head.
        const turn = centre ? smoothstep(j, 28, 36) * smoothstep(u, .02, .22) * (1 - smoothstep(u, .83, .99)) : 0
        if (centre && turn) {
          const x = p.x - centre.x
          p.z += (centre.z - .0051 * x * x - p.z) * turn
          p.y += (centre.y + .163 * x + .0014 * x * x - p.y) * turn
        }
        const trail = u * 1.77 + .215 * side * (1 - turn) + .006 * sin(35 * u + .24 * j)
        const thin = .009 * smoothstep(row, part, part + 12) * (1 - smoothstep(j, 0, 4))
        batch.point(p, trail, .934 * j / steps + root - thin + .009 * (1 - smoothstep(j, 0, 2)), shade)
      }
    }
    batch.connect(start, rows, steps, side < 0)

    // Stagger fine temple roots and follow the wave with longer loose strands.
    for (let k = 0; k < 207; k++) {
      const fine = k < 132
      const u = fine ? .18 + next() * .55 : .03 + next() * .93
      const length = fine ? 4 + Math.floor(next() * 6) : 16
      const lift = fine ? 1.3 + next() * 2.8 : .72 + next() ** 2 * 7
      const drift = (next() - .5) * .047
      const path = Array.from({ length: length + 1 }, (_, j) =>
        sample(u + drift * sin(PI * j / length), fine ? j : 2 + j * 2, lift))
      if (fine) {
        const reach = 1.4 + 7.4 * next() ** 1.7
        for (let j = 0; j < 4; j++) {
          const w = (1 - j / 4) ** 2
          path[j].y -= reach * w
          path[j].x -= w * side * (.2 + next() * 1.84)
          path[j].z -= w * (2 + 2 * next())
        }
      }
      const radius = .045 + .076 * next()
      batch.lock(path, t => radius * sin(PI * t) ** .58, fine ? 8 : 24, 3, 1.56 + next() * 2.3)
    }
  }
}

// The hair turns under itself at the centre of the chignon. Follow the
// spiral with the texture as well as the free ends around the outside.
function chignon(batch: Locks) {
  const next = random(67143)
  const at = (t: number, a: number, loose = 0) => {
    const turn = a + 3.64 * t, rim = sin(PI * t)
    const r = (1 + .052 * sin(a * 4 - .24) + .017 * sin(a * 11) + loose) * rim
    const z = 173 + 34 * cos(t * PI) - 14 * Math.exp(-((t / .089) ** 2)) + 1.46 * r * sin(4 * a)
    return new T.Vector3(49 * r * cos(turn), -13 + 42 * r * sin(turn) + r * 3.6 * cos(turn), z)
  }
  const start = batch.count()
  for (let i = 0; i <= 80; i++) {
    const a = i * PI / 40
    for (let j = 0; j <= 32; j++) {
      const t = j / 32
      batch.point(at(t, a), i / 40 + .014 * sin(6 * t + a), .047 + .89 * t, .82 + .11 * cos(a * 4 + 1.45))
    }
  }
  batch.connect(start, 80, 32, true)
  for (let i = 0; i < 38; i++) {
    const a = next() * PI * 2, lift = .02 + next() ** 1.9 * .12
    const path = Array.from({ length: 15 }, (_, j) => at(.14 + j * .043, a, lift * sin(j * PI / 14)))
    batch.lock(path, t => .112 * sin(PI * t) ** .53, 20, 3, 2.5)
  }
  // Strands that have slipped out of the high turn over the temple.
  for (let k = 0; k < 17; k++) {
    const v = next()
    const path = [[61,74,7], [76,63,7], [85 + v * 6,47,-3], [87 + v * 9,30 + 6 * v,1], [77,21,13], [68,25,37]]
    batch.lock(path.map(([x,y,z]) => new T.Vector3(x, y + next() * 3, z + next() * 5)),
      t => (.12 + .193 * v) * sin(PI * t) ** .6, 18, 4, .79 + next() * 1.1)
  }
}

export function sweptHair(head: T.SkinnedMesh, mum: boolean, bob = false, cut?: 'round' | 'flipped' | 'cropped') {
  const { skeleton } = head
  const bone = skeleton.bones.find(b => b.name === 'head')!
  const batch = locks()
  const style = cut === 'cropped' ? croppedCut : cut ? roundCut : bob ? bobCut : mum ? rolls : taper
  brush(batch, style, mum, !!cut || bob)
  if (cut === 'round' || cut === 'flipped') brushedEnds(batch)
  else if (bob) looseWaves(batch)
  else if (mum && !cut) chignon(batch)
  const hair = new T.Mesh(batch.finish(), hairMaterial())
  hair.material.roughness = cut ? .545 : bob ? .462 : mum ? .39 : .429
  hair.material.specularIntensity = cut ? .19 : bob ? .255 : mum ? .29 : .236
  hair.material.color.set('#f3f7ff')
  if (cut === 'flipped') hair.scale.set(-.967, 1.038, .969)
  hair.name = cut ? 'shopBob' : bob ? 'wavyBob' : mum ? 'pinnedWaves' : 'sidePart'
  hair.position.setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(bone)])
  hair.position.add(new T.Vector3(0, mum ? 1.465 : 1.582, mum ? -.034 : -.097))
  hair.castShadow = hair.receiveShadow = true
  bone.add(hair)
}
