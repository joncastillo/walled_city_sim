import * as T from 'three'
import { random } from '../../../../engine/objects'
import { crown } from '../mei/crown'
import { hangingHair } from '../mei/tail'
import { hairMaterial, locks, removeTie, type Locks } from './hair-locks'
import type { Bones } from './skeleton'

const { smoothstep } = T.MathUtils

// Fit the shared part to a lower elastic. Keep the roots on the scalp
// and ease the sides out before the lengths turn under the ears.
function lowPart(geometry: T.BufferGeometry, count: number) {
  const p = geometry.attributes.position
  for (let i = 0; i < count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const back = smoothstep(z, .058, .128)
    const centre = 1 - smoothstep(Math.abs(x), .016, .064)
    const gather = centre * smoothstep(z, .08, .13) * (1 - smoothstep(y, 1.267, 1.303)) * smoothstep(y, 1.17, 1.243)
    // The fall into the elastic must go around the back of the skull.
    const round = centre * smoothstep(y, 1.212, 1.255) * smoothstep(z, .06, .12) * (1 - smoothstep(z, .119, .134))
    const bulk = smoothstep(y, 1.188, 1.246) * (1 - smoothstep(y, 1.258, 1.31))
    const part = smoothstep(y, 1.254, 1.294) * (1 - smoothstep(z, 0, .064))
    const side = smoothstep(Math.abs(x), .047, .072)
    const lift = smoothstep(y, 1.238, 1.287) * (1 - smoothstep(y, 1.289, 1.319))
    const wide = smoothstep(Math.abs(x), .012, .045)
    const temple = side * (1 - smoothstep(y, 1.207, 1.252)) * (1 - smoothstep(z, .017, .076))
    const ear = smoothstep(-x, .055, .067) * (1 - smoothstep(Math.abs(y - 1.218), .004, .019))
      * (1 - smoothstep(Math.abs(z - .042), .006, .017))
    const peak = smoothstep(y, 1.282, 1.32)
    p.setXYZ(i, x * (1 - bulk * .016 + .032 * lift - .049 * temple) - .0025 * part - .003 * ear,
      y - .059 * gather - .003 * peak + .0047 * lift * wide + .003 * temple, z + .004 * back - .001 * part + .015 * round)
  }
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}

type Path = T.Vector3Tuple[]

// The short side falls behind the ear. On the other side, a few tapered
// locks leave the part early and brush the forehead. Bind millimetres.
function fringe(batch: Locks, rand: () => number) {
  function section(guide: Path, width: number, length: number, thick: number, count: number) {
    for (let i = 0; i < count; i++) {
      const fine = i >= count * .29
      const offset = (rand() - .5) * width, end = (rand() - .5) * length
      const wave = rand() * 2 - 1
      const path = guide.map(([x, y, z], j) => {
        const t = j / (guide.length - 1), arc = Math.sin(Math.PI * t)
        return new T.Vector3(x + offset * (.5 + .65 * arc) + 2 * wave * t,
          y + end * t ** 3 + wave * 2.4 * arc, z + .29 * offset + wave * 3 * arc + .2 * end * t)
      })
      const r = fine ? .044 + rand() * .082 : thick * (.37 + .63 * rand())
      batch.lock(path, t => r * (1 - t ** 2.36), 15, fine ? 3 : 5, .84 + 1.27 * rand(), .56)
    }
  }
  section([[-18,1282,-30], [-1,1271,-42], [21,1261,-45], [40,1247,-34], [53,1220,-14]], 7, 9, .92, 55)
  section([[-12,1282,-30], [5,1271,-43], [25,1263,-42], [43,1249,-34], [55,1218,-9]], 4, 7, .52, 27)
  section([[33,1275,-25], [51,1247,-25], [58,1220,-9], [61,1200,8], [61,1183,12]], 4, 12, .28, 18)
  section([[-37,1278,-20], [-53,1256,-21], [-63,1229,-6], [-68,1203,3], [-71,1182,6],
    [-68,1161,8], [-56,1140,13]], 6, 23, 1.08, 71)
  section([[-48,1250,-18], [-65,1221,-1], [-71,1198,6], [-73,1175,6], [-68,1155,9], [-52,1136,14]], 5, 28, .47, 39)
  section([[42,1241,-9], [62,1223,9], [64,1206,3], [65,1185,6], [62,1160,13], [55,1140,15]], 3, 15, .14, 16)
}

// One low tie. The short lengths at its edge lag the core when she looks up.
const tail: Path = [[0,1199,133], [0,1185,143], [1,1162,146], [4,1131,140], [2,1107,128],
  [-3,1089,117], [-7,1072,117], [-10,1061,122]]

function lengths(batch: Locks, rand: () => number) {
  let outer = 0
  for (let i = 0; i < 158; i++) {
    if (i === 68) outer = batch.count()
    const loose = i >= 68, fly = loose && i % 4 !== 0
    const angle = i * 2.4, lift = rand() * 26 - 9, wave = rand() * .7, curl = rand() * 2 - 1
    const radius = (loose ? .93 + rand() * .16 : Math.sqrt(rand())) * 30
    const path = tail.map(([x, y, z], j) => {
      const t = j / (tail.length - 1), s = Math.sin(t * 2.84)
      const bend = wave * Math.sin(t * 5.1 + angle) + angle + .73 * t
      const r = radius * (.17 + s * .83)
      return new T.Vector3(x + r * Math.cos(bend) + curl * 13 * t ** 3,
        y + lift * t * t, z + r * Math.sin(bend) * .77)
    })
    const width = fly ? .07 + rand() * .091 : (.58 + rand() * .48) * 7.4
    batch.lock(path, t => width * (.67 + .4 * Math.sin(t * 3)) * (1 - t ** 3.8), 24,
      fly ? 3 : 7, .79 + rand() * 1.12, .82, 1)
  }
  return outer
}

export function tiedRoots(head: T.SkinnedMesh, bones: Bones) {
  const model = head.parent!
  for (const part of ['meiFringe', 'meiLocks', 'meiStrands']) model.getObjectByName(part)?.removeFromParent()
  head.geometry = head.geometry.clone()
  removeTie(head.geometry)
  const root = new T.Group()
  root.position.setFromMatrixPosition(head.skeleton.boneInverses[head.skeleton.bones.indexOf(bones.head)])
  bones.head.add(root)
  return root
}

export function tiedHair(head: T.SkinnedMesh, bones: Bones) {
  const root = tiedRoots(head, bones)
  const cap = locks(), ends = locks(), rand = random(4630)
  crown(cap)
  const top = cap.count()
  fringe(cap, rand)
  const look = hairMaterial(), geometry = cap.finish()
  lowPart(geometry, top)
  const shell = new T.Mesh(geometry, look)
  shell.name = 'sweptHair'
  const band = new T.Mesh(new T.CylinderGeometry(.012, .014, .012, 16), new T.MeshStandardMaterial({ color: '#493330' }))
  band.position.set(0, 1.199, .133)
  band.rotation.x = 1.31
  root.add(shell, band)
  const outer = lengths(ends, rand)
  return hangingHair(root, bones, ends, tail, look, null, outer)
}
