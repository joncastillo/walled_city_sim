import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { dropSides } from './drop-sides'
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
  // Screen seal and two parked wipers, laid on the slope of the windscreen.
  const along = (t: number, proud: number, z: number) => new T.Vector3(-3.775 + .573 * t - .82 * proud, 1.5 + .82 * t + .573 * proud, z)
  const run = (points: T.Vector3[], r: number, m: T.Material) => k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'catmullrom', .02), 24, r, 5), m)
  run([along(-.34, .012, -.71), along(.34, .012, -.71), along(.34, .012, .71), along(-.34, .012, .71), along(-.34, .012, -.71)], .016, trim)
  for (const z of [-.42, .18]) {
    run([along(-.36, .035, z), along(-.2, .045, z + .28)], .008, trim)
    run([along(-.25, .03, z + .04), along(-.19, .03, z + .5)], .011, rubber)
  }
  for (const s of [-1, 1]) {
    // Roof gutter, the sliding door's track and a mud flap behind each rear wheel.
    k.box(trim, -1.82, 1.9, s * .872, 3.0, .024, .03)
    k.box(steel, -.9, 1.17, s * .884, 1.5, .03, .018)
    k.box(rubber, -.36, .34, s * .76, .03, .32, .27)
    for (const y of [.95, 1.6]) k.box(steel, .056, y, s * .66, .016, .09, .035)
    k.box(steel, .062, 1.1, s * .07, .02, .035, .13)
  }
  k.add(new T.CylinderGeometry(.062, .062, .016, 18).rotateX(Math.PI / 2), steel, -.42, .95, .884)
  k.add(new T.CylinderGeometry(.035, .035, .5, 10).rotateZ(Math.PI / 2), trim, -.2, .34, -.5)
  return k.g
}

let sack: T.MeshStandardMaterial | null = null
function sacking() {
  return sack ??= new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(256, 128, c => {
    c.fillStyle = '#85745a'; c.fillRect(0, 0, 256, 128)
    for (let x = 0; x < 256; x += 3) { c.fillStyle = x % 2 ? 'rgba(40,30,18,.28)' : 'rgba(255,235,190,.14)'; c.fillRect(x, 0, 1, 128) }
    for (let y = 0; y < 128; y += 3) { c.fillStyle = y % 2 ? 'rgba(40,30,18,.24)' : 'rgba(255,235,190,.12)'; c.fillRect(0, y, 256, 1) }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(52,40,24,' + (.05 + (i % 5) * .03) + ')'; c.beginPath(); c.ellipse(i * 97 % 256, i * 53 % 128, 6 + i % 17, 4 + i % 9, i, 0, Math.PI * 2); c.fill() }
    // A stitched seam.
    c.fillStyle = 'rgba(30,22,12,.6)'
    for (let x = 0; x < 256; x += 9) c.fillRect(x, 62, 5, 2)
  }) })
}

// Brown board with parcel tape over the joint, scuffed corners and a stencilled mark.
let cartons: T.MeshStandardMaterial[] | null = null
function cartonSkins() {
  return cartons ??= ['#96744a', '#80633f'].map((tone, n) => new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(256, 256, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(60,40,18,.12)' : 'rgba(255,232,190,.09)'; c.fillRect(i * 71 % 256, i * 113 % 256, 2 + i % 7, 1) }
    c.strokeStyle = 'rgba(48,30,12,.6)'; c.lineWidth = 7; c.strokeRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(196,160,98,.75)'; c.fillRect(104 + n * 10, 0, 40, 256)
    c.fillStyle = 'rgba(40,24,10,.55)'; c.fillRect(104 + n * 10, 0, 2, 256); c.fillRect(143 + n * 10, 0, 2, 256)
    c.strokeStyle = 'rgba(30,24,18,.62)'; c.lineWidth = 3
    c.strokeRect(24, 150, 62, 48)
    for (let k = 0; k < 3; k++) c.fillRect(32, 160 + k * 11, 46 - k * 9, 4)
    c.beginPath(); c.moveTo(190, 196); c.lineTo(190, 150); c.moveTo(178, 164); c.lineTo(190, 150); c.lineTo(202, 164); c.moveTo(220, 196); c.lineTo(220, 150); c.moveTo(208, 164); c.lineTo(220, 150); c.lineTo(232, 164); c.stroke()
    c.fillStyle = 'rgba(52,34,16,.22)'; c.beginPath(); c.ellipse(n ? 200 : 40, 236, 70, 34, 0, 0, Math.PI * 2); c.fill()
  }) }))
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
    for (const u of [.85, 3.3]) k.wheel(u, s)
    k.box(rubber, -.34, .36, s * .76, .03, .34, .28)
  }
  const screen = k.box(glass, -3.975, 1.55, 0, .02, .66, 1.42)
  screen.rotation.z = -.28
  k.box(trim, -2, .58, 0, 3.6, .16, .9)
  k.box(std('#5d4a35', .95), -1.28, .74, 0, 2.56, .07, 1.66)
  dropSides(k.g, skin, trim, steel)
  // A rear crossmember carries the lamp housings and two bumper irons.
  k.box(trim, -.099, .659, 0, .194, .088, 1.65)
  for (const s of [-1, 1]) {
    k.box(trim, .015, .72, s * .74, .032, .216, .144)
    k.box(trim, -.08, .536, s * .36, .156, .154, .065)
  }
  k.box(trim, -2.58, 1.14, 0, .05, .76, 1.62)
  // Sacks, taped cartons and a slatted crate roped on the bed.
  const hessian = sacking(), wood = std('#8a6a44', .95), rope = std('#b5a272', 1)
  for (const [i, [u, z, y]] of [[.45, -.4, .96], [.5, .42, .96], [1.05, .1, .96], [.62, 0, 1.3]].entries()) {
    const bag = k.add(new T.SphereGeometry(.34, 16, 10), hessian, -u, y, z)
    bag.scale.set(1, .65, .85)
    bag.rotation.set(0, i * 1.3, (i - 1.5) * .09)
    // The gathered, tied neck of each sack.
    k.add(new T.CylinderGeometry(.07, .035, .09, 8), hessian, -u + .33, y + .03, z).rotation.z = -1.2 - i * .1
    k.add(new T.TorusGeometry(.043, .011, 4, 10).rotateY(Math.PI / 2), rope, -u + .31, y + .022, z)
  }
  const card = cartonSkins()
  for (const [i, [u, z, y]] of [[1.75, -.4, .97], [1.75, .4, .97], [1.9, -.05, 1.37]].entries()) {
    const c = k.add(new T.BoxGeometry(.46, .39, .6), card[i % 2], -u, y, z)
    c.rotation.y = [.06, -.04, .14][i]
  }
  // An open slatted crate with bundles showing between the slats.
  const cx = -2.28, cz = -.08
  k.box(std('#3d3226', 1), cx, .9, cz, .36, .22, .52)
  for (const dx of [-.21, .21]) for (const dz of [-.28, .28]) k.box(wood, cx + dx, .98, cz + dz, .045, .42, .045)
  for (const y of [.84, .98, 1.12]) {
    for (const dx of [-.235, .235]) k.box(wood, cx + dx, y, cz, .016, .085, .6)
    for (const dz of [-.305, .305]) k.box(wood, cx, y, cz + dz, .47, .085, .016)
  }
  // Ropes over the load and down to the drop sides.
  function lash(u: number, profile: [number, number][]) {
    const points = profile.map(([z, y]) => new T.Vector3(-u, y, z))
    const line = new T.CatmullRomCurve3(points, false, 'catmullrom', .06)
    k.add(new T.TubeGeometry(line, 48, .009, 6), rope)
  }
  lash(.62, [[-.85, 1.233], [-.23, 1.49], [0, 1.536], [.23, 1.49], [.85, 1.233]])
  lash(1.86, [[-.85, 1.233], [-.37, 1.572], [-.35, 1.578], [.25, 1.578], [.27, 1.572], [.85, 1.233]])
  // A spare wheel slung under the bed, an exhaust pipe, and a jerrycan strapped behind the cab.
  const spare = k.add(new T.TorusGeometry(.24, .09, 10, 24).rotateX(Math.PI / 2), rubber, -1.5, .48, .3)
  spare.scale.y = .9
  k.add(new T.CylinderGeometry(.1, .1, .06, 16), steel, -1.5, .48, .3)
  k.add(new T.CylinderGeometry(.035, .035, 1.5, 8).rotateZ(Math.PI / 2), std('#4a3a30', .7), -.72, .42, -.5)
  const can = std('#3f5a3a', .55)
  k.box(can, -2.4, .99, .6, .16, .42, .3)
  k.box(can, -2.4, 1.23, .52, .05, .06, .05)
  k.box(rubber, -2.4, 1.0, .6, .17, .035, .31)
  fittings(k, 4.04, 0, 1.3)
  return k.g
}
