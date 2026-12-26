import * as T from 'three'

// Lets still things that look alike go to the graphics card in one call.
//
// Every call to draw something costs the processor far more than it costs a strong graphics card. On 2026-12-26 one
// view of the street took 3,440 calls and 50 ms a frame while the card was idle nine tenths of the time.
//
// Here the shapes of still meshes move into a few large lists that they share. Each mesh stays in the scene with its
// own name, its own box and its own place in every rule that hides it: it only remembers its slice of the shared
// list. When Three.js has sorted what to draw, neighbours in that order with the same material and the same shared list
// go out in one call (tools/three-patch.ts). The triangles arrive in the order they always did, so the picture stays.
//
// New scenery needs nothing: whatever the static batcher (engine/objects.ts) has merged and frozen takes part.
//
// The changes to Three.js are made when the game is built, so the dev server draws every mesh by itself as before.
export type Slice = {
  // The shared shape that holds this mesh, and where its corners start in the shared list of triangles.
  shape: T.BufferGeometry, start: number, count: number
  // Meshes with the same number may be drawn in one call: same shared shape, same place in the world, same shadows.
  kin: number
}
type Sliced = T.Mesh & { slice?: Slice, boundingSphere?: T.Sphere | null }

// The most corner points in one shared shape. It is sent whole when the first of its meshes is drawn, so a very
// large one would be felt as a pause. A mesh that is larger by itself gets a shape of its own.
const mostPoints = 120_000
// Things far apart are not needed at the same time. Metres.
const squareSize = 16

const usual = T.Object3D.prototype
// Merged and frozen by the static batcher, and drawn in the plain way.
function takesPart(object: T.Object3D): object is T.Mesh {
  const mesh = object as Sliced
  if (!mesh.isMesh || mesh.constructor !== T.Mesh || mesh.slice || mesh.children.length) return false
  if (mesh.userData.partsOwner !== mesh.uuid || mesh.matrixWorldAutoUpdate || mesh.geometry.userData.live) return false
  if (mesh.onBeforeRender !== usual.onBeforeRender || mesh.onAfterRender !== usual.onAfterRender) return false
  const { attributes, morphAttributes, drawRange } = mesh.geometry
  return !Array.isArray(mesh.material) && !Object.keys(morphAttributes).length && !!attributes.position &&
    drawRange.start === 0 && drawRange.count === Infinity &&
    Object.values(attributes).every(list => list instanceof T.BufferAttribute && list.array.length === list.count * list.itemSize)
}

// Lists can only be joined when they are of the same kinds.
const kindsOf = ({ attributes }: T.BufferGeometry) => Object.keys(attributes).sort().map(name => {
  const { array, itemSize, normalized, gpuType } = attributes[name] as T.BufferAttribute
  return [name, array.constructor.name, itemSize, normalized, gpuType].join(' ')
}).join()

// The number by which Three.js sorts materials. Its type list leaves it out.
const numberOf = (mesh: T.Mesh) => (mesh.material as T.Material & { id: number }).id

// Gives the page's memory of a list back once the card has it.
function drop(this: T.BufferAttribute) { this.array = new (this.array.constructor as Float32ArrayConstructor)(0) }

export function shareShapes(root: T.Object3D) {
  root.updateMatrixWorld()
  const squares = new Map<string, T.Mesh[]>(), middle = new T.Vector3()
  root.traverse(object => {
    if (!takesPart(object)) return
    const { geometry, matrixWorld } = object
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    middle.copy(geometry.boundingSphere!.center).applyMatrix4(matrixWorld).divideScalar(squareSize).floor()
    const key = middle.toArray().join() + kindsOf(geometry), list = squares.get(key)
    if (list) list.push(object)
    else squares.set(key, [object])
  })
  const found = { meshes: 0, shapes: 0 }
  for (const meshes of squares.values()) {
    // Those that share a material lie side by side, so that they land in the same shape.
    meshes.sort((a, b) => numberOf(a) - numberOf(b))
    for (let from = 0; from < meshes.length;) {
      let to = from, points = 0
      const own = new Set<T.BufferGeometry>()
      for (; to < meshes.length; to++) {
        const { geometry } = meshes[to], more = own.has(geometry) ? 0 : geometry.attributes.position.count
        if (to > from && points + more > mostPoints) break
        own.add(geometry)
        points += more
      }
      join(meshes.slice(from, to), [...own], points)
      found.meshes += to - from
      found.shapes++
      from = to
    }
  }
  return found
}

let lastKin = 0
function join(meshes: T.Mesh[], geometries: T.BufferGeometry[], points: number) {
  const shape = new T.BufferGeometry(), lists = geometries[0].attributes
  const corners = geometries.reduce((sum, { index, attributes }) => sum + (index ?? attributes.position).count, 0)
  const order = points > 65535 ? new Uint32Array(corners) : new Uint16Array(corners)
  const places = new Map<T.BufferGeometry, { start: number, count: number }>()
  let base = 0, at = 0
  for (const geometry of geometries) {
    const { index, attributes: { position } } = geometry, count = (index ?? position).count, from = index?.array
    for (let i = 0; i < count; i++) order[at + i] = base + (from ? from[i] : i)
    places.set(geometry, { start: at, count })
    at += count
    base += position.count
  }
  for (const name of Object.keys(lists)) {
    const { array, itemSize, normalized, gpuType } = lists[name] as T.BufferAttribute
    const all = new (array.constructor as Float32ArrayConstructor)(points * itemSize)
    let end = 0
    for (const geometry of geometries) { const { array } = geometry.attributes[name] as T.BufferAttribute; all.set(array, end); end += array.length }
    const list = new T.BufferAttribute(all, itemSize, normalized)
    list.gpuType = gpuType
    // Taps and collisions go on reading where the corners are.
    if (name !== 'position') list.onUpload(drop)
    shape.setAttribute(name, list)
  }
  shape.setIndex(new T.BufferAttribute(order, 1))
  shape.boundingSphere = new T.Sphere()
  // Each mesh now reads the shared lists too, through its own part of the triangles, so nothing is held twice.
  for (const geometry of geometries) {
    const { start, count } = places.get(geometry)!
    for (const name of Object.keys(lists)) geometry.setAttribute(name, shape.attributes[name])
    geometry.setIndex(new T.BufferAttribute(order.subarray(start, start + count), 1))
  }
  const kin = new Map<string, number>()
  for (const mesh of meshes as Sliced[]) {
    const key = [mesh.receiveShadow, ...mesh.matrixWorld.elements].join()
    let number = kin.get(key)
    if (!number) kin.set(key, number = ++lastKin)
    mesh.slice = { shape, ...places.get(mesh.geometry)!, kin: number }
    // Three.js sorts and hides by the ball of the shape it draws, which would be the shared one.
    mesh.boundingSphere = mesh.geometry.boundingSphere
  }
}
