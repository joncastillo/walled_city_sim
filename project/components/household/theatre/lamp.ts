// A broad surgical lamp on a jointed, spring-balanced arm from the ceiling, as the section drawing shows. The dome
// hangs over the origin, the ceiling plate .55 m to -x, heights above the floor built in; 'ceiling' is the room's.
import * as T from 'three'
import { glow } from '../../../../engine/objects'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { dull, enamel, rubber, rust, steel } from './finishes'

// The bowl is seen from below: silvered facets in two rings, brightest round the bulbs, gone brown and freckled
// toward the rim. Lathe uv: u runs round the bowl, v from the rim inward.
const mirror = () => material('or-mirror', () => {
  const map = texture(960, 384, 71, (c, r, w, h) => {
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 40; i++) {
      const light = 158 + ring * 28 + ((i + ring) % 2) * 20 + r() * 18
      c.fillStyle = `rgb(${light},${light + 2},${light - 4})`
      c.fillRect(i * w / 40, h - (ring + 1) * h / 3, w / 40 + 1, h / 3 + 1)
      c.fillStyle = 'rgba(34,36,32,.38)'; c.fillRect(i * w / 40, 0, 1.5, h)
    }
    for (const y of [h / 3, h * 2 / 3]) { c.fillStyle = 'rgba(44,44,36,.5)'; c.fillRect(0, y - 2, w, 4) }
    const brown = c.createLinearGradient(0, h, 0, h * .55)
    brown.addColorStop(0, 'rgba(96,72,34,.32)'); brown.addColorStop(1, 'rgba(96,72,34,0)')
    c.fillStyle = brown; c.fillRect(0, h * .55, w, h * .45)
    for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(48,34,14,${r() * .6})`; c.fillRect(r() * w, h - r() * r() * h, 1 + r() * 2, 1 + r() * 2) }
  })
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#55554e', roughness: .2, metalness: .45, side: T.DoubleSide, flatShading: true })
})
// The dome's own enamel: dust on the crown, runs of old grime, and chips where hands take hold of the rim.
// Lathe uv: v runs from the rim up to the crown.
const domed = () => material('or-dome', () => new T.MeshStandardMaterial({ color: '#d9d9cc', roughness: .3, metalness: .08, side: T.DoubleSide, map: texture(1024, 256, 73, (c, r, w, h) => {
  c.fillStyle = '#f4f3ea'; c.fillRect(0, 0, w, h)
  age(c, r, w, h, .3)
  const dust = c.createLinearGradient(0, 0, 0, h * .5)
  dust.addColorStop(0, 'rgba(112,100,76,.55)'); dust.addColorStop(1, 'rgba(112,100,76,0)')
  c.fillStyle = dust; c.fillRect(0, 0, w, h * .5)
  for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(100,78,44,${.05 + r() * .12})`; c.fillRect(r() * w, h * r() * .5, 1 + r() * 4, h * (.2 + r() * .6)) }
  for (let i = 0; i < 90; i++) {
    const x = r() * w, y = h - r() * r() * r() * h * .5, size = 1 + r() * r() * 7
    for (const [grow, ink] of [[1.8, 'rgba(146,88,38,.6)'], [0, '#2b241c']] as const) {
      c.fillStyle = ink; c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, d = (size + grow) * (.6 + ((k * 7 + i) % 5) * .2); c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * .6) }
      c.fill()
    }
  }
}) }))
const bulb = () => material('or-bulb', () => glow('#ffe9bd', 1.35))

function spring(p: Parts, from: XYZ, to: XYZ, r: number) {
  const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
  const side = new T.Vector3(0, 0, 1), up = side.clone().cross(along).normalize()
  p.cord(dull(), Array.from({ length: 101 }, (_, i): XYZ => {
    const t = i / 100, turn = t * Math.PI * 2 * 16, wound = t > .08 && t < .92 ? r : .001
    return a.clone().addScaledVector(along, t).addScaledVector(up, Math.cos(turn) * wound).addScaledVector(side, Math.sin(turn) * wound).toArray()
  }), .0022)
}
function joint(p: Parts, at: XYZ, r: number) {
  p.add(enamel('#a9ada3'), new T.CylinderGeometry(r, r, .07, 24).rotateX(Math.PI / 2), at)
  for (const s of [-1, 1]) {
    p.add(steel(), new T.CylinderGeometry(r * .45, r * .55, .016, 16).rotateX(s * Math.PI / 2), [at[0], at[1], at[2] + s * .042])
    for (let i = 0; i < 8; i++) p.ball(rubber(), [.01, .01, .012], [at[0] + Math.cos(i * .785) * r * .46, at[1] + Math.sin(i * .785) * r * .46, at[2] + s * .046], 6)
  }
}

export function lamp(ceiling = 2.52) {
  const p = new Parts()
  // A painted timber board screwed under the ceiling to spread the weight, the iron plate bolted through it, then
  // the drop tube and its swivel.
  p.box(flat('#8a8168', .7), [.22, .018, .22], [-.55, ceiling - .01, 0], .004)
  for (const x of [-1, 1]) for (const z of [-1, 1]) p.ball(rust(), [.013, .007, .013], [-.55 + x * .088, ceiling - .02, z * .088], 8)
  p.add(enamel('#a9ada3'), new T.CylinderGeometry(.09, .09, .022, 24), [-.55, ceiling - .031, 0])
  for (let i = 0; i < 4; i++) p.ball(rust(), [.016, .01, .016], [-.55 + Math.cos(i * 1.57 + .8) * .065, ceiling - .043, Math.sin(i * 1.57 + .8) * .065], 8)
  p.bar(enamel('#a9ada3'), [-.55, ceiling - .035, 0], [-.55, 2.4, 0], .028)
  p.add(steel(), new T.TorusGeometry(.03, .008, 8, 24).rotateX(Math.PI / 2), [-.55, ceiling - .055, 0])
  joint(p, [-.55, 2.4, 0], .045)
  // Two parallel tubes to each reach, with a spring between.
  for (const [from, to] of [[[-.55, 2.4, 0], [-.3, 2.03, 0]], [[-.3, 2.03, 0], [-.02, 2.16, 0]]] as [XYZ, XYZ][]) {
    for (const s of [-1, 1]) p.bar(enamel('#c6c8bc'), [from[0], from[1] + s * .028, from[2] + .022], [to[0], to[1] + s * .028, to[2] + .022], .012)
    p.bar(enamel('#c6c8bc'), [from[0], from[1], -.026], [to[0], to[1], -.026], .016)
    spring(p, [from[0] + (to[0] - from[0]) * .12, from[1] + (to[1] - from[1]) * .12 + .055, 0], [from[0] + (to[0] - from[0]) * .85, from[1] + (to[1] - from[1]) * .85 + .05, 0], .013)
  }
  joint(p, [-.3, 2.03, 0], .058)
  joint(p, [-.02, 2.16, 0], .036)
  p.bar(steel(), [-.01, 2.15, 0], [0, 2.02, 0], .017)
  // The black flex looped along the arm.
  p.cord(rubber(), [[-.6, ceiling - .04, -.05], [-.6, 2.43, -.07], [-.42, 2.16, -.07], [-.3, 1.93, -.06], [-.18, 2.04, -.055], [-.05, 2.13, -.04], [-.01, 2.02, -.02]], .006)

  return p.group().add(head(), ...yoke().children)
}

// How far each head is turned about its yoke, so the pair aim in on the table between them.
const aim = .26, pivot = 1.925

// The head: a deep enamel dome with a vented cap, a rolled rim, a faceted bowl with six bulbs in their cups and the
// sterile handle below. Built level, then turned about the yoke's knobs.
function head() {
  const p = new Parts()
  p.turned(domed(), [[.345, 1.842], [.34, 1.865], [.31, 1.9], [.26, 1.945], [.18, 1.985], [.09, 2.005], [.05, 2.012]], [0, 0, 0], 64)
  // The cap over the bulb holders, slotted to let the heat out, and the maker's plate.
  p.turned(enamel('#a9ada3'), [[.112, 1.997], [.108, 2.018], [.092, 2.03], [.05, 2.036], [0, 2.04]], [0, 0, 0], 48)
  for (let i = 0; i < 18; i++) p.add(rubber(), new T.BoxGeometry(.004, .014, .012).rotateY(-i * Math.PI / 9), [Math.cos(i * Math.PI / 9) * .109, 2.01, Math.sin(i * Math.PI / 9) * .109])
  p.add(steel(), new T.BoxGeometry(.05, .002, .022).rotateZ(.28), [-.17, 1.992, 0])
  p.add(dull(), new T.TorusGeometry(.345, .012, 10, 64).rotateX(Math.PI / 2), [0, 1.843, 0])
  p.add(rubber(), new T.TorusGeometry(.358, .006, 8, 64).rotateX(Math.PI / 2), [0, 1.843, 0])
  p.add(steel(), new T.TorusGeometry(.327, .0045, 8, 64).rotateX(Math.PI / 2), [0, 1.84, 0])
  for (let i = 0; i < 12; i++) p.ball(rust(), [.011, .006, .011], [Math.cos(i * Math.PI / 6 + .2) * .336, 1.835, Math.sin(i * Math.PI / 6 + .2) * .336], 8)
  p.turned(mirror(), [[.33, 1.842], [.27, 1.862], [.25, 1.879], [.18, 1.905], [.16, 1.92], [.08, 1.938], [.001, 1.944]], [0, 0, 0], 40)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * .155, z = Math.sin(a) * .155
    // A polished cup, its beaded lip, the bulb's screw cap and the glass standing proud of them.
    p.turned(mirror(), [[.058, 1.872], [.048, 1.89], [.03, 1.905], [.014, 1.912]], [x, 0, z], 24)
    p.add(steel(), new T.TorusGeometry(.058, .004, 8, 32).rotateX(Math.PI / 2), [x, 1.872, z])
    p.add(dull(), new T.CylinderGeometry(.017, .017, .03, 16), [x, 1.9, z])
    p.ball(bulb(), [.05, .056, .05], [x, 1.868, z], 18)
  }
  // The handle the surgeon swings it by: a collar, a knurled grip and gauze tied round it.
  p.turned(steel(), [[0, 1.905], [.05, 1.91], [.052, 1.93], [0, 1.944]], [0, 0, 0])
  p.bar(steel(), [0, 1.92, 0], [0, 1.82, 0], .011)
  p.turned(rubber(), [[0, 1.738], [.018, 1.74], [.027, 1.75], [.024, 1.762], [.019, 1.775], [.021, 1.815], [.03, 1.822], [.014, 1.832]], [0, 0, 0])
  for (let i = 0; i < 4; i++) p.add(rubber(), new T.TorusGeometry(.021, .0022, 6, 24).rotateX(Math.PI / 2), [0, 1.779 + i * .01, 0])
  const gauze = flat('#d9d5c2', 1)
  p.add(gauze, new T.CylinderGeometry(.0235, .0235, .022, 16), [0, 1.803, 0])
  for (const s of [-1, 1]) p.add(gauze, new T.BoxGeometry(.008, .045, .002).rotateZ(s * .35), [.008 * s + .004, 1.778, .024])

  const g = p.group(), turn = new T.Matrix4().makeTranslation(0, pivot, 0).multiply(new T.Matrix4().makeRotationZ(aim)).multiply(new T.Matrix4().makeTranslation(0, -pivot, 0))
  for (const part of g.children as T.Mesh[]) part.geometry.applyMatrix4(turn)
  return g
}

function yoke() {
  const p = new Parts()
  // Yoke over the dome with a knob each side to set its tilt.
  p.cord(enamel('#c6c8bc'), [[0, 1.93, -.315], [0, 2.02, -.2], [0, 2.055, 0], [0, 2.02, .2], [0, 1.93, .315]], .013)
  for (const s of [-1, 1]) p.add(rubber(), new T.CylinderGeometry(.026, .026, .022, 16).rotateX(Math.PI / 2), [0, 1.925, s * .328])
  return p.group()
}
