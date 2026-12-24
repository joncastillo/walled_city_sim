import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../engine/objects'
import { bakedMap } from '../../../materials/pbr/maps'
import { shopFinish } from '../../../materials/shop-finish'
import { tier } from '../../../engine/quality'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let guards: T.BufferGeometry | undefined, petal: T.BufferGeometry | undefined
let celluloid: T.Material | undefined, badge: T.Material | undefined

// Both domed guards and the band between them, one mesh. The hub is at z = .03 and the front guard bulges to +Z.
function guardWires() {
  const parts: T.BufferGeometry[] = [], spokes = tier === 'low' ? 20 : 44
  const front = (r: number) => .125 - .055 * (r / .2) ** 2.4, back = (r: number) => -.04 + .028 * (r / .2) ** 2.4
  const ring = (r: number, z: number, thick: number) => parts.push(new T.TorusGeometry(r, thick, 5, 56).translate(0, 0, z))
  for (const depth of [front, back]) {
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * Math.PI * 2
      const path = [.034, .07, .11, .15, .18, .2].map(r => new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, depth(r)))
      parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), 10, .0013, 4))
    }
    for (const r of [.034, .1, .162]) ring(r, depth(r), .0022)
    ring(.2, depth(.2), .0042)
  }
  // Clips that hold the two halves together.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + .3, mid = (front(.2) + back(.2)) / 2
    const clip = new T.BoxGeometry(.012, .01, front(.2) - back(.2) + .008)
    parts.push(clip.rotateZ(a).translate(Math.cos(a) * .203, Math.sin(a) * .203, mid))
  }
  const plain = parts.map(part => part.index ? part.toNonIndexed() : part)
  return mergeGeometries(plain)
}

// One blade: a broad petal, pitched and twisted like a screw.
function blade() {
  const sheet = new T.PlaneGeometry(1, 1, 10, 8), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const out = at.getX(i) + .5, across = at.getY(i) * 2
    const r = .03 + out * .14
    const half = (.3 + .82 * Math.sin(Math.min(1, out * 1.02) * Math.PI * .8)) * (out > .86 ? Math.sqrt(Math.max(0, 1 - ((out - .86) / .14) ** 2)) * .75 + .25 : 1)
    const a = across * half * .66 + out * .28
    at.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, across * (.03 - out * .012) + out * out * .006)
  }
  sheet.computeVertexNormals()
  return sheet
}

// A pedestal or table fan, base at the origin, blowing towards +Z. Pass a pole height in metres:
// about 1.05 for a pedestal fan and .22 for a table fan. Enamel is stoved paint, worn at the guard.
export function standFan(pole = 1.05, color = '#8aa28c') {
  const g = new T.Group()
  const enamel = shopFinish('mouldplastic', .42, .1, color, .3)
  const chrome = shopFinish('zinc', .3, .85, '#e0ded4', .2)
  const black = shopFinish('castiron', .5, .1, '#5a554e', .4)
  const table = pole < .5, wide = table ? .11 : .21
  const add = (parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    parent.add(mesh)
    return mesh
  }
  const lathe = (profile: [number, number][]) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 32)
  // Rubber feet, a domed cast base and, on the table model, the row of piano key switches.
  for (const x of [-.6, .6]) for (const z of [-.6, .6]) rod(g, [x * wide, 0, z * wide], [x * wide, .008, z * wide], .012, black, 10)
  add(g, lathe([[0, .006], [wide, .007], [wide * 1.02, .013], [wide, .022], [wide * .9, .034], [wide * .55, .046], [.03, .052], [0, .052]]), enamel)
  add(g, new T.TorusGeometry(wide * 1.005, .0032, 6, 40), chrome, [0, .017, 0], [Math.PI / 2, 0, 0])
  if (table) {
    add(g, new RoundedBoxGeometry(.118, .012, .034, 2, .004), chrome, [0, .032, wide * .83], [.34, 0, 0])
    for (let i = 0; i < 4; i++) {
      // The second speed is pressed down.
      const down = i === 2 ? .007 : 0
      add(g, new RoundedBoxGeometry(.022, .014, .03, 2, .004), i ? shopFinish('mouldplastic', .4, .1, '#e4dcc4', .3) : shopFinish('mouldplastic', .4, .1, '#a4342a', .3),
        [(i - 1.5) * .026, .044 - down, wide * .85 + .003], [.34, 0, 0])
    }
  }
  add(g, lathe([[0, .046], [.032, .048], [.026, .064], [.017, .075], [.015, pole - .02], [.022, pole], [.024, pole + .014], [0, pole + .016]]), table ? enamel : chrome)
  if (!table) {
    rod(g, [0, pole * .55, 0], [0, pole * .6, 0], .026, black, 10)
    rod(g, [0, .07, 0], [0, pole * .56, 0], .019, enamel, 12)
  }
  const head = new T.Group()
  head.position.set(0, pole + .13, 0)
  head.rotation.x = -.06
  g.add(head)
  // The yoke's pivot with a knurled knob on each cheek.
  rod(head, [0, -.125, -.06], [0, -.055, -.065], .019, enamel, 12)
  for (const side of [-1, 1]) rod(head, [side * .018, -.108, -.061], [side * .032, -.108, -.061], .011, black, 10)
  // A rounded motor housing, cooling slots round its tail, the swing knob on top.
  add(head, lathe([[0, 0], [.022, .001], [.044, .01], [.056, .028], [.061, .06], [.06, .1], [.05, .14], [.028, .155], [0, .157]]), enamel, [0, 0, -.168], [Math.PI / 2, 0, 0])
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2
    add(head, new T.BoxGeometry(.005, .0016, .028), black, [Math.cos(a) * .0512, Math.sin(a) * .0512, -.145], [0, 0, a + Math.PI / 2])
  }
  add(head, new T.TorusGeometry(.0605, .0024, 6, 36), chrome, [0, 0, -.092])
  rod(head, [0, .055, -.1], [0, .08, -.1], .006, chrome, 8)
  add(head, new T.SphereGeometry(.014, 12, 8), black, [0, .085, -.1]).scale.y = .7
  // Three celluloid blades on a spinner.
  celluloid ??= new T.MeshStandardMaterial({ color: '#8fb9bc', roughness: .22, metalness: 0, side: T.DoubleSide, transparent: true, opacity: .78, depthWrite: false })
  petal ??= blade()
  const hub = new T.Group()
  hub.position.z = .03
  hub.rotation.z = .5
  head.add(hub)
  rod(head, [0, 0, -.015], [0, 0, .012], .008, chrome, 8)
  rod(hub, [0, 0, -.018], [0, 0, .022], .031, chrome, 20)
  for (let i = 0; i < 3; i++) add(hub, petal, celluloid, [0, 0, 0], [0, 0, i * Math.PI * 2 / 3])
  guards ??= guardWires()
  add(head, guards, chrome)
  // The maker's badge on the front.
  badge ??= new T.MeshStandardMaterial({ map: bakedMap(maps, 'fan-badge', true), roughness: .35, metalness: .3 })
  rod(head, [0, 0, .122], [0, 0, .132], .036, chrome, 28)
  add(head, new T.CircleGeometry(.033, 28), badge, [0, 0, .1326])
  // The flex leaves the back of the base and lies where it falls.
  wire(g, [[0, .016, -wide * .96], [-.02, .006, -wide - .025], [-.07, .004, -wide - .035]], .0038, '#24201c')
  return g
}
