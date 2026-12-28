import { shadeLift } from '../../../../components/architecture/self-light'
import * as T from 'three'
import { weeps } from '../../../../components/architecture/front-floor'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../../engine/tag'
import { crack, repair, spall } from '../../../../components/architecture/wall-decay'
import { brokenArris } from '../../../../components/architecture/wall-decay/arris'
import { tiles } from '../../../../components/architecture/wall-decay/tiles'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { dampCourse, dampStain } from '../../../../components/architecture/wall-decay/damp-course'
import { fallenCoat, fineCrack } from '../../../../components/architecture/wall-decay/close-up'
import { crumbs } from './standpipe-crumbs'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'

// Where each lane wall has failed. All damage is invented; positions keep clear of fittings.
// u runs right as seen from the lane and v up, in metres from the middle of the face.

// The postman's recesses, which a walker can stand against: a damp course broken at the foot, its tide mark,
// coat fallen in layers and hairline cracks.
export function recessWear(g: T.Group, piece: T.Mesh, side: number, length: number, index: number) {
  const inward = side < 0 ? '+x' : '-x', half = length / 2, seed = (side < 0 ? 310 : 340) + index * 7
  // Coats bared in this shade are duller than in the open lane, and the sooted west pier duller still.
  const tint = side < 0 ? '#8f897d' : '#b4ada0', foot = .006 - piece.position.y
  const own = piece.material, from = g.children.length
  // The course stops short of the door's cast jamb. u runs toward +z on the east wall and -z on the west.
  const door = (index ? -1 : 1) * side, start = -half + (door < 0 ? .082 : .006), end = half - (door > 0 ? .082 : .006)
  dampStain(piece, inward, { from: start, to: end, foot, height: .48, seed: seed + 4, closeUp: true })
  dampCourse(piece, inward, { from: start, to: end, foot, height: .2, seed: seed + 5, tint, closeUp: true })
  // The west bay's far piece carries the door number: leave its upper coat whole.
  if (side < 0 && index) fallenCoat(piece, inward, { u: 0, v: .98, w: Math.min(.28, length * .4), h: .22, seed: seed + 1, tint }, .008)
  // The east bay has lost its coat in two places that do not match: high on the long piece clear of the cabinet,
  // low on the narrow one. Low on the west pier the render has already fallen to the blockwork (postman.ts).
  if (side > 0) fallenCoat(piece, inward, index ? { u: -.42, v: .66, w: .46, h: .26, seed: seed + 1, tint }
    : { u: -.05, v: -.66, w: .23, h: .42, seed: seed + 2, tint }, .009)
  // The narrow piece has little room beside its jamb for a branching crack.
  // On the west it runs down beside the fallen patch, not through it.
  const [high, low] = side < 0 ? [.29, .26] : index ? [.2, .02] : [-.08, .03]
  fineCrack(piece, inward, [high * side, 1.55], [low * side, .92], seed + 3, .0035)
  // Settlement opens at the corner of the door head, above the lintel, and runs up and away from it.
  const head = door * (half - .03)
  fineCrack(piece, inward, [head, .9], [head - door * Math.min(.34, length * .4), 1.38], seed + 8, .0032)
  // The patches take as much of their own colour as the wall behind them does, or they stand out black.
  for (const part of g.children.slice(from) as T.Mesh[]) {
    tag(part, 'lane-recess-wall')
    shadeLift(part, .09, part.material === own ? side < 0 && index > 0 : true)
  }
}

// Water and hands on the east recess: rust and damp run from under the ends of the lintel and from the cabinet's
// brackets, and the wall beside the latch is greased dark where people have leant to work the padlock.
export function eastMarks(g: T.Group) {
  const wall = new T.Group()
  wall.position.x = .96
  wall.rotation.y = -Math.PI / 2
  // Local +x runs toward +z along the wall, +z out into the lane.
  weeps(wall, -10.24, -10.1, 2.3, 1.25, 0, 61, 11, .3)
  weeps(wall, -9.13, -8.9, 2.3, 1.5, 0, 71, 8, .3)
  weeps(wall, -8.9, -8.1, 3.2, .65, 0, 63, 16, .3)
  const grease = new T.MeshStandardMaterial({ map: canvasMap(128, 256, c => {
    const r = random(64)
    for (let i = 0; i < 170; i++) {
      const x = 64 + (r() - .5) * 96, y = 128 + (r() - .5) * r() * 220, size = 4 + r() * 16
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, `rgba(30,22,14,${.03 + r() * .06})`); fade.addColorStop(1, 'rgba(30,22,14,0)')
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  }), transparent: true, depthWrite: false, roughness: .45 })
  const smear = new T.Mesh(new T.PlaneGeometry(.2, .72), grease)
  smear.position.set(-9.04, 1.22, .0012)
  wall.add(smear)
  g.add(tag(wall, 'lane-recess-wall'))
}

// Round each steel door: a pitted cast lintel bearing on two cast jambs, each cracked and knocked along the arris
// beside the opening. Given a `finish`, as on the west wall, they are a painted steel surround instead,
// straight and shallow behind the latch keeper (west-doorway.ts).
export function recessLintel(g: T.Group, face: number, side: number, door: number, finish?: T.Material) {
  const cast = finish ?? withRelief(wallFinish('cement', 95, '#847e72', 1.3))
  const lane = side < 0 ? '+x' : '-x', from = g.children.length
  const part = (deep: number, high: number, wide: number, y: number, z: number) => {
    const mesh = new T.Mesh(new T.BoxGeometry(deep, high, wide), cast)
    mesh.position.set(face - side * (deep / 2 + .001), y, z)
    g.add(tag(mesh, 'lane-recess-wall'))
    return mesh
  }
  if (finish) {
    part(.027, .15, 1.08, 2.377, door)
    for (const z of [-.501, .501]) part(.014, 2.28, .07, 1.159, door + z)
  } else {
    // The jambs run down to the floor and the lintel sits on their heads, with only a mortar line between.
    const foot = .004, top = 2.299, bed = .0006, deepest = .018, tint = '#8d867a'
    const lintel = part(.031, .15, 1.14, top + bed + .075, door)
    // Hairlines where the lintel has cracked over its bearings.
    for (const [i, u] of [-.47, .43].entries())
      fineCrack(lintel, lane, [u, -.052], [u + (i ? .028 : -.022), .062], 79 + i, .0022)
    brokenArris(lintel, ['-y', lane], { from: -.55, to: .55, seed: 73, deepest, tint })
    for (const [i, z] of [-.501, .501].entries()) {
      const jamb = part(.026, top - foot, .07, (top + foot) / 2, door + z), inner = z < 0 ? '+z' : '-z'
      // Across the casting, where its bar has rusted and burst it, stopping short of the knocked arris. u runs
      // toward +z on the east wall and -z on the west; heights are from the middle of the jamb.
      const out = (z < 0 ? -1 : 1) * side
      for (const [k, v] of (i ? [-.86, .31] : [-.52, .74]).entries())
        fineCrack(jamb, lane, [.031 * out, v], [-.012 * out, v + (k ? -.019 : .024)], 87 + i * 2 + k, .0022)
      brokenArris(jamb, [inner, lane], { from: foot - jamb.position.y + .02, to: top - jamb.position.y - .02, seed: 83 + i,
        deepest, tint })
    }
  }
  for (const mesh of g.children.slice(from)) shadeLift(tag(mesh, 'lane-recess-wall'), .11)
}

// The blind east end of the north junction, faced straight on from the lane.
export function endWallWear(piece: T.Mesh) {
  const { depth, height } = (piece.geometry as T.BoxGeometry).parameters
  const half = depth / 2, foot = -height / 2 + .004
  plinth(piece, '-x', -half + .01, half - .01, foot, .24, 410)
  spall(piece, '-x', { u: -.52, v: .34, w: .62, h: .5, seed: 411 }, .014)
  spall(piece, '-x', { u: .42, v: -.72, w: .8, h: .46, seed: 412 }, .012)
  spall(piece, '-x', { u: .7, v: .92, w: .3, h: .24, seed: 413 }, .01)
  repair(piece, '-x', { u: -.3, v: -.98, w: .56, h: .36, seed: 414 })
  crack(piece, '-x', [.12, height / 2 - .02], [.34, -.18], 415, .009)
  crack(piece, '-x', [.25, .62], [.58, .36], 416, .006)
}

// The washing corner's side walls: right (side 0), then left. The back wall's damage is laid on the right-hand
// render in standpipe-wall.ts, which covers the plaster there; the doorway takes up its left end.
export function standpipeWear(sides: T.Mesh[]) {
  const [right, left] = sides
  // The right-hand wall only chips, pits and darkens at its foot (study-14): that is painted with the render's
  // grime. It has no lifted damp course.
  fineCrack(right, '+x', [.2, 1.3], [-.02, .55], 516, .0045)

  // The left wall stands on the raised floor (top at .14 m). The course has gone near the mouth, behind the pump.
  const foot = .141 - left.position.y
  dampStain(left, '-x', { from: -.43, to: .425, foot, height: .35, seed: 511, closeUp: true })
  dampCourse(left, '-x', { from: -.21, to: .425, foot, height: .22, seed: 512, tint: '#cfc6b8', closeUp: true })
  // The wall's face is at x 1.945, and the raised floor under it at .14 m.
  crumbs(left.parent!, { from: [1.912, .3], to: [1.912, .77], out: [-1, 0], floor: .141, seed: 514 })
  // Lifted coat low down and high up, clear of the patterned window.
  fallenCoat(left, '-x', { u: -.03, v: -.81, w: .4, h: .34, seed: 513, tint: '#cfc6b8' }, .013)
  fallenCoat(left, '-x', { u: .25, v: .51, w: .2, h: .36, seed: 515, tint: '#cfc6b8' }, .011)
  fineCrack(left, '-x', [.24, 1.39], [.27, .72], 517, .0045)
  fineCrack(left, '-x', [-.02, -.6], [.08, -.36], 518, .003)
}

// The long cement wall north of the stair door. The sheet door, notices and cable drop keep their places.
export function cementWear(piece: T.Mesh, at: (z: number) => number) {
  const tint = '#8d867a'
  plinth(piece, '+x', at(-11.45), at(-12.4), -piece.position.y, .26, 520, tint)
  plinth(piece, '+x', at(-12.6), at(-13.95), -piece.position.y, .22, 521, tint)
  spall(piece, '+x', { u: at(-12.55), v: -.85, w: .5, h: .4, seed: 522, tint }, .014)
  spall(piece, '+x', { u: at(-12.5), v: .3, w: .44, h: .4, seed: 523, tint }, .014)
  repair(piece, '+x', { u: at(-13.4), v: 1.15, w: .5, h: .3, seed: 524, tint })
  crack(piece, '+x', [at(-12.7), piece.position.y - .05], [at(-12.6), .65], 525, .008)
  crack(piece, '+x', [at(-12.3), .9], [at(-11.95), .55], 526, .005)
}

// The painted bay: damage rings the lettering and never crosses it.
export function paintedWear(piece: T.Mesh) {
  const top = piece.position.y
  spall(piece, '+x', { u: -.98, v: 2.4 - top, w: .48, h: .34, seed: 530 }, .013)
  spall(piece, '+x', { u: .62, v: 2.62 - top, w: .72, h: .42, seed: 531 }, .012)
  spall(piece, '+x', { u: 1.08, v: .72 - top, w: .3, h: .5, seed: 532 }, .012)
  crack(piece, '+x', [-.25, 3.13 - top], [-.55, 2.34 - top], 533, .008)
  crack(piece, '+x', [1.02, 2.5 - top], [1.12, 1.6 - top], 534, .006)
}

// The plaster round the repair stall's doorway: rot at the foot, coat fallen from the reveals and hairline cracks.
// The bay and its shut gate hide the middle of the lane face, so only the edges a walker or the stall sees are worked.
export function doorwayWear(pier: T.Mesh, jamb: T.Mesh, head: T.Mesh) {
  // No tint on the broken coats: it multiplies the grit's own colour, and a second darkening reads as black holes.
  const foot = -pier.position.y, step = foot + .078
  // The stall-side edges of the opening, the outline seen from the lane. Knocks start above the damp course.
  const low = foot + .32, high = foot + 2.06, half = (head.geometry as T.BoxGeometry).parameters.depth / 2
  brokenArris(jamb, ['+z', '+x'], { from: low, to: high, seed: 620, deepest: .016 })
  brokenArris(pier, ['-z', '+x'], { from: low, to: high, seed: 621, deepest: .016 })
  brokenArris(head, ['-y', '+x'], { from: -half + .01, to: half - .01, seed: 622, deepest: .016 })
  // The narrow strip of lane face left north of the bay.
  plinth(jamb, '-x', -.084, .022, foot + .004, .26, 600)
  spall(jamb, '-x', { u: -.036, v: foot + 1.25, w: .06, h: .24, seed: 601 }, .008)
  fineCrack(jamb, '-x', [-.02, foot + 2.55], [-.048, foot + 1.66], 602, .0028)
  // The reveals, from the timber frame to the stall-side corner.
  plinth(jamb, '+z', -.089, .098, step, .17, 603)
  fallenCoat(jamb, '+z', { u: .004, v: foot + 1.16, w: .09, h: .25, seed: 604 }, .007)
  fallenCoat(jamb, '+z', { u: .004, v: foot + .46, w: .085, h: .18, seed: 625 }, .008)
  fineCrack(jamb, '+z', [-.085, foot + 2.085], [.06, foot + 1.66], 606, .0026)
  plinth(pier, '-z', -.098, .089, step, .2, 607)
  fallenCoat(pier, '-z', { u: -.004, v: foot + 1.14, w: .09, h: .28, seed: 608 }, .008)
  fallenCoat(pier, '-z', { u: -.004, v: foot + .52, w: .085, h: .2, seed: 609 }, .008)
  fineCrack(pier, '-z', [.085, foot + 2.085], [-.055, foot + 1.8], 610, .0026)
  // Inside the stall, +u runs toward the doorway. The stain from the head runs between the falls and the patch.
  plinth(pier, '+x', -.395, .395, foot + .004, .24, 611)
  fallenCoat(pier, '+x', { u: .3, v: foot + .76, w: .08, h: .3, seed: 612 }, .009)
  fallenCoat(pier, '+x', { u: -.07, v: foot + .56, w: .34, h: .29, seed: 613 }, .011)
  fallenCoat(pier, '+x', { u: .07, v: foot + 2.42, w: .27, h: .21, seed: 614 }, .009)
  repair(pier, '+x', { u: -.25, v: foot + 1.55, w: .24, h: .3, seed: 615 })
  fineCrack(pier, '+x', [.385, foot + 2.11], [.1, foot + 2.82], 616, .004)
  // Hairlines where the trowelled patch has pulled from the old coat, and off the head's other corner.
  fineCrack(pier, '+x', [-.245, foot + 1.72], [-.33, foot + 2.3], 617, .0022)
  fineCrack(pier, '+x', [-.16, foot + 1.39], [-.09, foot + .98], 618, .0022)
}

// What has dropped from those falls: grit on the step at each reveal and along the stall side of the pier.
export function doorwayDebris(g: T.Object3D, from: number, to: number) {
  const doc = 'lane-wall-plaster'
  crumbs(g, { from: [1.58, from + .045], to: [1.675, from + .045], out: [0, 1], floor: .078, seed: 623, doc })
  crumbs(g, { from: [1.58, to - .045], to: [1.675, to - .045], out: [0, -1], floor: .078, seed: 624, doc })
  crumbs(g, { from: [1.748, to + .06], to: [1.748, to + .6], out: [1, 0], floor: .001, seed: 625, doc })
}

// The long patched wall: repairs of different ages in the bare stretches between doors and windows.
export function patchedWear(piece: T.Mesh) {
  const top = piece.position.y, middle = piece.position.z
  // Face u on a wall looking -x grows toward +z.
  const at = (z: number) => z - middle
  const patch = (z: number, y: number, w: number, h: number, seed: number, tint: string) =>
    repair(piece, '-x', { u: at(z), v: y - top, w, h, seed, tint })
  patch(-15.42, 1.3, .42, .74, 540, '#77736a')
  patch(-17.35, 1.2, .46, .62, 543, '#8a857a')
  patch(-7.75, 2.55, .66, .36, 544, '#8a857a')
  spall(piece, '-x', { u: at(-15.5), v: 2.3 - top, w: .44, h: .34, seed: 545, tint: '#8d867a' }, .014)
  spall(piece, '-x', { u: at(-13.65), v: .5 - top, w: .3, h: .52, seed: 546, tint: '#8d867a' }, .014)
  crack(piece, '-x', [at(-15.1), 3.3 - top], [at(-15.62), 1.9 - top], 547, .009)
  crack(piece, '-x', [at(-17.2), 2.6 - top], [at(-17.6), 1.6 - top], 548, .008)
  for (const [from, to, seed] of [[-15.95, -14.95, 549], [-13.85, -13.3, 550], [-17.8, -16.95, 551]])
    plinth(piece, '-x', at(from), at(to), -top, .2, seed, '#8d867a')
}

// Only the strip between the washing corner and the barred door shows; its foot takes the splash.
export function stainedWear(piece: T.Mesh) {
  const u = 4.52 - piece.position.z, top = piece.position.y
  plinth(piece, '-x', 4.41 - piece.position.z, 4.63 - piece.position.z, -top, .3, 580, '#8f877a')
  spall(piece, '-x', { u, v: 1.15 - top, w: .15, h: .46, seed: 581, tint: '#9a9284' }, .012)
  spall(piece, '-x', { u, v: 2.25 - top, w: .13, h: .28, seed: 582, tint: '#9a9284' }, .01)
  crack(piece, '-x', [u - .04, 1.95 - top], [u + .05, 1.42 - top], 583, .005)
  // A rusted waste pipe down the strip, saddled to the wall, with a joint collar and the green it has leaked.
  const face = -.1, x = face - .03, z = 4.5 - piece.position.z, iron = aged('#5a3f2c')
  rod(piece, [x, 2.55 - top, z], [x, .12 - top, z], .022, iron, 10)
  rod(piece, [x, .12 - top, z], [x - .05, .05 - top, z], .022, iron, 10)
  for (const y of [.42, 1.3, 2.2]) {
    box(piece, [face - .03, y - top, z], [.056, .03, .06], iron)
    box(piece, [face - .006, y - top, z], [.012, .03, .11], iron)
  }
  for (const y of [.95, 1.82]) rod(piece, [x, y - top, z], [x, y + .07 - top, z], .03, iron, 10)
  for (const [dz, y, long, wide, tone] of [[.012, .93, .5, .03, '#45492c'], [-.02, .9, .32, .018, '#45492c'], [.02, .4, .3, .05, '#3c4230']] as const)
    box(piece, [face - .0015, y - long / 2 - top, z + dz], [.002, long, wide], tone)
}

// The painted bay covers this wall but for one strip, so only that gets modelled tiles.
export function tiledStrip(piece: T.Mesh) {
  const middle = piece.position.z
  tiles(piece, '+x', [middle - 4.17, middle - 4.005], [-piece.position.y + .02, 2.56 - piece.position.y], 590, .165, .07)
  // A surface conduit and its round porcelain junction box, run down the tiles to a bell push.
  const face = .1, z = 4.09 - middle, foot = -piece.position.y
  rod(piece, [face + .022, foot + 2.56, z], [face + .022, foot + 1.36, z], .009, aged('#8a887c'), 6)
  for (const y of [2.4, 1.95, 1.5]) box(piece, [face + .022, foot + y, z], [.024, .016, .036], aged('#55534a'))
  rod(piece, [face + .012, foot + 2.08, z], [face + .044, foot + 2.08, z], .036, '#d8d3c4', 14)
  box(piece, [face + .024, foot + 1.31, z], [.026, .11, .07], '#4a2f1f')
  rod(piece, [face + .036, foot + 1.31, z], [face + .046, foot + 1.31, z], .014, '#d8d3c4', 10)
  wire(piece, [[face + .044, foot + 2.08, z], [face + .05, foot + 1.9, z + .045], [face + .02, foot + 1.62, z + .058], [face + .02, foot + 1.3, z + .062]], .004, '#1d1b18')
}

// The wash place: glazed tiles to head height, more of them gone low down where pails knock.
export function washedWear(piece: T.Mesh) {
  const half = (piece.geometry as T.BoxGeometry).parameters.depth / 2, foot = -piece.position.y
  tiles(piece, '-x', [-half + .004, half - .004], [foot + .004, foot + .454], 591, .15, .09)
  tiles(piece, '-x', [-half + .004, half - .004], [foot + .454, foot + 2.254], 592, .15, .018)
  crack(piece, '-x', [.34, foot + 3.2], [.2, foot + 2.27], 593, .007)
  spall(piece, '-x', { u: -.45, v: foot + 2.72, w: .5, h: .36, seed: 594 }, .012)
}
