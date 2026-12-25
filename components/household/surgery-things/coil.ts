// The tall coiled spring the drawing stands at the edge of the clinic. Its use is not known: it is kept as drawn, a
// long rusty spring on a timber block, held to the wall by a bent staple near the top. Back to the wall at z 0.
import * as T from 'three'
import { age, flat, material, Parts, texture } from '../../props/parts'
import { painted, shade } from './kit'

const radius = .055, wire = .0068, out = radius + wire + .006
const foot = .145, head = 1.63, turns = 32

// Browned iron: orange rust in the sheltered parts, rubbed dark and bright where hands take hold.
const iron = () => material('surg-spring', () => {
  const map = texture(1024, 64, 41, (c, r, w, h) => {
    c.fillStyle = '#6a5446'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1300; i++) {
      c.fillStyle = ['rgba(150,78,30,.5)', 'rgba(96,44,18,.55)', 'rgba(34,28,24,.5)', 'rgba(176,170,158,.22)'][i % 4]
      c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * r() * 14, 1 + r() * 4, 0, 0, 7); c.fill()
    }
    age(c, r, w, h, .5)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .55, metalness: .5 })
})

// One continuous helix, its end turns closed up, finishing in a half loop across the middle at each end.
class Helix extends T.Curve<T.Vector3> {
  constructor() { super() }
  override getPoint(t: number, to = new T.Vector3()) {
    const a = t * turns * Math.PI * 2
    // Turns lie almost touching for the first and last two and a half, then open evenly, with a set in the middle.
    const end = 2.5 / turns, lie = wire * 2.15 * 2.5
    const h = t < end ? t / end * lie : t > 1 - end ? head - foot - (1 - t) / end * lie
      : lie + (t - end) / (1 - 2 * end) * (head - foot - 2 * lie)
    const bow = Math.sin(Math.PI * t) * .006
    return to.set(Math.cos(a) * radius + Math.sin(t * 9) * .0015, foot + h, out + Math.sin(a) * radius + bow)
  }
}

export function coil() {
  const p = new Parts(), spring = iron()
  p.add(spring, new T.TubeGeometry(new Helix(), turns * 26, wire, 8))
  for (const [y, way] of [[foot, -1], [head, 1]] as const) {
    p.cord(spring, [[radius, y, out], [radius * .55, y + way * .03, out], [0, y + way * .046, out], [-radius * .5, y + way * .03, out], [-radius * .45, y + way * .008, out]], wire * .9)
  }
  // The block it stands on: the lower eye is wired to a screw in its top.
  const block = painted('#5a3c28', 23)
  p.box(block, [.17, .075, .13], [0, .0375, .004 + .065], .008)
  p.bar(flat('#3a2a1e', .6, .6), [0, .074, out], [0, .106, out], .0045)
  p.add(spring, new T.TorusGeometry(.011, .0028, 6, 16), [0, .101, out])
  for (const x of [-.06, .06]) p.ball(flat('#6e4326', .75, .4), [.012, .006, .012], [x, .0755, .11], 10)
  // A strap of bent rod stapled to the plaster, its two legs round the spring under the closed turns.
  const hold = flat('#35302a', .5, .6), y = 1.39, far = out + radius + wire + .003
  p.cord(hold, [[-radius - .03, y, .006], [-radius - .012, y, out], [-radius * .7, y, far - .01], [0, y, far], [radius * .7, y, far - .01], [radius + .012, y, out], [radius + .03, y, .006]], .004)
  for (const s of [-1, 1]) {
    const x = s * (radius + .03)
    p.box(hold, [.022, .03, .003], [x, y, .0035], .001)
    p.ball(flat('#6e4326', .75, .4), [.009, .009, .005], [x, y, .0065], 8)
  }
  const g = p.group()
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  // Rust washed down the wall from the staple, the spring's own shade, and a ring of rust and grit on the floor.
  const run = shade('#7a3a12', .55, .2, .5, true, 19)
  run.position.set(0, y - .22, .0012)
  const behind = shade('#0e0a06', .7, .2, 1.64, true, 20)
  behind.position.set(.02, .86, .0016)
  const floor = shade('#3a2008', .8, .34, .3, false, 21)
  floor.position.set(0, .004, .17)
  g.add(run, behind, floor)
  return g
}
