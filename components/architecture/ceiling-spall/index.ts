import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Concrete fallen away under a slab: the ragged edge of the paint and render hangs a finger below the gritty face
// it left, with the rusty bars showing across it. The group's origin is the ceiling plane; everything is at or
// below it, so no hole has to be cut in the ceiling.
type Finishes = { concrete: T.Material, broken: T.Material, rust: T.Material }
let made: Finishes | undefined
function finishes() {
  if (made) return made
  const speckle = (seed: number, ground: string, inks: string[]) => canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = inks[i % inks.length]
      c.beginPath(); c.arc(r() * 256, r() * 256, .5 + r() ** 4 * 6, 0, 7); c.fill()
    }
  })
  const grit = speckle(71, '#6e675a', ['rgba(40,34,26,.6)', 'rgba(168,158,136,.55)', 'rgba(120,70,36,.22)', 'rgba(90,82,68,.7)'])
  made = {
    concrete: new T.MeshStandardMaterial({ map: grit, bumpMap: grit, bumpScale: 2, roughness: 1 }),
    broken: new T.MeshStandardMaterial({ map: speckle(73, '#aaa48f', ['rgba(80,70,52,.4)', 'rgba(214,208,190,.5)']), roughness: .95 }),
    rust: new T.MeshStandardMaterial({ map: speckle(79, '#66341c', ['rgba(150,82,36,.7)', 'rgba(46,24,14,.65)']), roughness: .8, metalness: .25 }),
  }
  return made
}

// 'paint' is the ceiling's own finish and 'tile' the metres its picture covers, laid by world x and z, so the
// curled edge carries the same picture as the ceiling round it.
export function ceilingSpall(parent: T.Object3D, at: [number, number, number], width: number, depth: number,
  paint: T.Material, tile: number, seed = 1) {
  const { concrete, broken, rust } = finishes(), r = random(seed * 977 + 3), n = 36, g = new T.Group()
  g.position.set(...at)
  let drift = 1
  const loop = Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2
    drift = Math.max(.68, Math.min(1.18, drift + (r() - .5) * .3))
    const far = drift * (.9 + r() * .2)
    return { x: Math.cos(a) * width / 2 * far, z: Math.sin(a) * depth / 2 * far, drop: .005 + r() ** 2 * .011 }
  })
  type Point = [number, number, number]
  const sheet = (finish: T.Material, points: Point[], uv: (p: Point) => [number, number]) => {
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    shape.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(uv), 2))
    shape.computeVertexNormals()
    const mesh = new T.Mesh(shape, finish)
    mesh.receiveShadow = true
    g.add(mesh)
  }
  const face: Point[] = [], edge: Point[] = [], curl: Point[] = []
  const ring = (i: number, k: number, y: number): Point => [loop[i % n].x * k, y, loop[i % n].z * k]
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, low = -loop[i].drop, next = -loop[j].drop
    face.push([0, -.0016, 0], ring(i, .95, -.0016), ring(j, .95, -.0016))
    edge.push(ring(i, .93, -.0016), ring(i, 1, low), ring(j, 1, next), ring(i, .93, -.0016), ring(j, 1, next), ring(j, .93, -.0016))
    curl.push(ring(i, 1, low), ring(i, 1.3, -.0012), ring(j, 1.3, -.0012), ring(i, 1, low), ring(j, 1.3, -.0012), ring(j, 1, next))
  }
  sheet(concrete, face, ([x, , z]) => [x / .3, z / .3])
  sheet(broken, edge, ([x, y, z]) => [(x + z) / .2, y / .05])
  sheet(paint, curl, ([x, , z]) => [(at[0] + x) / tile, (at[2] + z) / tile])

  // Two main bars along the patch and a thinner tie across them, half bedded in the face.
  const bar = (from: T.Vector3, to: T.Vector3, radius: number) => {
    const run = to.clone().sub(from), long = run.length(), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), run.normalize())
    const add = (shape: T.BufferGeometry, along: number) => {
      const mesh = new T.Mesh(shape, rust)
      mesh.position.copy(from).addScaledVector(run, along)
      mesh.quaternion.copy(turn)
      mesh.castShadow = mesh.receiveShadow = true
      g.add(mesh)
    }
    add(new T.CylinderGeometry(radius, radius, long, 8), long / 2)
    for (let s = .014; s < long; s += .024) add(new T.TorusGeometry(radius, radius * .22, 4, 8).rotateX(Math.PI / 2 - .3), s)
  }
  for (const s of [-.2, .22]) {
    const half = width / 2 * .82, z = s * depth + (r() - .5) * .02
    bar(new T.Vector3(-half, -.0035, z), new T.Vector3(half, -.0035, z + (r() - .5) * .03), .0058)
  }
  const x = (r() - .5) * width * .3
  bar(new T.Vector3(x, -.0028, -depth * .4), new T.Vector3(x + (r() - .5) * .04, -.0028, depth * .4), .0034)
  parent.add(g)
  return g
}
