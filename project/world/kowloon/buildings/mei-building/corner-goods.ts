// Household goods for the corner rooms that no shared component covers yet, and the shading that seats them.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { timber } from '../../../../components/household/storeroom'

function put(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  // Added after the floor's light was baked, so no new box may enter the bake.
  mesh.userData.excludeFromBake = true
  g.add(mesh)
  return mesh
}

const enamels = new Map<string, T.MeshStandardMaterial>()
// Stoved paint over tin, chipped to rust along the edges of each face.
function paintedTin(colour: string) {
  let m = enamels.get(colour)
  if (!m) {
    const r = random(colour.length * 131 + colour.charCodeAt(1))
    m = new T.MeshStandardMaterial({ roughness: .45, metalness: .35, map: canvasMap(256, 256, c => {
      c.fillStyle = colour
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 420; i++) {
        const along = r() * 256, edge = r() * r() * 26, side = i % 4
        c.fillStyle = r() < .6 ? 'rgba(92,48,22,.75)' : 'rgba(176,170,150,.6)'
        c.fillRect(side < 2 ? along : side === 2 ? edge : 256 - edge, side < 2 ? (side ? 256 - edge : edge) : along, 1 + r() * 4, 1 + r() * 3)
      }
    }) })
    enamels.set(colour, m)
  }
  return m
}
const brass = new T.MeshStandardMaterial({ color: '#a58a4c', roughness: .42, metalness: .75 })

// A tin trunk or a small case: body, lid seam, corner caps, hasp and end handles. Front faces +Z; base at 0.
export function trunk(w: number, h: number, d: number, colour: string) {
  const g = new T.Group(), tin = paintedTin(colour)
  put(g, new RoundedBoxGeometry(w, h * .72, d, 2, .012), tin, 0, h * .36, 0)
  put(g, new RoundedBoxGeometry(w + .012, h * .27, d + .012, 2, .012), tin, 0, h * .865, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [.035, h - .035])
    put(g, new RoundedBoxGeometry(.045, .055, .045, 1, .006), brass, x * (w / 2 - .016), y, z * (d / 2 - .016))
  put(g, new T.BoxGeometry(.045, .075, .012), brass, 0, h * .7, d / 2 + .008)
  put(g, new T.TorusGeometry(.012, .004, 6, 12), brass, 0, h * .62, d / 2 + .016)
  for (const x of [-1, 1]) {
    const handle = put(g, new T.TorusGeometry(.045, .007, 6, 14, Math.PI), brass, x * (w / 2 + .01), h * .55, 0)
    handle.rotation.set(Math.PI, Math.PI / 2, 0)
  }
  return g
}

// A plank on two iron brackets, running along Z off a wall at +X. Origin on the wall, at the plank's top.
export function wallShelf(length: number, depth = .22) {
  const g = new T.Group(), iron = new T.MeshStandardMaterial({ color: '#2e2a27', roughness: .6, metalness: .6 })
  put(g, new T.BoxGeometry(depth, .022, length), timber(), -depth / 2, -.011, 0)
  for (const z of [-length * .36, length * .36]) {
    put(g, new T.BoxGeometry(.012, .2, .022), iron, -.006, -.122, z)
    put(g, new T.BoxGeometry(depth * .85, .012, .022), iron, -depth * .425 - .012, -.028, z)
    const brace = put(g, new T.BoxGeometry(.01, depth * .95, .016), iron, -depth * .36, -.11, z)
    brace.rotation.z = -.82
  }
  return g
}

// A folded quilt or blanket: soft slabs with the fold showing. Base at 0.
export function quilt(colour: string, stripe: string, w = .24, d = .42) {
  const g = new T.Group()
  const cloth = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(128, 128, c => {
    c.fillStyle = colour
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = stripe
    for (let x = 6; x < 128; x += 22) { c.fillRect(x, 0, 6, 128); c.fillRect(x + 9, 0, 2, 128) }
  }) })
  for (let i = 0; i < 3; i++)
    put(g, new RoundedBoxGeometry(w - i * .012, .045, d - i * .02, 3, .022), cloth, (i % 2) * .008, .022 + i * .041, 0)
  return g
}

// A shop's give-away calendar: a red head over a tear-off block. Faces +Z, hung from its top.
export function calendar(shop: string) {
  const g = new T.Group()
  const face = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(192, 320, c => {
    c.fillStyle = '#d9cfae'
    c.fillRect(0, 0, 192, 320)
    c.fillStyle = '#a32a20'
    c.fillRect(8, 8, 176, 92)
    c.textAlign = 'center'
    c.fillStyle = '#ecd58c'
    c.font = 'bold 40px "Microsoft JhengHei",serif'
    c.fillText(shop, 96, 68)
    c.fillStyle = '#2b2620'
    c.font = 'bold 22px serif'
    c.fillText('1960', 96, 130)
    c.fillStyle = '#1f5a37'
    c.font = 'bold 130px serif'
    c.fillText('23', 96, 262)
    c.fillStyle = '#2b2620'
    c.font = '26px "Microsoft JhengHei",serif'
    c.fillText('\u{5341}\u{4e8c}\u{6708}', 96, 302)
  }) })
  put(g, new T.PlaneGeometry(.21, .35), face, 0, -.175, 0)
  put(g, new T.BoxGeometry(.22, .012, .008), brass, 0, -.004, .004)
  return g
}

const lathe = (g: T.Object3D, profile: [number, number][], material: T.Material, x = 0, y = 0, z = 0) =>
  put(g, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24), material, x, y, z)

// A galvanised pail with its rolled rim and wire bail, standing open with dark water in it. Base at 0.
export function pail(radius = .14) {
  const g = new T.Group(), h = radius * 1.7
  const zinc = new T.MeshStandardMaterial({ color: '#8f958f', roughness: .5, metalness: .7, side: T.DoubleSide })
  lathe(g, [[0, .006], [radius * .8, 0], [radius, h]], zinc)
  for (const [y, r] of [[h, radius], [h * .45, radius * .9]])
    put(g, new T.TorusGeometry(r, .006, 6, 28), zinc, 0, y, 0).rotation.x = Math.PI / 2
  const water = put(g, new T.CircleGeometry(radius * .93, 28), new T.MeshStandardMaterial({ color: '#1d2624', roughness: .08, metalness: .4 }), 0, h * .7, 0)
  water.rotation.x = -Math.PI / 2
  const bail = put(g, new T.TorusGeometry(radius, .004, 6, 24, Math.PI), zinc, 0, h, 0)
  bail.rotation.x = 1.15
  return g
}

// A wooden washboard with a ribbed zinc face, facing +Z. Base at 0; lean it on a wall.
export function washboard() {
  const g = new T.Group(), wood = timber()
  const zinc = new T.MeshStandardMaterial({ color: '#9aa09a', roughness: .42, metalness: .75 })
  for (const x of [-.11, .11]) put(g, new T.BoxGeometry(.03, .54, .028), wood, x, .27, 0)
  put(g, new T.BoxGeometry(.25, .09, .032), wood, 0, .47, 0)
  put(g, new T.BoxGeometry(.19, .29, .006), zinc, 0, .28, 0)
  for (let i = 0; i < 11; i++) put(g, new T.CylinderGeometry(.007, .007, .19, 8), zinc, 0, .155 + i * .025, .004).rotation.z = Math.PI / 2
  return g
}

// A corked or capped bottle of hair oil, rosewater or tonic. Base at 0.
export function bottle(colour: string, height = .17, radius = .03) {
  const g = new T.Group()
  const glass = new T.MeshStandardMaterial({ color: colour, roughness: .1, metalness: .2, transparent: true, opacity: .85 })
  lathe(g, [[0, 0], [radius, 0], [radius, height * .62], [radius * .35, height * .78], [radius * .35, height * .92]], glass)
  put(g, new T.CylinderGeometry(radius * .45, radius * .45, height * .1, 12), brass, 0, height * .95, 0)
  put(g, new T.CylinderGeometry(radius * 1.02, radius * 1.02, height * .26, 24, 1, true),
    new T.MeshStandardMaterial({ color: '#d8c9a2', roughness: .9 }), 0, height * .33, 0)
  return g
}

// An oval wall mirror in a lacquered frame, facing +Z. Origin at its middle. No reflection pass: a dim sheen.
export function mirror(w = .26, h = .36) {
  const g = new T.Group()
  const silver = new T.MeshStandardMaterial({ roughness: .08, metalness: .45, map: canvasMap(128, 128, c => {
    const sheen = c.createLinearGradient(0, 0, 128, 128)
    for (const [at, tone] of [[0, '#c3cdc8'], [.4, '#7f8c88'], [.55, '#b4beb9'], [1, '#56605d']] as const) sheen.addColorStop(at, tone)
    c.fillStyle = sheen
    c.fillRect(0, 0, 128, 128)
  }) })
  const face = put(g, new T.CircleGeometry(.5, 40), silver, 0, 0, .008)
  face.scale.set(w, h, 1)
  const rim = put(g, new T.TorusGeometry(.5, .045, 10, 48), new T.MeshStandardMaterial({ color: '#5e1f18', roughness: .35 }), 0, 0, .01)
  rim.scale.set(w, h, .4)
  put(g, new T.TorusGeometry(.012, .003, 6, 12), brass, 0, h / 2 + .025, .006)
  return g
}

// A sheaf of coarse paper squares, a little askew. Base at 0.
export function paperStack(count = 14, seed = 3) {
  const g = new T.Group(), r = random(seed)
  const sheet = new T.MeshStandardMaterial({ color: '#c9b98e', roughness: 1 })
  for (let i = 0; i < count; i++)
    put(g, new T.BoxGeometry(.14, .0035, .17), sheet, (r() - .5) * .008, .002 + i * .004, 0).rotation.y = (r() - .5) * .12
  return g
}

// Seats whatever touches the floor, since these rooms are filled after the floor's light was baked.
export function seat(room: T.Group, floor: number) {
  const box = new T.Box3(), size = new T.Vector3(), middle = new T.Vector3()
  for (const o of [...room.children]) {
    box.setFromObject(o)
    if (box.isEmpty() || box.min.y > floor + .03) continue
    box.getSize(size)
    box.getCenter(middle)
    const patch = contactShadow(size.x * 1.25 + .06, size.z * 1.25 + .06)
    patch.position.set(middle.x, floor + .006, middle.z)
    room.add(patch)
  }
}
