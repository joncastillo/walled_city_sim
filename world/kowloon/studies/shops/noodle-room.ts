import { tag } from '../../../../engine/tag'
import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, plaster, place, label, random, shell, glow, light, wire, tube, drum, type Shop } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { flourFloor } from '../../../../components/props/flour-bag'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grimy, floured, wallWear, sheetMap } from './flour-wear'
import { flourDust } from '../../kwong-ming/workshop/flour-dust'
import { loadRubbish } from '../../../../components/props/rubbish'
import { bag } from './crumple'
import { bobbed } from './child'
import { wallFan } from '../../../../components/household/wall-fan'
import { telephone } from '../../../../components/props/telephone'
import { person, loadPeople, loadCrowd } from '../../../../components/characters/people'

import { heap, tin, flour } from './noodle-bench'
import { widen } from './noodle-widen'

// The room of the noodle workshop: floor, walls, stacks and fittings.
// White cloth sacks lying flat on one another, sagging and dusty; the photograph shows no print on them.
function sackStack(levels: number, seed: number, w: number, d: number) {
  const g = new T.Group(), r = random(seed * 31 + 7), cloth = grimy('#dcd8cc', seed + 40, { grain: true, flour: .25, dirt: .25 })
  for (let i = 0; i < levels; i++) {
    // A filled cloth sack: a soft pillow, pinched at the ends, settled where the one above presses on it.
    const h = .15, shape = new T.SphereGeometry(1, 36, 20), at = shape.attributes.position
    const long = w * (.86 + r() * .24) / 2, wide = d * (.9 + r() * .2) / 2, soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k), v = at.getY(k), s = at.getZ(k), x = soft(u, .5) * long, z = soft(s, .62) * wide * (1 - .22 * Math.abs(u) ** 6)
      const belly = 1 - .45 * Math.abs(u) ** 3
      const fold = .014 * Math.sin(x * 16 + i * 2) * Math.sin(z * 21 + i) + .006 * Math.sin(x * 53 + z * 41 + i) + .004 * Math.sin(z * 90 - x * 30)
      at.setXYZ(k, x, soft(v, .8) * h * .66 * belly + fold * Math.abs(v) - .022 * u * u * (i % 2 ? 1 : .2), z + .006 * Math.sin(v * 9 + x * 19))
    }
    shape.computeVertexNormals()
    const sack = place(g, new T.Mesh(shape, cloth), (r() - .5) * .16, h * (i + .5), (r() - .5) * .1, (r() - .5) * .42)
    // The sewn and twisted mouth at one end.
    const neck = place(sack, new T.Mesh(new T.ConeGeometry(.038, .09, 9), cloth), (i % 2 ? -.5 : .5) * w * .98, .01, .03)
    neck.rotation.z = (i % 2 ? -1 : 1) * Math.PI / 2
  }
  return g
}

export function room(g: T.Group, W: number, D: number) {
  const r = random(808), from = g.children.length
  const wood = reclaimed(2), iron = aged('#3b372e')
  const said = sections(g)
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), flourFloor()), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
  // The floor of the photograph is dark, trodden flour and scraps, not fresh powder.
  ;(floor.material as T.MeshStandardMaterial).color.set('#8a8172')
  floor.material = (floor.material as T.MeshStandardMaterial).clone()
  ;(floor.material as T.MeshStandardMaterial).color.set('#6d675a')
  // Trodden flour paste and dirt in soft irregular patches.
  const patch = (color: string, seed: number) => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(256, 256, c => {
    const s = random(seed)
    for (let i = 0; i < 900; i++) {
      const a = s() * Math.PI * 2, d = s() * s() * 118
      c.globalAlpha = .05 + s() * .18
      c.fillStyle = color
      c.beginPath()
      c.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + s() * 13, 0, Math.PI * 2)
      c.fill()
    }
  }) })
  const dirt = patch('#241f17', 5), paste = patch('#4e483a', 6)
  for (let i = 0; i < 24; i++) {
    const stain = place(g, new T.Mesh(new T.PlaneGeometry(.3 + r() * .7, .2 + r() * .6), i % 3 ? dirt : paste), -.8 + r() * 1.6, .004 + i * .0001, -.6 - r() * 3.6)
    stain.rotation.set(-Math.PI / 2, 0, r() * 3)
  }
  // Spilled flour and scraps along the working aisle.
  for (let i = 0; i < 160; i++) {
    const chip = box(g, [-.5 + (r() - .5) * 1.3, .006, -.9 - r() * 2.8], [.008 + r() * .04, .004, .006 + r() * .03], ['#7d7766', '#5d564a', '#6a5a40'][i % 3])
    chip.rotation.y = r() * 3
  }

  const card = [grimy('#8a6c46', 78, { carton: true, flour: .55, dirt: .8 }), grimy('#6e5434', 79, { carton: true, flour: .35, dirt: 1 }), grimy('#9c8460', 80, { carton: true, flour: .7, dirt: .6 })]
  // Tins, bottles, sacking and a second stack of cartons across the back.
  for (const [x, y, w, h] of [[.82, 0, .46, .5], [.84, .5, .4, .36], [.8, .86, .34, .3], [-.62, 0, .46, .44], [-.6, .44, .36, .34]] as const)
    box(g, [x, y + h / 2, -4.85], [w, h, .4], card[Math.round(x * 5 + y * 7 + 9) % 3]).rotation.y = (r() - .5) * .16
  for (let i = 0; i < 16; i++) drum(g, -.14 + r() * .9, 1.53, -4.8 + r() * .2, .025 + r() * .035, .06 + r() * .16, tin(['#8a8676', '#5a3426', '#39463a', '#6a5a3a'][i % 4]), iron)
  // The printed carton beside the maker.
  place(g, label('\u{5148}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .82, -4.075)
  place(g, label('\u{65bd}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .68, -4.075)
  bag(g, 1.2, .42, -2.9, .11, .2, '#b9b6a8', 14)
  box(g, [1.62, 1.72, -2.7], [.3, .26, .28], plaster('#8a8266', 81, 2))
  for (let i = 0; i < 3; i++) box(g, [1.66, 1.5 + i * .03, -2.2], [.22, .022, .4], ['#6a6456', '#8a7c5a', '#4a4438'][i])

  said('shop-noodle-cartons')
  // The back bench, stacked cartons with plastic bags and the enamelled yellow cabinet.
  for (const [x, y, w, h] of [[-.05, .0, .5, .48], [-.02, .48, .46, .42], [.45, .0, .4, .62]] as const) box(g, [x, y + h / 2, -4.3], [w, h, .42], card[Math.round(x * 11 + y * 5 + 6) % 3])
  box(g, [.02, .92, -4.3], [.66, .035, .48], iron)
  for (const [x, c, s] of [[-.18, '#c4607a', 31], [.08, '#cfd0c4', 32], [.26, '#d8d6cc', 33]] as const) bag(g, x, .94, -4.2, .09, .12, c, s)
  const enamelled = grimy('#a8842c', 82, { dirt: 1.2, flour: .4, rust: true })
  box(g, [.3, 1.22, -4.7], [.9, .62, .46], enamelled)
  box(g, [.3, .45, -4.7], [.82, .9, .42], iron)
  for (const x of [.08, .52]) box(g, [x, 1.22, -4.462], [.4, .54, .008], grimy('#90691f', 83, { dirt: 1.3, flour: .3, rust: true }))
  for (let i = 0; i < 8; i++) drum(g, -.02 + i * .09, 1.53, -4.62, .035, .07 + r() * .05, tin(['#c8c4b4', '#7a8a7a', '#9a5a3a'][i % 3]), iron)
  said('shop-noodle-stock')
  // Where the helper works: a trough on a bench along the left wall.
  box(g, [-1.42, .76, -3.55], [.62, .06, .9], wood)
  for (const z of [-3.95, -3.15]) for (const x of [-1.68, -1.16]) box(g, [x, .37, z], [.06, .74, .06], iron)
  box(g, [-1.42, .82, -3.55], [.52, .07, .74], iron)
  box(g, [-1.42, .856, -3.55], [.46, .012, .68], flour())
  heap(g, -1.42, .865, -3.55, .18, .26, .06, 500, 4)

  said('shop-dough-trough')
  // Flour sacks on a raised platform in the back corner.
  box(g, [-1.32, .93, -4.4], [.95, .08, .7], wood)
  for (const x of [-1.75, -.9]) for (const z of [-4.7, -4.1]) box(g, [x, .45, z], [.08, .9, .08], iron)
  const sacks = sackStack(5, 3, .74, .46)
  sacks.scale.y = 1.05
  place(g, sacks, -1.32, .97, -4.42, .08)
  const spare = sackStack(3, 8, .7, .44)
  place(g, spare, -1.34, 0, -4.42, -.1)
  said('shop-flour-sacks')
  // A rack of slatted trays along the left wall, noodles coiled in nests to dry.
  const rz = -2.82
  for (const x of [-1.77, -1.32]) for (const z of [rz - .34, rz + .34]) box(g, [x, .92, z], [.035, 1.84, .035], wood)
  for (let level = 0; level < 6; level++) {
    const y = .22 + level * .3
    for (const x of [-1.76, -1.33]) box(g, [x, y + .02, rz], [.025, .06, .72], wood)
    for (let i = 0; i < 9; i++) box(g, [-1.545, y, rz - .32 + i * .08], [.43, .012, .028], wood)
    if (level > 0) for (let i = 0; i < 3; i++) heap(g, -1.53 + (r() - .5) * .04, y + .008, rz - .22 + i * .22, .1, .095, .05, 110, 40 + level * 3 + i)
  }
  said('shop-noodle-trays')
  // A timber loft over the back left, carrying more cartons.
  box(g, [-.88, 2.2, -3.9], [1.8, .05, 2.5], wood)
  for (const z of [-2.65, -3.5, -4.35]) box(g, [-.88, 2.13, z], [1.84, .09, .09], wood)
  box(g, [.02, 2.12, -3.9], [.08, .12, 2.5], wood)
  for (const [x, z, w, h] of [[-.3, -2.85, .46, .3], [-.85, -2.95, .4, .24], [-1.45, -3.1, .5, .34], [-.4, -3.7, .5, .3]] as const)
    box(g, [x, 2.23 + h / 2, z], [w, h, .42], card[Math.round(-x * 9) % 3]).rotation.y = (r() - .5) * .3
  for (let i = 0; i < 9; i++) rod(g, [-1.75, 2.02 - i * .012, -2.6 - i * .2], [.0, 2.04, -2.55 - i * .24], .008 + (i % 3) * .006, ['#1c1a15', '#4a4438', '#2a2620'][i % 3], 6)

  said('shop-noodle-cartons')
  // Long noodles drying over bamboo poles under the loft.
  const strand = new T.MeshStandardMaterial({ color: '#d9b45c', roughness: .7 }), thread = new T.CylinderGeometry(.0022, .0022, 1, 4)
  for (const [k, z] of [-2.72, -3.14].entries()) {
    rod(g, [-1.74, 1.98, z], [-.45, 1.97, z], .014, '#8a6c38', 8)
    for (const x of [-1.7, -.49]) wire(g, [[x, 2.2, z], [x, 1.98, z]], .004, '#3b332a')
    const hung = new T.InstancedMesh(thread, strand, 300), at = new T.Object3D()
    for (let i = 0; i < 300; i++) {
      const clump = Math.floor(i / 30), drop = .2 + (clump % 3) * .045 + r() * .05
      at.position.set(-1.64 + clump * .112 + r() * .085, 1.98 - drop / 2, z + (i % 2 ? .016 : -.016) + (r() - .5) * .012)
      at.rotation.set((i % 2 ? -1 : 1) * r() * .06, 0, (r() - .5) * .08 + k * .02)
      at.scale.set(1, drop, 1)
      at.updateMatrix()
      hung.setMatrixAt(i, at.matrix)
    }
    hung.userData.live = true
    place(g, hung, 0, 0, 0)
  }

  said('shop-drying-noodles')
  // The wall fan on the loft post, folded sacking, hanging cloths and pinned red paper.
  const fan = wallFan()
  place(g, fan, .12, 1.78, -4.9)
  box(g, [.12, 1.35, -5.02], [.07, 2.7, .1], iron)
  for (let i = 0; i < 12; i++) {
    const fold = box(g, [-.52 + (r() - .5) * .14, 1.48 + i * .032, -4.55 + (r() - .5) * .1], [.62 - i * .02, .034, .4], ['#4a4638', '#35332a', '#6a6250'][i % 3])
    fold.rotation.set((r() - .5) * .2, (r() - .5) * .5, (r() - .5) * .18)
  }
  for (const [x, y, c] of [[.95, 1.75, '#2c3a4c'], [1.1, 1.72, '#8a8a84'], [1.22, 1.78, '#1f2a3a']] as const) box(g, [x, y, -5.14], [.1, .42, .02], c)
  place(g, label('\u{798f}', .16, .2, '#8c2418', '#d8b060', 41), .55, 1.72, -5.195)

  said('shop-noodle-workroom')
  // Pale flour film on the low walls, and pipes at waist height and overhead.
  for (const [y, radius] of [[1.02, .02], [2.42, .03], [2.52, .018]] as const) rod(g, [-1.77, y, -.05], [-1.77, y, -5.15], radius, iron, 8)
  rod(g, [-1.75, 2.45, -5.14], [1.75, 2.38, -5.14], .025, iron, 8)
  for (let i = 0; i < 5; i++) wire(g, [[1.77, 2.55 - i * .05, -.2], [1.72, 2.2 - r() * .4, -1.8], [1.77, 2.4, -3.4], [1.7, 2.0, -5.0]], .006, '#17140f')

  widen(g, from)
  // The carton stack behind the child with a pink bag on it, and the yellow cloth bundle high on the right.
  for (const [x, y, z, w, h] of [[-.3, .2, -2.75, .46, .4], [-.34, .57, -2.73, .4, .34], [-.22, .88, -2.75, .5, .28]] as const)
    box(g, [x, y, z], [w, h, .34], grimy('#8a6c46', 78, { carton: true, flour: .25, dirt: .9 })).rotation.y = x
  bag(g, -.32, 1.02, -2.7, .1, .13, '#c8506a', 7)
  bag(g, -.1, 1.02, -2.72, .07, .1, '#2f7a4a', 9)
  for (const [x, y, z, r2] of [[1.55, 1.42, -2.75, .2], [1.62, 1.55, -2.5, .14]] as const) bag(g, x, y, z, r2, r2 * 1.1, '#b89a1c', 12)
  drum(g, 1.04, .93, -2.62, .03, .2, tin('#2f6a3a'), tin('#2f6a3a'))
  for (let i = 0; i < 22; i++) {
    const s = random(i + 940)
    bag(g, -.45 + s() * 1.9, 1.45 + s() * .75, -5.05 + s() * .1, .07 + s() * .08, .12 + s() * .2, ['#4a4a3a', '#6a6a58', '#2c3a4c', '#8a7a2a', '#5a2a20'][i % 5], i + 31)
  }
  // Hoses, sacking and cans crowding the dark upper wall behind the maker.
  for (let i = 0; i < 9; i++) wire(g, [[-.3 + i * .22, 2.6, -4.6], [-.2 + i * .2, 2.0 + (i % 3) * .14, -4.95], [.1 + i * .17, 1.62 + (i % 4) * .08, -4.9]], .008 + (i % 3) * .004, ['#15120f', '#3a2a18', '#4a5040'][i % 3])
  for (let i = 0; i < 14; i++) {
    const s = random(i + 990)
    box(g, [-.35 + i * .14, 1.85 + (i % 3) * .2, -4.9], [.09 + s() * .12, .1 + s() * .22, .08], ['#2a2a24', '#4a3a24', '#5a5a4a', '#20282c'][i % 4]).rotation.z = (s() - .5) * .8
  }
  // Two fluorescent tubes, as in the photograph, and a little fill from the door.
  const lamp = (x: number, y: number, z: number, yaw: number) => {
    const fitting = place(g, new T.Group(), x, y, z, yaw)
    box(fitting, [0, .03, 0], [.92, .04, .08], iron)
    box(fitting, [0, 0, 0], [.86, .035, .035], glow('#eef6e4', 2.2))
  }
  lamp(-1.68, 1.95, -2.5, Math.PI / 2)
  lamp(1.62, 2.45, -2.6, Math.PI / 2 - .2)
  // The two tubes that show in the photograph's top corners.
  lamp(-.98, 1.9, -2.2, .42)
  lamp(1.2, 2.26, -2.25, -.5)
  const lit = new T.MeshBasicMaterial({ color: '#f4ffee', toneMapped: false })
  for (const [x, y, z, yaw] of [[-.98, 1.884, -2.2, .42], [1.2, 2.244, -2.25, -.5]] as const) box(g, [x, y, z], [.84, .03, .04], lit).rotation.y = yaw
  said('shop-tube-light')
  light(g, [-1.4, 1.85, -2.3], '#cfeecc', 3.2, 3.2)
  light(g, [.55, 1.72, -1.2], '#ffd39a', 2.9, 3)
  light(g, [-.35, 1.5, -.55], '#ffc590', 2, 2.8)
  light(g, [-.3, 2.0, -4.0], '#d8e0c8', .5, 3)
}
