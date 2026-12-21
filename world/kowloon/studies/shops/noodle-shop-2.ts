// noodle_shop_2: the workshop as it was before the 2026-12-21 run, kept apart for benchmarking. Change only this copy.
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

// A family noodle workshop, after study-8 (also P29), with the desk corner of study-7.
// Sizes are read from the man at the table, about 1.65 m: table top .9 m, roller bars at chest height,
// flour sacks about .7 m long. The documented workshop on Kwong Ming Street was about 18.6 m2.
export async function noodleFigures() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
}

let dusted: T.MeshStandardMaterial | undefined
const flour = () => dusted ??= floured(71)
const tins = new Map<string, T.Material>()
const tin = (color: string) => tins.get(color) ?? tins.set(color, glossy({ color }, .2)).get(color)!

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

// Loose yellow noodles lying in a heap: many short strands, thicker towards the middle.
let strands: { geometry: T.BufferGeometry, material: T.Material } | undefined
function heap(g: T.Object3D, x: number, y: number, z: number, rx: number, rz: number, tall: number, count: number, seed: number) {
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
function gather(g: T.Object3D) {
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

// Flour and grease worked into one garment of a shared figure, found by its flat colour.
function soil(model: T.Object3D, colour: string, seed: number) {
  model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== colour) return
    const worn = grimy('#' + colour, seed, { flour: .3, dirt: .28 }).map!
    worn.wrapS = worn.wrapT = T.RepeatWrapping
    worn.repeat.set(2, 2)
    part.material = part.material.clone()
    part.material.map = worn
    part.material.color.set('#ffffff')
  })
}

function cast(g: T.Group) {
  const hand = new T.Vector3()
  const pose = (who: ReturnType<typeof person>, x: number, z: number, yaw: number, lean: number, nod: number, hands: [number, number, number][]) => {
    who.model.position.set(x, 0, z)
    who.model.rotation.y = yaw
    g.add(who.model)
    who.bones.torso.rotation.x = lean
    who.bones.head.rotation.x = nod
    who.model.updateMatrixWorld(true)
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      who.reach(side, g.localToWorld(hand.set(...hands[i])))
      who.close(side, .5)
    }
    who.update(0, .5)
    who.model.updateMatrixWorld(true)
  }
  // The maker ties a paper packet at the table, a cigarette in the corner of the mouth.
  const maker = person('porter', { top: '#b3a08a', bottom: '#98907c' })
  // The cap goes on while the man still stands upright, then travels with the head.
  maker.model.position.set(.26, 0, -2.14)
  maker.model.rotation.y = -1.95
  g.add(maker.model)
  maker.model.updateMatrixWorld(true)
  const crown = g.worldToLocal(maker.bones.head.getWorldPosition(new T.Vector3()))
  // A soft flat cap of mottled grey, pulled down over the brow.
  const cap = grimy('#34343b', 74, { flour: .3, dirt: .4 }), hat = place(g, new T.Group(), crown.x - .012, crown.y + .128, crown.z, -1.95)
  const top = place(hat, new T.Mesh(new T.SphereGeometry(.108, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap), 0, 0, 0)
  top.scale.set(1.12, .86, 1.22)
  top.position.z = -.008
  const peak = place(hat, new T.Mesh(new T.CylinderGeometry(.075, .075, .012, 20, 1, false, Math.PI / 2, Math.PI), cap), 0, .006, -.085)
  peak.scale.z = .85
  peak.rotation.x = -.12
  hat.rotation.x = .12
  hat.updateMatrixWorld(true)
  maker.bones.head.attach(hat)
  maker.model.scale.setScalar(1.08)
  pose(maker, .26, -2.0, -1.95, -.2, -.3, [[.72, .98, -2.24], [.74, .98, -1.97]])
  tag(maker.model, 'shop-noodle-maker').userData.live = true
  soil(maker.model, 'b3a08a', 91)
  soil(maker.model, '98907c', 92)
  const waist = g.worldToLocal(maker.bones.hips.getWorldPosition(new T.Vector3()))
  const apron = new T.PlaneGeometry(.34, .56, 10, 12), folds = apron.attributes.position
  for (let i = 0; i < folds.count; i++) folds.setZ(i, .02 * Math.sin(folds.getX(i) * 52) * (.5 - folds.getY(i) / .56) - (folds.getX(i) / .17) ** 2 * .07)
  apron.computeVertexNormals()
  const linen = grimy('#c4bba4', 94, { flour: .5, dirt: .9, grain: true })
  linen.side = T.DoubleSide
  tag(place(g, new T.Mesh(apron, linen), waist.x + .145, waist.y - .24, waist.z, Math.PI / 2 - .12), 'shop-noodle-maker')
  const mouth = g.worldToLocal(maker.bones.chin.getWorldPosition(new T.Vector3()))
  const smoke = sections(g)
  rod(g, [mouth.x + .004, mouth.y + .014, mouth.z + .002], [mouth.x + .068, mouth.y - .014, mouth.z + .026], .0042, '#e8e4d8', 6)
  smoke('shop-noodle-maker')
  const parcel = place(g, new T.Mesh(new RoundedBoxGeometry(.15, .1, .2, 4, .045), plaster('#a67f4e', 76, .5)), .76, .975, -2.1, .2)
  tag(parcel, 'shop-noodle-packets')
  // A second worker at the back bench.
  const helper = person('clerk', { top: '#c2a25c', bottom: '#2c2c34' })
  soil(helper.model, 'c2a25c', 93)
  const stripes = canvasMap(64, 64, c => {
    c.fillStyle = '#22222c'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#8d8a84'
    for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 64, 4)
  })
  stripes.wrapS = stripes.wrapT = T.RepeatWrapping
  stripes.repeat.set(5, 5)
  helper.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== '2c2c34') return
    part.material = part.material.clone()
    part.material.map = stripes
    part.material.color.set('#ffffff')
  })
  tag(helper.model, 'shop-noodle-helper').userData.live = true
  helper.model.scale.setScalar(.9)
  pose(helper, -.98, -3.55, 1.75, -.34, -.2, [[-1.38, .9, -3.45], [-1.38, .9, -3.7]])
  // The child standing at the corner of the table, the photograph's foreground.
  const child = person('mei', { top: '#b0261c', bottom: '#7c2b3e' })
  tag(child.model, 'shop-noodle-child').userData.live = true
  child.model.scale.setScalar(.9)
  child.bones.head.scale.setScalar(1.22)
  child.model.position.set(.04, 0, -1.34)
  child.model.rotation.y = 2.45
  bobbed(g, child)
  child.bones.head.rotation.y = .5
  child.bones.head.rotation.z = -.09
  child.bones.head.rotation.y = .8
  child.bones.head.rotation.z = -.2
  pose(child, .04, -1.34, 2.45, -.08, -.42, [[.3, .6, -1.36], [-.18, .5, -1.3]])
  dress(g, child)
}

// A sleeve or trouser leg that bends smoothly through its joints and narrows towards the end.
function limb(points: T.Vector3[], radius: (t: number) => number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points, false, 'catmullrom', .35), shape = new T.TubeGeometry(path, 24, 1, 14), at = shape.attributes.position, p = new T.Vector3()
  for (let j = 0; j <= 24; j++) {
    const u = j / 24, centre = path.getPointAt(u)
    for (let k = 0; k <= 14; k++) {
      const i = j * 15 + k
      p.fromBufferAttribute(at, i).sub(centre).multiplyScalar(radius(u) * (1 + .09 * Math.sin(u * 41 + k * .9) * Math.sin(k * 2.1 + u * 13))).add(centre)
      at.setXYZ(i, p.x, p.y, p.z)
    }
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

// The child's padded jacket: red over olive yellow with a zip and striped sleeves, laid over the posed figure.
function dress(g: T.Group, child: ReturnType<typeof person>) {
  const at = (name: string) => g.worldToLocal((child.bones as unknown as Record<string, T.Object3D>)[name].getWorldPosition(new T.Vector3()))
  const cloth = (draw: (c: CanvasRenderingContext2D) => void) => new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    draw(c)
    const s = random(53)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = s() < .6 ? '#1a0c0616' : '#f4e8d00e'
      c.fillRect(s() * 256, s() * 256, 2 + s() * 14, 1 + s() * 4)
    }
  }) })
  // Canvas rows run from the neck (top) to the hem; the middle column is the chest.
  const front = cloth(c => {
    c.fillStyle = '#a3281c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#b08a22'
    c.beginPath()
    c.moveTo(0, 130)
    c.lineTo(128, 70)
    c.lineTo(256, 130)
    c.lineTo(256, 256)
    c.lineTo(0, 256)
    c.fill()
    c.fillStyle = '#d8d0bc'
    c.fillRect(126, 0, 4, 256)
    c.fillStyle = '#7c1a14'
    c.fillRect(0, 236, 256, 20)
  })
  const sleeve = cloth(c => {
    c.fillStyle = '#a3281c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#ddd4c0'
    for (const y of [56, 76]) c.fillRect(0, y, 256, 5)
    c.fillStyle = '#7c1a14'
    c.fillRect(232, 0, 24, 256)
  })
  const hips = at('hips'), neck = at('head'), up = neck.clone().sub(hips), length = up.length()
  const profile = [[.098, -.02], [.108, .1], [.1, .35], [.11, .66], [.112, .8], [.085, .9], [.04, .95]].map(([r, v]) => new T.Vector2(r, v * length))
  const body = new T.LatheGeometry(profile, 28), p = body.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + .03 * Math.sin(p.getY(i) * 70 + p.getZ(i) * 40)), p.getY(i), p.getZ(i) * .74)
  body.computeVertexNormals()
  const coat = tag(place(g, new T.Mesh(body, front), hips.x, hips.y, hips.z), 'shop-noodle-child')
  coat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up.normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), child.model.rotation.y + Math.PI))
  for (const side of ['L', 'R']) {
    const shoulder = at(`arm${side}`), elbow = at(`elbow${side}`), wrist = elbow.clone().lerp(at(`grip${side}`), .84)
    const top = shoulder.clone().lerp(neck.clone().setY(shoulder.y), .25)
    tag(place(g, limb([top, shoulder, elbow, wrist], u => .046 - .019 * u + (u > .9 ? .004 : 0), sleeve), 0, 0, 0), 'shop-noodle-child')
  }
  const collar = place(g, new T.Mesh(new T.TorusGeometry(.043, .016, 8, 20), front), neck.x, neck.y - .035, neck.z)
  collar.rotation.x = Math.PI / 2
  tag(collar, 'shop-noodle-child')
}

export function noodleWorks(): Shop {
  const g = new T.Group(), r = random(808), wood = reclaimed(2), dim = plaster('#5d5a47', 75, 2.8), iron = aged('#3b372e')
  const W = 4.0, D = 5.2, H = 2.7
  const said = sections(g)
  shell(g, W, D, H, dim)
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), flourFloor()), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
  // The floor of the photograph is dark, trodden flour and scraps, not fresh powder.
  ;(floor.material as T.MeshStandardMaterial).color.set('#8a8172')
  const fixed = g.children.length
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

  said('shop-noodle-workroom')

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
  // Pale flour film on the low walls, and pipes at waist height and overhead.
  for (const [y, radius] of [[1.02, .02], [2.42, .03], [2.52, .018]] as const) rod(g, [-1.77, y, -.05], [-1.77, y, -5.15], radius, iron, 8)
  rod(g, [-1.75, 2.45, -5.14], [1.75, 2.38, -5.14], .025, iron, 8)
  for (let i = 0; i < 5; i++) wire(g, [[1.77, 2.55 - i * .05, -.2], [1.72, 2.2 - r() * .4, -1.8], [1.77, 2.4, -3.4], [1.7, 2.0, -5.0]], .006, '#17140f')

  // Laid out at 3.6 m wide, then opened by .4 m so the aisle between roller and table is a full metre.
  for (const part of g.children.slice(fixed)) {
    const x = new T.Box3().setFromObject(part).getCenter(new T.Vector3()).x
    if (Math.abs(x) > .3) part.position.x += Math.sign(x) * .2
  }
  // Tied paper packets along the front of the table, a green bottle, and the rags and bags heaped against the back wall.
  const kraft = plaster('#9a7444', 77, .5)
  for (const [x, z, s] of [[.78, -1.72, 1.1], [.98, -1.86, .9], [1.24, -1.66, 1], [1.3, -2.45, .9]] as const) {
    place(g, new T.Mesh(new RoundedBoxGeometry(.16 * s, .1 * s, .19 * s, 4, .04), kraft), x, .93 + .05 * s, z, x * 2)
    place(g, new T.Mesh(new T.TorusGeometry(.076 * s, .0025, 4, 20), tin('#d8d0b8')), x, .93 + .05 * s, z, x * 2)
  }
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
  gather(g)
  wallWear(g, W, D, H)
  said('shop-noodle-workroom')
  // Flour over everything, as in the photograph: floor, walls, machines, table and telephones.
  flourDust(g, -.58)
  cast(g)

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
  return { group: g, footprint: { width: 4.24, depth: 5.32 }, solids: [[-2, -.65, -2.1, -1.0], [.5, 2, -3.55, -1.55], [-2, -1.3, -4.0, -3.1], [-2, 2, -5.2, -4.0], [1.35, 2, -1.18, -.28], [.02, .3, -1.82, -1.5]] }
}
