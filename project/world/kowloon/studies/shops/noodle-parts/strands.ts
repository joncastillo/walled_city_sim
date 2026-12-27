import { T, place, random } from '../kit'

// Loose yellow noodles lying in a heap: many short strands, thicker towards the middle.
let strands: { geometry: T.BufferGeometry, material: T.Material } | undefined
let sticks: { geometry: T.BufferGeometry, material: T.Material } | undefined
// `cut` lays the heap in short, nearly straight lengths, as noodles chopped off the rollers lie.
export function heap(g: T.Object3D, x: number, y: number, z: number, rx: number, rz: number, tall: number, count: number, seed: number, cut = false) {
  // One curled length, a loop and a tail, so a pile of them tangles like fresh noodles.
  strands ??= { geometry: new T.TubeGeometry(new T.CatmullRomCurve3([[-.052, 0, -.004], [-.03, .004, .022], [-.004, .007, .012], [-.012, .003, -.014], [.008, -.001, -.022], [.022, .005, .004], [.036, .002, .02], [.052, 0, .006]].map(p => new T.Vector3(...p))), 18, .0019, 3), material: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .75 }) }
  sticks ??= { geometry: new T.TubeGeometry(new T.CatmullRomCurve3([[-.045, 0, 0], [-.015, .002, .0025], [.016, .001, .001], [.045, 0, -.002]].map(p => new T.Vector3(...p))), 4, .0019, 3), material: strands.material }
  const lengths = cut ? sticks : strands, r = random(seed), mesh = new T.InstancedMesh(lengths.geometry, lengths.material, count)
  const at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r())
    at.position.set(Math.cos(a) * d * rx, .006 + r() * tall * (1 - d * d), Math.sin(a) * d * rz)
    at.rotation.set((r() - .5) * .8, r() * Math.PI * 2, (r() - .5) * .8)
    // Cut lengths fall in loose bundles that run roughly the same way.
    if (cut) at.rotation.set((r() - .5) * .25, Math.sin(at.position.x * 31) * .9 + Math.sin(at.position.z * 47) * .6 + (r() - .5) * .7, (r() - .5) * .35)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.106 + r() * .014, .74, .46 + r() * .26))
  }
  mesh.name = 'heap'
  // Instanced and moving parts stay out of the lane's geometry bake.
  mesh.userData.live = true
  place(g, mesh, x, y, z)
}

// A coiled nest of fresh noodles: curled loops of strand piled into a low dome.
let loops: { geometry: T.BufferGeometry, material: T.Material } | undefined
export function nest(g: T.Object3D, x: number, y: number, z: number, radius: number, seed: number, strands = 1300) {
  loops ??= { geometry: new T.TorusGeometry(.019, .0015, 3, 12, Math.PI * 1.5), material: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .65 }) }
  const r = random(seed + 500), mesh = new T.InstancedMesh(loops.geometry, loops.material, strands), at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < mesh.count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius * .85, top = radius * .95 * (1 - (d / radius) ** 2)
    at.position.set(Math.cos(a) * d, .008 + r() * top, Math.sin(a) * d)
    at.rotation.set(Math.PI / 2 + (r() - .5) * 1.2, (r() - .5) * 1.2, r() * Math.PI * 2)
    at.scale.setScalar(.7 + r() * .6)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.102 + r() * .012, .85, .4 + r() * .18))
  }
  mesh.userData.live = true
  return place(g, mesh, x, y, z)
}

// All the loose heaps under one name become one instanced mesh, their strands taken in turn so that drawing only
// the first half thins every heap alike.
export function gather(g: T.Object3D) {
  const found = new Map<string, T.InstancedMesh[]>()
  for (const child of g.children) if (child instanceof T.InstancedMesh && child.name === 'heap') {
    const id = child.userData.doc ?? ''
    found.set(id, [...found.get(id) ?? [], child])
  }
  const matrix = new T.Matrix4(), tone = new T.Color()
  for (const [id, heaps] of found) {
    const one = new T.InstancedMesh(heaps[0].geometry, heaps[0].material, heaps.reduce((n, h) => n + h.count, 0))
    for (let i = 0, at = 0; at < one.count; i++) for (const part of heaps) {
      if (i >= part.count) continue
      part.getMatrixAt(i, matrix)
      part.getColorAt(i, tone)
      part.updateMatrix()
      one.setMatrixAt(at, matrix.premultiply(part.matrix))
      one.setColorAt(at++, tone)
    }
    one.userData = { live: true, doc: id }
    g.add(one)
    for (const part of heaps) g.remove(part)
  }
}
