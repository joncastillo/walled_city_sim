import * as T from 'three'

// Finds which patches can be seen, and from how near. It looks round from every place she can stand, with each patch
// in a colour of its own, and reads which colours are there. A patch that is never seen needs no picture and no triangles.
const size = 512, height = 1.5, least = 2
const renderer = new T.WebGLRenderer({ antialias: false }), scene = new T.Scene(), camera = new T.PerspectiveCamera(90, 1, .05, 120)
const target = new T.WebGLRenderTarget(size, size, { minFilter: T.NearestFilter, magFilter: T.NearestFilter })
const material = new T.ShaderMaterial({
  vertexShader: `attribute vec4 name; varying vec4 shown;
    void main() { shown = name; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: 'varying vec4 shown; void main() { gl_FragColor = shown; }',
})
const middles: T.Box3[] = []
renderer.setClearColor(0, 0)

// Corners in metres, the patch each belongs to, and the triangles. Gives the number of the first patch.
export function addShape(points: number[], owners: number[], order: number[], patches: number) {
  const first = middles.length, shape = new T.BufferGeometry(), names = new Uint8Array(owners.length * 4), at = new T.Vector3()
  for (let i = 0; i < patches; i++) middles.push(new T.Box3())
  owners.forEach((owner, i) => {
    const name = first + owner + 1
    names.set([name & 255, name >> 8 & 255, name >> 16 & 255, 255], i * 4)
    middles[first + owner].expandByPoint(at.fromArray(points, i * 3))
  })
  shape.setAttribute('position', new T.BufferAttribute(new Float32Array(points), 3))
  shape.setAttribute('name', new T.BufferAttribute(names, 4, true))
  shape.setIndex(order)
  scene.add(new T.Mesh(shape, material))
  return first
}

const ways: [T.Vector3, T.Vector3][] = ([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as const)
  .map(way => [new T.Vector3(...way), new T.Vector3(0, way[1] ? 0 : 1, way[1])])
// For each patch how near she gets while she sees it, or 0 for one that is never seen.
export function nearest(eyes: number[]) {
  const near = new Float32Array(middles.length).fill(Infinity), read = new Uint8Array(size * size * 4), counts = new Map<number, number>()
  renderer.setRenderTarget(target)
  for (let i = 0; i < eyes.length; i += 3) {
    camera.position.set(eyes[i], eyes[i + 1] + height, eyes[i + 2])
    counts.clear()
    for (const [way, up] of ways) {
      camera.up.copy(up)
      camera.lookAt(way.clone().add(camera.position))
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, size, size, read)
      for (let k = 0; k < read.length; k += 4) {
        const name = read[k] | read[k + 1] << 8 | read[k + 2] << 16
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
      }
    }
    for (const [name, count] of counts)
      if (count >= least) near[name - 1] = Math.min(near[name - 1], Math.max(.1, middles[name - 1].distanceToPoint(camera.position)))
  }
  return [...near].map(value => value < Infinity ? value : 0)
}
Object.assign(window, { addShape, nearest })
