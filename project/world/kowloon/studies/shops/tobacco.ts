import { about } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../../engine/tag'
import { T, box, rod, shell, plaster, tube, place, glass, light, random, wire, bend, drum, type Shop } from './kit'
import { floorContact } from './contact'
import { wares, tinStack, cartons, bottle, snackStrip } from './wares'
import { goods, bottled, cans, packs, flatTins, teaTin, papers, overstock, oddments } from './tobacco-goods'
import { preserveJar } from '../../../../components/props/preserve-jar'
import { preserve, type Preserve } from '../../../../components/props/preserve-jar/contents'
import { art, artMaterial } from './art'
import { boardCounter, slopedChest, cashBox, enamelMug } from './tobacco-counter'
import { iceFreezer } from './tobacco-freezer'
import { scrawlPlinth } from './tobacco-scrawl'
import { boxFan } from '../../../../components/household/box-fan'
import { telephone } from '../../../../components/props/telephone'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'
import { glassCase } from './kit'
import { backWall, sideWalls } from './tobacco-walls'
import { priceSlips, shelving, enamelled } from './tobacco-shelving'
import { cigarettes } from './tobacco-cigarettes'
import { bobbed } from './child'
import { person, loadPeople } from '../../../../components/characters/people'
import { sweetChild } from '../../../../components/characters/people/sweet-child'

export const tobaccoFigures = () => loadPeople()

// The child sitting up on the freezer lid, one knee drawn up to look at it.
function sitter(g: T.Group) {
  const child = person('mei', { top: '#d8d4c4', bottom: '#b88a68', face: 'tobacco-child' })
  child.model.scale.setScalar(.82)
  child.model.position.set(-.48, .44, -.93)
  child.model.rotation.y = Math.PI + .55
  bobbed(g, child)
  const { bones } = child
  // A smaller child than the body's own build, with the head kept large and the seat where it was.
  child.model.updateMatrixWorld(true)
  const sat = bones.hipL.getWorldPosition(new T.Vector3())
  child.model.scale.setScalar(.76)
  bones.head.scale.setScalar(1.06)
  child.model.updateMatrixWorld(true)
  child.model.position.add(sat.sub(bones.hipL.getWorldPosition(new T.Vector3())))
  // Bent over what is in the child's hands, the near leg folded flat on the lid: knee out, foot tucked under.
  const down = new T.Vector3(0, -1, 0), thigh = new T.Vector3(-.25, -.1, -.14).normalize()
  bones.hipL.quaternion.setFromUnitVectors(down, thigh)
  bones.kneeL.quaternion.setFromUnitVectors(down, new T.Vector3(.31, 0, .02).normalize().applyQuaternion(bones.hipL.quaternion.clone().invert()))
  bones.hipR.rotation.x = 2.25; bones.kneeR.rotation.x = -2.25
  bones.torso.rotation.x = -.55
  bones.head.rotation.x = -.5
  child.model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    child.reach(side, child.bones[`knee${'R'}`].getWorldPosition(new T.Vector3()))
    child.close(side, .4)
  }
  child.update(0, .5)
  // Her dog-eared comic, put down open on the lid beside her while her hands are busy with a sweet.
  {
    const seat = g.worldToLocal(child.bones['hips' as 'head'].getWorldPosition(new T.Vector3()))
    const comic = new T.Group(), page = canvasMap(128, 160, c => {
      c.fillStyle = '#d8ccae'
      c.fillRect(0, 0, 128, 160)
      c.strokeStyle = '#2a2418'
      c.lineWidth = 3
      for (const [x, y, w, h] of [[8, 8, 112, 44], [8, 58, 52, 46], [68, 58, 52, 46], [8, 110, 112, 42]]) {
        c.strokeRect(x, y, w, h)
        c.beginPath()
        c.arc(x + w * .35, y + h * .5, h * .2, 0, 7)
        c.moveTo(x + w * .35, y + h * .7)
        c.lineTo(x + w * .3, y + h)
        c.moveTo(x + w * .6, y + h * .3)
        c.lineTo(x + w * .9, y + h * .3)
        c.stroke()
      }
    })
    const paper = new T.MeshStandardMaterial({ map: page, roughness: .9, side: T.DoubleSide })
    for (const e of [-1, 1]) {
      const leaf = place(comic, new T.Mesh(new T.PlaneGeometry(.085, .12), paper), e * .041, 0, .012)
      leaf.rotation.y = -e * .28
    }
    // The freezer's sliding lids finish 0.849 up.
    comic.position.set(seat.x - .19, .842, seat.z + .05)
    comic.rotation.set(-Math.PI / 2, 0, .6)
    g.add(comic)
  }
  // Striped shorts over the bare legs, and the yellow trim of the vest.
  const stripes = canvasMap(64, 64, c => {
    c.fillStyle = '#bcb6a8'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#6a6a68'
    for (let y = 4; y < 64; y += 9) c.fillRect(0, y, 64, 2)
  })
  const cloth = new T.MeshStandardMaterial({ map: stripes, roughness: .9 })
  const at = (name: string) => g.worldToLocal(bones[name as 'head'].getWorldPosition(new T.Vector3()))
  for (const side of ['L', 'R']) {
    const hip = at(`hip${side}`), knee = at(`knee${side}`)
    // The shorts go with the thigh.
    const leg = rod(g, hip.toArray(), hip.clone().lerp(knee, side === 'L' ? .8 : .92).toArray(), .053, cloth, 14)
    g.updateMatrixWorld(true)
    bones[`hip${side}` as 'head'].attach(leg)
    const shoulder = at(`arm${side}`), elbow = at(`elbow${side}`)
    // The trim goes with the arm when it moves.
    bones[`arm${side}` as 'head'].attach(rod(g, shoulder.clone().lerp(elbow, .55).toArray(), shoulder.clone().lerp(elbow, .61).toArray(), .03, '#d8a81e', 12))
  }
  place(g, new T.Mesh(new T.SphereGeometry(.074, 16, 10), cloth), ...at('hipL').lerp(at('hipR'), .5).toArray()).scale.set(1.2, .8, 1)
  // Round the foot of the neck, where the vest ends, not up under the chin.
  const neck = at('neck')
  const collar = place(g, new T.Mesh(new T.TorusGeometry(.038, .006, 8, 20), new T.MeshStandardMaterial({ color: '#d8a81e' })), neck.x, neck.y + .004, neck.z)
  collar.rotation.x = Math.PI / 2
  g.updateMatrixWorld(true)
  bones.torso.attach(collar)
  sweetChild(child)
}

// Tobacco and tinned goods counter, after P15. Heights come from the photograph at about 570 px a metre.
export function tobacco(): Shop {
  const g = new T.Group(), wood = reclaimed(2), back = -1.7, wall = plaster('#8e7f6a', 4, 4)
  const said = sections(tag(g, 'lane-tobacco-shop'))
  shell(g, 2.6, 1.8, 2.45, wall)

  said('lane-tobacco-shop')
  // The back corner is curved: both ends of the shelving come forward.
  const curve = (x: number) => .6 * Math.max(0, Math.min(Math.abs(x), .68) - .12) ** 2
  const skin = new T.PlaneGeometry(2.6, 2.45, 64, 1), points = skin.attributes.position
  for (let i = 0; i < points.count; i++) points.setZ(i, curve(points.getX(i)))
  skin.computeVertexNormals()
  place(g, new T.Mesh(skin, backWall()), 0, 1.225, back + .006)
  sideWalls(g, 2.6, 1.8, 2.45)

  // Stock is laid out straight, then wrapped round the curve.
  const s = new T.Group(), shelf = back + .12, z = shelf + .03
  const upright = enamelled()
  for (const x of [-.56, -.14, .17, .62]) box(s, [x, 1.48, back + .016], [.022, 1.6, .012], upright)
  const plank = shelving()
  const ledge = (y: number) => plank(s, -.635, .655, y, shelf, .22, back + .02)
  for (const y of [.34, .66, 1.07, 1.33, 1.6, 1.79, 2.11]) ledge(y)
  // Top shelf: pink packs, Laurier pads and heart-printed paper rolls.
  packs(s, goods.tissue, -.64, 1.79, z, 1, 2, [.165, .056, .13], 2)
  packs(s, goods.tissue, -.43, 1.79, z, 1, 1, [.15, .05, .12], 3)
  packs(s, goods.soap, -.25, 1.79, z, 2, 2, [.11, .058, .13], 4)
  packs(s, wares.laurier, 0, 1.79, z, 2, 3, [.11, .062, .13], 5)
  const rolls = ['#f0b4c0', '#f4dfae', '#aad4bc', '#e8b0cc'].map(tone => artMaterial('roll-hearts', 2, tone)), cap = glossy({ color: '#e8dcc4' }, .1)
  for (const [i, [x, y]] of ([[.27, 0], [.36, 0], [.45, 0], [.54, 0], [.62, 0], [.3, 1], [.39, 1], [.48, 1], [.57, 1], [.36, 2], [.52, 2]] as const).entries())
    drum(s, x, 1.79 + y * .09, z, .044, .088, rolls[(i + y) % 4], cap, i * 1.3)
  // Second shelf.
  cans(s, wares.maling, -.64, 1.6, z, 3, 3, .027, .044, 6)
  cans(s, goods.milk, -.46, 1.6, z, 1, 1, .03, .05, 7)
  for (let i = 0; i < 4; i++) bottle(s, -.355 + i * .068, 1.6, z, .14, '#160d06', bottled(goods.soy), '#8d8a80')
  cans(s, wares.ovaltine, -.08, 1.6, z, 2, 2, .048, .066, 8)
  cans(s, wares.fruit, .27, 1.6, z, 3, 1, .034, .07, 9)
  teaTin(s, .565, 1.6, z)
  // Third shelf: yellow fish tins, red stacks, Ma Ling and papers.
  cans(s, wares.fish, -.65, 1.33, z, 3, 5, .035, .04, 10)
  cans(s, wares.sardine, -.4, 1.33, z, 1, 2, .03, .05, 11)
  cans(s, wares.sardine, -.33, 1.33, z + .01, 2, 4, .03, .042, 12)
  cans(s, wares.maling, -.19, 1.33, z, 5, 3, .033, .06, 13)
  cans(s, wares.fish, .2, 1.33, z, 2, 3, .03, .04, 14)
  papers(s, .48, 1.33, z, 10, 61)
  // Fourth shelf, with the Knorr Swiss boxes at the right.
  cans(s, goods.milk, -.4, 1.07, z, 3, 5, .034, .034, 15)
  cans(s, goods.milk, -.17, 1.07, z, 4, 3, .036, .038, 16)
  cans(s, wares.fish, .14, 1.07, z, 2, 2, .034, .04, 17)
  flatTins(s, .345, 1.07, z, 4, 62)
  cans(s, wares.sardine, .41, 1.07, z, 2, 2, .033, .045, 18)
  packs(s, wares.knorr, .56, 1.07, z + .02, 1, 3, [.09, .042, .09], 19)
  for (const [i, y] of [.34, .66].entries()) packs(s, i ? goods.laundry : goods.crackers, -.6, y, z, 7, 2, [.15, .09, .13], 20 + i)
  // Loose stock that fills the gaps between stacks.
  const r = random(404), loose = [wares.sardine, wares.fish, wares.maling, goods.milk, wares.fruit]
  for (const [row, y] of [1.07, 1.33, 1.6].entries()) for (let i = 0; i < 24; i++) {
    const x = -.6 + i * .05 + r() * .0012
    cans(s, loose[(i + row * 2) % loose.length], x, y, shelf - .05, 1, 1 + Math.floor(r() * 3), .0226, .044, row * 31 + i)
  }
  overstock(s, -.62, .63, 2.11, shelf, [-.1, .14], 63)
  // Curling price slips tucked under the shelf lips.
  const slips = priceSlips(), tickets = random(909)
  for (const [row, y] of [1.07, 1.33, 1.6].entries()) for (let i = 0; i < 6; i++) {
    const card = place(s, new T.Mesh(new T.PlaneGeometry(.052, .03).translate(0, 0, .126), slips[(i * 5 + row * 2) % slips.length]), -.55 + i * .21 + tickets() * .05, y - .034, shelf)
    card.rotation.set((tickets() - .5) * .4, 0, (tickets() - .5) * .28)
  }
  bend(s, g, curve)

  // Tall dark wooden case at the right.
  const caseZ = back + .34
  for (const x of [.67, 1.14]) box(g, [x, .95, caseZ], [.03, 1.9, .24], wood)
  box(g, [.905, .95, back + .225], [.44, 1.9, .01], reclaimed(3))
  for (const y of [.55, .9, 1.02, 1.18, 1.33, 1.48, 1.64, 1.87]) box(g, [.905, y - .012, caseZ], [.44, .024, .23], wood)
  for (let i = 0; i < 3; i++) bottle(g, .95 + i * .068, 1.64, caseZ + .03, .1, '#2e1c10', bottled(goods.soy), '#c6a53c')
  packs(g, wares.gum, .7, 1.64, caseZ + .03, 2, 1, [.08, .1, .1], 30)
  packs(g, goods.sweets, .72, 1.48, caseZ + .02, 3, 1, [.1, .05, .12], 31)
  packs(g, goods.soap, .7, 1.33, caseZ + .02, 4, 2, [.06, .03, .1], 32)
  packs(g, goods.tissue, .9, 1.18, caseZ + .02, 2, 2, [.09, .035, .1], 33)
  packs(g, goods.laundry, .7, 1.02, caseZ + .02, 3, 2, [.11, .045, .1], 34)
  for (let i = 0; i < 6; i++) bottle(g, .72 + i * .068, .9, caseZ + .03, .09, '#c9c4b0', bottled(goods.vinegar), '#b3281c')
  // The bottom board has only bundles; higher up, odds are pushed behind the stock.
  oddments(g, .695, 1.115, .55, caseZ + .02, .13, 71)
  for (const [i, y] of [.9, 1.02, 1.18, 1.33, 1.48, 1.64].entries()) oddments(g, .695, 1.115, y, caseZ - .075, .05, 72 + i)
  // Butter cookie tin and a garden sprayer on top.
  drum(g, .77, 1.87, caseZ + .02, .11, .09, artMaterial('butter-cookies', 2), glossy({ color: '#1d2f66' }, .25))
  const green = glossy({ color: '#5fa23c' }, .2)
  rod(g, [1.01, 1.87, caseZ], [1.01, 2.01, caseZ], .055, green, 14)
  rod(g, [1.01, 2.01, caseZ], [1.01, 2.09, caseZ], .018, green, 8)
  box(g, [1.0, 2.1, caseZ + .015], [.035, .035, .09], '#26201a')

  said('lane-tobacco-shelves')
  // The Kent cabinet with its printed header, stocked row by row as photographed.
  const cabinet = place(g, new T.Group(), -.92, 1.02, -1.45, .12)
  cigarettes(cabinet)
  // The cabinet stands on a plinth built out from the curved wall, and the keeper writes on its face.
  tag(place(g, scrawlPlinth(.6, 1.02, .16), -.915, 0, -1.375, .12), 'lane-tobacco-scrawl')

  said('lane-tobacco-kent')
  // Chest freezer with sliding glass lids, standing left of the counter.
  place(g, iceFreezer(), -.57, 0, -.92)
  // The telephone stands at the lid's front corner, low enough in view to leave the writing behind it readable.
  // Its line runs back along the left rim and drops behind the freezer.
  telephone(g, -.81, .838, -.712, false, undefined, false)
  wire(g, [[-.768, .868, -.805], [-.778, .868, -.878], [-.84, .866, -.95], [-.885, .855, -1.11], [-.9, .857, -1.248], [-.93, .72, -1.262], [-.95, .5, -1.25], [-.9, .03, -1.22]], .005, '#141310')

  said('lane-tobacco-freezer')
  // Front counter: an ice cream chest with sweets and gum on a shelf board.
  place(g, boardCounter(), .33, 0, -.72)
  // The two preserve jars are old brown plastic, clouded and dusty, neither square to the counter.
  const fill = random(71)
  for (const [doc, x, z, half, tall, kind, name, turn] of [['shop-jar-plum', .33, -.7, .075, .25, 'plum', '話梅', .16], ['shop-jar-peel', .515, -.69, .072, .232, 'peel', '陳皮', -.22]] as const) {
    const jar = preserveJar({ half, height: tall, contents: preserve(kind as Preserve, half - .004, tall * .68, fill), name, seed: kind === 'plum' ? 71 : 72, tint: '#8a6440' })
    place(g, jar, x, .771, z, Math.PI + turn).userData.doc = doc
  }
  place(g, enamelMug(), .655, .77, -.6, -.5)
  cartons(g, wares.gum, .0, .77, -.74, 1, 6, [.11, .035, .075], 50)
  cartons(g, wares.tissue, -.005, .98, -.74, 1, 1, [.12, .055, .08], 51)
  for (let i = 0; i < 3; i++) tinStack(g, [wares.candy, wares.gum, wares.fish][i], .11 + i * .038, .77, -.68, 1, 4, .017, .042, 52 + i)
  place(g, cashBox(), -.1, .77, -.66, .14)
  cartons(g, wares.gum, -.08, .77, -.54, 1, 1, [.13, .025, .08], 55)

  for (let i = 0; i < 9; i++) bottle(g, -.02 + (i % 5) * .03, .77, -.86 - Math.floor(i / 5) * .04, .09, '#22140a', wares.sauce, '#b3281c')
  // The coin dish and the day's change beside it.
  const dish = new T.MeshStandardMaterial({ color: '#c8ccc4', metalness: .7, roughness: .35, side: T.DoubleSide })
  place(g, new T.Mesh(new T.CylinderGeometry(.052, .038, .018, 24, 1, true), dish), .73, .779, -.69)
  place(g, new T.Mesh(new T.CircleGeometry(.038, 24), dish), .73, .771, -.69).rotation.x = -Math.PI / 2
  const coins = random(333)
  for (let i = 0; i < 16; i++) {
    const inside = i < 10, x = inside ? .73 + (coins() - .5) * .05 : .66 + coins() * .14, z = inside ? -.69 + (coins() - .5) * .05 : -.55 - coins() * .05
    rod(g, [x, .772 + (inside ? i * .0012 : 0), z], [x, .775 + (inside ? i * .0012 : 0), z], .011 + (i % 3) * .002, new T.MeshStandardMaterial({ color: i % 3 ? '#b89848' : '#b8b8b0', metalness: .85, roughness: .32 }), 14)
  }
  said('lane-tobacco-counter')
  // Folded sacking and string bundles stacked on a crate under the shelves, clear of the curved boards.
  box(g, [.43, .42, -1.18], [.44, .84, .22], wood)
  for (let i = 0; i < 7; i++) {
    const fold = box(g, [.32 + (i % 3) * .06, .856 + i * .031, -1.17 - (i % 2) * .02], [.2 - (i % 3) * .03, .03, .15], ['#8a8676', '#5c6a80', '#b0a890', '#6a4a3a'][i % 4])
    fold.rotation.y = (i % 3 - 1) * .14
  }
  // Pale slotted uprights, a red charm, papers stuck up, striped cloth and jar labels.
  for (const x of [-.12, .16]) for (let y = .72; y < 1.72; y += .045) box(g, [x, y, back + .024], [.014, .022, .004], upright)
  rod(g, [.02, 2.45, -1.45], [.02, 2.24, -1.45], .002, '#8a1c14', 3)
  place(g, new T.Mesh(new T.ConeGeometry(.035, .09, 10), glossy({ color: '#b86a1c' }, .25)), .02, 2.2, -1.45).rotation.z = Math.PI
  for (let i = 0; i < 9; i++) {
    const q = random(i + 205), slip = box(g, [-.34 + q() * .42, .9 + q() * .12, back + .03], [.07 + q() * .05, .09 + q() * .06, .002], ['#d9d0b4', '#c4b896', '#e4dcc4'][i % 3])
    slip.rotation.z = (q() - .5) * .4
    for (let k = 0; k < 4; k++) box(g, [slip.position.x, slip.position.y + .025 - k * .016, back + .033], [.04 + q() * .02, .003, .001], '#4a3a2a')
  }
  for (let i = 0; i < 7; i++) box(g, [.66, .781 + i * .022, -.95 - (i % 2) * .012], [.22 - (i % 3) * .02, .02, .18], ['#c9c4b4', '#8a94a8', '#d8d2c2', '#a86a60'][i % 4])
  said('lane-tobacco-shop')
  // Box fan on a slatted crate at the right.
  box(g, [.93, .4, -1.12], [.31, .77, .27], '#1c140c')
  for (let i = 0; i < 6; i++) box(g, [.93, .08 + i * .132, -1.12], [.34, .1, .3], wood)
  for (const x of [.772, 1.088]) for (const z of [-1.258, -.982]) box(g, [x, .4, z], [.03, .8, .03], wood)
  box(g, [.93, .79, -1.12], [.35, .022, .31], wood)
  // An old fan, its casing browned. It stands on its own feet on the crate.
  place(g, boxFan(.42, '#8a6e48'), .89, .801, -1.08, -.12)
  // Its cloth flex loops down behind.
  wire(g, [[1.08, .86, -1.12], [1.17, .7, -1.02], [1.12, .3, -.98], [1.16, .03, -.9]], .006, '#2a241c')
  said('lane-tobacco-fan')
  // The front chest, its sloped glass lid running out towards the viewer.
  place(g, slopedChest(), -.3, 0, -.36, .22)
  said('lane-tobacco-counter')
  said('lane-tobacco-shop')
  sitter(g)
  said('lane-tobacco-child')
  // Sweet wrappers, slips and coins left about the counter.
  for (let i = 0; i < 70; i++) {
    const q = random(i + 911), x = -.14 + q() * .95
    // The jars stand on a clear patch of counter.
    if (x > .2 && x < .62) continue
    box(g, [x, .772 + q() * .002, -.58 - q() * .3], [.012 + q() * .04, .002, .008 + q() * .025], ['#c9c4b0', '#a89a70', '#8a3a28', '#3a4a5a', '#d0a02c'][i % 5]).rotation.y = q() * 3
  }
  // Soot and rain marks high on the back wall.
  const soot = canvasMap(512, 256, c => {
    const q = random(78)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = '#1a100822'
      c.fillRect(q() * 512, 0, 2 + q() * 10, 30 + q() * 190)
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = q() < .7 ? '#1e140a2a' : '#e8dcc41a'
      c.fillRect(q() * 512, q() ** 1.6 * 256, 2 + q() * 8, 2 + q() * 5)
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(2.6, 1.1), new T.MeshStandardMaterial({ map: soot, transparent: true, depthWrite: false, roughness: 1 })), 0, 1.95, back + .004)
  // Folded striped cloth and coiled flex stuffed beside the fan.
  for (let i = 0; i < 6; i++) box(g, [.66, .86 + i * .022, -1.12 + (i % 2) * .02], [.2 - i * .01, .02, .14], ['#c4beb0', '#5a6a8a', '#d0cabc', '#8a5a50'][i % 4]).rotation.z = (i % 3 - 1) * .08
  // A spare flex, coiled and dropped on the folded cloth.
  for (let i = 0; i < 4; i++) {
    const coil = place(g, new T.Mesh(new T.TorusGeometry(.05 - i * .003, .0045, 6, 30), new T.MeshStandardMaterial({ color: '#14110d', roughness: .5 })), .655 + i * .006, .993 + i * .007, -1.115 + i * .004)
    coil.rotation.set(Math.PI / 2 + (i - 1.5) * .06, 0, 0)
  }
  // The small case stands on an upturned crate behind the counter.
  box(g, [-.02, .43, -1.15], [.19, .86, .18], wood)
  place(g, glassCase(.22, .1, .2), -.02, .86, -1.15)
  // Small goods crowding the counter's back edge and the freezer's far side.
  for (let i = 0; i < 34; i++) {
    const q = random(i + 1501), x = -.14 + q() * .5, z = -.82 - q() * .1
    if (i % 3) rod(g, [x, .77, z], [x, .8 + q() * .07, z], .012 + q() * .018, ['#5a3218', '#8a8a80', '#2f4a3a', '#7a2a1c'][i % 4], 10)
    else box(g, [x, .79, z], [.05 + q() * .05, .03 + q() * .05, .04], ['#b8a878', '#8a3426', '#d8d0bc'][i % 3]).rotation.y = q()
  }
  // Loose flex.
  wire(g, [[.62, 1.07, -1.36], [.6, .95, -1.34], [.7, .78, -1.31]], .004, '#c8c2ae')
  wire(g, [[-.7, 2.42, -1.27], [-.66, 2.0, -1.24], [-.69, 1.8, -1.26]], .004, '#1d1a15')
  tube(g, -.1, 2.2, -.75, .8, 1.1, '#ffd29a')
  for (const x of [-.4, .2]) rod(g, [x, 2.2, -.75], [x, 2.45, -.75], .006, '#26201a', 5)
  light(g, [.7, 1.5, .1], '#ff8a32', 1.9, 3)
  light(g, [.15, 1.45, .35], '#ffe2bc', 2.3, 2.3)
  light(g, [-.5, 1.1, .2], '#ffb060', .5, 2)
  // Strips of snack packets clipped to the lamp rail at the front right.
  for (const [i, [x, n]] of ([[.66, 7], [.76, 9], [.87, 6]] as const).entries()) {
    rod(g, [x, 2.2, -.7], [x, 1.98 - i * .02, -.68], .002, '#8a8578', 4)
    snackStrip(g, x, 1.98 - i * .02, -.68, n, [wares.snack, wares.candy, wares.gum][i], 40 + i)
  }
  rod(g, [.55, 2.2, -.7], [1.0, 2.2, -.7], .007, '#3a342a', 8)
  said('lane-tobacco-shop')
  floorContact(g)
  return { group: g, footprint: { width: 2.6, depth: 1.8 }, solids: [[-.95, .85, -1.25, -.48], [-.8, .2, -.6, -.16], [-1.3, 1.3, -1.8, -1.45]] }
}