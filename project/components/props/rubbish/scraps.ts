import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The small cast-offs on a tip, shaped so each reads close to. Metres, lying on y = 0. r() gives 0 to 1.
type Rand = () => number
const paints = new Map<string, T.MeshStandardMaterial>()
const finish = (color: string, roughness: number, metalness = 0, side: T.Side = T.FrontSide) => {
  const key = [color, roughness, metalness, side].join()
  if (!paints.has(key)) paints.set(key, new T.MeshStandardMaterial({ color, roughness, metalness, side }))
  return paints.get(key)!
}
const add = (g: T.Object3D, geometry: T.BufferGeometry, material: T.Material) => {
  const mesh = new T.Mesh(geometry, material)
  g.add(mesh)
  return mesh
}

// A drink or food tin on its side, waisted where a foot came down, with rolled rims and a label band.
export function crushedCan(g: T.Object3D, tone: string, r: Rand) {
  const body = new T.CylinderGeometry(.033, .033, .11, 20, 12, true), at = body.attributes.position
  const where = (r() - .5) * .05, hard = .25 + r() * .5, turn = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    const pinch = hard * Math.exp(-(((y - where) / .018) ** 2)) * Math.max(0, Math.cos(a - turn))
    const rib = 1 + .025 * Math.sign(Math.sin(y * 420)) * (Math.abs(y) > .03 ? 1 : 0)
    at.setXYZ(i, x * (1 - pinch) * rib, y, z * (1 - pinch) * rib)
  }
  body.computeVertexNormals()
  body.rotateZ(Math.PI / 2)
  add(g, body, finish(tone, .38, .45, T.DoubleSide)).position.y = .033
  const metal = finish('#8d8f88', .4, .75)
  for (const s of [-1, 1]) {
    add(g, new T.TorusGeometry(.0325, .0028, 6, 24).rotateY(Math.PI / 2), metal).position.set(s * .055, .033, 0)
    add(g, new T.CircleGeometry(.031, 24).rotateY(s * Math.PI / 2), metal).position.set(s * .054, .033, 0)
  }
}

// An outer vegetable leaf: cupped, ragged at the edge, with a pale midrib.
export function leafBlade(g: T.Object3D, long: number, wide: number, tone: string, r: Rand) {
  const shape = new T.PlaneGeometry(long, wide, 10, 4).rotateX(-Math.PI / 2), at = shape.attributes.position, ph = r() * 6
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / long, v = at.getZ(i) / wide
    const taper = Math.sqrt(Math.max(.02, 1 - (u * 1.9) ** 2)) * (1 + .12 * Math.sin(u * 37 + ph))
    at.setXYZ(i, u * long, (v * v * .9 + u * u * .7) * wide * .7 + .003 * Math.sin(u * 29 + v * 17 + ph), v * wide * taper)
  }
  shape.computeVertexNormals()
  const blade = new T.Group()
  g.add(blade)
  add(blade, shape, finish(tone, .6, 0, T.DoubleSide))
  wire(blade, [[-long * .5, .002, 0], [0, .003, 0], [long * .42, long * .05, 0]], .0022, '#b9bf8a')
  return blade
}

// A brick with its end snapped off, mortar still stuck on one bed.
export function brokenBrick(g: T.Object3D, long: number, tone: string, r: Rand) {
  const shape = new T.BoxGeometry(long, .06, .095, 10, 3, 5), at = shape.attributes.position, ph = r() * 9
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i)
    const y = at.getY(i), z = at.getZ(i)
    if (x > long * .46) x -= .022 * Math.abs(Math.sin(y * 190 + z * 130 + ph))
    const chip = 1 - .09 * Math.max(0, Math.sin(x * 160 + y * 90 + z * 120 + ph)) * (Math.abs(y) > .025 && Math.abs(z) > .04 ? 1 : 0)
    at.setXYZ(i, x, y * chip, z * chip)
  }
  shape.computeVertexNormals()
  add(g, shape, finish(tone, .93)).position.y = .031
  box(g, [-long * .12, .064, .004], [long * .55, .009, .07], finish('#a8a294', .97))
}

let front: T.MeshStandardMaterial | undefined
function printed() {
  return front ??= new T.MeshStandardMaterial({ roughness: .9, side: T.DoubleSide, map: canvasMap(256, 192, c => {
    c.fillStyle = '#cbc2a6'
    c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#2a261e'
    c.font = 'bold 34px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u{661f}\u{5cf6}\u{65e5}\u{5831}', 56, 38)
    c.fillRect(12, 46, 232, 3)
    for (let x = 16; x < 240; x += 46) for (let y = 58; y < 182; y += 6) c.fillRect(x, y, 26 + (x * y) % 14, 2)
    // The press photograph: a coarse screen of grey dots, darker low down, not a solid block.
    c.fillStyle = '#a8a08a'
    c.fillRect(108, 62, 90, 54)
    c.fillStyle = '#4a453a'
    for (let y = 64; y < 115; y += 4) for (let x = 110; x < 197; x += 4) {
      c.beginPath(); c.arc(x + (y % 8) / 4, y, .5 + 1.5 * Math.abs(Math.sin(x * .07 + y * .11) * Math.sin(x * .031 - y * .05)) + (y - 62) * .008, 0, 7); c.fill()
    }
  }) })
}

// A single leaf of newspaper blown off the stack, buckled along its old fold and curled at one corner.
export function loosePage(g: T.Object3D, r: Rand) {
  const shape = new T.PlaneGeometry(.3, .22, 14, 10).rotateX(-Math.PI / 2), at = shape.attributes.position, ph = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    const curl = Math.max(0, x / .15 + z / .11 - 1.1) * .045
    at.setXYZ(i, x - curl * .4, .004 + .016 * Math.exp(-((x / .025) ** 2)) + Math.abs(Math.sin(x * 40 + z * 55 + ph)) * .007 + curl, z)
  }
  shape.computeVertexNormals()
  add(g, shape, printed())
}

// Old newspapers tied for the rag-and-bone man and left behind.
export function newspapers(g: T.Object3D, r: Rand) {
  const page = printed()
  const edge = [finish('#c9c0a4', .95), finish('#b3a98c', .95), finish('#d6cfbb', .95)]
  for (let i = 0; i < 9; i++) {
    box(g, [(r() - .5) * .012, .006 + i * .0115, (r() - .5) * .012], [.268 + r() * .008, .0095, .2], edge[i % 3]).rotation.y = (r() - .5) * .08
  }
  add(g, new T.PlaneGeometry(.262, .196).rotateX(-Math.PI / 2), page).position.y = .1085
  for (const x of [-.06, .06]) wire(g, [[x, .004, -.103], [x, .11, -.102], [x, .113, 0], [x, .11, .102], [x, .004, .103]], .0028, '#8c2f22')
  wire(g, [[-.06, .114, 0], [-.04, .124, .02], [-.01, .11, .045]], .002, '#8c2f22')
}

// A flattened carton: torn outline, both liners and a creased fold.
export function tornBoard(g: T.Object3D, long: number, wide: number, material: T.Material, r: Rand) {
  const points: T.Vector2[] = [], n = 22
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    const k = Math.min(1 / Math.max(.001, Math.abs(c)), 1 / Math.max(.001, Math.abs(s))) * (.84 + r() * .18)
    points.push(new T.Vector2(c * k * long / 2, s * k * wide / 2))
  }
  const shape = new T.ExtrudeGeometry(new T.Shape(points), { depth: .007, bevelEnabled: false }).rotateX(-Math.PI / 2)
  const uv = shape.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2.6)
  add(g, shape, material).position.y = .002
  box(g, [(r() - .5) * long * .3, .0095, 0], [.006, .0012, wide * .7], finish('#5a4630', .9))
}

// A rag dropped in folds.
export function clothRag(g: T.Object3D, tone: string, r: Rand) {
  const shape = new T.PlaneGeometry(.28, .2, 18, 14).rotateX(-Math.PI / 2), at = shape.attributes.position, ph = r() * 6
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i)
    const fold = Math.abs(Math.sin(x * 31 + z * 17 + ph)) * .022 + Math.abs(Math.sin(x * 13 - z * 41 + ph * 2)) * .016
    const out = Math.hypot(x / .14, z / .1)
    at.setXYZ(i, x * (.72 + .2 * Math.sin(z * 27 + ph)), .004 + fold * Math.max(0, 1.2 - out), z * (.75 + .2 * Math.sin(x * 23 + ph)))
  }
  shape.computeVertexNormals()
  add(g, shape, finish(tone, .96, 0, T.DoubleSide))
  rod(g, [-.09, .008, -.04], [.08, .012, .05], .004, tone, 6)
}
