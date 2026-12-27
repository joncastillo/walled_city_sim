// A painted timber window of sliding sashes under a fixed top light, set inside a barred opening. Sliding leaves
// swing into nothing, so shelves and benches may stand close. It faces +z (into the room), is centred on x = 0 with
// the opening's foot at y = 0, and its frame straddles z = 0; the bars are expected .045 behind it, at z = -.045.
import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

let shared: ReturnType<typeof materials> | undefined
function materials() {
  const r = random(613)
  const paint = new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(256, 256, c => {
    c.fillStyle = '#76897f'; c.fillRect(0, 0, 256, 256)
    // Brush marks and grain run along u, which box() lays along each member.
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(40,36,24,.16)' : 'rgba(225,228,210,.18)'; c.fillRect(r() * 256, r() * 256, 12 + r() * 70, 1 + r() * 3) }
    // Flakes down to the undercoat and the timber.
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, size = 1 + r() * r() * 9
      for (const [grow, tone] of [[1.5, '#b7b29a'], [1, i % 4 ? '#5a432c' : '#2e2318']] as const) {
        c.fillStyle = tone
        c.beginPath()
        for (let k = 0; k < 8; k++) { const a = k * .785, d = size * grow * (.5 + r() * .6); c.lineTo(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * .7) }
        c.fill()
      }
    }
  }) })
  // The picture covers half a metre, at the same scale on every rail and stile.
  paint.userData.grain = .5
  // Grime is drawn into the glass's own alpha: thick in the corners, run by rain and wiped in the middle.
  const glass = (frosted: boolean) => new T.MeshStandardMaterial({ roughness: frosted ? .35 : .07, metalness: .15, transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasMap(128, 256, c => {
    c.clearRect(0, 0, 128, 256)
    c.fillStyle = frosted ? 'rgba(176,190,176,.62)' : 'rgba(150,166,160,.13)'; c.fillRect(0, 0, 128, 256)
    if (frosted) for (let x = 0; x < 128; x += 7) { c.fillStyle = 'rgba(236,240,228,.3)'; c.fillRect(x, 0, 3, 256) }
    for (const [x, y] of [[0, 0], [128, 0], [0, 256], [128, 256]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, 90)
      g.addColorStop(0, 'rgba(84,70,46,.6)'); g.addColorStop(1, 'rgba(84,70,46,0)')
      c.fillStyle = g; c.fillRect(0, 0, 128, 256)
    }
    for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(96,84,60,' + (.08 + r() * .2) + ')'; c.fillRect(r() * 128, r() * 200, 1 + r() * 1.5, 14 + r() * 90) }
    for (let i = 0; i < 240; i++) { c.fillStyle = 'rgba(70,58,38,' + (.2 + r() * .35) + ')'; c.fillRect(r() * 128, 150 + r() * r() * 106, 1 + r() * 2, 1 + r() * 2) }
  }) })
  return {
    paint, clear: glass(false), frosted: glass(true),
    iron: aged('#4a2e1c'),
    // Old glazing putty, gone brown and hard.
    putty: new T.MeshStandardMaterial({ color: '#8f8670', roughness: .9 }),
    tape: new T.MeshStandardMaterial({ color: '#a8874e', roughness: .7 }),
  }
}

export function slidingSash(o: T.Object3D, { width = 1.2, height = 1.25, seed = 1 } = {}) {
  const m = shared ??= materials(), r = random(seed * 31 + 7)
  const pane = (w: number, h: number, x: number, y: number, z: number, glass: T.Material) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), glass)
    mesh.position.set(x, y, z)
    o.add(mesh)
  }
  // A bead of putty round a light, standing on the room side of its glass.
  const bead = (w: number, h: number, x: number, y: number, z: number) => {
    for (const s of [-1, 1]) {
      box(o, [x, y + s * (h / 2 - .003), z + .004], [w, .006, .007], m.putty)
      box(o, [x + s * (w / 2 - .003), y, z + .004], [.006, h - .012, .007], m.putty)
    }
  }
  const top = .3, under = height - top, inside = width - .07
  // Outer frame, transom and the two runners.
  for (const x of [-width / 2 + .019, width / 2 - .019]) box(o, [x, height / 2, 0], [.038, height, .056], m.paint)
  for (const [y, tall] of [[.019, .038], [under, .05], [height - .019, .038]]) box(o, [0, y, 0], [width - .076, tall, .056], m.paint)
  for (const z of [-.001, .027]) box(o, [0, .043, z], [inside, .008, .005], m.iron)
  // The top light, divided as wide as the sashes below.
  const count = Math.max(2, Math.round(width / .55)), each = inside / count
  for (let i = 0; i < count; i++) {
    const x = -inside / 2 + each * (i + .5)
    if (i) box(o, [x - each / 2, under + top / 2, 0], [.026, top - .06, .04], m.paint)
    pane(each - .01, top - .055, x, under + top / 2 - .002, 0, i % 2 ? m.clear : m.frosted)
    bead(each - (count > 1 ? .026 : 0), top - .06, x, under + top / 2, 0)
  }
  // Sashes: one is slid across its neighbour to let the steam out.
  const open = count > 2 ? 1 : 0, tall = under - .068, y = .047 + tall / 2, wide = each + .022
  for (let i = 0; i < count; i++) {
    const slid = i === open ? each * (.55 + r() * .2) : 0
    const x = -inside / 2 + each * (i + .5) + slid, z = i % 2 ? .014 : -.012
    for (const s of [-1, 1]) box(o, [x + s * (wide / 2 - .014), y, z], [.028, tall, .022], m.paint)
    box(o, [x, y - tall / 2 + .022, z], [wide - .056, .044, .022], m.paint)
    box(o, [x, y + tall / 2 - .015, z], [wide - .056, .03, .022], m.paint)
    pane(wide - .05, tall - .065, x, y + .007, z, i === count - 1 ? m.frosted : m.clear)
    bead(wide - .056, tall - .074, x, y + .007, z)
    box(o, [x + (i % 2 ? -1 : 1) * (wide / 2 - .016), y, z + .015], [.011, .07, .009], m.iron)
    // A crack held together with brown tape.
    if (i === (open + 1) % count) for (const [turn, long] of [[.72, wide * .66], [-.5, wide * .42]]) {
      const tape = new T.Mesh(new T.PlaneGeometry(long, .026), m.tape)
      tape.position.set(x, y + tall * .16, z + .0015 + (turn > 0 ? 0 : .0004))
      tape.rotation.z = turn
      o.add(tape)
    }
  }
  // Flat iron ties across the bars outside, with a rust collar on each.
  for (const at of [height * .3, height * .68]) {
    box(o, [0, at, -.045], [width, .02, .007], m.iron)
    for (let x = -width / 2 + .12; x < width / 2 - .05; x += .17) rod(o, [x, at - .016, -.045], [x, at + .016, -.045], .016, m.iron, 8)
  }
}
