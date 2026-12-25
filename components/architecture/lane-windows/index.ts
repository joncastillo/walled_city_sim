import * as T from 'three'
import { box, rod, random, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { block, lump, reveal, splinter } from './decay'
import { timberCasement } from './timber'
import { louvreWindow } from './louvre'
import { stoneFinish } from '../../props/worn-stone'

// The studied windows resized to the four openings the lane's wall windows use now, so they can be swapped in.
// Like windowUnit with no recess: built facing +z, centred on the opening, set on a solid wall with nothing
// behind z = 0, and framed by a narrow surround of the wall's own material.
export const laneOpenings = { barred: [.4, 1.06], grille: [.48, 1.08], timber: [.66, .96], shutter: [.62, .86] } as const
export type LaneWindow = keyof typeof laneOpenings

// The broken lip of a hole knocked through plaster: one raised skin with a torn outline, running out to nothing.
function ragged(o: T.Object3D, w: number, h: number, wall: T.Material, r: () => number) {
  const outline = (path: T.Path, grow: number, jag: number) => {
    const pts: T.Vector2[] = []
    const side = (ax: number, ay: number, bx: number, by: number, nx: number, ny: number) => {
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / .05)
      for (let i = 0; i < n; i++) { const k = grow + r() * jag * (r() < .15 ? 2.6 : 1); pts.push(new T.Vector2(ax + (bx - ax) * i / n + nx * k, ay + (by - ay) * i / n + ny * k)) }
    }
    const x = w / 2, y = h / 2
    side(-x, -y, x, -y, 0, -1); side(x, -y, x, y, 1, 0); side(x, y, -x, y, 0, 1); side(-x, y, -x, -y, -1, 0)
    path.setFromPoints(pts); path.closePath()
  }
  // Two steps, so the edge thins toward the wall around it.
  for (const [grow, jag, depth] of [[.012, .035, .008], [.004, .014, .068]] as const) {
    const shape = new T.Shape(), hole = new T.Path()
    outline(shape, grow, jag); outline(hole, -.012, .007); shape.holes.push(hole)
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 })
    o.add(new T.Mesh(g, wall))
  }
}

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
  // Plaster broken round a knocked-through hole is stained dark brown.
  const lip = (wall as T.MeshStandardMaterial).clone()
  lip.color.multiply(new T.Color('#8a745c'))
  // Surround and sill, in one with the wall.
  // The barred window of P13 is a ragged hole in old plaster: no dressed surround and no sill.
  if (kind === 'barred') {
    // The broken plaster is stained dark brown where the hole was knocked through.
    ragged(o, w, h, lip, r)
  }
  if (kind !== 'shutter') wallShade(o, w + j * 2, h + j * 2)
  at(0, 0, .006, w, h, .008, dark)
  if (kind !== 'shutter') roomGlow(o, w, h, { z: .012, seed, ...kind === 'grille' ? { tone: [128, 120, 104], lampAt: [.7, .62] } : {} })
  // The sides of the reveal, in shadow.
  if (kind !== 'barred') for (const s of [-1, 1]) if (kind !== 'shutter') { at(s * (w / 2 - .007), 0, .06, .012, h, .1, dark); at(0, s * (h / 2 - .007), .06, w - .026, .012, .1, dark) }
    if (kind === 'barred') {
    const wood = worn('#2e2318'), iron = worn('#453428'), lit = worn('#6e5f42'), paper = worn('#827c6c')
    // The left half stands open and black; close-set timber slats, some broken, fill the right.
    const black = new T.MeshStandardMaterial({ color: '#070605', roughness: 1 })
    at(-w * .25, 0, .05, w * .5 + .02, h + .01, .006, black)
    reveal(o, w, h, .078, .014, seed + 9)
    // Broken plaster and splintered frame break the straight edge of the hole.
    for (let i = 0; i < 46; i++) {
      const y = -h / 2 + r() * h, side = i % 2 ? 1 : -1, size = .014 + r() * r() * .05
      if (i < 34) lump(o, [side * (w / 2 + .004 + r() * .016), y, .078 + r() * .012], [size, size * 1.6, size * .7], i % 5 ? lip : wall, r)
      else lump(o, [(r() - .5) * w, (i % 4 < 2 ? 1 : -1) * (h / 2 + .006), .08], [size * 1.6, size, size * .7], i % 5 ? lip : wall, r)
    }
    // Crumbs of it lie along the foot of the hole.
    for (let i = 0; i < 40; i++) { const size = .006 + r() * r() * .022; lump(o, [(r() - .5) * (w + .05), -h / 2 + .006 + r() * .012, .082 + r() * .02], [size * 1.4, size * .7, size], lip, r) }
    // Splinters stand off the torn frame down both sides and across the head.
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1, head = i % 7 === 0
      splinter(o, head ? [(r() - .3) * w, h / 2 - .01, .1] : [side * (w / 2 - .006 + r() * .012), -h / 2 + r() * h, .09 + r() * .012],
        .02 + r() * r() * .11, head ? Math.PI + (r() - .5) : -side * r() * .4 + (r() < .3 ? Math.PI : 0), r() < .25 ? lit : wood)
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
    for (const [x, y, sx, sy, turn] of [[-.22, .465, .05, .03, .4], [-.16, .44, .022, .07, .2]] as const)
      at(x * w, y * h, .108, sx, sy, .008, worn('#3f6660')).rotation.z = turn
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
    for (const y of [-h * .42, -h * .08, h * .27]) at(0, y, .13, w + .09, .018, .007, guard).rotation.z = (r() - .5) * .025
    for (const s of [-1, 1]) wire(o, [[-w / 2 - .12, h / 2 + .12 + s * .03, .14], [0, h / 2 - .02 + s * .05, .16], [w / 2 + .12, h / 2 - .14 + s * .04, .13]], .0045, '#15110e')
  } else if (kind === 'grille') {
    // P33: a fine close mesh in a thin iron frame, rough stone to one side and a drain pipe with a rusty box to the other.
    const frame = worn('#1e1e1c'), mesh = worn('#4a4944'), stone = worn('#504e48'), pipe = worn('#6f6c64'), rust = worn('#4a4038')
    for (const s of [-1, 1]) { at(s * (w / 2 - .016), 0, .075, .032, h, .022, frame); at(0, s * (h / 2 - .016), .075, w, .032, .022, frame) }
    for (let x = -w / 2 + .045; x < w / 2 - .03; x += .034) bar([x, -h / 2, .068], [x + (r() - .5) * .006, h / 2, .068], .0011, mesh)
    for (let y = -h / 2 + .04; y < h / 2 - .03; y += .022) bar([-w / 2, y, .071], [w / 2, y + (r() - .5) * .006, .071], .0017, mesh)
    at(-w * .12, 0, .072, .012, h, .008, frame)
    // Rough stone blocks, no two the same, run up the left side past the frame.
    const jamb = new T.Shape(), top = h / 2 + .2, edge = -w / 2 - .012
    jamb.moveTo(edge, -top - .1); jamb.lineTo(edge, top)
    for (let y = top; y > -top - .1; y -= .018 + r() * .03) jamb.lineTo(-w / 2 - .125 - r() * .022, y)
    o.add(new T.Mesh(new T.ExtrudeGeometry(jamb, { depth: .06, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 1 }), worn('#3a3730')))
    const hewn = ['#565046', '#444038', '#625a4a', '#3a3832'].map(tone => stoneFinish(tone, .95))
    for (let y = -top - .05; y < top;) {
      const tall = Math.min(.07 + r() * .08, top - y + .02), long = .12 + r() * .055
      // A course is one long stone or two short ones, the mortar raked back between them.
      const split = r() < .4 ? .35 + r() * .3 : 1
      for (const [from, to] of split < 1 ? [[0, split], [split, 1]] : [[0, 1]]) {
        const wide = (to - from) * long - .009
        block(o, [edge - from * long - wide / 2, y + tall / 2, .078 + r() * .012], [wide, tall - .01, .046 + r() * .02], hewn[Math.floor(r() * 4)], r)
      }
      y += tall
    }
    // Grit and mortar crumbs sit on the ledges of the lower courses.
    for (let i = 0; i < 26; i++) { const size = .004 + r() * r() * .012; lump(o, [edge - r() * .12, -top + r() * r() * top * 1.4, .112 + r() * .006], [size, size * .7, size], hewn[i % 4], r) }
    // Flakes of old paint and rust blisters stand along the angle frame.
    const chip = worn('#8a8880'), blister = worn('#5a3018')
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1, size = .003 + r() * r() * .012
      const on: [number, number, number] = i % 3 ? [side * (w / 2 - .016 + (r() - .5) * .024), (r() - .5) * h, .087] : [(r() - .5) * w, side * (h / 2 - .016 + (r() - .5) * .024), .087]
      lump(o, on, [size, size * (1 + r()), size * .35], i % 5 < 2 ? chip : blister, r)
    }
    at(0, h / 2 + .012, .1, w + .03, .022, .05, stone); at(-.01, -h / 2 - .06, .1, w + .1, .1, .1, stone).rotation.z = -.04
    const px = w / 2 + .085
    bar([px, -h / 2 - .2, .08], [px, h * .28, .08], .045, pipe); bar([px - .012, h * .28, .08], [px - .012, h / 2 + .22, .08], .034, pipe)
    for (const y of [-h * .3, h * .28, h * .34]) at(px - .004, y, .09, .12, .026, .09, rust)
    // The box of fuses fixed beside the mesh, with its leads.
    at(w / 2 + .045, -h * .08, .13, .11, .13, .09, rust); at(w / 2 + .045, -h * .08 + .075, .135, .14, .018, .11, frame)
    for (const [x, y] of [[.02, -.01], [.05, .02], [.08, 0]]) { at(w / 2 + x, -h * .08 + y, .178, .016, .04, .008, pipe); wire(o, [[w / 2 + x, -h * .14 + y, .17], [w / 2 + x + .02, -h * .3, .15], [px, -h * .42 + y, .13]], .004, '#141210') }
    const crumple = new T.Shape()
    ;[[.26, -.14], [.4, -.17], [.36, -.23], [.45, -.29], [.34, -.33], [.4, -.4], [.24, -.38], [.28, -.3], [.17, -.27], [.3, -.21]].forEach(([x, y], i) => crumple[i ? 'lineTo' : 'moveTo'](x * w, y * h))
    const heap = new T.Mesh(new T.ShapeGeometry(crumple), worn('#605a4a')); heap.position.z = .03; o.add(heap)
    for (let i = 0; i < 40; i++) at(w * (.3 + (r() - .5) * .18), h * (-.27 + (r() - .5) * .22), .033, .004 + r() * .012, .01 + r() * .03, .002, worn(i % 3 ? '#827b68' : '#3c392f')).rotation.z = r() * 3
    // A wide collar on the pipe, and a wire basket hung under the box.
    at(px - .012, h * .33, .085, .11, .045, .09, frame); at(px - .012, h * .33 + .026, .085, .13, .012, .1, mesh)
    for (let x = -.05; x <= .05; x += .02) bar([w / 2 + .045 + x, -h * .2, .17], [w / 2 + .045 + x, -h * .36, .15], .0022, mesh)
    for (const y of [-.2, -.28, -.36]) bar([w / 2 - .005, y * h, y < -.3 ? .152 : .17], [w / 2 + .095, y * h, y < -.3 ? .152 : .17], .0026, mesh)
  } else louvreWindow(o, w, h, r)
}
