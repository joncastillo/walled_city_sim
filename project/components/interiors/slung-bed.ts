// Dressing for the family's bed with a second slung over it (the 'hungbed' model, tools-project/blender/home-props.py),
// in that model's frame: 1.8 m along x, the wall toward -z, floor at y 0, the slung boards' top at 1.56. Inferred.
import * as T from 'three'
import { canvasMap } from '../../materials/canvas-map'
import { random } from '../../../engine/objects'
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

let board: T.MeshStandardMaterial | undefined
// Sawn planks, their grain and knots running along them, seen from below where little light reaches.
function planks() {
  return board ??= (() => {
    const map = canvasMap(512, 64, c => {
      const r = random(131)
      c.fillStyle = '#86603c'
      c.fillRect(0, 0, 512, 64)
      for (let i = 0; i < 90; i++) {
        c.strokeStyle = `rgba(${r() < .5 ? '48,28,12' : '190,150,100'},${.2 + r() * .45})`
        c.lineWidth = .6 + r() * 1.6
        const y = r() * 64
        c.beginPath()
        c.moveTo(0, y)
        c.bezierCurveTo(150, y + r() * 8 - 4, 330, y + r() * 8 - 4, 512, y + r() * 6 - 3)
        c.stroke()
      }
      for (let i = 0; i < 4; i++) {
        c.fillStyle = 'rgba(40,22,10,.7)'
        c.beginPath()
        c.ellipse(r() * 512, 8 + r() * 48, 5 + r() * 6, 3 + r() * 3, 0, 0, 7)
        c.fill()
      }
    })
    // A little of the floor's light thrown back up, or the underside is a black slab.
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .85, emissive: '#2a1d12', emissiveMap: map })
  })()
}

/** What holds the slung bed up, and what its sleepers below have fixed to it: the boards' underside, lashings, nails,
 * a pocket hanging against the wall and a school satchel on its end. */
export function slungRig(g: T.Object3D) {
  const r = random(307)
  const rope = flat('#a08a5e', .95), iron = flat('#4a463c', .45), tin = flat('#8d8a80', .35)
  // Five planks with gaps between, each a shade of its own, then two battens across with their nail heads.
  for (let i = 0; i < 5; i++) {
    const shape = new T.BoxGeometry(1.75, .012, .132), uv = shape.attributes.uv, from = r()
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) + from)
    add(g, shape, planks(), [(r() - .5) * .012, 1.531 - r() * .002, -.285 + i * .143])
  }
  for (const x of [-.56, .08, .66]) {
    add(g, new T.BoxGeometry(.07, .028, .74), planks(), [x, 1.511, 0], [0, (r() - .5) * .03, 0])
    for (let i = 0; i < 5; i++) add(g, new T.SphereGeometry(.0065, 8, 6), iron, [x + (r() - .5) * .02, 1.497, -.285 + i * .143])
  }

  // Rope wound round each hanging rod above and below the rail, its tail left hanging.
  for (const x of [-.86, .86]) for (const z of [-.35, .35]) {
    for (let k = 0; k < 6; k++) add(g, new T.TorusGeometry(.015, .0042, 6, 14), rope, [x, 1.598 + k * .0075, z], [Math.PI / 2 + (r() - .5) * .2, 0, 0])
    if (z > 0) add(g, tube([[x + .014, 1.6, z + .006], [x + .03, 1.54, z + .02], [x + .022, 1.47 - r() * .05, z + .014]], .0032), rope)
    // The turnbuckle half way up.
    add(g, new T.CylinderGeometry(.017, .017, .075, 6), tin, [x, 2.06, z])
    for (const y of [2.016, 2.104]) add(g, new T.CylinderGeometry(.013, .013, .012, 6), iron, [x, y, z])
  }

  // A cloth pocket tacked to the boards' edge, hanging down the wall side for the sleeper below: comb, pencil, paper.
  const cloth = flat('#465c6e', .95)
  add(g, new T.BoxGeometry(.46, .34, .008), cloth, [-.3, 1.33, -.345])
  for (const x of [-.43, -.17]) for (const y of [1.4, 1.25]) {
    const pocket = new T.CylinderGeometry(.09, .09, .1, 18, 1, true, -Math.PI / 2, Math.PI).scale(1, 1, .28)
    add(g, pocket, flat(y > 1.3 ? '#8c5a48' : '#6c7a52', .95), [x, y - .02, -.34])
    add(g, new T.TorusGeometry(.09, .004, 6, 20, Math.PI).rotateX(Math.PI / 2).scale(1, 1, .28), flat('#c9bd9c'), [x, y + .03, -.34])
  }
  add(g, new T.BoxGeometry(.012, .1, .005), flat('#b08a2a'), [-.45, 1.42, -.33], [0, 0, .2])
  add(g, new T.CylinderGeometry(.005, .005, .13, 8), flat('#a8352c'), [-.41, 1.43, -.328], [0, 0, -.15])
  add(g, new T.BoxGeometry(.08, .09, .004), flat('#d8d0bc', .9), [-.16, 1.425, -.332], [0, 0, -.09])
  for (const x of [-.5, -.1]) add(g, new T.SphereGeometry(.009, 8, 6), iron, [x, 1.495, -.338])

  // A school satchel hung by its strap from the end rail.
  const bag = flat('#54432c', .65), x = .925
  add(g, tube([[x, 1.3, -.09], [x - .018, 1.6, -.02], [x - .018, 1.6, .03], [x, 1.3, .1]], .008), iron)
  add(g, new T.BoxGeometry(.085, .25, .29), bag, [x + .028, 1.19, 0])
  add(g, new T.BoxGeometry(.012, .15, .296), flat('#3f3220', .55), [x + .075, 1.245, 0])
  for (const z of [-.08, .08]) {
    add(g, new T.BoxGeometry(.008, .12, .028), flat('#2e2416', .6), [x + .083, 1.17, z])
    add(g, new T.BoxGeometry(.008, .022, .032), tin, [x + .088, 1.15, z])
  }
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
