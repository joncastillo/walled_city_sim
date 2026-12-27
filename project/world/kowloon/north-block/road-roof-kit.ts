import * as T from 'three'
import type { XYZ } from '../../../../engine/objects'

// Instanced thin parts for the roof line, and a record of what already stands on the roofs, so that nothing added
// passes through anything else. Metres, in the frame of the road group.

export function occupancy(g: T.Object3D, above: number) {
  const taken: T.Box3[] = []
  g.updateMatrixWorld(true)
  const inverse = g.matrixWorld.clone().invert(), at = new T.Matrix4()
  // Stains and grime painted on flat sheets along a wall take up no room.
  const add = (box: T.Box3, m: T.Matrix4) => { const b = box.clone().applyMatrix4(m); if (b.max.y > above && b.max.z - b.min.z > .0035) taken.push(b) }
  g.traverse(node => {
    const mesh = node as T.InstancedMesh
    if (!mesh.isMesh) return
    mesh.geometry.computeBoundingBox()
    const base = new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)
    if (!mesh.isInstancedMesh) return add(mesh.geometry.boundingBox!, base)
    for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, at); add(mesh.geometry.boundingBox!, at.premultiply(base)) }
  })
  // A little slack, so that parts may rest on one another.
  const clear = (b: T.Box3) => !taken.some(o => o.min.x < b.max.x - .006 && o.max.x > b.min.x + .006 &&
    o.min.y < b.max.y - .006 && o.max.y > b.min.y + .006 && o.min.z < b.max.z - .006 && o.max.z > b.min.z + .006)
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
    new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1))
  // Sample a thin line, such as a stay or a cable.
  const lineClear = (a: XYZ, b: XYZ) => {
    for (let i = 1; i < 24; i++) {
      const p = new T.Vector3(...a).lerp(new T.Vector3(...b), i / 24)
      if (!clear(new T.Box3(p.clone().subScalar(.012), p.clone().addScalar(.012)))) return false
    }
    return true
  }
  return { box, clear, lineClear, take: (b: T.Box3) => { taken.push(b) } }
}

type Shape = 'rod' | 'drum' | 'cube' | 'sheet' | 'leaf'
export function parts() {
  const lists = new Map<string, { m: T.Matrix4, c: T.Color }[]>()
  const dummy = new T.Object3D(), up = new T.Vector3(0, 1, 0)
  const push = (shape: Shape, doc: string, color: string) => {
    dummy.updateMatrix()
    const key = shape + '|' + doc
    if (!lists.has(key)) lists.set(key, [])
    lists.get(key)!.push({ m: dummy.matrix.clone(), c: new T.Color(color) })
  }
  const rod = (doc: string, a: XYZ, b: XYZ, radius: number, color: string, shape: 'rod' | 'drum' = 'rod') => {
    const from = new T.Vector3(...a), along = new T.Vector3(...b).sub(from)
    dummy.position.copy(from).addScaledVector(along, .5)
    dummy.scale.set(radius, along.length(), radius)
    dummy.quaternion.setFromUnitVectors(up, along.normalize())
    push(shape, doc, color)
  }
  const solid = (shape: 'cube' | 'sheet' | 'leaf', doc: string, at: XYZ, size: XYZ, color: string, turn: XYZ = [0, 0, 0]) => {
    dummy.position.set(...at); dummy.scale.set(...size); dummy.rotation.set(...turn)
    push(shape, doc, color)
  }
  // A hanging or sagging cable as a run of short rods.
  const cable = (doc: string, a: XYZ, b: XYZ, sag: number, radius: number, color: string) => {
    const point = (t: number): XYZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]
    for (let i = 0; i < 8; i++) rod(doc, point(i / 8), point((i + 1) / 8), radius, color)
  }
  function build(low: boolean) {
    const g = new T.Group()
    g.userData.live = true
    // Corrugated sheet: a unit square in plan, ribs running along z.
    const sheet = new T.PlaneGeometry(1, 1, low ? 24 : 64, 1).rotateX(-Math.PI / 2)
    const at = sheet.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, Math.cos(at.getX(i) * Math.PI * 2 * (low ? 8 : 14)) * .5)
    sheet.computeVertexNormals()
    const geometry: Record<Shape, T.BufferGeometry> = {
      rod: new T.CylinderGeometry(1, 1, 1, low ? 4 : 6, 1, true),
      drum: new T.CylinderGeometry(1, 1, 1, low ? 10 : 20),
      cube: new T.BoxGeometry(1, 1, 1), sheet,
      leaf: new T.CircleGeometry(.5, 5),
    }
    const solidPaint = new T.MeshStandardMaterial({ roughness: .72, metalness: .15 })
    const sheetPaint = new T.MeshStandardMaterial({ roughness: .6, metalness: .3, side: T.DoubleSide })
    const leafPaint = new T.MeshLambertMaterial({ side: T.DoubleSide })
    for (const [key, list] of lists) {
      const [shape, doc] = key.split('|') as [Shape, string]
      const mesh = new T.InstancedMesh(geometry[shape], shape === 'sheet' ? sheetPaint : shape === 'leaf' ? leafPaint : solidPaint, list.length)
      list.forEach((item, i) => { mesh.setMatrixAt(i, item.m); mesh.setColorAt(i, item.c) })
      mesh.computeBoundingSphere()
      mesh.userData.doc = doc
      mesh.userData.live = true
      g.add(mesh)
    }
    return g
  }
  return { rod, solid, cable, build }
}
export type Parts = ReturnType<typeof parts>
export type Room = ReturnType<typeof occupancy>
