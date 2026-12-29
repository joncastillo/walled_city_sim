import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Bones } from '../people/skeleton'
import { hangingHair } from './tail'
import { crown } from './crown'
import { hairMaterial, locks, type Locks } from '../people/hair-locks'

function temples(batch: Locks) {
  const rand = random(389)
  const moving = []
  for (const side of [-1, 1]) {
    const start = batch.count()
    for (let i = 0; i < 49; i++) {
      const deep = rand(), off = 2 * rand() - 1, end = (side < 0 ? 1118 : 1137) + rand() * 69
      const fly = i > (side < 0 ? 7 : 12)
      const high = side > 0 ? 7 : 2, bow = 4 * Math.cos(i * 1.71) + (side < 0 ? 2.6 : .8)
      const path = [
        [-9 * side, 1280, -36], [36, 1251 + high + 8 * off, -34 + off * 4], [55, 1231 + high + off * 7, -15 + off * 8],
        [62 + deep * 11 + bow, 1216, -7 + off * 11], [61 + deep * 12 + bow, 1194, 3 + off * 10],
        [61 + deep * 12, (end + 1191) / 2, 10 + off * 8], [60 + deep * 11 - bow, end, 12 + off * 18],
      ].map(([x, y, z]) => new T.Vector3(side * (x + 3 * off), y, z))
      const r = fly ? .046 + rand() * .071 : .26 + rand() * .59
      batch.lock(path, t => r * (1 - t) ** .88, 24, fly ? 3 : 5, 1.26 + rand() * .73, .56, 1)
    }
    moving.push({ start, end: batch.count() })
    // The longer sweep crosses the temple and tucks behind the ear.
    for (let i = 0; i < 45; i++) {
      const f = rand(), d = (f - .52) * 10 + (side > 0 ? 6 : 0), edge = i > 7
      const path = [[-10 * side,1272,-36], [21,1263 + d,-42], [45,1241 + 1.46 * d,-29],
        [60,1221 + 1.2 * d,-13], [65,1196 + d,7], [66,1185,16], [61,1153,21]]
        .map(([x,y,z]) => new T.Vector3(side * (x + f * 2), y, z + rand() * 3))
      const r = edge ? .056 : .11 + rand() * .16
      batch.lock(path, t => r * Math.sin(t * Math.PI) ** .6, 24, edge ? 3 : 5, 1.2 + rand() * .82)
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
      return new T.Vector3(x + Math.sin(angle) * r + curl * T.MathUtils.smoothstep(t, .68, 1),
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
