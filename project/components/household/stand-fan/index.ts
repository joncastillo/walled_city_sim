import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire } from '../../../../engine/objects'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { shopFinish } from '../../../materials/shop-finish'
import { tier } from '../../../../engine/quality'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let guards: T.BufferGeometry | undefined, wrappedGuards: T.BufferGeometry | undefined
let petal: T.BufferGeometry | undefined
let celluloid: T.Material | undefined, badge: T.Material | undefined
let wireFinish: T.Material | undefined, keyCard: T.Material | undefined
const paints = new Map<string, T.Material>()

// Old stoved enamel: yellowed, scratched, chipped to primer and rust round the foot, with dust settled on top.
// On a lathed part the picture runs round it, its bottom edge at the first point of the profile.
function stoved(color: string) {
  let made = paints.get(color)
  if (made) return made
  const draw = (rough: boolean) => canvasMap(512, 256, c => {
    const r = random(4721)
    c.fillStyle = rough ? '#6a6a6a' : color
    c.fillRect(0, 0, 512, 256)
    // Uneven yellowing from smoke and cooking oil.
    for (let i = 0; i < 70 && !rough; i++) {
      c.fillStyle = i % 3 ? 'rgba(150,118,54,.07)' : 'rgba(236,236,214,.07)'
      c.beginPath(); c.ellipse(r() * 512, r() * 256, 8 + r() * 46, 5 + r() * 24, 0, 0, 7); c.fill()
    }
    // Dust greys the upward faces and takes their shine.
    const dust = c.createLinearGradient(0, 0, 0, 96)
    dust.addColorStop(0, rough ? 'rgba(220,220,220,.75)' : 'rgba(150,138,112,.4)')
    dust.addColorStop(1, 'rgba(150,138,112,0)')
    c.fillStyle = dust
    c.fillRect(0, 0, 512, 96)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = rough ? '#b4b4b4' : i % 4 ? 'rgba(52,42,28,.3)' : 'rgba(228,222,200,.35)'
      c.fillRect(r() * 512, r() ** 1.5 * 256, 1 + r() * 1.5, 1 + r() * 1.5)
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() * 256
      c.strokeStyle = rough ? '#a0a0a0' : 'rgba(226,226,208,.3)'
      c.lineWidth = .5 + r() * .7
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 5 + r() * 26, y + (r() - .5) * 8); c.stroke()
    }
    // Knocks round the rim.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = 150 + r() * 66, size = .8 + r() ** 3 * 6
      for (const [grow, paint] of rough ? [[1, '#c0c0c0']] as const : [[1.5, '#c9c6ae'], [1, '#6b4022'], [.5, '#33241a']] as const) {
        c.fillStyle = paint
        c.beginPath(); c.ellipse(x, y, size * grow * 1.5, size * grow * .7, 0, 0, 7); c.fill()
      }
    }
  })
  const map = draw(false), shine = draw(true)
  shine.colorSpace = T.NoColorSpace
  paints.set(color, made = new T.MeshStandardMaterial({ map, roughnessMap: shine, roughness: .85, metalness: .12, envMapIntensity: .6 }))
  return made
}

// Both domed guards and the band between them, one mesh. The hub is at z = .03 and the front guard bulges to +Z.
function guardWires(wrapped = false) {
  const parts: T.BufferGeometry[] = [], spokes = tier === 'low' ? 20 : 44
  const front = (r: number) => .125 - .055 * (r / .2) ** 2.4, back = (r: number) => -.04 + .028 * (r / .2) ** 2.4
  const ring = (r: number, z: number, thick: number) => parts.push(new T.TorusGeometry(r, thick, 5, 56).translate(0, 0, z))
  for (const depth of [front, back]) {
    // On the wraparound guard the wires turn in towards two rolled rims.
    const side = depth === front ? 1 : -1
    const rim = .029 + side * .005
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * Math.PI * 2
      const point = (r: number, z: number) => new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, z)
      const path = [.034, .07, .11, .15, .18].map(r => point(r, depth(r)))
      if (wrapped) {
        path.push(point(.192, depth(.192)), point(.199, rim + side * .027), point(.2, rim + side * .012), point(.2, rim))
      } else path.push(point(.2, depth(.2)))
      parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(path), wrapped ? 16 : 10, .0013, 4))
    }
    for (const r of [.034, .1, .162]) ring(r, depth(r), .0022)
    ring(.2, wrapped ? rim : depth(.2), .0042)
  }
  // Clips that hold the two halves together.
  for (let i = 0; i < 6; i++) {
    const gap = (Math.floor(i * spokes / 6) + .5) / spokes
    const a = wrapped ? gap * Math.PI * 2 : i / 6 * Math.PI * 2 + .3
    const mid = (front(.2) + back(.2)) / 2
    const clip = wrapped
      ? new RoundedBoxGeometry(.006, .014, .022, 1, .002)
      : new T.BoxGeometry(.012, .01, front(.2) - back(.2) + .008)
    parts.push(clip.rotateZ(a).translate(Math.cos(a) * .203, Math.sin(a) * .203, mid))
  }
  const plain = parts.map(part => part.index ? part.toNonIndexed() : part)
  const merged = mergeGeometries(plain)
  // Greasy dust lies along the tops of the wires, and rust has started in spots low down.
  const at = merged.attributes.position, normal = merged.attributes.normal, tint = new Float32Array(at.count * 3)
  const grime = new T.Color('#a2957a'), rust = new T.Color('#8a5530'), shade = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const patch = Math.sin(x * 83 + z * 47) * Math.sin(y * 71 - x * 29)
    shade.set('#ffffff').lerp(grime, T.MathUtils.clamp(normal.getY(i), 0, 1) * (.65 + .35 * patch))
    // Oxide collects in the rolled edges, leaving the outer crowns bright.
    if (wrapped && Math.hypot(x, y) > .195 && Math.abs(z - .029) < .011) {
      const crown = Math.abs(Math.abs(z - .029) - .005)
      shade.lerp(grime, Math.min(.7, crown * 150) * (.75 + .25 * patch))
    }
    if (y < -.08 && patch > .55) shade.lerp(rust, Math.min(1, (patch - .55) * 3))
    shade.toArray(tint, i * 3)
  }
  merged.setAttribute('color', new T.BufferAttribute(tint, 3))
  return merged
}

// One blade: a broad petal with a rounded tip, pitched and twisted like a screw, grimy along its cutting edge.
function blade() {
  const sheet = new T.PlaneGeometry(1, 1, 16, 10), at = sheet.attributes.position
  const tint = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const out = at.getX(i) + .5, across = at.getY(i) * 2
    const r = .03 + out * .14
    const tip = out > .78 ? Math.sqrt(Math.max(0, 1 - ((out - .78) / .22) ** 2)) * .94 + .06 : 1
    const half = (.3 + .82 * Math.sin(Math.min(1, out * 1.02) * Math.PI * .8)) * tip
    const a = across * half * .66 + out * .28
    at.setXYZ(i, Math.cos(a) * r, Math.sin(a) * r, across * (.03 - out * .012) + out * out * .006)
    const dirt = across ** 4 * (across > 0 ? .4 : .16) + out ** 6 * .12
    tint.set([1 - dirt, 1 - dirt * 1.1, 1 - dirt * 1.4], i * 3)
  }
  sheet.setAttribute('color', new T.BufferAttribute(tint, 3))
  sheet.computeVertexNormals()
  return sheet
}

// The speeds printed above the piano keys.
function speeds() {
  return keyCard ??= new T.MeshStandardMaterial({ roughness: .5, metalness: .2, map: canvasMap(256, 36, c => {
    c.fillStyle = '#cfc8ae'
    c.fillRect(0, 0, 256, 36)
    c.fillStyle = '#2a241c'
    c.font = 'bold 26px Arial,sans-serif'
    c.textAlign = 'center'
    for (let i = 0; i < 4; i++) c.fillText(String(i), 32 + i * 64, 28)
  }) })
}

// A pedestal or table fan, base at the origin, blowing towards +Z. Pass a pole height in metres:
// about 1.05 for a pedestal fan and .22 for a table fan. Enamel is stoved paint, worn at the foot.
// Pass flex = false to lay your own: it leaves the rubber sleeve at (0, .013, -1.1 x the base radius),
// which is .11 on the table fan and .21 on the pedestal.
export function standFan(pole = 1.05, color = '#8aa28c', flex = true, guard: 'open' | 'wrapped' = 'open') {
  const g = new T.Group()
  const enamel = stoved(color)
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
  const lathe = (profile: [number, number][]) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40)
  // Rubber feet, a stepped cast base and, on the table model, the row of piano key switches.
  for (const x of [-.6, .6]) for (const z of [-.6, .6]) rod(g, [x * wide, 0, z * wide], [x * wide, .008, z * wide], .012, black, 10)
  add(g, lathe([[0, .006], [wide, .007], [wide * 1.02, .013], [wide, .022], [wide * .95, .024], [wide * .9, .034], [wide * .55, .046], [.03, .052], [0, .052]]), enamel)
  add(g, new T.TorusGeometry(wide * 1.005, .0032, 6, 48), chrome, [0, .017, 0], [Math.PI / 2, 0, 0])
  if (table) {
    add(g, new RoundedBoxGeometry(.118, .012, .034, 2, .004), chrome, [0, .032, wide * .83], [.34, 0, 0])
    for (let i = 0; i < 4; i++) {
      // The second speed is pressed down.
      const down = i === 2 ? .007 : 0
      add(g, new RoundedBoxGeometry(.022, .014, .03, 2, .004), i ? shopFinish('mouldplastic', .4, .1, '#e4dcc4', .3) : shopFinish('mouldplastic', .4, .1, '#a4342a', .3),
        [(i - 1.5) * .026, .044 - down, wide * .85 + .003], [.34, 0, 0])
    }
    // Their card is set on a raised ledge that beds into the dome.
    add(g, new RoundedBoxGeometry(.108, .01, .016, 2, .002), chrome, [0, .039, .0684], [.3, 0, 0])
    add(g, new T.PlaneGeometry(.104, .0145).rotateX(-Math.PI / 2), speeds(), [0, .0442, .07], [.3, 0, 0])
  }
  add(g, lathe([[0, .046], [.032, .048], [.026, .064], [.017, .075], [.015, pole - .02], [.022, pole], [.024, pole + .014], [0, pole + .016]]), table ? enamel : chrome)
  if (!table) {
    rod(g, [0, pole * .55, 0], [0, pole * .6, 0], .026, black, 10)
    rod(g, [0, .07, 0], [0, pole * .56, 0], .019, enamel, 12)
  }
  // The neck rises from the column to a tilting pivot with a knurled knob on each cheek.
  rod(g, [0, pole + .008, 0], [0, pole + .04, .004], .015, enamel, 14)
  rod(g, [-.024, pole + .038, .004], [.024, pole + .038, .004], .013, enamel, 14)
  for (const side of [-1, 1]) rod(g, [side * .023, pole + .038, .004], [side * .037, pole + .038, .004], .01, black, 10)
  // The head sits forward of the column, so that the back guard swings clear of it.
  const head = new T.Group()
  head.position.set(0, pole + .13, .065)
  head.rotation.x = -.06
  g.add(head)
  rod(head, [0, -.09, -.066], [0, -.046, -.066], .015, enamel, 14)
  // A rounded motor housing, ending just behind the back guard, with cooling slots round its tail.
  add(head, lathe([[0, 0], [.022, .001], [.044, .008], [.056, .022], [.061, .046], [.06, .076], [.052, .102], [.044, .114], [.036, .122], [0, .122]]), enamel, [0, 0, -.168], [Math.PI / 2, 0, 0])
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2
    const slot = add(head, new T.BoxGeometry(.005, .0016, .02), black, [Math.cos(a) * .0587, Math.sin(a) * .0587, -.134])
    // Lean each slot with the swelling of the shell.
    slot.rotation.set(.205, 0, a + Math.PI / 2, 'ZYX')
  }
  add(head, new T.TorusGeometry(.0605, .0024, 6, 36), chrome, [0, 0, -.092])
  // The collar the back guard is screwed to.
  rod(head, [0, 0, -.047], [0, 0, -.039], .037, black, 24)
  // The swing knob on top.
  rod(head, [0, .055, -.1], [0, .08, -.1], .006, chrome, 8)
  add(head, new T.SphereGeometry(.014, 12, 8), black, [0, .085, -.1]).scale.y = .7
  // Three celluloid blades on a spinner.
  celluloid ??= new T.MeshStandardMaterial({ color: '#8fb9bc', vertexColors: true, roughness: .22, metalness: 0, side: T.DoubleSide, transparent: true, opacity: .78, depthWrite: false })
  petal ??= blade()
  const hub = new T.Group()
  hub.position.z = .03
  hub.rotation.z = .5
  head.add(hub)
  rod(head, [0, 0, -.039], [0, 0, .012], .008, chrome, 10)
  rod(hub, [0, 0, -.018], [0, 0, .022], .031, chrome, 20)
  add(hub, new T.SphereGeometry(.031, 20, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .5), chrome, [0, 0, .022])
  for (let i = 0; i < 3; i++) add(hub, petal, celluloid, [0, 0, 0], [0, 0, i * Math.PI * 2 / 3])
  const cage = guard === 'wrapped' ? (wrappedGuards ??= guardWires(true)) : (guards ??= guardWires())
  if (!wireFinish) {
    wireFinish = chrome.clone()
    ;(wireFinish as T.MeshStandardMaterial).vertexColors = true
  }
  add(head, cage, wireFinish)
  // The maker's badge on the front.
  badge ??= new T.MeshStandardMaterial({ map: bakedMap(maps, 'fan-badge', true), roughness: .35, metalness: .3 })
  rod(head, [0, 0, .122], [0, 0, .132], .036, chrome, 28)
  add(head, new T.CircleGeometry(.033, 28), badge, [0, 0, .1326])
  // A rubber sleeve where the flex leaves the back of the base.
  rod(g, [0, .016, -wide * .96], [0, .013, -wide * 1.1], .006, black, 10)
  // The flex lies where it falls.
  if (flex) wire(g, [[0, .013, -wide * 1.09], [-.02, .006, -wide - .035], [-.07, .0042, -wide - .045]], .0038, '#24201c')
  return g
}
