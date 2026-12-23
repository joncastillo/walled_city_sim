// Household goods for the corner rooms that no shared component covers yet, and the shading that seats them.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { timber } from '../../../../components/household/storeroom'

function put(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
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
