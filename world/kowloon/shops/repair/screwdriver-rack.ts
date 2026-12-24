import * as T from 'three'
import { screwdriver } from '../../../../components/props/screwdriver'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod, wire } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'

// The repairer's screwdrivers, stall frame: eight stood by size in a drilled wooden rack at the right of the
// bench, three left lying where they were last used, and the long nosed pliers and cutters beside the rack.
export function driverRack(g: T.Group) {
  const r = random(3011), wood = reclaimed(3), top = .845
  const cx = 4.2, cz = -4.71, holes = .036
  const shade = contactShadow(.36, .12, .001)
  shade.position.set(cx, top, cz)
  g.add(shade)
  box(g, [cx, top + .009, cz], [.31, .018, .064], wood)
  box(g, [cx, top + .072, cz], [.31, .012, .05], wood)
  for (const s of [-1, 1]) {
    box(g, [cx + s * .15, top + .045, cz], [.012, .072, .056], wood)
    for (const y of [top + .009, top + .072]) rod(g, [cx + s * .155, y, cz], [cx + s * .158, y, cz], .004, '#77726a', 8)
  }
  const tones = ['#b3271e', '#c8961c', '#b3271e', '#1f5c44', '#c8961c', '#284a82', '#8a5a2c', '#b3271e']
  for (const [i, color] of tones.entries()) {
    const x = cx - 3.5 * holes + i * holes, size = 1 - i / 14
    rod(g, [x, top + .0775, cz], [x, top + .0785, cz], .0062, '#120c07', 14)
    const tool = screwdriver({ long: .066 + size * .05 + r() * .008, grip: .0075 + size * .0055, color, cross: i % 3 === 2 })
    tool.position.set(x, top + .018, cz)
    tool.rotation.y = r() * 3
    g.add(tool)
  }
  // Put down where they were last wanted.
  for (const [x, z, turn, color, long] of [[2.82, -4.665, .25, '#b3271e', .085], [3.56, -4.675, -2.8, '#c8961c', .1], [3.93, -4.652, 3.05, '#1f5c44', .06]] as const) {
    const lying = new T.Group(), tool = screwdriver({ long, grip: .0105, color, cross: turn < 0 })
    tool.rotation.z = -Math.PI / 2
    lying.add(tool)
    lying.position.set(x, top + .0112, z)
    lying.rotation.y = turn
    g.add(lying)
  }
  pliers(g, 4.245, top + .005, -4.652, 3.12, '#a32c1e', .05)
  pliers(g, 2.66, top + .005, -4.685, .28, '#1f1d1a', .022)
}

// Pliers lying open a little: jaws of the given length, a boxed pivot and two dipped handles.
function pliers(g: T.Group, x: number, y: number, z: number, turn: number, dip: string, jaw: number) {
  const tool = new T.Group(), iron = new T.MeshStandardMaterial({ color: '#77786f', roughness: .36, metalness: .85 })
  for (const s of [-1, 1]) {
    rod(tool, [0, 0, s * .004], [jaw, 0, s * .0022], jaw > .03 ? .0028 : .0042, iron, 8)
    wire(tool, [[0, 0, s * .005], [-.028, 0, s * .011], [-.05, 0, s * .0145]], .0033, iron)
    wire(tool, [[-.042, 0, s * .0135], [-.07, 0, s * .018], [-.105, 0, s * .0165]], .0048, dip)
  }
  box(tool, [-.001, 0, 0], [.018, .008, .016], iron)
  rod(tool, [-.001, .004, 0], [-.001, .0055, 0], .0036, '#3a3832', 10)
  tool.position.set(x, y, z)
  tool.rotation.y = turn
  g.add(tool)
}
