import { tag, about } from '../../../../../engine/tag'
import * as T from 'three'
import { aged } from '../../../../materials/oxidation'
import { carton } from '../../../../components/props/carton'
import { slatCrate } from '../../../../components/props/slat-crate'
import { box, paint, random, rod, wire } from '../../../../../engine/objects'
import { bag, rubbishPile } from '../../../../components/props/rubbish'
import { bambooPole } from '../../../../components/props/bamboo-pole'
import { oilDrum } from '../../../../components/props/oil-drum'
import { sack } from '../../../../components/props/sack'
import { foldGate } from './fold-gate'
import { canvasMap } from '../../../../materials/canvas-map'
import { weather } from '../../../../materials/weathering'
import { crossings, halfWidth } from '../../survey/map'

// White enamel knocked through to black iron, rust weeping from each chip.
function enamel() {
  return canvasMap(512, 128, c => {
    const r = random(43)
    c.fillStyle = '#c9c4b0'; c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#2f4a73'; c.fillRect(0, 26, 512, 5)
    for (let i = 0; i < 38; i++) {
      const x = r() * 512, y = i % 2 ? r() * 22 : r() * 66, R = 2 + r() * r() * 9
      for (const [tone, k] of [['rgba(138,74,30,.75)', 1.6], ['#1d1916', 1]] as const) { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, R * k, R * k * .6, r(), 0, 7); c.fill() }
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(80,62,40,' + r() * .4 + ')'; c.fillRect(r() * 512, r() * 128, 1 + r() * 3, 1 + r() * 8) }
  })
}

// An open wicker basket, stood or tipped on the heap.
function cane(g: T.Group, at: [number, number, number], radius: number, height: number) {
  const made = new T.Group()
  made.position.set(...at)
  g.add(made)
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2
    rod(made, [Math.cos(a) * radius * .7, 0, Math.sin(a) * radius * .7], [Math.cos(a) * radius, height, Math.sin(a) * radius], .005, i % 2 ? '#8f6d36' : '#a5874c', 6)
  }
  for (let k = 0; k < 6; k++) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius * (.7 + .06 * k), .0065, 5, 32), paint(k % 2 ? '#7d5d2e' : '#9a7a40'))
    hoop.rotation.x = Math.PI / 2
    hoop.position.y = height * k / 5
    made.add(hoop)
  }
  made.add(new T.Mesh(new T.CircleGeometry(radius * .72, 24).rotateX(Math.PI / 2), paint('#6f5228')))
  return made
}

// The part of the tip seen through the gap beside Kwong Wing's wall. It banks up against the crates.
function spill(into: T.Group) {
  const g = new T.Group()
  into.add(g)
  for (const [kind, tint, at, size, turn] of [
    ['bag-0', '#262528', [-1.67, .1, -18.93], [1.1, 1.3, .9], .4], ['bag-1', '#3f5a80', [-1.66, .09, -18.6], [1, 1.2, .9], 4.1],
    ['bag-2', '#2b2a2c', [-1.7, .34, -18.76], [1, 1, .9], 1.7], ['bag-0', '#8a3326', [-1.45, .06, -18.98], [.75, .75, .7], 2.2],
    ['bag-2', '#d9d3cb', [-1.5, .05, -18.73], [.65, .55, .65], 5.1], ['bag-1', '#6f7d5a', [-1.6, .3, -18.97], [.7, .75, .65], 3],
  ] as const) {
    const full = bag(g, kind, tint)
    full.position.set(at[0], at[1], at[2]); full.scale.set(size[0], size[1], size[2]); full.rotation.set(.12, turn, -.1)
    // A tied neck with two loose ears of film.
    const top = at[1] + .09 * size[1]
    for (const lean of [-1, 1]) wire(g, [[at[0] + .03, top - .02, at[2]], [at[0] + .04, top + .04, at[2] + lean * .008], [at[0] + .055, top + .065, at[2] + lean * .045]], .009, tint)
  }
  // Tipped on its side against the bags.
  cane(g, [-1.36, .12, -18.56], .12, .19).rotation.set(.2, .5, -1.45)
  // A broken chair back jammed upright in the bags.
  const chair = new T.Group(); chair.position.set(-1.65, .29, -18.62); chair.rotation.set(-.22, -.18, .12); g.add(chair)
  for (const z of [-.13, .13]) rod(chair, [0, -.2, z], [0, .42, z], .017, '#6b3f22', 10)
  for (const [y, far] of [[.4, .15], [.3, .14]]) rod(chair, [0, y, -far], [0, y, far], .016, '#7a4a2a', 10)
  for (const z of [-.06, 0, .06]) box(chair, [0, .2, z], [.008, .2, .026], '#7a4a2a')
  rod(chair, [0, .08, -.13], [0, .1, .13], .014, '#5a341c', 8)
  // A chipped enamel basin upturned on the top bag, its blue rim outward.
  const basin = new T.Group(); basin.position.set(-1.6, .36, -18.88); basin.rotation.set(.5, 0, -.95); g.add(basin)
  const shell = new T.Mesh(new T.LatheGeometry([[0, .09], [.075, .086], [.095, .07], [.12, .006], [.135, 0]].map(([x, y]) => new T.Vector2(x, y)), 32),
    new T.MeshStandardMaterial({ map: enamel(), roughness: .28, side: T.DoubleSide }))
  basin.add(shell)
  const rim = new T.Mesh(new T.TorusGeometry(.135, .008, 8, 36).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#2f4a73', roughness: .3 }))
  basin.add(rim)
  // Old newspapers tied with red string.
  const stack = new T.Group(); stack.position.set(-1.33, 0, -18.87); stack.rotation.y = .5; g.add(stack)
  const r = random(41)
  for (let i = 0; i < 9; i++) box(stack, [(r() - .5) * .012, .007 + i * .013, (r() - .5) * .012], [.2, .011, .15], i % 3 ? '#a2957a' : '#857a62').rotation.y = (r() - .5) * .12
  for (const x of [-.05, .05]) box(stack, [x, .122, 0], [.005, .004, .158], '#8c2f22')
  box(stack, [0, .122, 0], [.212, .004, .005], '#8c2f22')
  const front = new T.Mesh(new T.PlaneGeometry(.196, .146).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(256, 192, c => {
    c.fillStyle = '#a89c80'; c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#231e16'; c.font = 'bold 34px "KaiTi", "Noto Serif CJK TC", serif'; c.fillText('\u6771\u65b9\u65e5\u5831', 62, 36); c.fillRect(8, 44, 240, 3)
    c.fillRect(12, 56, 150, 14)
    for (let x = 12; x < 244; x += 40) for (let y = x < 100 ? 118 : 80; y < 184; y += 6) c.fillRect(x, y, 30 + r() * 5, 2)
    c.fillStyle = '#4c463a'; c.fillRect(14, 76, 70, 36)
  }) }))
  front.position.y = .1205; stack.add(front)
  for (const [x, z, a, tone] of [[-1.24, -18.7, .5, '#6e2a1e'], [-1.22, -18.98, 2.4, '#7c7a6c'], [-1.32, -19.04, 1.1, '#2c4436']] as const) {
    const d: [number, number] = [Math.cos(a) * .055, Math.sin(a) * .055]
    rod(g, [x - d[0], .034, z - d[1]], [x + d[0], .034, z + d[1]], .033, tone, 14)
    for (const s of [-1, 1]) rod(g, [x + s * d[0], .034, z + s * d[1]], [x + s * d[0] * 1.14, .034, z + s * d[1] * 1.14], .03, '#62584a', 14)
  }
  for (const [x, z, w, h, turn] of [[-1.22, -18.82, .24, .18, .4], [-1.34, -18.69, .18, .28, -.7]] as const) box(g, [x, .012, z], [w, .01, h], '#9a7d55').rotation.y = turn
  // Two lengths of bamboo leaning in the corner.
  for (const [foot, head, z] of [[-1.52, -1.74, -19.06], [-1.4, -1.66, -19.035]]) {
    rod(g, [foot, .02, z], [head, 1.25, z - .02], .018, '#9b8350', 10)
    for (const t of [.3, .62, .9]) {
      const at = (k: number): [number, number, number] => [foot + (head - foot) * k, .02 + 1.23 * k, z - .02 * k]
      rod(g, at(t), at(t + .016), .022, '#6d5a30', 10)
    }
  }
  // Everything here has lain out in the drip and the dust.
  weather(g, { grime: .75, wet: .35 })
  tag(g, 'lane-junk-heap')
}

// Riveted straps brace the leaves; a slack chain and padlock tie the meeting leaf to the jamb.
function gateRails(gate: T.Group, z: number, width: number) {
  // The leaves stand on the plane x = -1.43 and face +x.
  const x = -1.40, rust = aged('#4a3c34'), stud = aged('#5e564c'), span = width - .14
  for (const y of [.34, 1.02, 1.66]) {
    box(gate, [x, y, z], [.012, .055, span], rust)
    for (let at = -span / 2 + .06; at < span / 2; at += .127) rod(gate, [x, y, z + at], [x + .014, y, z + at], .011, stud, 8)
  }
  const end = z + span / 2 - .02
  for (let i = 0; i < 13; i++) {
    const t = i / 12, link = new T.Mesh(new T.TorusGeometry(.021, .0055, 6, 12), stud)
    link.position.set(x + .026, 1.13 - Math.sin(Math.PI * t) * .15, end - .36 + t * .36)
    link.rotation.set(t * .6 - .3, Math.PI / 2 + (i % 2 ? 1.1 : 0), (t - .5) * 2)
    link.scale.x = 1.35
    gate.add(link)
  }
  box(gate, [x + .03, .93, end - .18], [.03, .07, .085], aged('#a8863c'))
}

// Both west lanes continue on the resident drawing. Keep the original
// gate and all fittings in the two returns, clear of the route.
export function barriers(parent: T.Group) {
  const [south, north] = crossings
  const gate = new T.Group()
  // foldGate draws on the wall plane x = -1.43.
  gate.rotation.y = Math.PI/2
  gate.position.set(-3.9 - south.at.z, 0, 9.02 - 1.43)
  // No post: nobody delivers to the barrier, and the straps cross where it would sit.
  foldGate(gate, -1, south.at.z, 2.35, 2 * halfWidth, 0, undefined, false)
  gateRails(gate, south.at.z, 2 * halfWidth)
  parent.add(tag(gate, 'lane-west-gate'))

  const g = new T.Group()
  g.rotation.y = -Math.PI/2
  g.position.set(-4.18 + north.at.z, 0, -17.63)
  parent.add(g)
  const z = north.at.z, x = north.stop - .42
  const heap = rubbishPile(2 * halfWidth - .1, .75, random(77), 'household')
  heap.position.set(north.stop - .78, 0, z)
  g.add(tag(heap, 'lane-junk-heap'))
  const bags = new T.Group()
  bags.position.set(-.96,0,-.92)
  spill(bags)
  parent.add(bags)
  const crates = g.children.length
  // Crates, cartons, drums and planks stacked above head height across the back of the heap.
  for (const [dz, base, w, h, turn, kind] of [
    [-.78, 0, .62, .6, .08, 'slats'], [-.1, 0, .66, .56, -.12, 'card'], [.72, 0, .6, .66, .05, 'slats'],
    [-.62, .6, .56, .48, -.18, 'card'], [.08, .56, .5, .46, .2, 'slats'], [-.3, 1.08, .52, .42, .1, 'card'],
  ] as const) {
    const seed = Math.round((dz + 2) * 10 + base * 7)
    const one = kind === 'card' ? carton(.5, h, w, seed, { dirt: 2, open: base > 1 ? .45 : 0 }) : slatCrate(.5, h, w, seed)
    one.position.set(x - .1, base, z - dz)
    one.rotation.y = -turn
    g.add(one)
  }
  for (const part of g.children.slice(crates)) tag(part, 'lane-junk-crates')
  for (const [dz, y, paint, turn, seed] of [[.66, .63, '#34465a', .4, 7], [.7, 1.25, '#5a3b2c', 2.3, 19]] as const) {
    const drum = oilDrum({ paint, seed })
    drum.position.set(x - .1, y, z - dz)
    drum.rotation.y = turn - Math.PI / 2
    g.add(tag(drum, 'lane-junk-drums'))
  }
  const poles = g.children.length
  bambooPole(g, [x + .12, .02, z + 1.02], [x - .28, 2.1, z + .5], .03, { seed: 3, lash: [.78] })
  bambooPole(g, [x + .42, .02, z - .98], [x - .1, 2.3, z - 1.07], .028, { seed: 4, lash: [.71] })
  bambooPole(g, [x + .3, .02, z - 1.04], [x - .2, 1.95, z - 1.09], .022, { seed: 6 })
  bambooPole(g, [x - .15, 1.62, z - .95], [x - .15, 1.7, z + .95], .022, { seed: 5, lash: [.06, .9] })
  for (const part of g.children.slice(poles)) tag(part, 'lane-junk-poles')
  about(g, 'lane-sack', () => sack(g, [x - .06, .24, z - 1.39], [.5, .46, .42], [.1, -.3, -.12], 5))
}
