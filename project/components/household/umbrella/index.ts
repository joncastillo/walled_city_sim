import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'
import { chipped, lacquer, plain, softBox } from '../worn-kit'
import { canopy, girth, ribTips, strapAt } from './canopy'

// Several hung close along one batten, leaning every way, as in the drawing. Origin at the middle of the batten,
// with the wall 7 cm behind it.
export function umbrellaRow(count = 5) {
  const g = new T.Group(), span = count * .09
  const batten = new T.Mesh(new T.BoxGeometry(span, .04, .03), plain('#4e331f', .65))
  batten.position.set(0, -.02, -.04)
  g.add(batten)
  const colors = ['#41444f', '#8e3138', '#3b5578', '#43454a', '#6e6648']
  for (let i = 0; i < count; i++) {
    const one = umbrella(colors[i % colors.length], .67 + (i * 37 % 5) * .041, i)
    one.position.set(-span / 2 + .045 + i * .09, 0, (i % 2) * .04)
    // Splayed, the points further apart than the crooks.
    one.rotation.z = (i - (count - 1) / 2) * .15 + ((i * 53 % 7) - 3) * .02
    g.add(one)
  }
  const shade = contactShadow(span * 2, .8)
  shade.rotation.x = 0
  shade.position.set(.02, -.4, -.068)
  g.add(shade)
  return g
}

const kept = new Map<string, T.MeshStandardMaterial>()
const keep = (key: string, make: () => T.MeshStandardMaterial) => kept.get(key) ?? kept.set(key, make()).get(key)!

// A varnished crook: grain along its length, the varnish rubbed pale where the hand takes it.
const grip = (colour: string) => keep('grip' + colour, () => new T.MeshStandardMaterial({ roughness: .3, map: canvasMap(256, 64, c => {
  const r = random(29)
  c.fillStyle = colour
  c.fillRect(0, 0, 256, 64)
  for (let i = 0; i < 160; i++) {
    c.fillStyle = i % 3 ? '#1c0e0640' : '#e8c89030'
    c.fillRect(r() * 256, r() * 64, 10 + r() * 60, .6 + r() * 1.4)
  }
  const rub = c.createLinearGradient(60, 0, 200, 0)
  rub.addColorStop(0, '#e0c09000'); rub.addColorStop(.5, '#e0c09048'); rub.addColorStop(1, '#e0c09000')
  c.fillStyle = rub
  c.fillRect(60, 0, 140, 64)
  for (let i = 0; i < 90; i++) {
    c.fillStyle = i % 2 ? '#00000050' : '#f0dcb040'
    c.fillRect(r() * 256, r() * 64, 1 + r() * 2, 1)
  }
}) }))
const webbing = (colour: string) => keep('strap' + colour, () => new T.MeshStandardMaterial({ color: colour, roughness: .7, side: T.DoubleSide }))

// A furled umbrella hung by its crook. The origin is the nail it hangs on.
export function umbrella(color = '#2e3038', length = .78, variant = 0) {
  const g = new T.Group(), steel = chipped('#8a877c'), tip = plain('#24211d', .45), brass = plain('#b39a5c', .3, .8)
  const handle = grip(['#8a5a2a', '#2e2620', '#a8764a', '#46403a'][variant % 4])
  const crook: XYZ[] = [[.056, -.082, 0], [.056, -.038, 0], [.047, -.008, 0], [.028, .005, 0], [.009, -.008, 0], [0, -.04, 0], [0, -.112, 0]]
  const low = tier === 'low'
  const bent = new T.CatmullRomCurve3(crook.map(p => new T.Vector3(...p)))
  g.add(new T.Mesh(new T.TubeGeometry(bent, low ? 21 : 56, .0115, low ? 6 : 16), handle))
  const end = new T.Mesh(new T.SphereGeometry(.0118, 14, 10), handle)
  end.position.set(...crook[0])
  g.add(end)
  // The collar where the handle takes the shaft, and the spring catch below it.
  rod(g, [0, -.128, 0], [0, -.108, 0], .0125, brass, 16)
  rod(g, [0, -.131, 0], [0, -.128, 0], .0085, brass, 16)
  rod(g, [0, -.154, .0055], [0, -.142, .0064], .0017, brass, 6)
  const top = -.165, long = length * .7, foot = top - long
  rod(g, [0, foot, 0], [0, -.128, 0], .0052, steel, 8)
  const { mesh, size } = canopy(color, long, variant)
  mesh.position.y = top
  g.add(mesh)
  // The rib ends lie close along the shaft and stand just past the edge of the cloth, each with its bead.
  for (const { angle, radius } of ribTips(variant)) {
    const x = Math.cos(angle), z = Math.sin(angle), out = radius + .0006
    rod(g, [x * out, top - .022, z * out], [x * out * 1.04, top + .011, z * out * 1.04], .0018, steel, 5)
    const bead = new T.Mesh(new T.SphereGeometry(.0034, 8, 6), tip)
    bead.position.set(x * out * 1.04, top + .012, z * out * 1.04)
    bead.scale.y = 1.4
    g.add(bead)
  }
  // The strap wound round to hold it shut, its loose end lapped over and snapped at the front.
  const strap = top - long * strapAt, round = girth(strapAt) * size
  const colour = ['#2a282b', '#a8876a', '#283a4a'][variant % 3]
  const band = new T.Mesh(new T.CylinderGeometry(round * 1.01, round * .985, .017, 40, 1, true), webbing(colour))
  band.position.y = strap
  const lap = new T.Mesh(new T.CylinderGeometry(round + .0014, round + .001, .015, 12, 1, true, -.7, .95), webbing(colour))
  lap.position.y = strap - .001
  g.add(band, lap)
  rod(g, [0, strap, round], [0, strap, round + .0045], .0055, plain('#c4a268', .3, .7), 14)
  // The cloth is gathered under a small cap, and the ferrule tapers to a worn point.
  rod(g, [0, foot - .006, 0], [0, foot + .012, 0], .0088 * size, tip, 12)
  const ferrule = [[0, -length], [.003, -length + .002], [.0047, -length + .012], [.0062, -length + .03], [.0082, -length + .034], [.0075, foot - .004]]
  g.add(new T.Mesh(new T.LatheGeometry(ferrule.map(([r, y]) => new T.Vector2(r, y)), 14), steel))
  return g
}

// Years of one umbrella against one wall: its own shade, a brown run from the rusting nail and the tide marks
// where rain dripped off the foot. The picture is .17 m wide and 1 m tall, its top .04 m above the nail.
let shade: T.Material | undefined
function wallMarks() {
  return shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 768, c => {
    const r = random(61)
    // Soft shade, built of widening strokes: handle, cover and ferrule, thrown a little down by the ceiling tube.
    c.lineCap = 'round'
    c.strokeStyle = 'rgba(14,11,8,.055)'
    for (let spread = 0; spread < 7; spread++) {
      for (const [from, to, wide] of [[50, 150, 9], [150, 260, 38], [260, 430, 30], [430, 560, 14], [560, 640, 5]] as const) {
        c.lineWidth = wide + spread * 7
        c.beginPath(); c.moveTo(68, from); c.lineTo(68, to); c.stroke()
      }
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(92,44,14,' + (.05 + r() * .09) + ')'
      c.fillRect(70 + r() * 8, 45 + r() * 30, 1 + r() * 2, 8 + r() ** 2 * 90)
    }
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(52,38,20,' + (.04 + r() * .06) + ')'
      c.fillRect(44 + r() * 40, 560 + r() * 60, 1.5 + r() * 4, 30 + r() * 110)
    }
    c.strokeStyle = 'rgba(74,54,28,.28)'
    c.lineWidth = 1.5
    for (const [y, wide] of [[668, 20], [704, 27]] as const) {
      c.beginPath(); c.ellipse(64, y, wide, 9, 0, .15, Math.PI - .15); c.stroke()
    }
  }) })
}

// A short varnished board screwed to the wall, with a nail turned up to take the crook. Same origin as the
// umbrella; the wall is this far behind it.
export function umbrellaPeg(wall = .08) {
  const g = new T.Group(), iron = chipped('#6d665a'), face = -wall + .021
  softBox(g, [.012, -.012, -wall + .012], [.12, .052, .018], lacquer('#8a5030', .55), .005)
  for (const x of [-.033, .057]) {
    rod(g, [x, -.012, face - .001], [x, -.012, face + .0015], .0052, iron, 12)
    const slot = new T.Mesh(new T.BoxGeometry(.008, .0012, .0008), plain('#1c1914', .6))
    slot.position.set(x, -.012, face + .0018)
    slot.rotation.z = x * 17
    g.add(slot)
  }
  wire(g, [[.028, -.0095, face - .004], [.028, -.0096, -.01], [.028, -.0096, .011], [.028, -.0065, .016], [.028, .003, .0175]], .003, iron)
  const marks = new T.Mesh(new T.PlaneGeometry(.17, 1), wallMarks())
  marks.position.set(.012, -.46, -wall + .0038)
  marks.userData.contact = true
  marks.userData.excludeFromBake = true
  g.add(marks)
  return g
}
