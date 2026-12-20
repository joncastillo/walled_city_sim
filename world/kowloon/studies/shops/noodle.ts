import { T, box, rod, plaster, place, label, random, shell, glow, light, wire, tube, drum, type Shop } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { flourStack, flourFloor } from '../../../../components/props/flour-bag'
import { loadRubbish, bag as film } from '../../../../components/props/rubbish'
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

const flour = () => plaster('#b9b2a0', 71, 1.3)

// A crumpled carrier bag from the shared rubbish pieces, sized like the kit's: radius, height, base at y.
function bag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, color: string, seed: number) {
  const made = film(g, seed % 3 === 0 ? 'bag-2' : 'bag-0', color)
  made.geometry.computeBoundingBox()
  const box0 = made.geometry.boundingBox!, size = box0.getSize(new T.Vector3())
  made.scale.set(radius * 2.2 / size.x, height / size.y, radius * 2.2 / size.z)
  made.position.set(x, y - box0.min.y * made.scale.y, z)
  made.rotation.y = seed * 2.3
  return made
}

// Loose yellow noodles lying in a heap: many short strands, thicker towards the middle.
function heap(g: T.Object3D, x: number, y: number, z: number, rx: number, rz: number, tall: number, count: number, seed: number) {
  const r = random(seed), strand = new T.TubeGeometry(new T.CatmullRomCurve3([[-.05, 0, 0], [-.025, .007, .018], [0, -.004, -.012], [.025, .008, .015], [.05, 0, -.006]].map(p => new T.Vector3(...p))), 14, .0022, 4)
  const mesh = new T.InstancedMesh(strand, new T.MeshStandardMaterial({ color: '#d9ab45', roughness: .75 }), count)
  const at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r())
    at.position.set(Math.cos(a) * d * rx, .006 + r() * tall * (1 - d * d), Math.sin(a) * d * rz)
    at.rotation.set((r() - .5) * .8, r() * Math.PI * 2, (r() - .5) * .8)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.11 + r() * .02, .7, .5 + r() * .25))
  }
  place(g, mesh, x, y, z)
}

// The sheeting roller: two cast side frames, steel rolls and guide bars, a gear train and a floured feed board.
function roller(g: T.Object3D) {
  const cast = plaster('#6a6558', 72, 2.8), steel = new T.MeshStandardMaterial({ map: (plaster('#a29d8c', 86, 2.4)).map, metalness: .45, roughness: .55 })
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
  // The dough sheet coming off the lower roll into a tray.
  const sheet = new T.PlaneGeometry(.8, .5, 1, 16), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = .5 - at.getY(i) / .5
    at.setXYZ(i, at.getX(i), .66 - t * .46, .25 + .16 * Math.sin(t * 1.9))
  }
  sheet.computeVertexNormals()
  place(g, new T.Mesh(sheet, new T.MeshStandardMaterial({ map: (plaster('#c9bc92', 88, 1.2)).map, roughness: .9, side: T.DoubleSide })), 0, 0, 0)
  box(g, [0, .17, .46], [.92, .03, .34], reclaimed(1))
  box(g, [0, .2, .46], [.8, .025, .28], dough)
  // Feed board sloping down into the rolls from behind.
  const board = box(g, [0, 1.16, -.34], [.98, .04, .52], flour())
  board.rotation.x = .42
  for (const x of [-.49, .49]) box(g, [x, 1.2, -.34], [.025, .09, .52], reclaimed(1)).rotation.x = .42
  // Gear wheels, a flywheel and the drive belt on the wall end.
  const wheel = (x: number, y: number, z: number, radius: number) => {
    const rim = place(g, new T.Mesh(new T.TorusGeometry(radius, radius * .1, 8, 40), dark), x, y, z, Math.PI / 2)
    for (let i = 0; i < 6; i++) rod(rim, [0, 0, 0], [Math.cos(i * Math.PI / 3) * radius, Math.sin(i * Math.PI / 3) * radius, 0], radius * .07, dark, 6)
  }
  wheel(-.62, .72, .14, .19)
  wheel(-.62, 1.0, -.08, .11)
  wheel(-.62, .28, -.3, .14)
  wire(g, [[-.63, .91, .14], [-.63, .42, -.3], [-.63, .14, -.3], [-.63, .53, .14]], .012, '#171512')
  box(g, [-.3, .14, -.26], [.3, .22, .26], dark)
  rod(g, [-.47, .28, -.26], [-.62, .28, -.3], .02, steel)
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
  const maker = person('porter', { top: '#c9bcab', bottom: '#a79c8a' })
  // The cap goes on while the man still stands upright, then travels with the head.
  maker.model.position.set(.26, 0, -2.14)
  maker.model.rotation.y = -1.95
  g.add(maker.model)
  maker.model.updateMatrixWorld(true)
  const crown = g.worldToLocal(maker.bones.head.getWorldPosition(new T.Vector3()))
  const cap = plaster('#5c5c60', 74, 1.6), hat = place(g, new T.Group(), crown.x, crown.y + .15, crown.z, -1.95)
  const top = place(hat, new T.Mesh(new T.SphereGeometry(.108, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap), 0, 0, 0)
  top.scale.set(1.02, .62, 1.1)
  box(hat, [0, .008, -.125], [.13, .016, .07], cap)
  hat.updateMatrixWorld(true)
  maker.bones.head.attach(hat)
  pose(maker, .26, -2.14, -1.95, -.2, -.3, [[.72, .98, -2.24], [.74, .98, -1.97]])
  const mouth = g.worldToLocal(maker.bones.chin.getWorldPosition(new T.Vector3()))
  rod(g, [mouth.x + .07, mouth.y + .01, mouth.z + .02], [mouth.x + .14, mouth.y - .02, mouth.z + .05], .0042, '#e8e4d8', 6)
  // A second worker at the back bench.
  const helper = person('clerk', { top: '#c2a25c', bottom: '#2c2c34' })
  helper.model.scale.setScalar(.9)
  pose(helper, -.98, -3.55, 1.75, -.34, -.2, [[-1.38, .9, -3.45], [-1.38, .9, -3.7]])
}

export function noodleWorks(): Shop {
  const g = new T.Group(), r = random(808), wood = reclaimed(2), dim = plaster('#5d5a47', 75, 2.8), iron = aged('#3b372e')
  const W = 4.0, D = 5.2, H = 2.7
  shell(g, W, D, H, dim)
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), flourFloor()), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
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

  const line = place(g, new T.Group(), -1.08, 0, -1.55, .06)
  roller(line)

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
  heap(g, .55, .892, -1.84, .2, .16, .1, 900, 1)
  heap(g, .9, .892, -1.9, .22, .17, .11, 1000, 2)
  heap(g, 1.6, .892, -1.78, .16, .13, .06, 420, 3)
  heap(g, .74, .892, -1.72, .13, .09, .07, 450, 9)
  heap(g, 1.28, .892, -1.7, .12, .09, .03, 200, 10)
  box(g, [tx - tw / 2 - .005, .8, tz], [.03, .11, td], iron)
  box(g, [tx, .8, tz + td / 2 + .005], [tw, .11, .03], iron)
  for (let i = 0; i < 260; i++) box(g, [tx + (r() - .5) * (tw - .1), .894, tz + (r() - .5) * (td - .1)], [.004 + r() * .014, .002, .004 + r() * .012], i % 3 ? '#d5cdb4' : '#c89a44')
  for (let i = 0; i < 9; i++) bag(g, (i % 2 ? 1 : -1) * (1.45 + r() * .2), 0, -.5 - r() * 2.6 - (i % 2 ? 1.2 : 0), .07 + r() * .06, .08 + r() * .14, ['#b9b4a6', '#54584a', '#8a7450'][i % 3], 200 + i)
  for (let i = 0; i < 5; i++) bag(g, .5 + r() * 1.1, .33, tz - .3 + r() * .6, .11 + r() * .05, .16 + r() * .14, ['#c9c4b4', '#8a7450', '#4a5244'][i % 3], 220 + i)
  bag(g, .5, .9, -2.62, .12, .16, '#cfc9ba', 231)
  // Packets wrapped in brown paper and tied, a ball of straw string and scissors.
  const paper = plaster('#a67f4e', 76, .5), twine = '#d8bc72'
  for (const [x, y, z, w, turn] of [[.62, .96, -2.2, .25, .2], [1.45, .96, -2.18, .3, -.15], [1.7, .97, -2.05, .2, .3]] as const) {
    const packet = place(g, new T.Mesh(new T.SphereGeometry(.5, 20, 14), paper), x, y, z, turn)
    packet.scale.set(w, .13, .18)
    for (const e of [-.05, .05]) place(g, new T.Mesh(new T.TorusGeometry(.078, .003, 4, 28), new T.MeshStandardMaterial({ color: twine })), x + e, y, z, turn + Math.PI / 2).scale.y = .82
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
  const card = [plaster('#94744a', 78, 1.2), plaster('#7a5c38', 79, 1.6), plaster('#a58a62', 80, 1)]
  for (const [x, y, z, w, h, d] of [[1.55, .0, -2.85, .46, .55, .4], [1.55, .55, -2.82, .42, .5, .36], [1.58, 1.05, -2.8, .4, .2, .34], [1.2, .0, -2.9, .26, .42, .3], [1.6, .0, -3.35, .36, .7, .4]] as const)
    box(g, [x, y + h / 2, z], [w, h, d], card[Math.round(x * 7 + y * 3) % 3]).rotation.y = (r() - .5) * .2
  for (const [x, y, z, rad, h] of [[1.45, 1.25, -2.72, .16, .2], [1.6, 1.26, -2.62, .08, .3]] as const) bag(g, x, y, z, rad, h, '#97801c', Math.round(x * 30))
  // Rubbish, rags and boxed stock packed to the ceiling along the right wall.
  for (const shelf of [1.52, 2.07]) {
    for (let z = -1.0; z > -4.7;) {
      const w = .16 + r() * .3, h = .1 + r() * .22, c = card[Math.floor(r() * 3)]
      box(g, [1.66, shelf + h / 2, z - w / 2], [.2 + r() * .08, h, w], c).rotation.y = (r() - .5) * .16
      if (r() < .5) box(g, [1.67, shelf + h + .03 + r() * .02, z - w / 2], [.2, .05 + r() * .08, w * .8], r() < .5 ? c : plaster('#6a6250', 87, 2)).rotation.set((r() - .5) * .2, (r() - .5) * .4, (r() - .5) * .14)
      z -= w + .02 + r() * .05
    }
  }
  for (const y of [1.5, 2.05]) box(g, [1.66, y, -2.9], [.28, .035, 3.9], wood)
  bag(g, 1.5, .96, -1.66, .1, .16, '#2e6a34', 17)
  // Tins, bottles, sacking and a second stack of cartons across the back.
  for (const [x, y, w, h] of [[.82, 0, .46, .5], [.84, .5, .4, .36], [.8, .86, .34, .3], [-.62, 0, .46, .44], [-.6, .44, .36, .34]] as const)
    box(g, [x, y + h / 2, -4.85], [w, h, .4], card[Math.round(x * 5 + y * 7 + 9) % 3]).rotation.y = (r() - .5) * .16
  for (let i = 0; i < 16; i++) drum(g, -.14 + r() * .9, 1.53, -4.8 + r() * .2, .025 + r() * .035, .06 + r() * .16, glossy({ color: ['#8a8676', '#5a3426', '#39463a', '#6a5a3a'][i % 4] }, .2), iron)
  // The printed carton beside the maker.
  place(g, label('\u{5148}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .82, -4.075)
  place(g, label('\u{65bd}', .12, .12, '#8c6e46', '#4a1c14', 90), .1, .68, -4.075)
  bag(g, 1.2, .42, -2.9, .11, .2, '#b9b6a8', 14)
  box(g, [1.62, 1.72, -2.7], [.3, .26, .28], plaster('#8a8266', 81, 2))
  for (let i = 0; i < 3; i++) box(g, [1.66, 1.5 + i * .03, -2.2], [.22, .022, .4], ['#6a6456', '#8a7c5a', '#4a4438'][i])

  // The back bench, stacked cartons with plastic bags and the enamelled yellow cabinet.
  for (const [x, y, w, h] of [[-.05, .0, .5, .48], [-.02, .48, .46, .42], [.45, .0, .4, .62]] as const) box(g, [x, y + h / 2, -4.3], [w, h, .42], card[Math.round(x * 11 + y * 5 + 6) % 3])
  box(g, [.02, .92, -4.3], [.66, .035, .48], iron)
  for (const [x, c, s] of [[-.18, '#c4607a', 31], [.08, '#cfd0c4', 32], [.26, '#d8d6cc', 33]] as const) bag(g, x, .94, -4.2, .09, .12, c, s)
  const enamelled = plaster('#a8842c', 82, 2.6)
  box(g, [.3, 1.22, -4.7], [.9, .62, .46], enamelled)
  box(g, [.3, .45, -4.7], [.82, .9, .42], iron)
  for (const x of [.08, .52]) box(g, [x, 1.22, -4.462], [.4, .54, .008], plaster('#9a7426', 83, 3))
  for (let i = 0; i < 8; i++) drum(g, -.02 + i * .09, 1.53, -4.62, .035, .07 + r() * .05, glossy({ color: ['#c8c4b4', '#7a8a7a', '#9a5a3a'][i % 3] }, .2), iron)
  // Where the helper works: a trough on a bench along the left wall.
  box(g, [-1.42, .76, -3.55], [.62, .06, .9], wood)
  for (const z of [-3.95, -3.15]) for (const x of [-1.68, -1.16]) box(g, [x, .37, z], [.06, .74, .06], iron)
  box(g, [-1.42, .82, -3.55], [.52, .07, .74], iron)
  box(g, [-1.42, .856, -3.55], [.46, .012, .68], flour())
  heap(g, -1.42, .865, -3.55, .18, .26, .06, 500, 4)

  // Flour sacks on a raised platform in the back corner.
  box(g, [-1.32, .93, -4.4], [.95, .08, .7], wood)
  for (const x of [-1.75, -.9]) for (const z of [-4.7, -4.1]) box(g, [x, .45, z], [.08, .9, .08], iron)
  const sacks = flourStack(5, 3, .74, .46)
  sacks.scale.y = 1.12
  place(g, sacks, -1.32, .97, -4.42, .08)
  const spare = flourStack(3, 8, .7, .44)
  place(g, spare, -1.34, 0, -4.42, -.1)
  // Boards and trays leaning beside the sacks.
  for (let i = 0; i < 3; i++) box(g, [-1.72 + i * .045, 1.0, -2.85 - i * .09], [.025, .62, .8], i % 2 ? wood : flour()).rotation.z = -.14

  // A timber loft over the back left, carrying more cartons.
  box(g, [-.88, 2.2, -3.9], [1.8, .05, 2.5], wood)
  for (const z of [-2.65, -3.5, -4.35]) box(g, [-.88, 2.13, z], [1.84, .09, .09], wood)
  box(g, [.02, 2.12, -3.9], [.08, .12, 2.5], wood)
  for (const [x, z, w, h] of [[-.3, -2.85, .46, .3], [-.85, -2.95, .4, .24], [-1.45, -3.1, .5, .34], [-.4, -3.7, .5, .3]] as const)
    box(g, [x, 2.23 + h / 2, z], [w, h, .42], card[Math.round(-x * 9) % 3]).rotation.y = (r() - .5) * .3
  for (let i = 0; i < 9; i++) rod(g, [-1.75, 2.02 - i * .012, -2.6 - i * .2], [.0, 2.04, -2.55 - i * .24], .008 + (i % 3) * .006, ['#1c1a15', '#4a4438', '#2a2620'][i % 3], 6)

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

  // The desk corner by the door: telephones on stacked account books, an abacus and a floured kettle.
  const dx = 1.48, dz = -.72
  box(g, [dx, .74, dz], [.56, .04, .86], wood)
  for (const z of [-.38, .38]) for (const x of [-.23, .23]) box(g, [dx + x, .36, dz + z], [.05, .72, .05], wood)
  const books = plaster('#8a6e48', 84, 1.6)
  for (const [z, n] of [[-.2, 6], [.1, 5]] as const) {
    for (let i = 0; i < n; i++) box(g, [dx + .08 + (r() - .5) * .02, .777 + i * .034, dz + z], [.26, .03, .24], books).rotation.y = (r() - .5) * .16
    telephone(g, dx + .06, .762 + n * .034, dz + z, z < 0)
  }
  box(g, [dx - .17, .775, dz], [.14, .025, .4], '#241a10')
  for (let i = 0; i < 11; i++) {
    rod(g, [dx - .23, .79, dz - .16 + i * .032], [dx - .11, .79, dz - .16 + i * .032], .002, '#8a6a3a', 5)
    for (const x of [-.21, -.18, -.15, -.125]) drum(g, dx + x, .783, dz - .16 + i * .032, .011, .014, wood, wood)
  }
  const dust = plaster('#8d8270', 85, 2)
  const kettle = place(g, new T.Mesh(new T.SphereGeometry(.11, 24, 16), dust), dx + .08, .85, dz + .34)
  kettle.scale.y = .72
  place(g, new T.Mesh(new T.TorusGeometry(.07, .008, 8, 24, Math.PI), iron), dx + .08, .91, dz + .34, Math.PI / 2)

  // Pale flour film on the low walls, and pipes at waist height and overhead.
  for (const [y, radius] of [[1.02, .02], [2.42, .03], [2.52, .018]] as const) rod(g, [-1.77, y, -.05], [-1.77, y, -5.15], radius, iron, 8)
  rod(g, [-1.75, 2.45, -5.14], [1.75, 2.38, -5.14], .025, iron, 8)
  for (let i = 0; i < 5; i++) wire(g, [[1.77, 2.55 - i * .05, -.2], [1.72, 2.2 - r() * .4, -1.8], [1.77, 2.4, -3.4], [1.7, 2.0, -5.0]], .006, '#17140f')

  // Laid out at 3.6 m wide, then opened by .4 m so the aisle between roller and table is a full metre.
  for (const part of g.children.slice(fixed)) {
    const x = new T.Box3().setFromObject(part).getCenter(new T.Vector3()).x
    if (Math.abs(x) > .3) part.position.x += Math.sign(x) * .2
  }
  cast(g)

  // Two fluorescent tubes, as in the photograph, and a little fill from the door.
  const lamp = (x: number, y: number, z: number, yaw: number) => {
    const fitting = place(g, new T.Group(), x, y, z, yaw)
    box(fitting, [0, .03, 0], [.92, .04, .08], iron)
    box(fitting, [0, 0, 0], [.86, .035, .035], glow('#eef6e4', 2.2))
  }
  lamp(-1.68, 1.95, -2.5, Math.PI / 2)
  lamp(1.62, 2.45, -2.6, Math.PI / 2 - .2)
  light(g, [-1.4, 1.9, -2.5], '#d8f0d0', 2.2, 4)
  light(g, [1.3, 2.3, -2.4], '#ffdca0', 1.7, 3.5)
  light(g, [.2, 1.9, -.4], '#ffc488', 1.0, 3)
  light(g, [-.3, 2.0, -4.0], '#d8e0c8', .8, 3)
  return { group: g, footprint: { width: 4.24, depth: 5.32 }, solids: [[-2, -.65, -2.1, -1.0], [.5, 2, -3.55, -1.55], [-2, -1.3, -4.0, -3.1], [-2, 2, -5.2, -4.0], [1.35, 2, -1.18, -.28]] }
}
