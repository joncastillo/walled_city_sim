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

import { widen } from './noodle-widen'

// The working front of the noodle workshop: roller, wrapping table and what is on it, and the desk corner.
const tins = new Map<string, T.Material>()
export const tin = (color: string) => tins.get(color) ?? tins.set(color, glossy({ color }, .2)).get(color)!
let dusted: T.MeshStandardMaterial | undefined
export const flour = () => dusted ??= floured(71)

// Loose yellow noodles lying in a heap: many short strands, thicker towards the middle.
let strands: { geometry: T.BufferGeometry, material: T.Material } | undefined
export function heap(g: T.Object3D, x: number, y: number, z: number, rx: number, rz: number, tall: number, count: number, seed: number) {
  strands ??= { geometry: new T.TubeGeometry(new T.CatmullRomCurve3([[-.05, 0, 0], [-.025, .007, .018], [0, -.004, -.012], [.025, .008, .015], [.05, 0, -.006]].map(p => new T.Vector3(...p))), 4, .0021, 3), material: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .75 }) }
  const r = random(seed), mesh = new T.InstancedMesh(strands.geometry, strands.material, count)
  const at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r())
    at.position.set(Math.cos(a) * d * rx, .006 + r() * tall * (1 - d * d), Math.sin(a) * d * rz)
    at.rotation.set((r() - .5) * .8, r() * Math.PI * 2, (r() - .5) * .8)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.106 + r() * .014, .74, .46 + r() * .26))
  }
  mesh.name = 'heap'
  // Instanced and moving parts stay out of the lane's geometry bake.
  mesh.userData.live = true
  place(g, mesh, x, y, z)
}

// All the loose heaps under one name become one instanced mesh, their strands taken in turn so that drawing only
// the first half thins every heap alike.
export function gather(g: T.Object3D) {
  const found = new Map<string, T.InstancedMesh[]>()
  for (const child of g.children) if (child instanceof T.InstancedMesh && child.name === 'heap') {
    const id = child.userData.doc ?? ''
    found.set(id, [...found.get(id) ?? [], child])
  }
  const matrix = new T.Matrix4(), tone = new T.Color()
  for (const [id, heaps] of found) {
    const one = new T.InstancedMesh(heaps[0].geometry, heaps[0].material, heaps.reduce((n, h) => n + h.count, 0))
    for (let i = 0, at = 0; at < one.count; i++) for (const part of heaps) {
      if (i >= part.count) continue
      part.getMatrixAt(i, matrix)
      part.getColorAt(i, tone)
      part.updateMatrix()
      one.setMatrixAt(at, matrix.premultiply(part.matrix))
      one.setColorAt(at++, tone)
    }
    one.userData = { live: true, doc: id }
    g.add(one)
    for (const part of heaps) g.remove(part)
  }
}

// The sheeting roller: two cast side frames, steel rolls and guide bars, a gear train and a floured feed board.
function roller(g: T.Object3D) {
  const cast = grimy('#43413a', 72, { flour: .5, dirt: 1, rust: true }), steel = new T.MeshStandardMaterial({ map: (plaster('#a29d8c', 86, 2.4)).map, metalness: .45, roughness: .55 })
  const dark = new T.MeshStandardMaterial({ color: '#2a2a28', metalness: .6, roughness: .5 }), dough = plaster('#d8cda8', 73, .4)
  // Local +X runs along the rolls towards the open floor, +Z towards the viewer.
  for (const x of [-.52, .52]) {
    box(g, [x, .42, 0], [.11, .84, .74], cast)
    box(g, [x, .98, -.04], [.11, .3, .46], cast)
    box(g, [x, .03, 0], [.18, .06, .9], cast)
    for (const [y, z] of [[.82, .2], [1.02, -.02]]) rod(g, [x - .075, y, z], [x + .075, y, z], .06, dark, 16)
  }
  const roll = (y: number, z: number, radius: number, material: T.Material) => rod(g, [-.47, y, z], [.47, y, z], radius, material, 28)
  roll(.72, .14, .105, dark)
  roll(.93, .08, .085, steel)
  roll(.56, -.12, .09, steel)
  for (const [y, z, radius] of [[1.1, .2, .028], [1.0, .31, .024], [.86, .36, .018], [.3, .3, .03]]) roll(y, z, radius, steel)
  // The dough sheet coming off the lower roll into a tray, creased and dusted, with ragged edges.
  const dough2 = new T.MeshStandardMaterial({ map: sheetMap(), roughness: .92, side: T.DoubleSide, transparent: true, alphaTest: .5 })
  const sheet = new T.PlaneGeometry(.8, .56, 24, 32), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), t = .5 - at.getY(i) / .56
    at.setXYZ(i, x * (1 + .015 * Math.sin(t * 23)), .66 - t * .455 + .006 * Math.sin(x * 37 + t * 9), .25 + .17 * Math.sin(t * 2.1) + .011 * Math.sin(x * 19 + t * 31) * t + .007 * Math.sin(t * 47 + x * 5))
  }
  sheet.computeVertexNormals()
  place(g, new T.Mesh(sheet, dough2), 0, 0, 0)
  // A wound roll of sheeted dough waiting on its rod over the feed board.
  const wound = place(g, new T.Mesh(new T.CylinderGeometry(.1, .1, .74, 36, 1), dough2), 0, 1.34, -.28)
  wound.rotation.z = Math.PI / 2
  for (const x of [-.375, .375]) for (const radius of [.03, .055, .08]) place(g, new T.Mesh(new T.TorusGeometry(radius, .006, 5, 28), dough), x, 1.34, -.28, Math.PI / 2)
  rod(g, [-.6, 1.34, -.28], [.6, 1.34, -.28], .017, steel, 12)
  for (const x of [-.56, .56]) box(g, [x, 1.22, -.24], [.035, .28, .05], cast)
  box(g, [0, .17, .46], [.92, .03, .34], reclaimed(1))
  box(g, [0, .2, .46], [.8, .025, .28], dough)
  // Feed board sloping down into the rolls from behind.
  const board = box(g, [0, 1.16, -.34], [.98, .04, .52], flour())
  board.rotation.x = .42
  for (const x of [-.49, .49]) box(g, [x, 1.2, -.34], [.025, .09, .52], reclaimed(1)).rotation.x = .42
  // Bolted bearing caps, adjusting screws with hand wheels, the grooved cutting rolls and flour caked on every ledge.
  const bolt = new T.MeshStandardMaterial({ color: '#4a4438', metalness: .7, roughness: .4 }), caked = grimy('#cfc8b4', 90, { flour: 1, dirt: .3 })
  for (const s of [-1, 1]) {
    for (const [y, z] of [[.1, .3], [.1, -.3], [.46, .3], [.46, -.3], [.76, .32], [.9, -.2], [1.06, .14]]) rod(g, [s * .57, y, z], [s * .595, y, z], .019, bolt, 6)
    for (const [y, z] of [[.82, .2], [.62, -.14]]) box(g, [s * .585, y, z], [.03, .14, .14], cast)
    rod(g, [s * .52, 1.12, -.02], [s * .52, 1.27, -.02], .016, steel, 8)
    const hand = place(g, new T.Mesh(new T.TorusGeometry(.065, .009, 8, 28), dark), s * .52, 1.27, -.02)
    hand.rotation.x = Math.PI / 2
    for (let i = 0; i < 3; i++) rod(hand, [0, 0, 0], [Math.cos(i * 2.09) * .065, Math.sin(i * 2.09) * .065, 0], .006, dark, 5)
    box(g, [s * .52, .847, .24], [.12, .014, .24], caked)
    box(g, [s * .52, .064, .1], [.19, .012, .7], caked)
  }
  for (let i = 0; i < 34; i++) place(g, new T.Mesh(new T.TorusGeometry(.107, .006, 4, 24), dark), -.44 + i * .0267, .72, .14, Math.PI / 2)
  for (const [y, z] of [[.95, .28], [.62, .36]]) rod(g, [-.58, y, z], [.66, y, z], .022, steel, 14)
  box(g, [0, .99, .17], [.92, .018, .1], caked)
  // The long guide pipes that stand out past the frame, their brackets, and the black grooved feed roll below.
  const worn = new T.MeshStandardMaterial({ map: grimy('#8d8c86', 95, { flour: .5, dirt: 1, smooth: true }).map, metalness: .7, roughness: .38 }), rubber = new T.MeshStandardMaterial({ color: '#171715', roughness: .55, metalness: .3 })
  for (const [y, z, radius, reach] of [[1.04, .43, .022, .6], [.93, .46, .026, .57], [.62, .46, .014, .56]] as const) {
    rod(g, [-.6, y, z], [reach, y - .015, z], radius, worn, 14)
    for (const x of [-.53, .53]) box(g, [x, y, (z + .3) / 2], [.04, .05, z - .3 + .05], cast)
    rod(g, [reach - .02, y - .015, z], [reach + .015, y - .016, z], radius * 1.18, dark, 14)
  }
  rod(g, [-.55, .66, .36], [.58, .66, .36], .075, rubber, 24)
  for (let i = 0; i < 38; i++) place(g, new T.Mesh(new T.TorusGeometry(.076, .0055, 4, 20), rubber), -.45 + i * .0245, .66, .36, Math.PI / 2)
  for (let i = 0; i < 90; i++) {
    const s = random(i + 601)
    box(g, [(s() - .5) * 1.1, .86 + s() * .26, .28 + s() * .1], [.008 + s() * .035, .004 + s() * .012, .008 + s() * .02], caked)
  }
  // Gear wheels, a flywheel and the drive belt on the wall end.
  const wheel = (x: number, y: number, z: number, radius: number) => {
    const rim = place(g, new T.Mesh(new T.TorusGeometry(radius, radius * .1, 8, 40), dark), x, y, z, Math.PI / 2)
    for (let i = 0; i < 6; i++) rod(rim, [0, 0, 0], [Math.cos(i * Math.PI / 3) * radius, Math.sin(i * Math.PI / 3) * radius, 0], radius * .07, dark, 6)
    for (let i = 0, n = Math.round(radius * 180); i < n; i++) {
      const turn = i * Math.PI * 2 / n
      box(rim, [Math.cos(turn) * radius * 1.12, Math.sin(turn) * radius * 1.12, 0], [radius * .12, radius * .08, radius * .2], dark).rotation.z = turn
    }
  }
  wheel(-.62, .72, .14, .19)
  wheel(-.62, 1.0, -.08, .11)
  wheel(-.62, .28, -.3, .14)
  wire(g, [[-.63, .91, .14], [-.63, .42, -.3], [-.63, .14, -.3], [-.63, .53, .14]], .012, '#171512')
  box(g, [-.3, .14, -.26], [.3, .22, .26], dark)
  rod(g, [-.47, .28, -.26], [-.62, .28, -.3], .02, steel)
}

export function bench(g: T.Group) {
  const r = random(809), from = g.children.length
  const wood = reclaimed(2), iron = aged('#3b372e')
  const said = sections(g)
  const line = place(g, new T.Group(), -1.08, 0, -1.55, .06)
  roller(line)
  said('shop-noodle-roller')

  // The wrapping table: a steel rimmed top, deep in flour, on a heavy frame.
  const tx = 1.04, tz = -2.18, tw = 1.44, td = 1.14
  box(g, [tx, .86, tz], [tw, .05, td], wood)
  box(g, [tx, .888, tz], [tw - .05, .008, td - .05], flour())
  for (const s of [-1, 1]) {
    box(g, [tx, .905, tz + s * (td / 2 - .012)], [tw, .045, .025], iron)
    box(g, [tx + s * (tw / 2 - .012), .905, tz], [.025, .045, td], iron)
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, [tx + x * (tw / 2 - .05), .43, tz + z * (td / 2 - .05)], [.07, .86, .07], iron)
  box(g, [tx, .3, tz], [tw - .12, .035, td - .12], wood)
  said('shop-noodle-bench')
  heap(g, .55, .892, -1.84, .2, .17, .17, 1500, 1)
  heap(g, .92, .892, -1.92, .22, .18, .19, 1700, 2)
  heap(g, 1.6, .892, -1.78, .16, .13, .06, 420, 3)
  heap(g, .72, .892, -1.71, .14, .1, .1, 700, 9)
  heap(g, 1.28, .892, -1.7, .12, .09, .03, 200, 10)
  said('shop-noodle-heap')
  box(g, [tx - tw / 2 - .005, .8, tz], [.03, .11, td], iron)
  box(g, [tx, .8, tz + td / 2 + .005], [tw, .11, .03], iron)
  for (let i = 0; i < 260; i++) box(g, [tx + (r() - .5) * (tw - .1), .894, tz + (r() - .5) * (td - .1)], [.004 + r() * .014, .002, .004 + r() * .012], i % 3 ? '#d5cdb4' : '#c89a44')
  said('shop-noodle-bench')
  for (let i = 0; i < 9; i++) bag(g, (i % 2 ? 1 : -1) * (1.45 + r() * .2), 0, -.5 - r() * 2.6 - (i % 2 ? 1.2 : 0), .07 + r() * .06, .08 + r() * .14, ['#b9b4a6', '#54584a', '#8a7450'][i % 3], 200 + i)
  for (let i = 0; i < 5; i++) bag(g, .5 + r() * 1.1, .33, tz - .3 + r() * .6, .11 + r() * .05, .16 + r() * .14, ['#c9c4b4', '#8a7450', '#4a5244'][i % 3], 220 + i)
  bag(g, .5, .9, -2.62, .12, .16, '#cfc9ba', 231)
  bag(g, .86, .9, -2.62, .13, .1, '#c9c6ba', 232)
  bag(g, 1.2, 1.22, -2.62, .07, .24, '#1f7a32', 233)
  said('shop-noodle-cartons')
  drum(g, .72, .9, -2.42, .11, .1, glossy({ color: '#b4b6ae' }, .4), iron)
  // Packets wrapped in brown paper and tied, a ball of straw string and scissors.
  const paper = plaster('#a67f4e', 76, .5), twine = '#d8bc72'
  for (const [x, y, z, w, turn] of [[.62, .96, -2.2, .25, .2], [1.45, .96, -2.18, .3, -.15], [1.7, .97, -2.05, .2, .3]] as const) {
    const packet = place(g, new T.Mesh(new RoundedBoxGeometry(1, 1, 1, 2, .09), paper), x, y - .012, z, turn)
    packet.scale.set(w, .085, .17)
    for (const e of [-.05, .05]) place(g, new T.Mesh(new T.TorusGeometry(.068, .003, 4, 4, Math.PI * 2), new T.MeshStandardMaterial({ color: twine })), x + e, y - .012, z, turn + Math.PI / 2).rotation.z = Math.PI / 4
  }
  const ball = place(g, new T.Mesh(new T.SphereGeometry(.09, 24, 16), new T.MeshStandardMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#b8863c'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 2 ? '#e2bc74' : '#8a5e24'
      c.beginPath()
      c.moveTo(0, i * 3 - 60)
      c.lineTo(128, i * 3 - 10 - (i % 7) * 4)
      c.stroke()
    }
  }), roughness: .55 })), 1.2, .975, -1.86)
  ball.scale.y = .92
  for (const s of [-1, 1]) rod(g, [1.32, .9, -1.88 + s * .012], [1.45, .9, -1.86 - s * .02], .005, '#77786f', 6)

  said('shop-noodle-packets')
  // A white slatted basket on a carton at the back of the table.
  box(g, [1.02, .99, -2.42], [.34, .2, .22], plaster('#8d6c42', 77, 1))
  const white = new T.MeshStandardMaterial({ color: '#dedbd0', roughness: .5 })
  for (const [w, d, y] of [[.5, .32, 1.095], [.54, .36, 1.23]] as const) {
    for (const s of [-1, 1]) {
      box(g, [1.02, y, -2.42 + s * d / 2], [w, .016, .012], white)
      box(g, [1.02 + s * w / 2, y, -2.42], [.012, .016, d], white)
    }
  }
  for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) rod(g, [.78 + i * .034, 1.095, -2.42 + s * .165], [.77 + i * .036, 1.23, -2.42 + s * .178], .005, white, 5)
  for (let i = 0; i < 14; i++) box(g, [.84 + r() * .36, 1.12 + r() * .07, -2.46 + r() * .1], [.05 + r() * .12, .02 + r() * .05, .06 + r() * .08], ['#b9b4a2', '#8a3226', '#566048', '#a8905c'][i % 4]).rotation.set(r() - .5, r() * 2, r() - .5)

  // Cartons, sacking and a yellow bag heaped against the right wall behind the table.
  const card = [grimy('#8a6c46', 78, { carton: true, flour: .55, dirt: .8 }), grimy('#6e5434', 79, { carton: true, flour: .35, dirt: 1 }), grimy('#9c8460', 80, { carton: true, flour: .7, dirt: .6 })]
  for (const [x, y, z, w, h, d] of [[1.55, .0, -2.85, .46, .55, .4], [1.55, .55, -2.82, .42, .5, .36], [1.58, 1.05, -2.8, .4, .2, .34], [1.2, .0, -2.9, .26, .42, .3], [1.6, .0, -3.35, .36, .7, .4]] as const)
    box(g, [x, y + h / 2, z], [w, h, d], card[Math.round(x * 7 + y * 3) % 3]).rotation.y = (r() - .5) * .2
  for (const [x, y, z, rad, h] of [[1.45, 1.25, -2.72, .16, .2], [1.6, 1.26, -2.62, .08, .3]] as const) bag(g, x, y, z, rad, h, '#97801c', Math.round(x * 30))
  // Rubbish, rags and boxed stock packed to the ceiling along the right wall.
  for (const shelf of [1.52, 2.07]) {
    for (let z = -1.0; z > -4.7;) {
      const w = .16 + r() * .3, h = .1 + r() * .22, c = card[Math.floor(r() * 3)]
      box(g, [1.66, shelf + h / 2, z - w / 2], [.2 + r() * .08, h, w], c).rotation.y = (r() - .5) * .16
      if (r() < .5) box(g, [1.67, shelf + h + .03 + r() * .02, z - w / 2], [.2, .05 + r() * .08, w * .8], r() < .5 ? c : grimy('#6a6250', 87, { dirt: 1, flour: .4 })).rotation.set((r() - .5) * .2, (r() - .5) * .4, (r() - .5) * .14)
      z -= w + .02 + r() * .05
    }
  }
  for (const y of [1.5, 2.05]) box(g, [1.66, y, -2.9], [.28, .035, 3.9], wood)
  bag(g, 1.5, .96, -1.66, .1, .16, '#2e6a34', 17)
  // The desk corner by the door: telephones on stacked account books, an abacus and a floured kettle.
  const dx = 1.48, dz = -.72
  box(g, [dx, .74, dz], [.56, .04, .86], wood)
  for (const z of [-.38, .38]) for (const x of [-.23, .23]) box(g, [dx + x, .36, dz + z], [.05, .72, .05], wood)
  const books = plaster('#8a6e48', 84, 1.6)
  for (const [z, n] of [[-.2, 6], [.1, 5]] as const) {
    for (let i = 0; i < n; i++) box(g, [dx + .08 + (r() - .5) * .02, .777 + i * .034, dz + z], [.26, .03, .24], books).rotation.y = (r() - .5) * .16
    said('shop-account-books')
    telephone(g, dx + .06, .762 + n * .034, dz + z, z < 0)
    said('shop-black-telephones')
  }
  box(g, [dx - .17, .775, dz], [.14, .025, .4], '#241a10')
  for (let i = 0; i < 11; i++) {
    rod(g, [dx - .23, .79, dz - .16 + i * .032], [dx - .11, .79, dz - .16 + i * .032], .002, '#8a6a3a', 5)
    for (const x of [-.21, -.18, -.15, -.125]) drum(g, dx + x, .783, dz - .16 + i * .032, .011, .014, wood, wood)
  }
  said('shop-abacus')
  const dust = plaster('#7a4a30', 85, 2)
  const kettle = place(g, new T.Mesh(new T.SphereGeometry(.11, 24, 16), dust), dx + .08, .85, dz + .34)
  kettle.scale.y = .72
  place(g, new T.Mesh(new T.TorusGeometry(.07, .008, 8, 24, Math.PI), iron), dx + .08, .91, dz + .34, Math.PI / 2)

  said('shop-teapot')
  widen(g, from)
  // Tied paper packets along the front of the table, a green bottle, and the rags and bags heaped against the back wall.
  const kraft = plaster('#9a7444', 77, .5)
  for (const [x, z, s] of [[.78, -1.72, 1.1], [.98, -1.86, .9], [1.24, -1.66, 1], [1.3, -2.45, .9]] as const) {
    place(g, new T.Mesh(new RoundedBoxGeometry(.16 * s, .1 * s, .19 * s, 4, .04), kraft), x, .93 + .05 * s, z, x * 2)
    place(g, new T.Mesh(new T.TorusGeometry(.076 * s, .0025, 4, 20), tin('#d8d0b8')), x, .93 + .05 * s, z, x * 2)
  }
}
