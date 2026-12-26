import * as T from 'three'
import { box, rod, random, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { brokenMargin, lump, reveal, splinter } from './decay'
import { timberCasement } from './timber'
import { louvreWindow } from './louvre'
import { grilleWindow } from './grille'

// The studied windows resized to the four openings the lane's wall windows use now, so they can be swapped in.
// Like windowUnit with no recess: built facing +z, centred on the opening, set on a solid wall with nothing
// behind z = 0, and framed by a narrow surround of the wall's own material.
export const laneOpenings = { barred: [.4, 1.06], grille: [.48, 1.08], timber: [.66, .96], shutter: [.62, .86] } as const
export type LaneWindow = keyof typeof laneOpenings

export function laneWindow(o: T.Object3D, kind: LaneWindow, { wall, seed = 7 }: { wall: T.Material, seed?: number }) {
  const [w, h] = laneOpenings[kind], r = random(seed), j = .075
  // The painted casement draws its own surround, room and shade.
  if (kind === 'timber') return timberCasement(o, w, h, wall, seed)
  const worn = (base: string) => new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(128, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(14,10,10,.3)' : 'rgba(215,208,205,.2)'; c.fillRect(r() * 128, r() * 256, 1 + r() * r() * 9, 1 + r() * r() * 30) }
  }) })
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, m: T.Material) => rod(o, a, b, radius, m, 6)
  const dark = worn('#0c0a0a')
  // Surround and sill, in one with the wall.
  // The barred window of P13 is a ragged hole in old plaster: no dressed surround and no sill.
  // The broken hole lies in the wall's own face, so it has no surround to throw a shadow round it.
  if (kind === 'grille') wallShade(o, w + j * 2, h + j * 2)
  at(0, 0, .006, w, h, .008, dark)
  if (kind !== 'shutter') roomGlow(o, w, h, { z: .012, seed, ...kind === 'grille' ? { tone: [128, 120, 104], lampAt: [.7, .62] } : {} })
    if (kind === 'barred') {
    const wood = worn('#2e2318'), iron = worn('#453428'), lit = worn('#6e5f42'), paper = worn('#827c6c')
    // The left half stands open and black; close-set timber slats, some broken, fill the right.
    const black = new T.MeshStandardMaterial({ color: '#070605', roughness: 1 })
    at(-w * .25, 0, .05, w * .5 + .02, h + .01, .006, black)
    const arris = reveal(o, w, h, .076, .014, seed + 9)
    // The plaster broken back round the hole, its own thickness and the brick showing.
    const crumb = brokenMargin(o, arris, w, h, wall, seed + 21)
    // Crumbs of it lie on the sloping foot of the open half.
    for (let i = 0; i < 26; i++) {
      const size = .004 + r() * r() * .012, z = .06 + r() * .012
      lump(o, [-r() * w * .46, -h / 2 - .008 + (.076 - z) * 1.25 + size * .4, z], [size * 1.4, size * .7, size], crumb, r)
    }
    // Splinters stand off the torn frame down both sides and across the head.
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1, head = i % 7 === 0
      splinter(o, head ? [(r() - .3) * w, h / 2 - .01, .082] : [side * (w / 2 - .006 + r() * .012), -h / 2 + r() * h, .08 + r() * .003],
        .012 + r() * r() * .075, head ? Math.PI + (r() - .5) : -side * r() * .4 + (r() < .3 ? Math.PI : 0), r() < .25 ? lit : wood)
    }
    for (let i = 0; i < 5; i++) at(w / 2 - .02 - r() * w * .4, -h / 2 + r() * h, .082, .008 + r() * .025, .03 + r() * .1, .004, iron).rotation.z = (r() - .5) * .9
    at(w * .02, 0, .03, .03, h, .02, wood); at(w / 2 - .012, 0, .04, .024, h, .03, wood)
    for (const y of [-h / 2 + .02, -h * .12, h * .24]) at(w * .2, y, .045, w * .6, .022, .016, wood).rotation.z = (r() - .5) * .08
    for (let i = 0; i < 5; i++) {
      const x = w * .08 + i * w * .085, short = i % 3 === 1 ? .28 * h : 0
      bar([x, -h / 2, .055 + r() * .012], [x + (r() - .5) * .025, h / 2 - short, .055 + r() * .012], .005 + r() * .003, i % 2 ? iron : wood)
    }
    for (const y of [-h * .36, h * .02, h * .37]) bar([-w * .08, y, .072], [w / 2, y + (r() - .5) * .04, .074], .0045, iron)
    // A frame edge and a rail just show deep in the dark half.
    const deep = new T.MeshStandardMaterial({ color: '#1a140f', roughness: 1 })
    at(-w * .34, 0, .056, .012, h * .96, .003, deep); at(-w * .24, h * .12, .056, w * .46, .012, .003, deep)
    // Two broad uprights, one broken off short, and a patch of board nailed low on the left.
    const board = new T.MeshStandardMaterial({ color: '#1d160f', roughness: 1 })
    at(w * .14, -h * .06, .07, .05, h * .86, .012, board).rotation.z = .025
    at(w * .36, -h * .14, .075, .042, h * .7, .012, board).rotation.z = -.02
    at(-w * .36, -h * .44, .08, .075, .085, .008, iron).rotation.z = .08
    // Broken boards lean across the head, and pale torn paper hangs in long strips.
    // Torn sacking and split boards crowd the upper right, hanging at odd lengths.
    const rag = new T.MeshStandardMaterial({ color: '#231c14', roughness: 1, side: T.DoubleSide })
    for (let i = 0; i < 9; i++) {
      const x = w * .06 + r() * w * .42, len = h * (.14 + r() * .3), shape = new T.Shape()
      shape.moveTo(-.022, 0); shape.lineTo(.03, 0); shape.lineTo(.006 + r() * .02, -len * .55); shape.lineTo(.012, -len); shape.lineTo(-.012 - r() * .016, -len * .6)
      const m = new T.Mesh(new T.ShapeGeometry(shape), i % 3 ? rag : wood)
      m.position.set(x, h / 2 + .02 - r() * h * .08, .088 + r() * .012); m.rotation.z = (r() - .3) * .5; o.add(m)
    }
    // A slanted length of frame across the head, a faded rag knotted to it, and worn edges catching light on the uprights.
    bar([-w * .5, h * .53, .1], [w * .12, h * .4, .1], .014, wood)
    const cloth = worn('#3f6660')
    cloth.side = T.DoubleSide
    const knot = new T.Mesh(new T.TorusGeometry(.015, .007, 7, 12), cloth)
    knot.position.set(-w * .2, h * .467, .1); knot.rotation.set(0, Math.PI / 2, -.23, 'ZYX'); knot.scale.z = 1.5; o.add(knot)
    // Its two ends hang in creases, narrowing to frayed tips.
    for (const [lean, long, wide] of [[-.28, .075, .03], [.2, .11, .024]]) {
      const g = new T.PlaneGeometry(wide, long, 6, 12), p = g.attributes.position, phase = r() * 6
      for (let i = 0; i < p.count; i++) {
        const down = .5 - p.getY(i) / long, x = p.getX(i)
        p.setXYZ(i, x * (.45 + .55 * Math.sin(Math.min(1, down * 1.6) * Math.PI / 2) - .25 * down) + lean * down * long,
          -down * long * (1 + (down > .99 ? (r() - .5) * .28 : 0)), Math.sin(x / wide * 11 + phase + down * 3) * .0035 * Math.min(1, down * 3))
      }
      g.computeVertexNormals()
      const tail = new T.Mesh(g, cloth)
      tail.position.set(-w * .2, h * .467 - .008, .1185); o.add(tail)
    }
    for (const [x, len] of [[.1, .52], [.33, .42]] as const) at(x * w, -h * .08, .083, .005, len * h, .003, lit)
    for (const [a, b, t] of [[[-.04, .53], [.2, .2], .013], [[.04, .55], [.22, .36], .016], [[-.12, .5], [.02, .34], .008]] as const)
      bar([a[0] * w / .4, a[1] * h / 1.06, .09], [b[0] * w / .4, b[1] * h / 1.06, .08], t, wood)
    for (const [x, y, len, wide, turn, m] of [[.02, .26, .26, .034, .36, paper], [.09, .08, .3, .028, .22, paper], [.12, -.2, .3, .016, .05, lit], [.05, -.3, .22, .012, -.04, lit], [-.05, .42, .09, .06, .7, lit]] as const) {
      // Each strip is torn: narrow at one end, notched at the sides.
      const L = len * h / 1.06, torn = new T.Shape()
      torn.moveTo(-wide * .5, L / 2); torn.lineTo(wide * .4, L * .46); torn.lineTo(wide * .15, L * .12); torn.lineTo(wide * .5, -L * .05); torn.lineTo(wide * .1, -L / 2); torn.lineTo(-wide * .2, -L * .3); torn.lineTo(-wide * .45, L * .08)
      const sheet = new T.Mesh(new T.ShapeGeometry(torn), m)
      sheet.position.set(x * w / .4, y * h / 1.06, .086); sheet.rotation.z = turn; o.add(sheet)
    }
    // A rusted iron guard stands proud of the hole, leaded into the broken plaster.
    const guard = worn('#46342a')
    for (const x of [-.31, -.04, .24]) bar([x * w, -h * .52, .128], [x * w + (r() - .5) * .012, h * .5, .128], .0065, guard)
    // Each flat's ends are turned back and set into the broken plaster, with a dab of mortar round them.
    for (const y of [-h * .42, -h * .08, h * .27]) {
      const tilt = (r() - .5) * .025, half = (w + .09) / 2
      at(0, y, .13, half * 2, .018, .007, guard).rotation.z = tilt
      for (const s of [-1, 1]) {
        const x = s * (half - .004), end = y + x * tilt
        bar([x, end, .13], [x, end, .008], .0045, guard)
        lump(o, [x, end, .027], [.022, .026, .018], crumb, r)
      }
    }
    for (const s of [-1, 1]) wire(o, [[-w / 2 - .12, h / 2 + .12 + s * .03, .14], [0, h / 2 - .02 + s * .05, .16], [w / 2 + .12, h / 2 - .14 + s * .04, .13]], .0045, '#15110e')
  } else if (kind === 'grille') grilleWindow(o, w, h, r)
  else louvreWindow(o, w, h, r)
}
