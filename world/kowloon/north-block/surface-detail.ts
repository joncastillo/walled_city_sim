import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { alleyBMetres, alleyWidth, type Plan } from './plan'
import { abreast, inYard, shops } from './shops'
import { laneFill, laneFloorAt } from './ground'
import { claimed } from './wall-claims'
import { barred, concertina, drain, flaked, lattice, letterboxes, oldDoor, sheetDoor, shutter } from './surface-detail-kit'

// Floor between the lane ribbon and the walls. Shop rooms and the clinic yard have their own floors above it.
export function floorFill(walls: Plan[][], lanes: Plan[][], low: boolean) {
  const under = (x: number, z: number) => inYard(x, z, 0) || shops.some(s => {
    const into = (x - s.x) * s.nx + (z - s.z) * s.nz
    return into > 0 && into < s.depth && Math.abs((x - s.x) * s.tx + (z - s.z) * s.tz) < s.width / 2
  })
  const { group, wet } = laneFill(walls, lanes, under, low ? .4 : .2)
  // An iron drain cover in every few damp patches.
  wet.forEach(([x, y, z], i) => {
    if (i % 4 || abreast(x, z, .3)) return
    const cover = drain(.3, .4, i)
    cover.position.set(x, y + .02, z)
    cover.rotation.y = i
    group.add(cover)
  })
  group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })
  return group
}

// Raycasting the whole block stalls the load, so keep only the triangles near the lane, in 2 m cells.
export function nearTriangles(root: T.Object3D) {
  const size = 1, key = (i: number, k: number) => i + ',' + k
  const cells = new Map<string, number[]>()
  for (let i = 0; i < alleyBMetres.length - 1; i++) {
    const [ax, az] = alleyBMetres[i], [bx, bz] = alleyBMetres[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az))
    for (let j = 0; j <= n; j++) for (const dx of [-1.2, 1.2]) for (const dz of [-1.2, 1.2]) cells.set(key(Math.floor((ax + (bx - ax) * j / n + dx) / size), Math.floor((az + (bz - az) * j / n + dz) / size)), [])
  }
  root.updateMatrixWorld(true)
  const v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], edge1 = new T.Vector3(), edge2 = new T.Vector3()
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
    const position = o.geometry.attributes.position, index = o.geometry.index
    for (let i = 0, count = index ? index.count : position.count; i < count; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(position, index ? index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)
      const [a, b, c] = v
      // Walls are large triangles; the thousands of small ones on pipes and floor only slow the rays.
      if (edge1.subVectors(b, a).cross(edge2.subVectors(c, a)).lengthSq() < 3e-4) continue
      if (Math.min(a.y, b.y, c.y) > 2.8 || Math.max(a.y, b.y, c.y) < -1.5) continue
      for (let x = Math.floor(Math.min(a.x, b.x, c.x) / size); x <= Math.floor(Math.max(a.x, b.x, c.x) / size); x++)
        for (let z = Math.floor(Math.min(a.z, b.z, c.z) / size); z <= Math.floor(Math.max(a.z, b.z, c.z) / size); z++)
          cells.get(key(x, z))?.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    }
  })
  const meshes = new Map([...cells].map(([k, list]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(list, 3))
    return [k, new T.Mesh(g)]
  }))
  const ray = new T.Raycaster()
  return (from: T.Vector3, dir: T.Vector3, far: number) => {
    ray.set(from, dir)
    ray.far = far
    const near = new Set<T.Mesh>()
    for (const t of [0, far]) {
      const mesh = meshes.get(key(Math.floor((from.x + dir.x * t) / size), Math.floor((from.z + dir.z * t) / size)))
      if (mesh) near.add(mesh)
    }
    return ray.intersectObjects([...near], false)[0]
  }
}

// Doors, plaster and drains studied from photos (studies-surfaces.json), hung only where rays find a clear flat wall.
export function surfaceDetail(root: T.Group) {
  const started = performance.now(), low = tier === 'low', r = random(9341), group = new T.Group()
  const cast = nearTriangles(root)
  const kinds = [
    { name: 'flaked', make: flaked, w: 1.1, h: 1.3, y: 1.35, count: low ? 2 : 4 },
    { name: 'concertina', make: concertina, w: .9, h: 2.2, y: 1.1, count: low ? 1 : 3 },
    { name: 'door', make: oldDoor, w: .84, h: 2.14, y: 1.07, count: low ? 1 : 3 },
    { name: 'lattice', make: lattice, w: .84, h: 2.1, y: 1.05, count: 2 },
    { name: 'shutter', make: shutter, w: 1, h: 2.2, y: 1.1, count: 2 },
    { name: 'sheetdoor', make: sheetDoor, w: .82, h: 2.05, y: 1.025, count: 2 },
    { name: 'barred', make: barred, w: .7, h: .62, y: 1.55, count: 4 },
    { name: 'letterbox', make: letterboxes, w: .44, h: .54, y: 1.3, count: 3 },
  ]
  const spots: { s: number, side: number, p: T.Vector3, n: T.Vector3, t: T.Vector3 }[] = []
  let done = 0
  const line = alleyBMetres
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], L = Math.hypot(bx - ax, bz - az)
    for (let u = 0; u < L; u += .4) spots.push({ s: done + u, side: 0, p: new T.Vector3(ax + (bx - ax) * u / L, 0, az + (bz - az) * u / L), n: new T.Vector3(-(bz - az) / L, 0, (bx - ax) / L), t: new T.Vector3((bx - ax) / L, 0, (bz - az) / L) })
    done += L
  }
  const order = spots.flatMap(s => [1, -1].map(side => ({ ...s, side }))).map(s => ({ s, k: r() })).sort((a, b) => a.k - b.k).map(o => o.s)
  const taken: T.Box3[] = [], placed: string[] = []
  // Turn by turn, so each kind gets its share of the clear walls.
  const left = kinds.map(k => k.count)
  let next = 0
  for (const spot of order) {
    if (!left.some(Boolean)) break
    while (!left[next % kinds.length]) next++
    const kind = kinds[next % kinds.length]
    const out = spot.n.clone().multiplyScalar(spot.side), along = spot.t
    const depths: number[] = []
    for (const a of [-.5, 0, .5]) for (const b of [-.46, 0, .46]) {
      const from = spot.p.clone().addScaledVector(along, a * kind.w)
      from.y = kind.y + b * kind.h
      const hit = cast(from, out, alleyWidth / 2 + .35)
      if (!hit?.face || hit.distance < alleyWidth / 2 - .3 || hit.face.normal.dot(out) > -.96) break
      depths.push(hit.distance)
    }
    if (depths.length < 9 || Math.max(...depths) - Math.min(...depths) > (kind.w < .75 ? .012 : .07)) continue
    const at = spot.p.clone().addScaledVector(out, Math.min(...depths) - .004)
    at.y = kind.y
    const box = new T.Box3().setFromCenterAndSize(at, new T.Vector3(Math.abs(along.x) * kind.w + .06, kind.h, Math.abs(along.z) * kind.w + .06))
    if (abreast(at.x, at.z, .3) || claimed(box) || taken.some(t => t.intersectsBox(box))) continue
    const item = kind.make(kind.w, kind.h, Math.floor(r() * 1000))
    item.position.copy(at)
    item.rotation.y = Math.atan2(-out.x, -out.z)
    group.add(item)
    taken.push(box.expandByScalar(.2))
    placed.push([kind.name, at.x, at.y, at.z, -out.x, -out.z].map(v => typeof v === 'number' ? v.toFixed(2) : v).join(' '))
    left[next % kinds.length]--
    next++
  }
  // Iron drain covers and their wet seams down the middle of the lane floor.
  for (let k = 6, n = 0; k < spots.length && n < (low ? 3 : 8); k += 9 + Math.floor(r() * 9)) {
    const spot = spots[k], at = spot.p.clone().setY(laneFloorAt(spot.p.x, spot.p.z) + .01)
    if (abreast(at.x, at.z, .3)) continue
    const item = drain(.34, .62, k)
    item.position.copy(at)
    item.rotation.y = Math.atan2(spot.t.x, spot.t.z)
    group.add(item)
    placed.push(['drain', at.x, at.y, at.z, spot.t.x, spot.t.z].map(v => typeof v === 'number' ? v.toFixed(2) : v).join(' '))
    n++
  }
  console.log('surface-detail ' + Math.round(performance.now() - started) + 'ms\n' + placed.join('\n'))
  group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false })
  root.add(group)
}
