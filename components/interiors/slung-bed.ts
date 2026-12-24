// Dressing for the family's bed with a second slung over it (the 'hungbed' model, tools-project/blender/home-props.py),
// in that model's frame: 1.8 m along x, the wall toward -z, floor at y 0, the slung boards' top at 1.56. Inferred.
import * as T from 'three'
import { canvasMap } from '../../materials/canvas-map'
import { random } from '../../engine/objects'
import { pad } from '../household/hung-bed/pad'
import { print } from '../household/hung-bed/cloth'

type V = [number, number, number]

function add(to: T.Object3D, shape: T.BufferGeometry, material: T.Material, at: V = [0, 0, 0], turn: V = [0, 0, 0]) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  to.add(mesh)
  return mesh
}
const tube = (points: V[], radius: number, along = 24) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), along, radius, 6)

const made = new Map<string, T.MeshStandardMaterial>()
const flat = (colour: string, roughness = .8) => {
  let found = made.get(colour + roughness)
  if (!found) made.set(colour + roughness, found = new T.MeshStandardMaterial({ color: colour, roughness, side: T.DoubleSide }))
  return found
}

let bamboo: T.MeshStandardMaterial | undefined
// A summer sleeping mat of bamboo slats, stitched with cotton, its edges bound.
function slats() {
  return bamboo ??= (() => {
    const map = canvasMap(256, 256, c => {
      const r = random(71)
      for (let x = 0; x < 256; x += 8) {
        const t = r()
        c.fillStyle = `rgb(${158 + t * 54},${126 + t * 46},${66 + t * 30})`
        c.fillRect(x, 0, 8, 256)
        c.fillStyle = 'rgba(60,38,12,.6)'
        c.fillRect(x, 0, 1.2, 256)
        for (let y = r() * 60; y < 256; y += 40 + r() * 60) c.fillRect(x, y, 8, 1.5)
      }
      c.fillStyle = 'rgba(70,46,20,.6)'
      for (const y of [28, 128, 228]) for (let x = 2; x < 256; x += 8) c.fillRect(x, y, 4, 3)
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .48, side: T.DoubleSide })
  })()
}

/** The bedding on the slung bed. */
export function slungBedding(g: T.Object3D) {
  const group = g as T.Group, r = random(211)
  // The bamboo mat laid over the mattress, hanging a finger over the front edge.
  const mat = new T.PlaneGeometry(1.44, .7, 48, 24).rotateX(-Math.PI / 2), p = mat.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), over = Math.max(0, z - .31)
    p.setY(i, 1.675 + .0025 * Math.sin(x * 13) * Math.sin(z * 19) - over * over * 18)
  }
  mat.computeVertexNormals()
  add(g, mat, slats(), [.04, 0, 0])
  for (const s of [-1, 1]) add(g, new T.BoxGeometry(.022, .008, .68), flat('#4c2a20'), [.04 + s * .72, 1.678, -.01])

  // The peony quilt thrown back in a heap of folds, its edge falling over the side.
  pad(group, [-.34, 1.722, -.02], [.74, .085, .6], print('peony'), .03, .014, 3)
  pad(group, [-.44, 1.785, -.08], [.46, .06, .44], print('peony'), .025, .016, 8)
  const fall = new T.PlaneGeometry(.52, .3, 30, 14), q = fall.attributes.position
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), down = .5 - q.getY(i) / .3
    // Out over the rail at the top, then loose folds that deepen to a slanting hem.
    q.setXYZ(i, x * (1 - .18 * down), 1.72 - down * (.22 + .05 * Math.sin(x * 9 + 1)), .325 + .08 * Math.min(1, down * 4) + down * .022 * Math.sin(x * 38 + down * 3))
  }
  fall.computeVertexNormals()
  add(g, fall, print('peony'), [-.34, 0, 0])

  // A towel-covered pillow with the dent of a head, and a blanket rolled and tied against the wall.
  pad(group, [.62, 1.725, -.01], [.31, .105, .48], print('pillow'), .045, .006, 2)
  add(g, new T.CylinderGeometry(.07, .07, .5, 24).rotateZ(Math.PI / 2), print('roll'), [.2, 1.737, -.27])
  for (const x of [.05, .34]) add(g, new T.TorusGeometry(.072, .006, 8, 28), flat('#c9bd9c'), [x, 1.737, -.27], [0, Math.PI / 2, 0])

  // A palm-leaf fan left where it was dropped: the leaf, its sewn rim and ribs, the stalk.
  const leaf = new T.Shape()
  leaf.moveTo(0, -.09)
  leaf.bezierCurveTo(.13, -.09, .14, .1, 0, .14)
  leaf.bezierCurveTo(-.14, .1, -.13, -.09, 0, -.09)
  const fan = new T.Group()
  add(fan, new T.ShapeGeometry(leaf, 24).rotateX(-Math.PI / 2), flat('#b9a060', .65))
  const rim = leaf.getPoints(32).map(v => new T.Vector3(v.x, .001, -v.y))
  add(fan, new T.TubeGeometry(new T.CatmullRomCurve3(rim, true), 64, .0032, 6), flat('#5a3a20'))
  for (let i = -5; i <= 5; i++) add(fan, tube([[0, .001, .09], [i * .014, .002, .02], [i * .02, .001, -.09 + Math.abs(i) * .006]], .0009, 10), flat('#7e6230'))
  add(fan, new T.CylinderGeometry(.008, .011, .15, 8).rotateX(Math.PI / 2), flat('#8a6a34', .5), [0, .002, .16])
  fan.position.set(.24, 1.683, .1)
  fan.rotation.y = -2.2 + r() * .2
  g.add(fan)
}
