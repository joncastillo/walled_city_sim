import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Bones } from '../people/skeleton'
import { hangingHair } from './tail'
import { crown } from './crown'
import { hairMaterial, locks, type Locks } from '../people/hair-locks'

function temples(batch: Locks) {
  const rand = random(389)
  const moving = []
  const loose = random(42515)
  for (const side of [-1, 1]) {
    const start = batch.count()
    for (let i = 0; i < 74; i++) {
      const deep = rand(), off = 2 * rand() - 1, high = side > 0 ? 5 : 0
      const fine = i > (side > 0 ? 29 : 20)
      const end = (side < 0 ? 1149 : 1147) + 56 * rand()
      const bow = 2.33 * Math.cos(i * 1.71) + (side < 0 ? 1.4 : -2.5)
      const path = [
        [-7 * side, 1280, -29], [33, 1254 + high + 7 * off, -36 + off * 5], [49, 1239 + high + off * 10, -22 + off * 6],
        [60 + deep * 7 + bow, 1219, -14 + off * 6], [58 + deep * 7 + bow, 1196, -5 + off * 9],
        [55 + deep * 6 + bow * .6, (end + 1196) / 2, -1 + off * 8], [54 + deep * 6 - bow, end, 8 + off * 13],
      ].map(([x, y, z]) => new T.Vector3(side * (x + 2 * off), y, z))
      const r = fine ? .065 + rand() * .084 : .39 + rand() * (side > 0 ? 1.13 : .83)
      batch.lock(path, t => r * (1 - t ** 1.6) ** 1.43, 24, fine ? 3 : 5, 1.03 + rand() * .65, .62, 1)
    }
    // Loose lengths slip from above one ear to the nape.
    if (side < 0) for (let i = 0; i < 66; i++) {
      const q = loose(), f = loose() - .5, tip = 1089 + 74 * loose()
      const path = [[18,1282,-29], [44,1262,-35], [62,1236,-16], [70,1217,3],
        [74,1215 + f * 6,24], [76,1211 + f * 10,43], [77,1196 + f * 13,63],
        [78,1170,76], [75,1141 + 11 * f,85], [61 + 17 * f,tip,107]].map(([x,y,z], j) => {
        const part = T.MathUtils.smoothstep(j, 1, 6)
        return new T.Vector3(side * (x + (q - .48) * part * 6), y, z + part * 18 * f)
      })
      const radius = i < 13 ? .45 + .64 * loose() : .055 + .075 * loose()
      batch.lock(path, t => radius * (1 - t ** 2) ** 1.38, 26, 3, .96 + loose() * .72, .77, 1)
    }
    moving.push({ start, end: batch.count() })
    // Fine hair gathers between the temple and the front of the ear.
    for (let i = 0; i < 56; i++) {
      const f = rand(), d = (f - .45) * 14 + (side > 0 ? 4 : 0)
      const path = [[-10 * side,1272,-30], [22,1258 + d,-40], [44,1239 + d,-30],
        [55,1220 + d,-16], [59,1205 + d,1], [60,1192 + d,7], [59 + rand() * 6,1167 + rand() * 26,10 + d]]
        .map(([x,y,z]) => new T.Vector3(side * (x + f * 6), y, z + 3 * rand()))
      const r = i > 14 ? .076 : .28 + rand() * .42
      batch.lock(path, t => r * Math.sin(t * Math.PI) ** .93, 23, 3, .99 + rand() * .43)
    }
  }
  return moving
}

const tailPath = [
  [0,1257,126], [0,1259,148], [0,1245,167], [1,1207,179], [2,1165,174],
  [-3,1121,163], [-10,1081,153], [-10,1042,142], [4,1006,153], [19,983,175],
]
// The same tied locks drape over the top of the satchel. Give the
// solver a clear resting path, even on the first frame or a teleport.
const overBag = [...tailPath.slice(0, 3), [1,1209,184], [2,1171,191],
  [-3,1137,208], [-10,1104,235], [-10,1067,244], [3,1029,245], [20,999,255]]

function ponytail(batch: Locks, centre: number[][]) {
  const rand = random(804)
  let outer = 0
  for (let i = 0; i < 53; i++) {
    if (i === 9) outer = batch.count()
    const a = i * 2.4, fly = i > 19, spread = i ? (fly ? 37 + rand() * 7 : 18 + rand() * 15) : 0
    const length = i ? -5 + rand() * 58 : 22
    const curl = (rand() - .5) * 71
    const path = centre.map(([x, y, z], j) => {
      const t = j / (centre.length - 1)
      const angle = a + 1.25 * Math.sin(6 * t) + 1.95 * t + .55 * Math.cos(t * 9 + a) + t ** 3 * Math.sin(2 * a)
      const r = spread * T.MathUtils.smoothstep(t, 0, .45) * (1 + .17 * Math.sin(t * 4) - .28 * T.MathUtils.smoothstep(t, .715, 1))
      // Brush some of the upper length to one side, leaving the centre
      // of the swinging mass aligned with the elastic.
      const sweep = 11.5 * Math.exp(-(((j - 4.56) / 1.51) ** 2))
      return new T.Vector3(x - sweep + Math.sin(angle) * r + curl * T.MathUtils.smoothstep(t, .68, 1),
        y + length * t * t, z + r * Math.cos(angle) * .75)
    })
    const size = i ? (fly ? .066 + rand() * .135 : 5 + rand() * 8.6) : 26
    const taper = .55 + .12 * Math.cos(a), sides = !i ? 20 : fly ? 3 : 9
    batch.lock(path, t => {
      const width = i ? .14 + .95 * Math.sin(t * 2.28) : .43 + .65 * Math.sin(t * 3.04)
      return size * width * (1 - T.MathUtils.smoothstep(t, taper, 1) ** .85)
    }, fly ? 24 : 48, sides, 1 + rand() * .7, .88, 1)
  }
  return outer
}

export function hair(model: T.Object3D, bones: Bones, bag: T.Group | null) {
  for (const part of ['Fringe', 'Locks', 'Strands']) model.getObjectByName('mei' + part)?.removeFromParent()
  const head = model.getObjectByName('meiHead') as T.SkinnedMesh
  const geo = head.geometry, { position, uv } = geo.attributes
  // Only the two UV islands behind the occiput belong to the old tied hair.
  const indices = geo.index!.array, scalp: number[] = []
  for (let i = 0; i < indices.length; i += 3) {
    const k = indices[i]
    if (position.getZ(k) > .105 && uv.getX(k) > .55 && uv.getY(k) > .63) continue
    scalp.push(k, indices[i + 1], indices[i + 2])
  }
  geo.setIndex(scalp)
  const root = new T.Group()
  root.position.setFromMatrixPosition(head.skeleton.boneInverses[head.skeleton.bones.indexOf(bones.head)])
  bones.head.add(root)
  const cap = locks(), tail = locks(), look = hairMaterial()
  look.roughness = .495
  look.bumpScale = .143
  look.specularIntensity = .188
  look.anisotropy = .65
  crown(cap)
  const templesBySide = temples(cap)
  const path = bag ? overBag : tailPath
  const outer = ponytail(tail, path)
  const shell = new T.Mesh(cap.finish(), look)
  shell.name = 'sweptHair'
  const band = new T.Mesh(new T.CylinderGeometry(.015, .016, .014, 24), new T.MeshStandardMaterial({ color: '#812d34' }))
  band.rotation.x = Math.PI / 2
  band.position.set(0, 1.257, .129)
  root.add(shell, band)
  const swing = hangingHair(root, bones, tail, path, look, bag, outer)
  // Only the short wisps move relative to the skull. Upload two ranges,
  // leaving the crown and the locks tucked behind the ears in place.
  const p = shell.geometry.attributes.position as T.BufferAttribute
  p.setUsage(T.DynamicDrawUsage)
  const loose = templesBySide.map(({ start, end }) => ({
    start, rest: p.array.slice(3 * start, 3 * end), weights: cap.along.slice(start, end).map(t => t * t),
  }))
  return (time: number, dt: number, wind?: [number, number, number]) => {
    const move = swing(time, dt, wind)
    p.clearUpdateRanges()
    for (const { start, rest, weights } of loose) {
      for (let j = 0; j < weights.length; j++) {
        p.setX(start + j, rest[j * 3] + move.x * weights[j] * .06)
        p.setZ(start + j, rest[j * 3 + 2] + move.z * weights[j] * .09)
      }
      p.addUpdateRange(start * 3, rest.length)
    }
    p.needsUpdate = true
  }
}
