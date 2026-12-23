// noodle_shop_2: the workshop as it was before the 2026-12-21 run, kept apart for benchmarking. Change only this copy.
import { tag } from '../../../../engine/tag'
import { sections } from '../../shops/shared/said'
import { T, box, rod, plaster, place, label, random, shell, glow, light, wire, tube, drum, type Shop } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { flourFloor } from '../../../../components/props/flour-bag'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grimy, floured } from './flour-wear'
import { weave } from '../../../../components/household/cloth'
import { kettle } from '../../../../components/props/kettle'
import { flourDust } from '../../shops/shared/flour-dust'
import { loadRubbish } from '../../../../components/props/rubbish'
import { bag } from './crumple'
import { bobbed } from './child'
import { loadRotaryPhone, rotaryPhone } from './noodle2/rotary'
import { loadMaker, marks, wear } from './noodle2/man'
import { loadToddler, toddler, type Toddler } from './noodle2-child'
import { loadHelperWoman, helperWoman } from './noodle2/helper-woman'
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
  await loadHelperWoman()
  await loadMaker()
  await loadToddler()
  await loadRotaryPhone()
}

let dusted: T.MeshStandardMaterial | undefined
const flour = () => dusted ??= floured(71)
const tins = new Map<string, T.Material>()
const tin = (color: string) => tins.get(color) ?? tins.set(color, glossy({ color }, .2)).get(color)!

// White cloth sacks lying flat on one another, sagging and dusty; the photograph shows no print on them.
function sackStack(levels: number, seed: number, w: number, d: number) {
  // Plain weave cotton: the stains sit in the colour and the threads in the relief.
  const g = new T.Group(), r = random(seed * 31 + 7), cloth = weave(grimy('#e6d6cb', seed + 40, { grain: true, flour: .3, dirt: .3 }).clone(), w * 2.2, d * 1.9)
  const thread = grimy('#8a7458', seed + 41, { flour: .2, dirt: .5 })
  for (let i = 0; i < levels; i++) {
    // A filled cloth sack: a soft pillow, pinched at the ends, settled where the one above presses on it.
    const h = .15, shape = new T.SphereGeometry(1, 40, 24), at = shape.attributes.position
    const long = w * (.8 + r() * .34) / 2, wide = d * (.82 + r() * .34) / 2, pinch = .2 + r() * .5, soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k), v = at.getY(k), s = at.getZ(k), x = soft(u, .42) * long, z = soft(s, .55) * wide * (1 - pinch * Math.abs(u) ** 6 + (pinch + .2) * Math.abs(u) ** 16)
      const belly = 1 - .5 * Math.abs(u) ** 4
      // Broad slumps in the middle and short creases that run in from the sewn ends.
      const fold = .007 * Math.sin(x * 19 + i * 2) * Math.sin(z * 23 + i) + .009 * Math.max(0, Math.abs(u) - .45) * Math.sin(z / wide * 17 + i + u * 3) / .55
      // The corners of the sewn ends stand out as flat ears, and a seam ridge runs round the middle.
      const ear = Math.max(0, Math.abs(u) - .72) / .28 * Math.abs(s) ** .5, seam = 1 + .06 * Math.exp(-((v / .09) ** 2))
      at.setXYZ(k, x * (1 + .2 * ear) * seam, soft(v, .65) * h * .64 * belly * (1 - .55 * ear) + fold * (.4 + Math.abs(v)) - .02 * u * u * (i % 2 ? 1 : .3), (z * (1 + .18 * ear) + .007 * Math.sin(v * 9 + x * 19)) * seam)
    }
    shape.computeVertexNormals()
    const sack = place(g, new T.Mesh(shape, cloth), (r() - .5) * .16, h * (i * .9 + .5), (r() - .5) * .08, (r() - .5) * .5)
    sack.rotation.z = (r() - .5) * .14
    // Each end is closed by a turned hem, laced with coarse twine.
    for (const end of [-1, 1]) {
      const hem: T.Vector3[] = [], stitches = 18
      for (let k = 0; k <= stitches; k++) {
        const t = (k / stitches - .5) * 2 * wide * .92
        hem.push(new T.Vector3(end * long * (1.19 - .06 * (1 - (t / wide) ** 2)), .006 * Math.sin(k * 2.1 + i), t))
      }
      sack.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hem), 48, .0055, 6), cloth))
      sack.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(hem.map((p, k) => p.clone().add(new T.Vector3(-end * (k % 2 ? .02 : .003), k % 2 ? .011 : .002, 0)))), 72, .0017, 5), thread))
    }
  }
  return g
}

// A soft plastic bag: a slumped, creased skin, flatter at the bottom.
function slump(g: T.Object3D, x: number, y: number, z: number, rx: number, ry: number, rz: number, material: T.Material, seed: number) {
  const r = random(seed + 900), a = r() * 6, b = r() * 6, shape = new T.SphereGeometry(1, 28, 20), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getY(i), w = at.getZ(i)
    const k = 1 + .13 * Math.sin(u * 4 + a + w * 3) * Math.sin(v * 5 + b) + .1 * Math.abs(Math.sin(u * 9 + v * 7 + a)) + .05 * Math.sin(w * 17 + v * 13 + b)
    at.setXYZ(i, u * rx * k, (v < 0 ? v * .7 : v) * ry * k, w * rz * k)
  }
  shape.computeVertexNormals()
  return place(g, new T.Mesh(shape, material), x, y + ry * .65, z, seed)
}

// Cloth hung from its top edge: gathered there, falling in soft vertical folds to a ragged hem.
function drape(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, material: T.Material, seed: number) {
  const r = random(seed + 200), a = r() * 6, b = r() * 6, shape = new T.PlaneGeometry(w, h, 24, 14), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / h, low = .5 - v
    at.setXYZ(i, u * w * (.45 + .55 * Math.sqrt(Math.max(0, low))), v * h - h / 2 - .06 * h * Math.sin(u * 9 + a) * low, (.028 * Math.sin(u * 19 + a + v * 2) + .012 * Math.sin(u * 41 + b)) * (.3 + low))
  }
  shape.computeVertexNormals()
  return place(g, new T.Mesh(shape, material), x, y, z)
}

// A thin plastic bag folded flat: a creased sheet, pinched at the bottom and sharp along its folds.
function fold(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, material: T.Material, seed: number) {
  const r = random(seed + 77), shape = new T.PlaneGeometry(w, h, 9, 7), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w, v = at.getY(i) / h
    at.setXYZ(i, u * w * (.82 + .2 * v) + (r() - .5) * .025, v * h + (r() - .5) * .028 - Math.abs(u) * h * .12 * (v > 0 ? 1 : 0), (r() - .5) * .05 + .04 * (1 - 4 * u * u))
  }
  shape.computeVertexNormals()
  const sheet = material.clone() as T.MeshStandardMaterial
  sheet.side = T.DoubleSide
  sheet.flatShading = true
  sheet.roughness = .26
  return place(g, new T.Mesh(shape, sheet), x, y, z)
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

// A coiled nest of fresh noodles: curled loops of strand piled into a low dome.
let loops: { geometry: T.BufferGeometry, material: T.Material } | undefined
function nest(g: T.Object3D, x: number, y: number, z: number, radius: number, seed: number) {
  loops ??= { geometry: new T.TorusGeometry(.019, .0015, 3, 12, Math.PI * 1.5), material: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .65 }) }
  const r = random(seed + 500), mesh = new T.InstancedMesh(loops.geometry, loops.material, 1300), at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < mesh.count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius * .85, top = radius * .95 * (1 - (d / radius) ** 2)
    at.position.set(Math.cos(a) * d, .008 + r() * top, Math.sin(a) * d)
    at.rotation.set(Math.PI / 2 + (r() - .5) * 1.2, (r() - .5) * 1.2, r() * Math.PI * 2)
    at.scale.setScalar(.7 + r() * .6)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.102 + r() * .012, .85, .4 + r() * .18))
  }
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
  const cast = grimy('#4e4738', 72, { flour: .45, dirt: 1.6, rust: true }), bolt = new T.MeshStandardMaterial({ color: '#6a6252', metalness: .7, roughness: .4 }), steel = new T.MeshStandardMaterial({ map: (plaster('#a29d8c', 86, 2.4)).map, metalness: .45, roughness: .55 })
  const dark = new T.MeshStandardMaterial({ color: '#2a2a28', metalness: .6, roughness: .5 })
  // Local +X runs along the rolls towards the open floor, +Z towards the viewer.
  for (const x of [-.52, .52]) {
    place(g, new T.Mesh(new RoundedBoxGeometry(.13, .84, .74, 4, .05), cast), x, .42, 0)
    place(g, new T.Mesh(new RoundedBoxGeometry(.13, .3, .46, 4, .06), cast), x, .98, -.04)
    box(g, [x, .03, 0], [.18, .06, .9], cast)
    for (const [y, z] of [[.82, .2], [1.02, -.02]]) rod(g, [x - .072, y, z], [x + .072, y, z], .038, cast, 16)
  }
  const roll = (y: number, z: number, radius: number, material: T.Material) => rod(g, [-.47, y, z], [.47, y, z], radius, material, 28)
  roll(.72, .14, .105, dark)
  roll(.93, .08, .085, steel)
  roll(.56, -.12, .09, steel)
  for (const [y, z, radius] of [[1.1, .2, .028], [1.0, .31, .024], [.86, .36, .018], [.3, .3, .03]]) roll(y, z, radius, steel)
  // Under the rolls a floured chute, a slanting front rail and the pale end block of the housing.
  const chute = grimy('#7a7360', 96, { flour: .8, dirt: 1.4 })
  box(g, [-.02, .3, .2], [.94, .34, .24], cast)
  const ledge = box(g, [-.02, .43, .38], [.9, .025, .24], chute)
  ledge.rotation.x = .5
  for (const x of [-.46, -.16, .16, .43]) box(g, [x, .45, .39], [.035, .06, .26], cast).rotation.x = .5
  box(g, [-.02, .36, .5], [.96, .06, .035], cast)
  const apronPlate = box(g, [-.02, .27, .52], [.92, .025, .26], grimy('#a49d88', 107, { flour: 1, dirt: 1.2, rust: true }))
  apronPlate.rotation.x = .9
  for (const x of [-.4, -.14, .14, .4]) {
    const seat = place(g, new T.Mesh(new T.TorusGeometry(.019, .006, 8, 16), cast), x, .283, .537)
    seat.rotation.x = -.67
    rod(g, [x, .275, .526], [x, .286, .541], .011, bolt, 6)
  }
  for (let x = -.4; x < .45; x += .14) rod(g, [x, .2, .32], [x, .2, .345], .018, new T.MeshStandardMaterial({ color: '#6a6252', metalness: .7, roughness: .4 }), 8)
  box(g, [0, .12, .46], [.98, .2, .08], cast)
  rod(g, [-.58, .52, .47], [.6, .34, .5], .028, new T.MeshStandardMaterial({ color: '#8f8a7a', metalness: .5, roughness: .42 }), 12)
  // Feed board sloping down into the rolls from behind.
  const board = box(g, [0, .74, -.34], [.98, .04, .52], flour())
  board.rotation.x = .42
  for (const x of [-.49, .49]) box(g, [x, .78, -.34], [.025, .09, .52], reclaimed(1)).rotation.x = .42
  // Bolted bearing caps, adjusting screws with hand wheels, the grooved cutting rolls and flour caked on every ledge.
  const caked = grimy('#cfc8b4', 90, { flour: 1, dirt: .3 })
  for (const s of [-1, 1]) {
    for (const [y, z] of [[.1, .3], [.1, -.3], [.46, .3], [.46, -.3], [.76, .32], [.9, -.2], [1.06, .14]]) rod(g, [s * .57, y, z], [s * .595, y, z], .019, bolt, 6)
    for (const [y, z] of [[.82, .2], [.62, -.14]]) box(g, [s * .585, y, z], [.03, .14, .14], cast)
    rod(g, [s * .52, 1.12, -.02], [s * .52, 1.27, -.02], .016, steel, 8)
    box(g, [s * .52, .847, .24], [.12, .014, .24], caked)
    box(g, [s * .52, .064, .1], [.19, .012, .7], caked)
  }
  for (let i = 0; i < 34; i++) place(g, new T.Mesh(new T.TorusGeometry(.107, .006, 4, 24), dark), -.44 + i * .0267, .72, .14, Math.PI / 2)
  for (const [y, z] of [[.95, .28], [.62, .36]]) rod(g, [-.58, y, z], [.66, y, z], .022, steel, 14)
  box(g, [0, .99, .17], [.92, .018, .1], caked)
  // The long guide pipes that stand out past the frame, their brackets, and the black grooved feed roll below.
  const worn = new T.MeshStandardMaterial({ metalness: .3, roughness: .34, map: canvasMap(256, 512, c => {
    const s = random(95)
    // Round the rod: a long pale line where hands and dough have polished it, shade either side.
    const sheen = c.createLinearGradient(0, 0, 256, 0)
    for (const [at, tone] of [[0, '#77715f'], [.18, '#a8a290'], [.3, '#fffcec'], [.42, '#a49e8c'], [.62, '#6e6856'], [.8, '#98927f'], [1, '#77715f']] as const) sheen.addColorStop(at, tone)
    c.fillStyle = sheen
    c.fillRect(0, 0, 256, 512)
    // Grime in uneven soft patches, drawn out along the rod.
    for (let i = 0; i < 40; i++) {
      c.fillStyle = ['#1c160c18', '#3a2a1416', '#14100a1c'][i % 3]
      c.beginPath()
      c.ellipse(s() * 256, s() * 512, 3 + s() * 20, 10 + s() * s() * 90, 0, 0, Math.PI * 2)
      c.fill()
    }
  }) }), rubber = new T.MeshStandardMaterial({ color: '#171715', roughness: .55, metalness: .3 })
  for (const [y, z, radius, reach] of [[1.04, .43, .032, .6], [.93, .46, .038, .57], [.62, .46, .022, .56]] as const) {
    rod(g, [-.6, y, z], [reach, y - .015, z], radius, worn, 18)
    for (const x of [-.46, -.1, .44]) rod(g, [x, y - .006, z], [x + .05, y - .007, z], radius * 1.35, cast, 18)
    for (const x of [-.53, .53]) box(g, [x, y, (z + .3) / 2], [.04, .05, z - .3 + .05], cast)
    rod(g, [reach - .02, y - .015, z], [reach + .015, y - .016, z], radius * 1.18, worn, 14)
    rod(g, [reach + .015, y - .016, z], [reach + .026, y - .016, z], radius * .4, bolt, 6)
  }
  rod(g, [-.55, .66, .36], [.58, .66, .36], .075, rubber, 24)
  for (let i = 0; i < 38; i++) place(g, new T.Mesh(new T.TorusGeometry(.076, .0055, 4, 20), rubber), -.45 + i * .0245, .66, .36, Math.PI / 2)
  // Flour lying along the top edges of the frame and the housing.
  const dusting = grimy('#b9b3a0', 106, { flour: 1, dirt: .6 })
  for (const x of [-.52, .52]) box(g, [x, 1.132, -.04], [.09, .008, .4], dusting)
  box(g, [.6, 1.014, .3], [.19, .008, .38], dusting)
  // The thick rounded housing at the right end that carries the rod ends.
  const block = grimy('#595140', 101, { flour: .45, dirt: 1.6, rust: true })
  place(g, new T.Mesh(new RoundedBoxGeometry(.2, .58, .4, 8, .09), block), .6, .72, .28)
  for (const y of [.52, .74, .93]) for (const z of [.14, .42]) rod(g, [.7, y, z], [.722, y, z], .016, bolt, 6)
  for (const y of [.66, .9]) rod(g, [.69, y, .42], [.72, y, .42], .035, bolt, 12)
  box(g, [-.3, .14, -.26], [.3, .22, .26], dark)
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
  const pose = (who: ReturnType<typeof person> | Toddler, x: number, z: number, yaw: number, lean: number, nod: number, hands: [number, number, number][]) => {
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
  // The maker ties a paper packet at the table, a cigarette in the corner of the mouth. An older man, about 1.68 m
  // in his flat cap: broad face, thin moustache, greying temples, a floured knit top and pale trousers.
  const maker = person('porter', marks)
  wear(maker, 'maker', 'porter')
  maker.model.scale.setScalar(.99)
  pose(maker, .26, -2.0, -1.95, -.16, -.3, [[.72, .955, -2.24], [.74, .955, -1.97]])
  tag(maker.model, 'shop-noodle-maker').userData.live = true
  // Eyes lowered to the work.
  maker.model.traverse(part => {
    if (part instanceof T.Mesh && part.morphTargetDictionary && 'blink' in part.morphTargetDictionary) part.morphTargetInfluences![part.morphTargetDictionary.blink] = .16
  })
  const parcel = place(g, new T.Mesh(new RoundedBoxGeometry(.15, .1, .2, 4, .045), plaster('#a67f4e', 76, .5)), .76, .945, -2.1, .2)
  tag(parcel, 'shop-noodle-packets')
  // A child helping at the back bench, about 1.2 m.
  const helper = helperWoman() as unknown as ReturnType<typeof person>
  tag(helper.model, 'shop-noodle-helper').userData.live = true
  pose(helper, -1.02, -3.55, 1.75, -.16, -.2, [[-1.34, .865, -3.45], [-1.34, .865, -3.67]])
  // The child standing at the corner of the table, the photograph's foreground.
  const child = toddler()
  tag(child.model, 'shop-noodle-child').userData.live = true
  child.bones.head.rotation.set(0, .5, -.07, 'YXZ')
  child.model.scale.setScalar(1.045)
  pose(child, -.06, -.93, 2.3, -.05, -.16, [[.27, .49, -.86], [-.17, .42, -.93]])
  // The reaching solve twists a shoulder this short and padded, so the arms are swung out directly.
  child.bones.armL.rotation.set(.3, 0, -.5)
  child.bones.elbowL.rotation.set(.45, 0, 0)
  child.bones.armR.rotation.set(.06, 0, .14)
  child.bones.elbowR.rotation.set(.25, 0, 0)

  // These three figures stay at the bench. One generous envelope per figure
  // covers their reach and facial poses, including in reflection cameras.
  for (const { model } of [maker, helper, child]) {
    model.updateWorldMatrix(true, true)
    const bounds = new T.Sphere(new T.Vector3(0, .9, 0), 1.65).applyMatrix4(model.matrixWorld)
    model.traverse(part => {
      if (!(part instanceof T.SkinnedMesh)) return
      part.boundingSphere = bounds.clone().applyMatrix4(part.matrixWorld.clone().invert())
      part.frustumCulled = true
    })
  }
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

// Old limewashed plaster: mottled, flaking to a paler coat, soot coming down and damp and flour below.
function limewash(seed: number, tone: string, dark: number) {
  return new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(1024, 512, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 1024, 512)
    const cloud = (color: string, x: number, y: number, reach: number) => {
      const fill = c.createRadialGradient(x, y, 0, x, y, reach)
      fill.addColorStop(0, color)
      fill.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fill
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 260; i++) cloud(['#2e2a1c50', '#c8c8a040', '#5a5c4050', '#3a2c1840'][i % 4], r() * 1024, r() * 512, 14 + r() * r() * 110)
    // Paler coats and damp showing through in soft broken clumps.
    for (let i = 0; i < 40; i++) {
      const x = r() * 1024, y = 90 + r() * 380, reach = 10 + r() * 34, color = i % 3 ? '#b4b89048' : '#2a2c1c70'
      for (let k = 0; k < 9; k++) cloud(color, x + (r() - .5) * reach * 2, y + (r() - .5) * reach, reach * (.3 + r() * .6))
    }
    // Broad soot and damp patches running down from the loft.
    for (let i = 0; i < 16; i++) {
      const x = r() * 1024, y = r() * 200, reach = 40 + r() * 90
      for (let k = 0; k < 5; k++) cloud('#0e0b0660', x + (r() - .5) * reach, y + k * reach * .4, reach * (1 - k * .12))
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? '#e8e0c01c' : '#100c0628'
      c.fillRect(r() * 1024, r() * 512, 1 + r() * 3, 1 + r() * 3)
    }
    // Where the limewash has peeled away, a pale green white coat shows in large ragged patches.
    for (let i = 0; i < 16; i++) {
      const x = r() * 1024, y = 150 + r() * 280, reach = 18 + r() * 52
      cloud('#15100848', x, y, reach * 1.7)
      for (let k = 0; k < 260; k++) {
        const a = r() * Math.PI * 2, d = r() ** 1.6 * reach, px = x + Math.cos(a) * d * 1.4, py = y + Math.sin(a) * d * .8, size = 1 + (1 - d / reach) * r() * 9
        c.fillStyle = k % 6 ? '#98a084' : '#57533e'
        c.globalAlpha = .4
        c.beginPath()
        c.moveTo(px - size, py + (r() - .5) * size)
        c.lineTo(px + (r() - .5) * size, py - size * r())
        c.lineTo(px + size * r(), py + (r() - .5) * size)
        c.lineTo(px + (r() - .5) * size, py + size * r())
        c.fill()
      }
      c.globalAlpha = 1
    }
    const soot = c.createLinearGradient(0, 0, 0, 260)
    soot.addColorStop(0, '#0a0804d0')
    soot.addColorStop(1, '#0a080400')
    c.fillStyle = soot
    c.fillRect(0, 0, 1024, 260)
    c.fillStyle = 'rgba(12,9,4,' + dark * .6 + ')'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 40; i++) cloud('#cfc6a850', r() * 1024, 470 + r() * 60, 20 + r() * 70)
  }) })
}

// Trodden concrete under flour paste and grease: broad soft mottling, cracks and pale drifts, no white noise.
function concrete(seed: number, tone: string) {
  const map = canvasMap(1024, 1024, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 900; i++) {
      const x = r() * 1024, y = r() * 1024, reach = 8 + r() * r() * 110
      const color = ['#14100860', '#b8ac8c40', '#2a1c0c58', '#d8d0b82c'][i % 4]
      const fill = c.createRadialGradient(x, y, 0, x, y, reach)
      fill.addColorStop(0, color)
      fill.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fill
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = i % 3 ? '#0c080440' : '#e0d8bc38'
      c.fillRect(r() * 1024, r() * 1024, 1 + r() * 4, 1 + r() * 4)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .92 })
}

export function noodleWorks(): Shop {
  const g = new T.Group(), r = random(808), wood = reclaimed(2), dim = plaster('#8c8a62', 75, 2.8), iron = aged('#3b372e')
  const W = 4.0, D = 5.2, H = 2.7
  const said = sections(g)
  shell(g, W, D, H, dim)
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), flourFloor()), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
  // The floor of the photograph is dark, trodden flour and scraps, not fresh powder.
  ;(floor.material as T.MeshStandardMaterial).color.set('#8a8172')
  const fixed = g.children.length
  floor.material = (floor.material as T.MeshStandardMaterial).clone()
  ;(floor.material as T.MeshStandardMaterial).color.set('#8a785a')
  const trodden = floor.material as T.Material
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

  const line = place(g, new T.Group(), -1.05, 0, -1.55, .06)
  line.scale.y = .9
  roller(line)
  said('shop-noodle-roller')

  // The wrapping table: a steel rimmed top, deep in flour, on a heavy frame.
  const tx = 1.04, tz = -2.18, tw = 1.44, td = 1.14
  box(g, [tx, .845, tz], [tw, .05, td], wood)
  box(g, [tx, .873, tz], [tw - .05, .008, td - .05], flour())
  for (const s of [-1, 1]) {
    if (s < 0) box(g, [tx, .89, tz + s * (td / 2 - .012)], [tw, .045, .025], iron)
    box(g, [tx + s * (tw / 2 - .012), .89, tz], [.025, .045, td], iron)
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, [tx + x * (tw / 2 - .05), .42, tz + z * (td / 2 - .05)], [.07, .84, .07], iron)
  box(g, [tx, .3, tz], [tw - .12, .035, td - .12], wood)
  said('shop-noodle-bench')
  said('shop-noodle-heap')
  box(g, [tx - tw / 2 - .005, .79, tz], [.03, .11, td], iron)
  for (let i = 0; i < 260; i++) box(g, [tx + (r() - .5) * (tw - .1), .879, tz + (r() - .5) * (td - .1)], [.004 + r() * .014, .002, .004 + r() * .012], i % 3 ? '#d5cdb4' : '#c89a44')
  said('shop-noodle-bench')
  for (let i = 0; i < 9; i++) bag(g, (i % 2 ? 1 : -1) * (1.45 + r() * .2), 0, -.5 - r() * 2.6 - (i % 2 ? 1.2 : 0), .07 + r() * .06, .08 + r() * .14, ['#b9b4a6', '#54584a', '#8a7450'][i % 3], 200 + i)
  for (let i = 0; i < 5; i++) bag(g, .5 + r() * 1.1, .33, tz - .3 + r() * .6, .11 + r() * .05, .16 + r() * .14, ['#c9c4b4', '#8a7450', '#4a5244'][i % 3], 220 + i)
  bag(g, .5, .9, -2.62, .12, .16, '#cfc9ba', 231)
  bag(g, .86, .9, -2.62, .13, .1, '#c9c6ba', 232)
  said('shop-noodle-cartons')
  drum(g, .72, .9, -2.42, .11, .1, glossy({ color: '#b4b6ae' }, .4), iron)
  // A white slatted basket on a carton at the back of the table.
  const white = new T.MeshStandardMaterial({ color: '#dedbd0', roughness: .5 })
  for (const [w, d, y] of [[.5, .32, .888], [.54, .36, 1.035]] as const) {
    for (const s of [-1, 1]) {
      box(g, [1.02, y, -2.42 + s * d / 2], [w, .016, .012], white)
      box(g, [1.02 + s * w / 2, y, -2.42], [.012, .016, d], white)
    }
  }
  for (let i = 0; i <= 14; i++) for (const s of [-1, 1]) rod(g, [.78 + i * .034, .888, -2.42 + s * .165], [.77 + i * .036, 1.035, -2.42 + s * .178], .005, white, 5)
  for (let i = 0; i < 14; i++) box(g, [.84 + r() * .36, .93 + r() * .08, -2.46 + r() * .1], [.05 + r() * .12, .02 + r() * .05, .06 + r() * .08], ['#b9b4a2', '#8a3226', '#566048', '#a8905c'][i % 4]).rotation.set(r() - .5, r() * 2, r() - .5)

  // Cartons, sacking and a yellow bag heaped against the right wall behind the table.
  const card = [grimy('#8a6c46', 78, { carton: true, flour: .55, dirt: .8 }), grimy('#6e5434', 79, { carton: true, flour: .35, dirt: 1 }), grimy('#9c8460', 80, { carton: true, flour: .7, dirt: .6 })]
  for (const [x, y, z, w, h, d] of [[1.55, .0, -2.85, .46, .55, .4], [1.55, .55, -2.82, .42, .5, .36], [1.2, .0, -2.9, .26, .42, .3], [1.6, .0, -3.35, .36, .7, .4]] as const)
    box(g, [x, y + h / 2, z], [w, h, d], card[Math.round(x * 7 + y * 3) % 3]).rotation.y = (r() - .5) * .2
  // Rubbish, rags and boxed stock packed to the ceiling along the right wall.
  for (const shelf of [1.52, 2.07]) {
    for (let z = -3.0; z > -4.7;) {
      const w = .16 + r() * .3, h = .1 + r() * .22, c = card[Math.floor(r() * 3)]
      box(g, [1.66, shelf + h / 2, z - w / 2], [.2 + r() * .08, h, w], c).rotation.y = (r() - .5) * .16
      if (r() < .5) box(g, [1.67, shelf + h + .03 + r() * .02, z - w / 2], [.2, .05 + r() * .08, w * .8], r() < .5 ? c : grimy('#6a6250', 87, { dirt: 1, flour: .4 })).rotation.set((r() - .5) * .2, (r() - .5) * .4, (r() - .5) * .14)
      z -= w + .02 + r() * .05
    }
  }
  for (const y of [1.5, 2.05]) box(g, [1.66, y, -3.9], [.28, .035, 1.9], wood)
  // Tins, bottles, sacking and a second stack of cartons across the back.
  for (const [x, y, w, h] of [[.82, 0, .46, .5], [.84, .5, .4, .36], [.8, .86, .34, .3], [-.62, 0, .46, .44], [-.6, .44, .36, .34]] as const)
    box(g, [x, y + h / 2, -4.85], [w, h, .4], card[Math.round(x * 5 + y * 7 + 9) % 3]).rotation.y = (r() - .5) * .16
  // A plank on two wall brackets carries them.
  box(g, [.32, 1.518, -4.9], [1.08, .03, .24], '#6e5236')
  for (const x of [-.15, .79]) rod(g, [x, 1.36, -5], [x, 1.51, -4.82], .012, iron, 8)
  for (let i = 0; i < 16; i++) drum(g, -.14 + r() * .9, 1.53, -4.8 + r() * .2, .025 + r() * .035, .06 + r() * .16, tin(['#8a8676', '#5a3426', '#39463a', '#6a5a3a'][i % 4]), iron)
  // The printed carton beside the maker.
  place(g, label('\u{5148}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .82, -4.075)
  place(g, label('\u{65bd}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .68, -4.075)
  bag(g, 1.2, .42, -2.9, .11, .2, '#b9b6a8', 14)
  box(g, [1.6, 1.52, -3.0], [.32, .3, .26], plaster('#8a8266', 81, 2))
  for (const z of [-2.9, -3.1]) wire(g, [[1.6, 1.66, z], [1.74, 2.1, z]], .005, '#17140f')

  said('shop-noodle-cartons')
  // The back bench, stacked cartons with plastic bags and the enamelled yellow cabinet.
  for (const [x, y, w, h] of [[-.05, .0, .5, .48], [-.02, .48, .46, .42], [.45, .0, .4, .62]] as const) box(g, [x, y + h / 2, -4.3], [w, h, .42], card[Math.round(x * 11 + y * 5 + 6) % 3])
  box(g, [.02, .92, -4.3], [.66, .035, .48], iron)
  for (const [x, c, s] of [[-.18, '#c4607a', 31], [.08, '#cfd0c4', 32], [.26, '#d8d6cc', 33]] as const) bag(g, x, .94, -4.2, .09, .12, c, s)
  said('shop-noodle-stock')
  // Where the helper works: a trough on a bench along the left wall.
  box(g, [-1.42, .76, -3.55], [.62, .06, .9], wood)
  for (const z of [-3.95, -3.15]) for (const x of [-1.68, -1.16]) box(g, [x, .37, z], [.06, .74, .06], iron)
  box(g, [-1.42, .82, -3.55], [.52, .07, .74], iron)
  box(g, [-1.42, .856, -3.55], [.46, .012, .68], flour())
  heap(g, -1.42, .865, -3.55, .18, .26, .06, 500, 4)

  said('shop-dough-trough')
  // A rack of slatted trays along the left wall, noodles coiled in nests to dry.
  const rz = -4.4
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

  said('shop-noodle-cartons')
  // The wall fan on the loft post, folded sacking, hanging cloths and pinned red paper.
  const fan = wallFan()
  place(g, fan, .12, 1.78, -4.9)
  box(g, [.12, 1.35, -5.02], [.07, 2.7, .1], iron)
  for (let i = 0; i < 12; i++) {
    const fold = box(g, [-.52 + (r() - .5) * .14, 1.48 + i * .032, -4.55 + (r() - .5) * .1], [.62 - i * .02, .034, .4], ['#4a4638', '#35332a', '#6a6250'][i % 3])
    fold.rotation.set((r() - .5) * .2, (r() - .5) * .5, (r() - .5) * .18)
  }
  tag(place(g, label('\u{798f}', .16, .2, '#8c2418', '#d8b060', 41), .55, 1.72, -5.195), 'shop-noodle-fuk')

  said('shop-noodle-workroom')
  // The desk corner by the door: telephones on stacked account books, an abacus and a floured kettle.
  const dx = 1.48, dz = -.45
  box(g, [dx, .74, dz], [.56, .04, .86], wood)
  for (const z of [-.38, .38]) for (const x of [-.23, .23]) box(g, [dx + x, .36, dz + z], [.05, .72, .05], wood)
  const books = plaster('#8a6e48', 84, 1.6)
  const rotary = rotaryPhone()
  for (const [z, n] of [[-.2, 6], [.1, 5]] as const) {
    for (let i = 0; i < n; i++) box(g, [dx + .08 + (r() - .5) * .02, .777 + i * .034, dz + z], [.26, .03, .24], books).rotation.y = (r() - .5) * .16
    said('shop-account-books')
    if (z < 0) {
      telephone(g, dx + .06, .762 + n * .034, dz + z, true)
      said('shop-black-telephones')
    } else {
      const ledgerTop = .777 + (n - 1) * .034 + .015
      rotary.position.set(dx + .08, ledgerTop, dz + z)
      rotary.rotation.y = -.21
      g.add(tag(rotary, 'shop-black-telephones'))
    }
  }
  box(g, [dx - .17, .775, dz], [.14, .025, .4], '#241a10')
  for (let i = 0; i < 11; i++) {
    rod(g, [dx - .23, .79, dz - .16 + i * .032], [dx - .11, .79, dz - .16 + i * .032], .002, '#8a6a3a', 5)
    for (const x of [-.21, -.18, -.15, -.125]) drum(g, dx + x, .783, dz - .16 + i * .032, .011, .014, wood, wood)
  }
  said('shop-abacus')
  // Flour has greyed the metal.
  place(g, kettle('#b9b3a2'), dx + .08, .788, dz + .34, .9)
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
  // The table runs forward to the child's corner: a deep front rim, two legs and a brace.
  const rim = grimy('#3a2e1e', 97, { flour: .3, dirt: 1.8, rust: true }), pale = grimy('#bdb6a0', 98, { flour: 1, dirt: .9 })
  const edge = new T.MeshStandardMaterial({ map: grimy('#77705e', 103, { flour: .6, dirt: 1.5, rust: true }).map, metalness: .6, roughness: .4 })
  const board = flour().clone()
  board.color.set('#b7a888')
  box(g, [1.14, .845, -1.23], [1.64, .05, .76], wood)
  box(g, [1.14, .873, -1.23], [1.6, .008, .74], board)
  box(g, [1.14, .815, -.855], [1.66, .13, .045], rim)
  box(g, [1.14, .886, -.855], [1.66, .02, .06], edge)
  box(g, [1.14, .752, -.832], [1.66, .022, .02], edge)
  for (let x = .4; x < 1.9; x += .17) rod(g, [x, .816, -.833], [x, .816, -.826], .008, edge, 6)
  box(g, [.33, .815, -1.24], [.04, .13, .76], rim)
  box(g, [.33, .886, -1.24], [.055, .02, .76], edge)
  for (const x of [.36, 1.93]) box(g, [x, .4, -.9], [.065, .8, .065], rim)
  box(g, [1.16, .5, -1.32], [1.55, .55, .02], grimy('#221b12', 104, { dirt: 1.5, flour: .15 }))
  rod(g, [.37, .76, -.9], [.62, .18, -1.2], .016, iron, 8)
  box(g, [1.16, .22, -1.2], [1.5, .03, .5], wood)
  for (let i = 0; i < 150; i++) box(g, [.4 + r() * 1.5, .879, -.9 - r() * .7], [.004 + r() * .014, .002, .004 + r() * .012], i % 3 ? '#d5cdb4' : '#c89a44')
  said('shop-noodle-bench')
  // Noodles piled in one long mound at the front left.
  for (const [x, z, rad, seed] of [[.45, -.99, .085, 1], [.59, -.97, .1, 2], [.53, -1.14, .09, 3]] as const) nest(g, x, .878, z, rad, seed)
  heap(g, .62, .878, -1.0, .2, .11, .05, 900, 1)
  heap(g, .78, .878, -.96, .11, .08, .03, 300, 7)
  heap(g, 1.45, .878, -1.05, .2, .11, .025, 260, 9)
  said('shop-noodle-heap')
  // Parcels of crumpled brown paper tied with straw string, the ball of string and scissors.
  const creased = plaster('#a67d46', 77, .5).clone(), twine = new T.MeshStandardMaterial({ color: '#d8bc72', roughness: .6 })
  for (const [x, z, w, h, d, turn] of [[.82, -1.15, .2, .12, .15, .25], [1.09, -1.11, .2, .12, .15, -.35], [1.38, -1.22, .24, .12, .18, .35], [1.34, -1.7, .22, .1, .17, .1]] as const) {
    const shape = new T.BoxGeometry(w, h, d, 5, 3, 4), at = shape.attributes.position
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), edge = 1 - .16 * Math.max(0, Math.abs(px / w) + Math.abs(py / h) - .55) - .12 * Math.max(0, Math.abs(pz / d) + Math.abs(py / h) - .6), end = Math.abs(px / w) * 2, k = 1 + .11 * Math.abs(Math.sin(px * 53 + pz * 71 + py * 40)) - .05 + .06 * Math.sin(pz * 97 - px * 61) - .22 * end ** 5
      at.setXYZ(i, px * (1 + (k - 1) * .5), py * k * edge, pz * k * edge)
    }
    shape.computeVertexNormals()
    const packet = place(g, new T.Mesh(shape, creased), x, .878 + h / 2, z, turn)
    for (const [axis, at2] of [['x', -.18], ['x', .2], ['z', 0]] as const) {
      const a = axis === 'x' ? at2 * w : 0, hw = h / 2 + .009
      wire(packet, axis === 'x' ? [[a, -hw * .7, -d / 2 - .004], [a, hw, -d * .3], [a, hw + .004, 0], [a, hw, d * .3], [a, -hw * .7, d / 2 + .004]] : [[-w / 2 - .004, -hw * .7, 0], [-w * .3, hw, 0], [0, hw + .006, 0], [w * .3, hw, 0], [w / 2 + .004, -hw * .7, 0]], .0035, '#e4c887')
    }
  }
  creased.flatShading = true
  const winding = canvasMap(128, 128, c => {
    c.fillStyle = '#d29a3e'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 110; i++) {
      c.strokeStyle = i % 2 ? '#f6d68c' : '#a06c22'
      c.beginPath()
      c.moveTo(0, i * 2 - 40)
      c.lineTo(128, i * 2 - 8 - (i % 7) * 3)
      c.stroke()
    }
  })
  const twined = glossy({ map: winding }, .12)
  // A ball of straw string, wound tall, with a small dark hollow.
  const barrel = new T.LatheGeometry([[.001, -.064], [.05, -.063], [.064, -.052], [.067, -.02], [.067, .03], [.062, .055], [.048, .065], [.016, .068], [.012, .052]].map(([x, y]) => new T.Vector2(x, y)), 40), coil = barrel.attributes.position
  for (let i = 0; i < coil.count; i++) {
    const k = 1 + .035 * Math.sin(coil.getY(i) * 520 + Math.atan2(coil.getZ(i), coil.getX(i)) * 3)
    coil.setXYZ(i, coil.getX(i) * k, coil.getY(i), coil.getZ(i) * k)
  }
  barrel.computeVertexNormals()
  place(g, new T.Mesh(barrel, twined), .94, .942, -.91)
  place(g, new T.Mesh(new T.CircleGeometry(.014, 16), new T.MeshStandardMaterial({ color: '#2a1c08', roughness: 1 })), .94, .942, -.8395)
  place(g, new T.Mesh(new T.TorusGeometry(.017, .0045, 8, 20), twined), .94, .942, -.841)
  for (const k of [-1, 1]) rod(g, [1.14, .883, -1.24 + k * .012], [1.27, .883, -1.22 - k * .02], .005, '#77786f', 6)
  said('shop-noodle-packets')
  // Beside the basket: newspaper, a brown carton and the folded yellow bag with its cane handle.
  const newsprint = canvasMap(128, 128, c => {
    c.fillStyle = '#c8c4b4'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#3a3830'
    for (let y = 8; y < 128; y += 7) for (let x = 4; x < 120; x += 9) c.fillRect(x, y, 4 + (x * y) % 5, 2)
  })
  const paperSheet = new T.MeshStandardMaterial({ map: newsprint, roughness: .9, side: T.DoubleSide, flatShading: true })
  for (const [x, y, z, turn, tip] of [[1.12, 1.05, -2.45, .3, -.9], [1.34, 1.07, -2.5, -.4, -1.1], [1.24, 1.0, -2.36, .1, -.5]] as const) {
    const shape = new T.PlaneGeometry(.24, .17, 7, 5), at = shape.attributes.position
    for (let i = 0; i < at.count; i++) at.setZ(i, .022 * Math.sin(at.getX(i) * 47 + x * 9) * Math.cos(at.getY(i) * 39))
    shape.computeVertexNormals()
    place(g, new T.Mesh(shape, paperSheet), x, y, z, turn).rotation.x = tip
  }
  drum(g, 1.04, .878, -2.6, .03, .22, tin('#8a8676'), tin('#8a8676'))
  const green = new T.MeshStandardMaterial({ color: '#1f8a3c', roughness: .12, metalness: .15 })
  const film = new T.LatheGeometry([[.002, 0], [.034, .004], [.032, .08], [.028, .17], [.048, .27], [.072, .35], [.05, .34], [.02, .3]].map(([x, y]) => new T.Vector2(x, y)), 26), skin2 = film.attributes.position
  for (let i = 0; i < skin2.count; i++) {
    const x = skin2.getX(i), y = skin2.getY(i), z = skin2.getZ(i), turn = Math.atan2(z, x), k = 1 + .2 * Math.sin(turn * 3 + y * 17) * Math.min(1, y * 6)
    skin2.setXYZ(i, x * k, y + .02 * Math.sin(turn * 2) * (y > .25 ? 1 : 0), z * k * .6)
  }
  film.computeVertexNormals()
  green.side = T.DoubleSide
  place(g, new T.Mesh(film, green), 1.27, 1.0, -2.55).rotation.z = -.12
  box(g, [1.73, .985, -2.45], [.46, .21, .34], grimy('#8a6a42', 99, { carton: true, flour: .3, dirt: .7 }))
  const yellow = new T.MeshStandardMaterial({ color: '#c9a812', roughness: .45 })
  // The outline is traced from the photograph at this depth: a flap at the left, a high soft shoulder, a low right end.
  const traced = new T.SplineCurve([[1.54, 1.085], [1.47, 1.225], [1.55, 1.215], [1.66, 1.315], [1.74, 1.35], [1.84, 1.325], [1.92, 1.22], [1.975, 1.095]].map(([x, y]) => new T.Vector2(x, y)))
  const folded = new T.ExtrudeGeometry(new T.Shape([...traced.getPoints(48), new T.Vector2(1.76, 1.08)]), { depth: .05, bevelThickness: .03, bevelSize: .012, bevelSegments: 5, curveSegments: 12 })
  const skin = folded.attributes.position
  for (let i = 0; i < skin.count; i++) {
    const x = skin.getX(i), y = skin.getY(i)
    skin.setZ(i, skin.getZ(i) * (1.5 - (y - 1.08) * 3) + .018 * Math.sin(x * 31 - y * 23) + .008 * Math.sin(x * 12 + y * 55))
  }
  folded.computeVertexNormals()
  place(g, new T.Mesh(folded, yellow), 0, 0, -2.47)
  wire(g, [[1.49, 1.22, -2.39], [1.6, 1.255, -2.37], [1.72, 1.29, -2.38], [1.9, 1.21, -2.4]], .009, '#d8b824')
  place(g, new T.Mesh(new T.TorusGeometry(.105, .008, 8, 30, Math.PI), new T.MeshStandardMaterial({ color: '#9a7a3a', roughness: .5 })), 1.7, 1.2, -2.34, -.05)
  said('shop-noodle-stock')
  // Cartons behind the child, a printed one on top carrying a tray of bags and a bottle.
  const printed = grimy('#a4875a', 78, { carton: true, flour: .25, dirt: .7 })
  box(g, [-.5, .145, -2.6], [.4, .29, .34], grimy('#8a6c46', 79, { carton: true, flour: .25, dirt: .9 }))
  box(g, [-.07, .145, -2.62], [.3, .29, .3], printed)
  box(g, [-.29, .51, -2.6], [.68, .44, .36], printed)
  const face = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(512, 336, c => {
    const s = random(61)
    c.fillStyle = '#b09264'
    c.fillRect(0, 0, 512, 336)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#4a301814' : '#e8d8b012'
      c.fillRect(s() * 512, s() * 336, 2 + s() * 30, 2 + s() * 14)
    }
    c.strokeStyle = c.fillStyle = '#7c2418'
    c.lineWidth = 6
    c.strokeRect(24, 24, 464, 288)
    c.font = 'bold 74px serif'
    c.fillText('\u{5148}', 392, 110)
    c.fillText('\u{65bd}', 392, 196)
    c.font = 'bold 34px sans-serif'
    c.fillText('FRAGILE  24 x 1', 46, 280)
    for (const x of [60, 130]) {
      c.beginPath()
      c.arc(x, 90, 30, 0, Math.PI)
      c.fill()
      c.fillRect(x - 4, 118, 8, 46)
      c.fillRect(x - 24, 162, 48, 7)
    }
    c.fillStyle = '#d8c49a70'
    c.fillRect(228, 0, 56, 336)
  }) })
  place(g, new T.Mesh(new T.PlaneGeometry(.66, .42), face), -.29, .51, -2.418)
  box(g, [-.29, .745, -2.6], [.7, .03, .36], '#1c1a16')
  for (const [x, color, seed] of [[-.52, '#d4587a', 7], [-.33, '#dcdad2', 9], [-.16, '#cfccc0', 12]] as const) {
    const skin = new T.MeshStandardMaterial({ color, roughness: .34 })
    const up = seed === 7 ? 0 : .11, deep = seed === 7 ? -2.54 : -2.64
    slump(g, x, .76 + up, deep, .105, .1, .09, skin, seed)
    slump(g, x + .02, .93 + up, deep, .022, .026, .02, skin, seed + 1)
    if (up) box(g, [x, .815, deep], [.16, .11, .14], grimy('#8a6c46', 112, { carton: true, flour: .3, dirt: .9 }))
  }
  for (const [x, c] of [[-.47, '#d4587a'], [-.1, '#e4e0d4']] as const) for (const k of [-1, 1]) wire(g, [[x, .9, -2.6], [x + k * .03, .94, -2.6], [x + k * .055, .925, -2.59]], .008, c)
  for (let i = 0; i < 10; i++) {
    const s = random(i + 3100), at = (): [number, number, number] => [-.4 + s() * .24, .765 + s() * .13, -2.5 + s() * .08]
    wire(g, [at(), at(), at(), at()], .0035, i % 5 === 4 ? '#1c241c' : '#2f8a44')
  }
  said('shop-noodle-cartons')
  // The tall stained yellow cabinet, on cartons.
  const stained = (seed: number) => new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(256, 256, c => {
    const s = random(seed)
    c.fillStyle = '#b08a2a'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1100; i++) {
      const edge = i % 4, x = edge === 1 ? s() ** 3 * 50 : edge === 2 ? 256 - s() ** 3 * 50 : s() * 256, y = edge === 0 ? 256 - s() ** 2 * 90 : edge === 3 ? s() ** 3 * 60 : s() * 256
      c.fillStyle = ['#2a150690', '#5a2a0c70', '#1a120870', '#d8c47830'][Math.floor(s() * 4)]
      c.beginPath()
      c.ellipse(x, y, 1 + s() * s() * 15, 1 + s() * s() * 11, s() * 3, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 24; i++) {
      c.fillStyle = '#2a170845'
      c.fillRect(s() * 256, s() * 200, 1 + s() * 5, 20 + s() * 90)
    }
  }) })
  const enamelled = stained(82)
  box(g, [-.16, .29, -3.34], [.66, .58, .38], grimy('#6e5434', 79, { carton: true, flour: .35, dirt: 1 }))
  box(g, [-.16, .93, -3.34], [.74, .7, .4], enamelled)
  box(g, [-.29, .93, -3.136], [.44, .62, .008], stained(83))
  box(g, [.07, .93, -3.136], [.012, .66, .012], iron)
  for (let i = 0; i < 4; i++) drum(g, -.4 + i * .15, 1.28, -3.3, .035, .05 + r() * .04, tin(['#c8c4b4', '#7a8a7a', '#9a5a3a'][i % 3]), iron)
  said('shop-noodle-stock')
  // Flour sacks on a raised board to the helper's left, with pale boards leaning on the wall beside them.
  box(g, [-1.58, .78, -2.82], [.72, .06, .48], wood)
  for (const x of [-1.9, -1.26]) for (const z of [-3.02, -2.62]) box(g, [x, .38, z], [.06, .76, .06], iron)
  place(g, sackStack(5, 3, .62, .42), -1.56, .81, -2.82, .08).scale.setScalar(.91)
  const worked = grimy('#7c6242', 111, { flour: .8, dirt: 2.6, rust: true })
  box(g, [-1.55, .82, -2.35], [.62, .018, .3], worked).rotation.set(.75, .1, -.06)
  const tinned = new T.MeshStandardMaterial({ map: grimy('#8db090', 102, { dirt: 1.3, flour: .2, rust: true }).map, metalness: .35, roughness: .3 })
  const can = new RoundedBoxGeometry(.18, .22, .07, 4, .012), dent = can.attributes.position
  for (let i = 0; i < dent.count; i++) dent.setZ(i, dent.getZ(i) - (dent.getZ(i) > 0 ? .018 * Math.max(0, 1 - Math.hypot(dent.getX(i) - .02, dent.getY(i) + .03) / .09) : 0))
  can.computeVertexNormals()
  place(g, new T.Mesh(can, tinned), -1.2, 1.04, -2.52).rotation.set(-.15, .25, .08)
  for (const y of [-.1, .1]) box(g, [-1.2, 1.04 + y, -2.5], [.19, .012, .078], iron).rotation.set(-.15, .25, .08)
  box(g, [-1.2, .9, -2.55], [.22, .05, .12], iron)
  place(g, sackStack(2, 8, .62, .4), -1.58, 0, -2.82, -.1)
  said('shop-flour-sacks')
  box(g, [-1.93, 1.12, -2.3], [.03, .62, .44], pale)
  box(g, [-1.928, .84, -2.3], [.031, .06, .442], worked).rotation.x = .12
  box(g, [-1.9, .96, -1.9], [.03, .34, .8], pale).rotation.x = -.08
  // The loft's front beam running back from above the machine.
  const printed0 = grimy('#8a6c46', 108, { carton: true, flour: .3, dirt: .8 })
  const timber = grimy('#54432a', 100, { flour: .35, dirt: 1.6 })
  box(g, [-.63, 2.08, -3.15], [.15, .19, 2.56], timber).rotation.y = -.21
  const soot = grimy('#1e1810', 105, { dirt: 2, flour: .12 })
  for (let i = 0; i < 6; i++) box(g, [-1.32 + i * .012, 2.19 + (i % 2) * .006, -1.82 - i * .165], [1.0, .035, .15], soot)
  for (const z of [-1.9, -2.45]) box(g, [-1.3, 2.13, z], [1.05, .08, .09], soot)
  const cloth = new T.MeshStandardMaterial({ color: '#4e4636', roughness: 1, side: T.DoubleSide })
  for (const [x, z, turn] of [[-.78, -2.15, .4], [-.7, -2.45, -.6], [-.62, -2.75, .2]] as const) {
    const rag = new T.PlaneGeometry(.26, .18, 8, 6), hang = rag.attributes.position
    for (let i = 0; i < hang.count; i++) {
      const u = hang.getX(i), v = hang.getY(i)
      hang.setXYZ(i, u, .022 * Math.sin(u * 50 + v * 31) - Math.abs(u) ** 2 * 4, v)
    }
    rag.computeVertexNormals()
    place(g, new T.Mesh(rag, cloth), x, 2.19, z, turn)
  }
  box(g, [-.74, 2.27, -2.0], [.3, .2, .26], card[2]).rotation.y = -.3
  slump(g, -.66, 2.14, -2.62, .12, .06, .1, cloth, 21)
  box(g, [-.47, 1.985, -3.3], [.36, .03, .34], timber)
  box(g, [-.45, 2.2, -3.3], [.38, .4, .28], printed0).rotation.y = -.15
  place(g, label('\u{5148}\u{65bd}', .2, .12, '#b0966a', '#7c2418', 64), -.43, 2.15, -3.152, -.15)
  const rag = new T.MeshStandardMaterial({ color: '#6a4a30', roughness: 1, side: T.DoubleSide })
  drape(g, -.53, 2.12, -2.45, .2, .24, rag, 33).rotation.y = .45
  drape(g, -.57, 2.13, -2.7, .14, .17, rag, 36).rotation.y = .7
  wire(g, [[-.66, 2.14, -2.1], [-.5, 1.93, -2.4], [-.48, 2.06, -2.7], [-.54, 1.93, -3.0]], .004, '#a8a290')
  bag(g, -.67, 2.02, -2.25, .09, .14, '#7c7862', 36)
  bag(g, -.58, 2.01, -2.85, .1, .13, '#3a3428', 39)
  wire(g, [[-.9, 2.19, -2.0], [-.68, 2.2, -2.7], [-.5, 2.17, -3.0], [-.46, 1.86, -3.3], [-.45, 2.12, -3.9]], .006, '#b8b4a4')
  wire(g, [[-.8, 2.0, -2.1], [-.62, 1.9, -2.7], [-.55, 1.97, -3.1], [-.4, 1.72, -3.8], [-.36, 2.0, -4.3]], .007, '#15120f')
  wire(g, [[-.74, 2.02, -2.3], [-.5, 1.82, -3.3], [-.34, 1.95, -4.2]], .005, '#8a2c20')
  box(g, [-.5, 2.02, -2.4], [.6, .045, .36], timber)
  box(g, [-.34, 2.17, -2.42], [.3, .26, .3], card[2]).rotation.y = .15
  place(g, label('\u{9152}', .12, .12, '#c0a070', '#8a2418', 91), -.34, 2.17, -2.255, .15)
  for (const [x, z, w, h] of [[-.72, -2.75, .3, .26], [-.56, -3.5, .34, .3]] as const) box(g, [x, 2.135 + h / 2, z], [w, h, .34], card[w > .31 ? 0 : 2]).rotation.y = -.2
  said('shop-noodle-cartons')

  // Hoses, sacking and cans crowding the dark upper wall behind the maker.
  for (let i = 0; i < 9; i++) wire(g, [[-.3 + i * .22, 2.6, -4.6], [-.2 + i * .2, 2.0 + (i % 3) * .14, -4.95], [.1 + i * .17, 1.62 + (i % 4) * .08, -4.9]], .008 + (i % 3) * .004, ['#15120f', '#3a2a18', '#4a5040'][i % 3])
  gather(g)
  said('shop-noodle-workroom')
  // Flour over everything, as in the photograph: floor, walls, machines, table and telephones.
  // Move the rotary with the desk during aisle widening, but keep its
  // photographed flour coat out of the procedural dust pass.
  g.remove(rotary)
  flourDust(g, -.72)
  g.add(rotary)
  // Walls and floor are painted here, after the flour, so they keep their own stains.
  floor.material = concrete(31, '#564c3c')
  const grain = canvasMap(512, 512, c => {
    const s = random(33)
    c.fillStyle = '#655e4e'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = ['#1a160e70', '#a8a08848', '#38322650'][i % 3]
      c.fillRect(s() * 512, s() * 512, 1 + s() * 2, 1 + s() * 2)
    }
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(1.3, 1.3)
  const slab = new T.MeshStandardMaterial({ map: grain, roughness: .92 })
  const chip = random(88)
  const ragged = (cx: number, cz: number, rx: number, rz: number) => Array.from({ length: 34 }, (_, i) => {
    const a = i / 34 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = chip() < .2 ? .82 + chip() * .08 : .97 + chip() * .06
    return new T.Vector2(cx + Math.sign(c) * Math.abs(c) ** .6 * rx * k, -cz + Math.sign(s) * Math.abs(s) ** .6 * rz * k)
  })
  const outline = ragged(-.58, 1.76, .3, .27)
  const upper = place(g, new T.Mesh(new T.ExtrudeGeometry(new T.Shape(ragged(-.68, 1.86, .17, .14)), { depth: .025, bevelThickness: .004, bevelSize: .005, bevelSegments: 1 }), slab), 0, .12, 0)
  upper.rotation.x = Math.PI / 2
  const step = place(g, new T.Mesh(new T.ExtrudeGeometry(new T.Shape(outline), { depth: .065, bevelThickness: .005, bevelSize: .006, bevelSegments: 1 }), slab), 0, .08, 0)
  step.rotation.x = Math.PI / 2
  step.scale.z = 1
  // A ragged, darker first pour shows under the edge of the slab.
  const under = new T.MeshStandardMaterial({ map: grain, color: '#8a6e52', roughness: 1 })
  const jag = Array.from({ length: 46 }, (_, i) => {
    const a = i / 46 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = .9 + chip() * .2
    return new T.Vector2(-.56 + Math.sign(c) * Math.abs(c) ** .6 * .345 * k, -1.74 + Math.sign(s) * Math.abs(s) ** .6 * .31 * k)
  })
  place(g, new T.Mesh(new T.ExtrudeGeometry(new T.Shape(jag), { depth: .028, bevelEnabled: false }), under), 0, .034, 0).rotation.x = Math.PI / 2
  // Wet, dark patches soaked into the top of the step.
  const wet = new T.MeshStandardMaterial({ color: '#0e0b07', roughness: .15, transparent: true, opacity: .55, depthWrite: false })
  for (const [i, [x, z, r]] of ([[-.42, -1.58, .085], [-.34, -1.64, .055], [-.52, -1.55, .045], [-.38, -1.74, .065], [-.66, -1.55, .05]] as const).entries()) {
    const patch = place(g, new T.Mesh(new T.CircleGeometry(r, 11), wet), x, .0925 + i * .0003, z, 0)
    patch.rotation.set(-Math.PI / 2, 0, i * 1.7)
    patch.scale.y = .55
  }
  const grit = new T.IcosahedronGeometry(1, 0), bits = ['#38342a', '#201c16', '#4a4434', '#2e1e14', '#524e40'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  const scatter = random(2000)
  for (let i = 0; i < 1500; i++) {
    const s = scatter, big = s() < .015, size = big ? .009 + s() * .007 : .0022 + s() * .0042
    // Most of it has been kicked up against the foot of the step.
    const heaped = i % 2 === 0, x = heaped ? -.85 + s() * .65 : -1.1 + s() * 1.5, z = heaped ? -1.45 + s() * s() * .2 : -.55 - s() * 2.3
    const high = x < -.3 && z < -1.52 && z > -1.98 ? .094 : .004
    const bit = place(g, new T.Mesh(grit, bits[i % 5]), x, high + size * .3, z, s() * 6)
    bit.scale.set(size * (1 + s()), size * (.3 + s() * .4), size)
  }
  const mud = new T.MeshStandardMaterial({ color: '#14100a', roughness: .2, transparent: true, opacity: .6, depthWrite: false })
  const paper = new T.MeshStandardMaterial({ color: '#4e4636', roughness: .9, side: T.DoubleSide, flatShading: true })
  for (let i = 0; i < 22; i++) {
    const x = -.95 + scatter() * .85, z = -1.3 - scatter() * .55, stain = place(g, new T.Mesh(new T.CircleGeometry(.02 + scatter() * .05, 9), mud), x, i % 2 ? .006 + i * .0001 : .006, z)
    stain.rotation.x = -Math.PI / 2
    stain.scale.y = .4 + scatter() * .5
    const scrap = place(g, new T.Mesh(new T.DodecahedronGeometry(.008 + scatter() * .012, 0).scale(1.3, 1, .35), paper), -.9 + scatter() * .8, .009 + scatter() * .006, -1.26 - scatter() * .2)
    scrap.rotation.set(-Math.PI / 2 + (scatter() - .5) * .5, 0, scatter() * 6)
  }
  for (let i = 0; i < 34; i++) {
    const rock = place(g, new T.Mesh(new T.DodecahedronGeometry(.018 + scatter() * .018, 0).scale(1.5, .6, 1), bits[i % 5]), -.86 + i * .021, .012 + scatter() * .012, -1.375 - scatter() * .035)
    rock.rotation.y = scatter() * 6
  }
  const lump = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 90; i++) {
    const s = scatter, x = -.9 + s() * .75, z = -1.36 - s() * s() * .11, size = .009 + s() * s() * .034
    const chunk = place(g, new T.Mesh(lump, bits[i % 5]), x, size * .5, z, s() * 6)
    chunk.scale.set(size * (.7 + s()), size * (.45 + s() * .5), size * (.7 + s() * .6))
    chunk.rotation.set(s() * 3, s() * 3, s() * 3)
  }
  for (let i = 0; i < 26; i++) {
    const s = random(i + 2600), scrap = new T.PlaneGeometry(.03 + s() * .05, .02 + s() * .035, 3, 2), at = scrap.attributes.position
    for (let k = 0; k < at.count; k++) at.setZ(k, s() * .016)
    scrap.computeVertexNormals()
    const x = -.75 + s() * 1.1, z = -.7 - s() * 1.9
    place(g, new T.Mesh(scrap, bits[[0, 2, 0][i % 3]]), x, x < -.3 && z < -1.52 && z > -1.98 ? .096 : .009, z).rotation.set(-Math.PI / 2, 0, s() * 6)
  }
  said('shop-noodle-workroom')
  for (const [w, x, z, yaw, seed, tone, dark] of [[D, -W / 2 + .008, -D / 2, Math.PI / 2, 71, '#9ca682', .12], [W, 0, -D + .008, 0, 72, '#6c725a', .45], [D, W / 2 - .008, -D / 2, -Math.PI / 2, 73, '#55584a', .7]] as const)
    place(g, new T.Mesh(new T.PlaneGeometry(w, H), limewash(seed, tone, dark)), x, H / 2, z, yaw)
  // Red paper, a blue work cloth, a pipe post and loose cables on the back wall.
  place(g, label('\u{5e73}', .11, .2, '#8c2a1a', '#d8b060', 93), .42, 1.82, -5.18)
  place(g, label('\u{5b89}', .11, .2, '#8c2a1a', '#d8b060', 94), .56, 1.8, -5.18)
  const denim = new T.MeshStandardMaterial({ color: '#33465c', roughness: 1, side: T.DoubleSide })
  for (const [x, y, w, h, material] of [[1.4, 1.74, .16, .46, denim], [1.56, 1.8, .13, .34, new T.MeshStandardMaterial({ color: '#7c7a6c', roughness: 1, side: T.DoubleSide })]] as const) {
    const cloth = new T.PlaneGeometry(w, h, 10, 12), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i), v = at.getY(i), low = .5 - v / h
      at.setXYZ(i, u * (.55 + .45 * low) + .012 * Math.sin(v * 23), v, .025 * Math.sin(u * 90 + v * 7) * low)
    }
    cloth.computeVertexNormals()
    place(g, new T.Mesh(cloth, material), x, y, -5.12)
  }
  const rags = ['#1c2026', '#2a281e', '#171a1e', '#332c20', '#1c2632', '#3a2e22'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, side: T.DoubleSide }))
  for (let i = 0; i < 12; i++) {
    const s = random(i + 3200)
    drape(g, -1.55 + s() * .8, 1.5 + s() * .35, -5.1 + s() * .14, .24 + s() * .24, .3 + s() * .42, rags[i % 6], i + 40).rotation.z = (s() - .5) * .5
  }
  for (let i = 0; i < 9; i++) {
    const s = random(i + 3300)
    wire(g, [[-1.65 + s() * .5, 1.5 + i * .05, -4.98], [-1.2 + s() * .3, 1.2 + s() * .4, -4.94], [-.8 + s() * .4, 1.4 + s() * .5, -5.0]], .006 + s() * .006, '#15120f')
  }
  for (let i = 0; i < 24; i++) {
    const s = random(i + 3400), x = .2 + s() * 1.6, y = 1.25 + s() * 1.05
    rod(g, [x, y + .12, -5.19], [x, y, -5.14], .004, '#14110c', 4)
    drape(g, x, y + .04, -5.13, .1 + s() * .14, .18 + s() * .26, rags[(i * 5 + 1) % 6], i + 70).rotation.z = (s() - .5) * .3
  }
  for (let i = 0; i < 16; i++) {
    const s = random(i + 3500), z = -2.9 - s() * 1.6, y = 1.3 + s() * .9
    drape(g, 1.95, y + .1, z, .16 + s() * .2, .22 + s() * .3, rags[(i + 2) % 6], i + 100).rotation.y = -Math.PI / 2
  }
  // Upper right: stuffed bags and boxes piled on the shelf end.
  for (const [i, [x, y, rx, ry, color]] of ([[-1.4, 1.5, .22, .16, '#1c1e22'], [-1.1, 1.38, .2, .13, '#2a261c'], [-.85, 1.56, .18, .18, '#14171a'], [.35, 1.52, .16, .12, '#241e16'], [.75, 1.42, .2, .15, '#1a2028'], [1.15, 1.55, .15, .2, '#22201a']] as const).entries())
    slump(g, x, y, -5.04, rx, ry, .1, new T.MeshStandardMaterial({ color, roughness: 1 }), i + 120)
  for (const [i, [x, y, z, width, drop, color]] of ([[-1.55, 1.95, -5.08, .2, .5, '#2a2c22'], [-.6, 1.9, -5.08, .24, .42, '#1c2428'], [.55, 1.95, -5.08, .18, .55, '#33281a'], [1.55, 1.9, -5.02, .22, .46, '#24281e']] as const).entries()) {
    const hung = new T.MeshStandardMaterial({ color, roughness: .8, side: T.DoubleSide })
    drape(g, x, y, z, width, drop, hung, 140 + i)
    slump(g, x + .12, y - drop * .8, z, .08, .12, .06, hung, 150 + i)
  }
  const sacking = ['#3a382c', '#6a6450', '#2c3440', '#8a7a40'].map(color => new T.MeshStandardMaterial({ color, roughness: .6 }))
  box(g, [1.74, 1.535, -2.62], [.4, .035, .7], wood)
  for (const [x, y, z, w, h] of [[1.74, 1.68, -2.82, .3, .26], [1.78, 1.66, -2.45, .26, .22]] as const) box(g, [x, y, z], [w, h, .28], grimy('#7a6242', 109, { carton: true, flour: .3, dirt: 1 })).rotation.y = z * .4
  for (const [i, [x, y, z, rad]] of ([[1.74, 1.79, -2.8, .13], [1.8, 1.76, -2.5, .12], [1.68, 1.54, -2.55, .1], [1.82, 1.95, -2.7, .12], [1.78, 2.1, -2.45, .14]] as const).entries()) slump(g, x, y, z, rad, rad * .8, rad, sacking[i % 4], i + 50)
  rod(g, [1.86, 0, -4.9], [1.86, 2.7, -4.9], .035, new T.MeshStandardMaterial({ color: '#4a4636', metalness: .5, roughness: .6 }), 12)
  for (const [i, sag] of [.35, .55, .25].entries()) wire(g, [[-.2 + i * .3, 2.6, -5.14], [.5 + i * .3, 2.55 - sag, -5.1], [1.3 + i * .15, 2.5 - sag * .4, -5.12], [1.86, 2.2 - i * .2, -4.9]], .007, ['#15120f', '#5a2a1c', '#22201a'][i])
  said('shop-noodle-workroom')
  cast(g)

  // Two fluorescent tubes, as in the photograph, and a little fill from the door.
  const lamp = (x: number, y: number, z: number, yaw: number) => {
    const fitting = place(g, new T.Group(), x, y, z, yaw)
    box(fitting, [0, .03, 0], [.92, .04, .08], iron)
    rod(fitting, [-.43, -.008, 0], [.43, -.008, 0], .024, glow('#f4ffe8', 3.4), 12)
    for (const end of [-.445, .445]) box(fitting, [end, -.002, 0], [.04, .06, .06], iron)
  }
  // Each fitting is held: the left one on arms to the wall, the others on straps from the ceiling.
  for (const z of [-2.55, -1.85]) rod(g, [-2, 1.73, z], [-1.7, 1.73, z], .011, iron, 8)
  for (const [x, y, z, yaw] of [[1.62, 2.45, -2.6, Math.PI / 2 - .2], [1.44, 1.9, -2.0, Math.PI / 2]])
    for (const end of [-.35, .35]) rod(g, [x + end * Math.cos(yaw), y + .04, z - end * Math.sin(yaw)], [x + end * Math.cos(yaw), H, z - end * Math.sin(yaw)], .007, iron, 8)
  lamp(-1.7, 1.7, -2.2, Math.PI / 2)
  lamp(1.62, 2.45, -2.6, Math.PI / 2 - .2)
  // The tube that shows in the photograph's top right corner.
  lamp(1.44, 1.9, -2.0, Math.PI / 2)
  said('shop-tube-light')
  light(g, [-1.4, 1.85, -2.3], '#cfeecc', 3.2, 3.2)
  light(g, [.55, 1.72, -1.2], '#ffd39a', 2.9, 3)
  light(g, [-.35, 1.5, -.55], '#ffc590', 2, 2.8)
  light(g, [-.3, 2.0, -4.0], '#d8e0c8', .5, 3)
  return { group: g, footprint: { width: 4.24, depth: 5.32 }, solids: [[-2, -.6, -2.1, -1.0], [.5, 2, -3.55, -1.55], [.3, 2, -1.6, -.83], [-2, -1.3, -4.0, -3.1], [-2, -1.2, -3.1, -2.55], [-.72, .2, -2.8, -2.4], [-.55, .25, -3.55, -3.1], [-2, 2, -5.2, -4.0], [1.35, 2, -.9, 0], [.02, .3, -1.82, -1.5]] }
}
