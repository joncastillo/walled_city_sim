import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { weather } from './road-grime'

// A 1980s light van and small drop-side lorry with worn paint. Metres; rear at x 0, nose toward -x, wheels on y 0.
const paints = new Map<string, T.MeshStandardMaterial>()
export function paint(color: string) {
  let m = paints.get(color)
  if (!m) paints.set(color, m = new T.MeshStandardMaterial({ roughness: .55, metalness: .2, map: canvasMap(1024, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 1024, 512)
    weather(c, 1024, 512, 77)
  }) }))
  return m
}
export const std = (color: string, roughness: number, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
export const rubber = std('#1b1b1c', .9), steel = std('#8d908a', .4, .7), glass = Object.assign(std('#41525a', .12, .6), { side: T.DoubleSide }), trim = std('#2a2b2a', .7)
export const lampWhite = std('#d9d8c6', .2, .3), lampRed = std('#8e1f17', .3), amber = std('#b8701c', .3), plate = std('#c9b23c', .6)

// Side-on texture coordinates, so road dirt sits low on every panel.
function uvSide(g: T.BufferGeometry) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) uv.set([(p.getX(i) + p.getZ(i) * .7) / 4.3, p.getY(i) / 2], i * 2)
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return g
}

export function kit() {
  const g = new T.Group()
  const add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) => add(new T.BoxGeometry(w, h, d), m, x, y, z)
  // A side profile in (distance forward of the rear, height), extruded across the body.
  const body = (m: T.Material, shape: T.Shape, width: number) =>
    add(uvSide(new T.ExtrudeGeometry(shape, { depth: width, bevelThickness: .05, bevelSize: .04, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -width / 2)), m)
  const pane = (points: [number, number][], z: number) => {
    const shape = new T.Shape(points.map(([u, v]) => new T.Vector2(-u, v)))
    add(new T.ShapeGeometry(shape), glass, 0, 0, z)
    const loop = new T.CatmullRomCurve3(points.map(([u, v]) => new T.Vector3(-u, v, z)), true, 'catmullrom', .05)
    add(new T.TubeGeometry(loop, 48, .018, 4, true), trim)
  }
  const wheel = (u: number, side: number) => {
    const at = side * .74
    add(new T.CylinderGeometry(.32, .32, .2, 24).rotateX(Math.PI / 2), rubber, -u, .32, at)
    add(new T.TorusGeometry(.27, .045, 6, 24), rubber, -u, .32, at + side * .09)
    add(new T.CylinderGeometry(.18, .18, .03, 20).rotateX(Math.PI / 2), steel, -u, .32, at + side * .11)
    add(new T.SphereGeometry(.07, 10, 6), steel, -u, .32, at + side * .12).scale.z = .6
    for (let k = 0; k < 5; k++) add(new T.CircleGeometry(.025, 8), trim, -u + Math.cos(k * 1.257) * .12, .32 + Math.sin(k * 1.257) * .12, at + side * .127).rotation.y = side > 0 ? 0 : Math.PI
    add(new T.TorusGeometry(.385, .025, 4, 20, Math.PI), trim, -u, .32, side * .875)
  }
  return { g, add, box, body, pane, wheel }
}

// The lower edge of a side profile with its wheel arches, from the rear to the nose.
export function sill(shape: T.Shape, axles: number[], length: number) {
  shape.moveTo(0, .42)
  for (const u of axles) { shape.lineTo(-u + .39, .42); shape.absarc(-u, .32, .39, .26, Math.PI - .26, false) }
  shape.lineTo(-length, .42)
}

// Head lamps, grille, bumpers, mirrors and plates shared by both.
// half is the half width of the body the mirror arms spring from.
export function fittings(k: ReturnType<typeof kit>, nose: number, rear: number, mirrorY: number, half = .86) {
  k.box(trim, -nose - .07, .48, 0, .14, .16, 1.74)
  k.box(trim, rear + .06, .46, 0, .12, .14, 1.7)
  for (let i = 0; i < 4; i++) k.box(trim, -nose - .055, .66 + i * .05, 0, .02, .022, .8)
  k.box(plate, rear + .125, .5, 0, .012, .12, .46)
  k.box(lampWhite, -nose - .145, .48, 0, .012, .11, .42)
  for (const s of [-1, 1]) {
    k.add(new T.CylinderGeometry(.085, .085, .04, 16).rotateZ(Math.PI / 2), lampWhite, -nose - .05, .76, s * .62)
    k.add(new T.TorusGeometry(.092, .012, 4, 18).rotateY(Math.PI / 2), steel, -nose - .07, .76, s * .62)
    k.box(amber, -nose - .05, .62, s * .68, .03, .07, .16)
    k.box(lampRed, rear + .05, .72, s * .74, .035, .2, .12)
    k.box(trim, -nose + .28, mirrorY, s * (half + .1), .03, .03, .2)
    k.box(trim, -nose + .28, mirrorY + .08, s * (half + .21), .06, .24, .11)
  }
}

export function van(color = '#c9ccc2') {
  const k = kit(), skin = paint(color), side = new T.Shape()
  sill(side, [.85, 3.3], 4.02)
  for (const [u, v] of [[4.1, .5], [4.1, 1.02], [3.98, 1.14], [3.5, 1.82], [3.3, 1.94], [.3, 1.96], [.08, 1.86], [0, 1.6]]) side.lineTo(-u, v)
  k.body(skin, side, 1.64)
  for (const s of [-1, 1]) {
    const z = s * .878 // just proud of the bevelled body
    k.pane([[.22, 1.24], [1.24, 1.24], [1.24, 1.74], [.26, 1.74]], z)
    k.pane([[1.36, 1.24], [2.54, 1.24], [2.54, 1.74], [1.36, 1.74]], z)
    k.pane([[2.68, 1.24], [3.76, 1.24], [3.44, 1.74], [2.68, 1.74]], z)
    for (const u of [1.3, 2.6, 3.72]) k.box(trim, -u, .84, z, .012, .72, .006)
    for (const u of [1.45, 2.75]) k.box(steel, -u, 1.08, z + s * .008, .13, .035, .02)
    k.box(trim, -2.05, .7, z, 1.55, .07, .012)
    for (const u of [.85, 3.3]) k.wheel(u, s)
  }
  // Windscreen on the sloping face and the rear window in its seal.
  const screen = k.box(glass, -3.775, 1.5, 0, .02, .68, 1.42)
  screen.rotation.z = -.61
  k.box(trim, .045, 1.45, 0, .012, .52, 1.34)
  k.box(glass, .055, 1.45, 0, .012, .44, 1.26)
  k.box(trim, .046, .86, 0, .012, .7, .012)
  fittings(k, 4.1, 0, 1.2)
  for (let i = 0; i < 6; i++) k.box(steel, -.6 - i * .5, 2.02, 0, .04, .04, 1.5)
  return k.g
}

export function lorry(color: string) {
  const k = kit(), skin = paint(color), cab = new T.Shape()
  cab.moveTo(-2.62, .42); cab.lineTo(-2.91, .42); cab.absarc(-3.3, .32, .39, .26, Math.PI - .26, false)
  for (const [u, v] of [[3.95, .42], [4.04, .55], [4.04, 1.16], [3.82, 1.92], [3.62, 2.04], [2.7, 2.04], [2.62, 1.9]]) cab.lineTo(-u, v)
  cab.lineTo(-2.62, .42)
  k.body(skin, cab, 1.6)
  for (const s of [-1, 1]) {
    const z = s * .858
    k.pane([[2.82, 1.28], [3.88, 1.28], [3.7, 1.84], [2.82, 1.84]], z)
    for (const u of [2.74, 3.9]) k.box(trim, -u, .9, z, .012, .68, .006)
    k.box(steel, -2.94, 1.14, z + s * .008, .13, .035, .02)
    // Drop side with posts and hinges.
    k.add(uvSide(new T.BoxGeometry(2.52, .44, .05)), skin, -1.28, .98, s * .84)
    for (const u of [.04, 1.28, 2.52]) k.box(trim, -u, .99, s * .875, .05, .48, .03)
    k.box(steel, -1.28, 1.21, s * .84, 2.52, .03, .065)
    for (const u of [.85, 3.3]) k.wheel(u, s)
    k.box(rubber, -.34, .36, s * .76, .03, .34, .28)
  }
  const screen = k.box(glass, -3.975, 1.55, 0, .02, .66, 1.42)
  screen.rotation.z = -.28
  k.box(trim, -2, .58, 0, 3.6, .16, .9)
  k.box(std('#5d4a35', .95), -1.28, .74, 0, 2.56, .07, 1.66)
  k.add(uvSide(new T.BoxGeometry(.05, .44, 1.66)), skin, -.02, .98)
  k.box(trim, -2.58, 1.14, 0, .05, .76, 1.62)
  // Sacks and slatted cartons roped on the bed.
  const hessian = std('#83735a', 1), wood = std('#8a6a44', .95), rope = std('#b5a272', 1)
  for (const [u, z, y] of [[.45, -.4, .96], [.5, .42, .96], [1.05, .1, .96], [.62, 0, 1.3]]) k.add(new T.SphereGeometry(.34, 12, 8), hessian, -u, y, z).scale.set(1, .65, .85)
  for (const [u, z, y] of [[1.75, -.4, .97], [1.75, .4, .97], [2.25, -.1, .97], [1.9, -.05, 1.37]]) {
    k.box(trim, -u, y, z, .42, .36, .56)
    for (const dy of [-.14, 0, .14]) k.box(wood, -u, y + dy, z, .46, .09, .6)
  }
  for (const u of [.75, 2]) k.box(rope, -u, 1.58, 0, .02, .02, 1.7)
  fittings(k, 4.04, 0, 1.3)
  return k.g
}
