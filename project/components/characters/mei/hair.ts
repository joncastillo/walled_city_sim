import * as T from 'three'
import { random } from '../../../../engine/objects'
import type { Bones } from '../people/skeleton'
import { hangingHair } from './tail'
import { crown } from './crown'
import { hairMaterial, locks, type Locks } from './locks'

function temples(batch: Locks) {
  const rand = random(389)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const deep = rand(), off = 2 * rand() - 1, end = 1141 + rand() * 61
      const fly = i > 11
      const path = [
        [6, 1288, -33], [36, 1260 + 9 * off, -33 + off * 4], [55, 1236 + off * 7, -15 + off * 9],
        [60 + deep * 12, 1216, -6 + off * 10], [61 + deep * 11, 1194, 3 + off * 9],
        [60 + deep * 7, (end + 1191) / 2, 10 + off * 9], [54 + deep * 11, end, 8 + off * 17],
      ].map(([x, y, z]) => new T.Vector3(side * (x + 3 * off), y, z))
      const r = fly ? .08 + rand() * .15 : .6 + rand() * 1.8
      batch.lock(path, t => r * (1 - t) ** .93, 22, fly ? 3 : 6, .95 + rand() * .65, .56, 1)
    }
    // The longer sweep crosses the temple and tucks behind the ear.
    for (let i = 0; i < 15; i++) {
      const f = rand(), d = f * 6, edge = i > 3
      const path = [[-8 * side,1273,-37], [21,1264 + d,-41], [46,1248 + 2 * d,-32],
        [65,1220 + 2 * d,-11], [66,1198 + d,8], [67,1185,16], [62,1153,19]]
        .map(([x,y,z]) => new T.Vector3(side * (x + f * 2), y, z + rand() * 3))
      const r = edge ? .09 : .27 + rand() * .6
      batch.lock(path, t => r * Math.sin(t * Math.PI) ** .6, 24, edge ? 3 : 5, .72 + rand() * .53)
    }
  }
}

const tailPath = [
  [0,1257,126], [0,1259,148], [0,1245,167], [1,1207,179], [2,1165,174],
  [-2,1121,165], [-6,1081,158], [-3,1042,140], [8,1007,146], [23,984,173],
]
function ponytail(batch: Locks) {
  const rand = random(804)
  for (let i = 0; i < 36; i++) {
    const a = i * 2.4, fly = i > 12, spread = i ? (fly ? 33 : 18 + rand() * 6) : 0
    const length = i ? 13 + rand() * 52 : 0
    const path = tailPath.map(([x, y, z], j) => {
      const t = j / (tailPath.length - 1), angle = a + 1.15 * Math.sin(5 * t) + 1.7 * t
      const r = spread * T.MathUtils.smoothstep(t, 0, .45) * (.98 + .18 * Math.sin(t * 4))
      return new T.Vector3(x + Math.sin(angle) * r, y + length * t * t, z + r * Math.cos(angle) * .76)
    })
    const size = i ? (fly ? .08 + rand() * .14 : 6 + rand() * 8) : 24
    batch.lock(path, t => size * (i ? .17 + .88 * Math.sin(t * 2.35) : .48 + .61 * Math.sin(t * 3.25))
      * (1 - T.MathUtils.smoothstep(t, .66, 1)), fly ? 24 : 48, i ? fly ? 3 : 9 : 20, .8 + rand() * .55, .88, 1)
  }
}

export function hair(model: T.Object3D, bones: Bones, bag: boolean) {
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
  temples(cap)
  ponytail(tail)
  const shell = new T.Mesh(cap.finish(), look)
  shell.name = 'sweptHair'
  const band = new T.Mesh(new T.CylinderGeometry(.015, .016, .014, 24), new T.MeshStandardMaterial({ color: '#812d34' }))
  band.rotation.x = Math.PI / 2
  band.position.set(0, 1.257, .129)
  root.add(shell, band)
  const swing = hangingHair(root, bones, tail, tailPath, look, bag)
  const p = shell.geometry.attributes.position
  const loose = cap.along.flatMap((t, i) => t ? [{ i, t: t * t, x: p.getX(i), z: p.getZ(i) }] : [])
  return (time: number, dt: number, wind?: [number, number, number]) => {
    const move = swing(time, dt, wind)
    for (const { i, t, x, z } of loose) {
      p.setX(i, x + move.x * t * .06)
      p.setZ(i, z + move.z * t * .09)
    }
    p.needsUpdate = true
  }
}
