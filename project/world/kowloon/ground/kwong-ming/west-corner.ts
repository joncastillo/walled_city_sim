import * as T from 'three'
import { wornBlock, wornConcrete } from '../../../../components/architecture/worn-stone'
import { box, rod, wire, random, type XYZ } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { paintedShade, shadeLift } from '../../../../components/architecture/self-light'
import { oilDrum } from '../../../../components/props/oil-drum'
import { postMarking } from '../../../../components/signs/post-marking'
import { pastedPaper } from '../../../../components/signs/pasted-paper'
import { aged } from '../../../../materials/oxidation'
import { westRecess } from './plan'

// Provisional fit between the two lid plugs. Sweep the collars and bend as one skin
// so the inside of the turn stays hollow and the paint continues across the joints.
function drumPipe() {
  const radius = .078, bend = .142, turn = 1.96 - bend
  const arc = Math.PI * bend / 2
  const profile = [new T.Vector2(radius, 1.363)]
  for (const y of [1.45, 1.78]) {
    profile.push(
      new T.Vector2(radius, y), new T.Vector2(.085, y + .002),
      new T.Vector2(.086, y + .005), new T.Vector2(.086, y + .025),
      new T.Vector2(.085, y + .028), new T.Vector2(radius, y + .03),
    )
  }
  for (let i = 0; i <= 20; i++) profile.push(new T.Vector2(radius, turn + arc * i / 20))
  // From x = -1.205 to the wall at -1.5, leaving 2 mm clear.
  profile.push(new T.Vector2(radius, turn + arc + .293 - bend))

  const geometry = new T.LatheGeometry(profile, 40)
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const distance = profile[i % profile.length].y
    const angle = T.MathUtils.clamp((distance - turn) / bend, 0, Math.PI / 2)
    const c = Math.cos(angle), s = Math.sin(angle)
    const reach = bend + position.getX(i)
    const x = reach * c - bend - Math.max(0, distance - turn - arc)
    position.setXYZ(i, x, Math.min(distance, turn) + reach * s, position.getZ(i))
    const nx = normal.getX(i), ny = normal.getY(i)
    normal.setXYZ(i, nx * c - ny * s, nx * s + ny * c, normal.getZ(i))
    uv.setY(i, (distance - 1.363) / (2 * Math.PI * radius))
  }
  const pipe = new T.Mesh(geometry, aged('#77786f'))
  pipe.position.set(-1.205, 0, -12.52)
  shadeLift(pipe, .09)
  return pipe
}

// The corner north of the west door after moma96: a broad dark upright with a painted mark, cables sweeping down
// the pale strip beside the painted pillar, low ledges at the foot and a red drum raised on the crates.
export function westCorner(g: T.Group) {
  const r = random(964), end = westRecess.start
  const add = (id: string, build: () => void) => {
    const from = g.children.length
    build()
    for (const part of g.children.slice(from)) tag(part, id)
  }
  const dark = aged('#1b1d1d'), rib = aged('#2a2c2a')
  const face = end - .088

  // The upright: a ribbed frame standing on the lane's step, up to the overhang above.
  add('lane-recess-wall', () => {
    paintedShade(box(g, [-1.27, 1.207, end - .044], [.3, 2.266, .08], dark), .9, new T.Vector3(.4, .3, -.85))
    // Rounded ridges down it, which catch what light there is along one side.
    for (const x of [-1.404, -1.322, -1.19, -1.134]) paintedShade(rod(g, [x, .081, face + .002], [x, 2.331, face + .002], .011, rib, 10), 1.5)
  })
  add('lane-sign-door-13', () => {
    const mark = postMarking()
    mark.position.set(-1.256, 1.52, face - .009)
    mark.rotation.y = Math.PI
    g.add(mark)
  })
  add('lane-recess-wall', () => {
    // A pale sliver of a tag wired to the upright, and the remains of a paper pasted high on it.
    box(g, [-1.362, 1.8, face - .008], [.024, .055, .006], new T.MeshStandardMaterial({ color: '#c9c8bc', roughness: .5 }))
    wire(g, [[-1.362, 1.827, face - .01], [-1.35, 1.842, face - .006], [-1.338, 1.83, face - .002]], .0018, '#77746a')
    const scrap = pastedPaper(.075, .2, 58, '#9b968a', () => {})
    scrap.position.set(-1.255, 2.12, face - .009)
    scrap.rotation.y = Math.PI
    g.add(scrap)
  })

  // Thick black hoses out of the dark above, down the strip and along the foot of the wall.
  const rubber = new T.MeshStandardMaterial({ color: '#0e0e0f', roughness: .42, metalness: .1 })
  add('wires', () => {
    for (const [i, [x, bulge, radius]] of [[-1.075, .1, .026], [-1.02, .07, .019], [-.965, .035, .023]].entries()) {
      const z = end - .034 - i % 2 * .012, foot = .1 + i * .012
      wire(g, [[x - .03, 2.33, z], [x + bulge * .5, 1.9, z], [x + bulge, 1.3, z - .006], [x + bulge * .7, .6, z],
        [x + .02, foot + .08, z - .02], [x - .08 - i * .02, foot, z - .045]], radius, rubber)
    }
    const clamp = aged('#5c5a50')
    box(g, [-.955, 1.72, end - .012], [.2, .022, .016], clamp)
    // A thin pale cable across the strip and the upright.
    wire(g, [[-1.47, 2.06, face - .012], [-1.27, 2.035, face - .016], [-1.08, 2.05, end - .07], [-.876, 2.085, end - .02]], .0045, '#b4b4a8')
  })
  add('wires', () => {
    // The thin vertical conduit, with its clip at the top.
    const glint = new T.MeshStandardMaterial({ color: '#b9c6cc', roughness: .25, metalness: .6, emissive: '#b9c6cc', emissiveIntensity: .08 })
    rod(g, [-.895, .82, end - .016], [-.895, 2.06, end - .016], .0075, glint, 8)
    box(g, [-.895, 2.07, end - .012], [.026, .022, .022], aged('#77766c'))
    // Loose loops tied at the top, dark with a red and a white among them.
    const colours = ['#151416', '#151416', '#7c2a22', '#b9b7ac', '#151416', '#2c3a52', '#151416']
    for (const [i, colour] of colours.entries()) {
      const z = face - .02 - i % 3 * .012, x = -1.42 + i * .045
      wire(g, [[x, 2.33, z], [x + .08 + r() * .14, 2.22 - r() * .2, z - r() * .02], [x + .2 + r() * .14, 2.1 - r() * .16, z],
        [x + .3 + r() * .12, 2.28 - r() * .05, z - .01], [x + .34, 2.34, z]], .0055 + r() * .004, colour)
    }
    for (const x of [-1.24, -1.06]) wire(g, [[x, 2.33, face - .02], [x + .02, 2.21, face - .05], [x + .03, 2.33, face - .045]], .0025, '#8d8268')
  })
  add('pipe', () => {
    const pale = aged('#a3a294')
    rod(g, [-1.452, 2.07, face - .014], [-1.452, 2.33, face - .014], .014, pale, 10)
    for (const y of [2.12, 2.27]) box(g, [-1.452, y, face - .007], [.046, .016, .014], aged('#55524a'))
  })

  // Two low ledges of dark stone before the sheet door and the upright.
  add('lane-steps', () => {
    const stone = wornConcrete(96, '#3e3b35')
    for (const [i, [at, size]] of ([[[-1.2, .068, end - .39], [.38, .136, .33]], [[-1.19, .107, end - .159], [.32, .214, .1]]] as [XYZ, XYZ][]).entries()) {
      const step = wornBlock(...size, stone, 961 + i)
      step.position.set(...at)
      g.add(step)
      paintedShade(step, .9)
    }
    // Grit washed into the angle at their foot.
    const grit = new T.IcosahedronGeometry(1, 0), dirt = new T.MeshStandardMaterial({ color: '#1f1b14', roughness: .55, flatShading: true })
    for (let i = 0; i < 90; i++) {
      const size = .002 + r() ** 3 * .009, bit = new T.Mesh(grit, dirt)
      bit.position.set(-.995 + r() ** 2 * .07, size * .3, end - .56 + r() * .34)
      bit.scale.set(size, size * .6, size * 1.3); bit.rotation.y = r() * 6
      g.add(bit)
    }
  })
  add('lane-rubbish', () => {
    // A white packet with a red edge leaning at the foot of the pillar.
    const card = new T.Group()
    box(card, [0, .036, 0], [.008, .072, .104], new T.MeshStandardMaterial({ color: '#d9d5c6', roughness: .6, emissive: '#d9d5c6', emissiveIntensity: .1 }))
    box(card, [.0055, .064, 0], [.003, .014, .102], new T.MeshStandardMaterial({ color: '#9c2a20', roughness: .6 }))
    card.position.set(-.836, .003, end + .125)
    card.rotation.z = .2
    g.add(card)
  })

  // The red drum raised on the crate stack, its pipe turning into the wall.
  add('lane-water-main', () => {
    // Rusty dark red, its rims raised and the paint flaking.
    const drum = oilDrum({ radius: .18, height: .762, paint: '#4f1c16', seed: 31 })
    drum.position.set(-1.19, .622, -12.48)
    drum.rotation.y = .6
    g.add(drum)
    paintedShade(drum, .55)
    // Two timber bearers it sits on.
    const timber = aged('#4d3a26')
    for (const z of [-12.58, -12.38]) box(g, [-1.19, .61, z], [.34, .022, .06], timber)
    g.add(drumPipe())
  })
  // Thin leads hanging in the dark under the drum, in front of the crates.
  add('wires', () => {
    for (const [i, [a, b]] of [[-12.85, -12.3], [-12.7, -12.12], [-12.92, -12.55]].entries())
      wire(g, [[-.872 + i * .006, .5 - i * .07, a], [-.858 + i * .004, .16, (a + b) / 2], [-.864, .012, b], [-.9, .012, b + .16]], .004, i === 1 ? '#6d6a60' : '#141315')
  })
}
