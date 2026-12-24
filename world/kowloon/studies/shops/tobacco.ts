import { about } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { T, box, rod, shell, plaster, tube, place, glass, light, random, wire, bend, drum, type Shop } from './kit'
import { floorContact } from './contact'
import { wares, tinStack, cartons, bottle, board, preserveJar, snackStrip } from './wares'
import { art, artMaterial } from './art'
import { boxFan } from '../../../../components/household/box-fan'
import { telephone } from '../../../../components/props/telephone'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { glassCase } from './kit'
import { backWall, sideWalls } from './tobacco-walls'
import { bobbed } from './child'
import { person, loadPeople } from '../../../../components/characters/people'
import { sweetChild } from '../../../../components/characters/people/sweet-child'

export const tobaccoFigures = () => loadPeople()

// The child sitting up on the freezer lid, one knee drawn up to look at it.
function sitter(g: T.Group) {
  const child = person('mei', { top: '#d8d4c4', bottom: '#b88a68' })
  child.model.scale.setScalar(.82)
  child.model.position.set(-.48, .44, -.93)
  child.model.rotation.y = Math.PI + .55
  bobbed(g, child)
  const { bones } = child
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
  // The dog-eared comic the child is bent over, held open in both hands.
  {
    const hands = ['L', 'R'].map(side => g.worldToLocal(child.bones[`elbow${side}` as 'head'].getWorldPosition(new T.Vector3())))
    const knee = g.worldToLocal(child.bones['kneeR' as 'head'].getWorldPosition(new T.Vector3()))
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
    comic.position.copy(knee).lerp(hands[0].add(hands[1]).multiplyScalar(.5), .25)
    comic.position.y += .075
    comic.rotation.set(-.85, Math.PI + .55 + Math.PI, 0)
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
    const leg = rod(g, hip.toArray(), hip.clone().lerp(knee, side === 'L' ? .8 : .92).toArray(), .06, cloth, 14)
    g.updateMatrixWorld(true)
    bones[`hip${side}` as 'head'].attach(leg)
    const shoulder = at(`arm${side}`), elbow = at(`elbow${side}`)
    // The trim goes with the arm when it moves.
    bones[`arm${side}` as 'head'].attach(rod(g, shoulder.clone().lerp(elbow, .55).toArray(), shoulder.clone().lerp(elbow, .61).toArray(), .033, '#d8a81e', 12))
  }
  place(g, new T.Mesh(new T.SphereGeometry(.082, 16, 10), cloth), ...at('hipL').lerp(at('hipR'), .5).toArray()).scale.set(1.2, .8, 1)
  // Round the foot of the neck, where the vest ends, not up under the chin.
  const neck = at('neck')
  const collar = place(g, new T.Mesh(new T.TorusGeometry(.038, .006, 8, 20), new T.MeshStandardMaterial({ color: '#d8a81e' })), neck.x, neck.y + .004, neck.z)
  collar.rotation.x = Math.PI / 2
  g.updateMatrixWorld(true)
  bones.torso.attach(collar)
  sweetChild(child)
}

// Pack art names for each shelf of the cabinet, top to bottom. null leaves a gap or an unreadable brand.
const rows: (string | null)[][] = [
  [null, null, null, null, null, null, null, 'kent-lights', 'kent-lights', 'salem', null],
  [null, null, 'winston-gold', 'winston-gold', 'winston', 'kent', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro'],
  ['capstan', 'capstan', 'lucky', 'benson', 'benson', 'benson', 'benson', 'winston-gold', 'benson', 'benson', 'benson'],
  ['kent', 'kent', 'kent-lights', 'kent-lights', null, 'marlboro-lights', 'winston', 'winston', 'salem', 'salem', 'salem'],
  ['capstan', 'capstan', 'lucky', 'capstan', 'benson', 'marlboro', 'marlboro', 'winston', 'winston', 'marlboro', 'winston-gold'],
  ['benson', 'benson', 'kent', 'kent', 'marlboro', 'marlboro', 'marlboro', 'marlboro-lights', 'marlboro-lights', 'benson', 'benson'],
]

function cigarettes(g: T.Group) {
  const width = .57, height = .87, depth = .15, frame = new T.MeshStandardMaterial({ color: '#f4f4ee', roughness: .35, metalness: .2, emissive: '#3a3a38' }), r = random(88)
  box(g, [0, height / 2, .008], [width, height, .016], '#dcd8ca')
  for (const side of [-1, 1]) {
    box(g, [side * (width / 2 - .01), height / 2, depth / 2], [.02, height, depth], frame)
    place(g, new T.Mesh(new T.BoxGeometry(.024, height, .008), frame), side * (width / 2 - .012), height / 2, depth + .001)
  }
  place(g, new T.Mesh(new T.BoxGeometry(width, .02, .008), frame), 0, .012, depth + .001)
  for (const y of [.012, height - .18, height - .008]) box(g, [0, y, depth / 2], [width, .016, depth], frame)
  place(g, art('kent-header', width - .02, .17), 0, height - .092, depth + .002)
  for (const [i, row] of rows.entries()) {
    const y = .575 - i * .111
    box(g, [0, y, depth / 2], [width - .04, .006, depth - .02], '#3a3a34')
    box(g, [0, y, depth - .008], [width - .04, .007, .004], frame)
    for (const [j, name] of row.entries()) {
      const x = (j - 5) * .048 + (r() - .5) * .003
      if (!name) {
        if (i === 0 && j > 6) box(g, [x, y + .045, .09], [.042, .082, .022], '#dfe2e6')
        else if (i === 0 && j < 3) for (let k = 0; k < 4; k++) box(g, [x, y + .012 + k * .018, .09], [.047, .017, .07], j ? '#a8322a' : '#2a4a8a')
        continue
      }
      const side = '#d9d4c6', face = artMaterial('pack-' + name)
      const card = glossy({ color: side }, .08)
      const pack = new T.Mesh(new T.BoxGeometry(.045, .082, .022), [card, card, card, card, face, face] as T.Material[])
      place(g, pack, x, y + .044, .115 + (r() - .5) * .02, (r() - .5) * .12)
    }
  }
  box(g, [0, (height - .2) / 2, depth - .003], [width - .04, height - .22, .003], glass())
  // Two slanting glints on the sliding panes.
  const glint = new T.MeshBasicMaterial({ color: '#f4f6ee', transparent: true, opacity: .035, depthWrite: false })
  for (const [x, w] of [[-.1, .09], [.07, .025]] as const) place(g, new T.Mesh(new T.PlaneGeometry(w, height - .24), glint), x, (height - .2) / 2, depth).rotation.z = -.28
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
  for (const x of [-.56, -.14, .17, .62]) box(s, [x, 1.3, back + .016], [.022, 1.25, .012], '#c8c0ac')
  const ledge = (y: number) => { for (let x = -.66; x < .65; x += .066) board(s, x, x + .067, y, shelf, .22) }
  for (const y of [.34, .66, 1.07, 1.33, 1.6, 1.79]) ledge(y)
  // Top shelf: pink packs, Laurier pads and heart-printed paper rolls.
  cartons(s, wares.pink, -.64, 1.79, z, 1, 2, [.165, .056, .13], 2)
  cartons(s, wares.pink, -.43, 1.79, z, 1, 1, [.15, .05, .12], 3)
  cartons(s, wares.green, -.25, 1.79, z, 2, 2, [.11, .058, .13], 4)
  cartons(s, wares.laurier, 0, 1.79, z, 2, 3, [.11, .062, .13], 5)
  const rolls = ['#f0b4c0', '#f4dfae', '#aad4bc', '#e8b0cc'].map(tone => artMaterial('roll-hearts', 2, tone)), cap = glossy({ color: '#e8dcc4' }, .1)
  for (const [i, [x, y]] of ([[.27, 0], [.36, 0], [.45, 0], [.54, 0], [.62, 0], [.3, 1], [.39, 1], [.48, 1], [.57, 1], [.36, 2], [.52, 2]] as const).entries())
    drum(s, x, 1.79 + y * .09, z, .044, .088, rolls[(i + y) % 4], cap, i * 1.3)
  // Printed bands and name panels on the soft packs.
  for (const [x, y, w, n, tone] of [[-.558, 1.79, .165, 2, '#d8a23a'], [-.355, 1.79, .15, 1, '#d8a23a'], [-.138, 1.79, .22, 2, '#2f6a8a'], [.165, 1.79, .33, 3, '#27488c']] as const)
    for (let j = 0; j < n; j++) {
      const h = y + j * .062 + .03
      box(s, [x, h, z + .066], [w * .86, .012, .002], tone)
      box(s, [x - w * .12, h - .012, z + .066], [w * .34, .012, .002], '#f4f0e4')
    }
  // Second shelf.
  tinStack(s, wares.maling, -.64, 1.6, z, 3, 3, .027, .044, 6)
  tinStack(s, wares.milk, -.46, 1.6, z, 1, 1, .03, .05, 7)
  for (let i = 0; i < 4; i++) bottle(s, -.34 + i * .045, 1.6, z, .14, '#160d06', wares.sauce, '#8d8a80')
  tinStack(s, wares.ovaltine, -.08, 1.6, z, 2, 2, .048, .066, 8)
  tinStack(s, wares.fruit, .27, 1.6, z, 3, 1, .034, .07, 9)
  box(s, [.54, 1.636, z], [.13, .072, .1], '#2f5a3c')
  // Third shelf: yellow fish tins, red stacks, Ma Ling and papers.
  tinStack(s, wares.fish, -.65, 1.33, z, 3, 5, .035, .04, 10)
  tinStack(s, wares.sardine, -.4, 1.33, z, 1, 2, .03, .05, 11)
  tinStack(s, wares.sardine, -.33, 1.33, z + .01, 2, 4, .03, .042, 12)
  tinStack(s, wares.maling, -.19, 1.33, z, 5, 3, .033, .06, 13)
  tinStack(s, wares.fish, .2, 1.33, z, 2, 3, .03, .04, 14)
  for (let i = 0; i < 9; i++) {
    const paper = box(s, [.36 + (i % 4) * .065, 1.34 + i * .007, z + (i % 3) * .02], [.12, .01, .1], ['#cfc4a4', '#b9a47c', '#8f8470', '#c2b79c'][i % 4])
    paper.rotation.set(0, i * .7, (i % 3 - 1) * .12)
  }
  // Fourth shelf, with the Knorr Swiss boxes at the right.
  tinStack(s, wares.milk, -.4, 1.07, z, 3, 5, .034, .034, 15)
  tinStack(s, wares.milk, -.17, 1.07, z, 4, 3, .036, .038, 16)
  tinStack(s, wares.fish, .14, 1.07, z, 2, 2, .034, .04, 17)
  for (let i = 0; i < 4; i++) box(s, [.3, 1.09 + i * .04, z], [.11, .037, .1], glossy({ color: '#8d8c84' }, .4))
  tinStack(s, wares.sardine, .37, 1.07, z, 3, 2, .033, .045, 18)
  cartons(s, wares.knorr, .57, 1.07, z + .02, 1, 3, [.14, .042, .09], 19)
  for (const [i, y] of [.34, .66].entries()) cartons(s, i ? wares.soap : wares.snack, -.6, y, z, 7, 2, [.15, .09, .13], 20 + i)
  // Loose stock that fills the gaps between stacks.
  const r = random(404), loose = [wares.sardine, wares.fish, wares.maling, wares.milk, wares.fruit]
  for (const [row, y] of [1.07, 1.33, 1.6].entries()) for (let i = 0; i < 24; i++) {
    const x = -.6 + i * .05 + r() * .02
    tinStack(s, loose[(i + row * 2) % loose.length], x, y, shelf - .05, 1, 1 + Math.floor(r() * 3), .024, .044, row * 31 + i)
  }
  // Curling price slips tucked under the shelf lips.
  const slip = canvasMap(96, 48, c => {
    c.fillStyle = '#ddd2b0'
    c.fillRect(0, 0, 96, 48)
    c.strokeStyle = '#8a2a1c'
    c.lineWidth = 5
    c.lineCap = 'round'
    for (const [a, b, d, e] of [[14, 14, 14, 36], [28, 16, 44, 14], [44, 14, 30, 36], [58, 18, 70, 34], [70, 18, 58, 34], [80, 34, 82, 34]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke() }
  }), ticket = new T.MeshStandardMaterial({ map: slip, roughness: .9, side: T.DoubleSide })
  const tickets = random(909)
  for (const y of [1.07, 1.33, 1.6]) for (let i = 0; i < 6; i++) {
    const card = place(s, new T.Mesh(new T.PlaneGeometry(.048, .026), ticket), -.55 + i * .21 + tickets() * .05, y - .03, shelf + .124)
    card.rotation.set((tickets() - .5) * .4, 0, (tickets() - .5) * .28)
  }
  bend(s, g, curve)

  // Tall dark wooden case at the right.
  const caseZ = back + .34
  for (const x of [.67, 1.14]) box(g, [x, .95, caseZ], [.03, 1.9, .24], wood)
  box(g, [.905, .95, back + .225], [.44, 1.9, .01], '#3b2a1c')
  for (const y of [.55, .9, 1.02, 1.18, 1.33, 1.48, 1.64, 1.87]) board(g, .685, 1.125, y, caseZ, .23, '#4a3424')
  for (let i = 0; i < 5; i++) bottle(g, .94 + i * .04, 1.64, caseZ + .03, .1, '#2e1c10', wares.sauce, '#c6a53c')
  cartons(g, wares.gum, .7, 1.64, caseZ + .03, 2, 1, [.08, .1, .1], 30)
  cartons(g, wares.candy, .72, 1.48, caseZ + .02, 3, 1, [.1, .05, .12], 31)
  cartons(g, wares.green, .7, 1.33, caseZ + .02, 4, 2, [.06, .03, .1], 32)
  cartons(g, wares.pink, .9, 1.18, caseZ + .02, 2, 2, [.09, .035, .1], 33)
  cartons(g, wares.soap, .7, 1.02, caseZ + .02, 3, 2, [.11, .045, .1], 34)
  for (let i = 0; i < 6; i++) bottle(g, .72 + i * .05, .9, caseZ + .03, .1, '#c9c4b0', wares.milk, '#b3281c')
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
  // Finger pulls on the sliding panes, their aluminium track and a small barrel lock.
  const alu = new T.MeshStandardMaterial({ color: '#b8bab4', metalness: .8, roughness: .35 })
  for (const x of [-.025, .025]) box(cabinet, [x, .3, .156], [.008, .075, .008], alu)
  box(cabinet, [0, .352, .155], [.52, .008, .01], alu)
  rod(cabinet, [.055, .06, .15], [.055, .06, .164], .012, '#a8883c', 14)
  box(cabinet, [.055, .06, .165], [.002, .012, .001], '#2a2418')
  for (const [i, x] of [-1.0, -.86].entries()) {
    rod(g, [x, 1.88, -1.38], [x, 1.91 + i * .01, -1.38], .03, i ? '#9a7b32' : '#7a3a24', 10)
    place(g, new T.Mesh(new T.SphereGeometry(.026, 10, 8), glossy({ color: '#8d6a2a' }, .3)), x, 1.95, -1.38)
  }
  const board56 = place(g, new T.Group(), -.92, .9, -1.4, .12)
  place(board56, art('scrawl', .56, .15), 0, 0, 0)
  // A batten frame nailed round it, with the chalk hanging by its string.
  for (const e of [-1, 1]) {
    box(board56, [0, e * .083, .006], [.6, .018, .018], wood)
    box(board56, [e * .29, 0, .006], [.018, .15, .018], wood)
    for (const d of [-.083, .083]) rod(board56, [e * .29, d, .014], [e * .29, d, .019], .005, '#4a3a30', 8)
  }
  wire(board56, [[.29, .083, .02], [.32, -.02, .025], [.305, -.12, .024]], .0015, '#c8b898')
  rod(board56, [.305, -.12, .024], [.309, -.158, .026], .006, '#e8e4d8', 8)
  tag(board56, 'lane-tobacco-scrawl')

  const tin = new T.MeshStandardMaterial({ color: '#585b56', metalness: .65, roughness: .42 })
  said('lane-tobacco-kent')
  // Chest freezer with sliding glass lids, standing left of the counter.
  const steel = new T.MeshStandardMaterial({ map: (plaster('#8f928a', 66, 2.4)).map, metalness: .65, roughness: .34 }), bright = glossy({ color: '#c2c4bc' }, .45)
  box(g, [-.57, .4, -.92], [.7, .8, .6], tin)
  for (let i = 0; i < 60; i++) box(g, [-.9 + random(i + 5)() * .66, .02 + random(i + 9)() * .5 * random(i + 13)(), -.619], [.004 + random(i)() * .03, .003 + random(i + 1)() * .02, .001], '#2e2a22')
  box(g, [-.57, .815, -.92], [.74, .03, .64], steel)
  for (const x of [-.73, -.41]) {
    box(g, [x, .842, -.91], [.3, .006, .5], glass())
    for (const e of [-.15, .15]) box(g, [x + e, .842, -.91], [.014, .012, .52], bright)
  }
  box(g, [-.57, .842, -.63], [.66, .016, .02], bright)
  place(g, art('pepsi', .19, .27), -.74, .56, -.618)
  // The black lid seal, lid knobs, the motor grille and two feet.
  box(g, [-.57, .795, -.619], [.71, .014, .006], '#17181a')
  for (const x of [-.73, -.41]) rod(g, [x - .045, .856, -.69], [x + .045, .856, -.69], .008, '#2a2b28', 10)
  box(g, [-.4, .14, -.6175], [.22, .15, .004], '#2a2b27')
  for (let k = 0; k < 7; k++) box(g, [-.4, .08 + k * .02, -.614], [.2, .008, .004], bright)
  for (const x of [-.88, -.26]) box(g, [x, .012, -.65], [.05, .024, .05], '#26241f')
  wire(g, [[-.9, .86, -1.16], [-1.0, .84, -1.22], [-.95, .5, -1.24], [-.9, .03, -1.2]], .005, '#141310')
  telephone(g, -.9, .86, -1.12)

  said('lane-tobacco-freezer')
  // Front counter: an ice cream chest with sweets and gum on a shelf board.
  box(g, [.33, .36, -.72], [.98, .72, .42], tin)
  box(g, [.33, .745, -.72], [1.02, .05, .46], steel)
  box(g, [.33, .774, -.49], [1.02, .014, .02], bright)
  place(g, art('mountain-cream', .4, .08), .14, .69, -.508)
  // The two preserve jars are old brown plastic, much darker than new glass.
  about(g, 'shop-jar-plum', () => preserveJar(g, .33, .77, -.7, .15, .265, '話梅', 71, .06))
  // The counter's worn steel nosing runs under the jars.
  box(g, [.43, .764, -.6], [.46, .016, .02], new T.MeshStandardMaterial({ color: '#8c9094', metalness: .75, roughness: .32 })).rotation.z = -.02
  about(g, 'shop-jar-peel', () => preserveJar(g, .515, .77, -.69, .145, .245, '陳皮', 72, -.1))
  const mug = new T.MeshStandardMaterial({ color: '#2f9aa8', roughness: .35 })
  rod(g, [.655, .77, -.6], [.655, .855, -.6], .038, mug, 18)
  place(g, new T.Mesh(new T.TorusGeometry(.021, .007, 8, 16), mug), .614, .815, -.592)
  cartons(g, wares.gum, .0, .77, -.74, 1, 6, [.11, .035, .075], 50)
  cartons(g, wares.tissue, -.005, .98, -.74, 1, 1, [.12, .055, .08], 51)
  for (let i = 0; i < 3; i++) tinStack(g, [wares.candy, wares.gum, wares.fish][i], .11 + i * .038, .77, -.68, 1, 4, .017, .042, 52 + i)
  box(g, [-.1, .8, -.66], [.16, .055, .12], '#8d744c')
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
  // Folded sacking and string bundles stacked on a crate under the shelves.
  box(g, [.43, .42, -1.32], [.44, .84, .22], wood)
  for (let i = 0; i < 7; i++) {
    const fold = box(g, [.3 + (i % 3) * .13, .86 + i * .028, -1.3 - (i % 2) * .05], [.24 - (i % 3) * .04, .03, .16], ['#8a8676', '#5c6a80', '#b0a890', '#6a4a3a'][i % 4])
    fold.rotation.y = (i % 3 - 1) * .22
  }
  // Loose ends in the tall case: rags, coils and leaning cards.
  for (let i = 0; i < 38; i++) {
    const q = random(i + 71), y = [.55, .9, 1.02, 1.18, 1.33, 1.48, 1.64][i % 7]
    const bit = box(g, [.72 + q() * .36, y + .02 + q() * .03, caseZ + q() * .06], [.02 + q() * .07, .012 + q() * .05, .03], ['#6a6254', '#8a3a28', '#b4a888', '#2e3c4a', '#7a5a30'][i % 5])
    bit.rotation.z = (q() - .5) * .7
  }
  // Pale slotted uprights, a red charm, papers stuck up, striped cloth and jar labels.
  for (const x of [-.12, .16]) for (let y = .72; y < 1.72; y += .045) box(g, [x, y, back + .024], [.014, .022, .004], '#cfcabc')
  rod(g, [.02, 2.45, -1.45], [.02, 2.24, -1.45], .002, '#8a1c14', 3)
  place(g, new T.Mesh(new T.ConeGeometry(.035, .09, 10), glossy({ color: '#b86a1c' }, .25)), .02, 2.2, -1.45).rotation.z = Math.PI
  for (let i = 0; i < 9; i++) {
    const q = random(i + 205), slip = box(g, [-.34 + q() * .42, .9 + q() * .12, back + .03], [.07 + q() * .05, .09 + q() * .06, .002], ['#d9d0b4', '#c4b896', '#e4dcc4'][i % 3])
    slip.rotation.z = (q() - .5) * .4
    for (let k = 0; k < 4; k++) box(g, [slip.position.x, slip.position.y + .025 - k * .016, back + .033], [.04 + q() * .02, .003, .001], '#4a3a2a')
  }
  for (let i = 0; i < 7; i++) box(g, [.66, .8 + i * .022, -.95 - (i % 2) * .012], [.22 - (i % 3) * .02, .02, .18], ['#c9c4b4', '#8a94a8', '#d8d2c2', '#a86a60'][i % 4])
  said('lane-tobacco-shop')
  // Box fan on a crate at the right.
  box(g, [.93, .4, -1.12], [.34, .8, .3], wood)
  const fan = boxFan(.42)
  // An old fan, its casing browned and its insides dark.
  fan.traverse(part => {
    if (part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial) {
      part.material = part.material.clone()
      part.material.color.multiplyScalar(.55)
    }
  })
  place(g, fan, .89, .81, -1.08, -.12)
  // Its round black guard stands out of the casing, wires ringed and spoked.
  const guard = place(g, new T.Group(), .89, 1.02, -.985, -.12), black = aged('#14130f')
  // Speed knobs on the foot of the casing and its cloth flex looping down.
  for (const x of [.82, .87]) rod(g, [x, .842, -.985], [x, .842, -.962], .013, '#c8c0a8', 14)
  wire(g, [[1.08, .86, -1.12], [1.17, .7, -1.02], [1.12, .3, -.98], [1.16, .03, -.9]], .006, '#2a241c')
  said('lane-tobacco-fan')
  // The front chest's sloped glass lid, steel framed, running out towards the viewer.
  const lid = place(g, new T.Group(), -.3, .585, -.36, .22)
  lid.rotation.x = .2
  box(lid, [0, 0, 0], [.95, .02, .3], new T.MeshStandardMaterial({ color: '#161a19', roughness: .45, metalness: .2 }))
  for (const x of [-.47, 0, .47]) box(lid, [x, .014, 0], [.022, .016, .36], '#8f9290')
  for (const z of [-.15, .15]) box(lid, [0, .014, z], [.97, .018, .022], '#8a8d89')
  // Frosted packets showing under the glass, and a long glint.
  for (let i = 0; i < 16; i++) box(lid, [-.42 + i * .056, .012, (i % 3 - 1) * .07], [.04, .002, .05], ['#4a5654', '#6a6a5c', '#3a4446'][i % 3]).rotation.y = i
  box(lid, [.06, .016, .1], [.6, .001, .012], '#c4c8c2')
  for (const radius of [.04, .085, .13, .165, .182]) guard.add(new T.Mesh(new T.TorusGeometry(radius, radius > .17 ? .009 : .0028, 6, 40), black))
  for (let i = 0; i < 24; i++) rod(guard, [0, 0, .004], [Math.cos(i * Math.PI / 12) * .182, Math.sin(i * Math.PI / 12) * .182, -.004], .0022, black, 4)
  rod(guard, [0, 0, -.02], [0, 0, .014], .032, black, 16)
  place(g, new T.Mesh(new T.CircleGeometry(.185, 32), new T.MeshBasicMaterial({ color: '#0b0a08' })), .89, 1.02, -1.1, -.12)
  said('lane-tobacco-counter')
  // Stains and chips down the two chest fronts.
  const scuff = canvasMap(512, 256, c => {
    const s = random(515)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 4 ? '#1a150e2e' : '#8d8a7c14'
      c.fillRect(s() * 512, 256 - s() * s() * 256, 1 + s() * 9, 2 + s() * 22)
    }
  })
  const grime = new T.MeshStandardMaterial({ map: scuff, transparent: true, depthWrite: false, roughness: .7 })
  place(g, new T.Mesh(new T.PlaneGeometry(.7, .78), grime), -.57, .4, -.6185)
  place(g, new T.Mesh(new T.PlaneGeometry(.98, .7), grime), .33, .36, -.5085)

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
  // Wet-looking steel on the chest lids catches the lamp in long streaks.
  const streaks = canvasMap(256, 128, c => {
    const q = random(77)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(255,236,206,${.03 + q() ** 2 * .2})`
      c.fillRect(q() * 256, q() * 128, 20 + q() * 90, 1 + q() * 2)
    }
  })
  for (const [w, d, x, y, z] of [[.72, .6, -.57, .851, -.92], [1.0, .44, .33, .7715, -.72]] as const)
    place(g, new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: streaks, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .5 })), x, y, z).rotation.x = -Math.PI / 2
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
  for (let i = 0; i < 4; i++) wire(g, [[.6 + i * .03, 1.1, -1.05], [.72, .98 - i * .02, -.96], [.64 + i * .04, .8, -.98]], .0045, '#14110d')
  place(g, glassCase(.22, .1, .2), -.02, .86, -1.15)
  // What ends up on top of a shop's shelves: dark boxes, rags and coils.
  for (let i = 0; i < 46; i++) {
    const q = random(i + 1301), x = -.55 + q() * 1.15, y = 1.86 + (x > .66 ? .04 : 0) + q() * .03
    const thing = box(g, [x, y + .02 + q() * .04, -1.5 - q() * .12], [.04 + q() * .1, .025 + q() * .09, .06 + q() * .08], ['#2c241c', '#4a3a2a', '#1c1a18', '#6a5a44', '#54331f'][i % 5])
    thing.rotation.set((q() - .5) * .2, q() * 1.5, (q() - .5) * .25)
  }
  // Small goods crowding the counter's back edge and the freezer's far side.
  for (let i = 0; i < 34; i++) {
    const q = random(i + 1501), x = -.14 + q() * .5, z = -.82 - q() * .1
    if (i % 3) rod(g, [x, .77, z], [x, .8 + q() * .07, z], .012 + q() * .018, ['#5a3218', '#8a8a80', '#2f4a3a', '#7a2a1c'][i % 4], 10)
    else box(g, [x, .79, z], [.05 + q() * .05, .03 + q() * .05, .04], ['#b8a878', '#8a3426', '#d8d0bc'][i % 3]).rotation.y = q()
  }
  // Loose flex.
  wire(g, [[.62, 1.07, -1.3], [.5, .9, -1.28], [.68, .78, -1.2]], .004, '#c8c2ae')
  wire(g, [[-.64, 2.3, -1.5], [-.5, 2.0, -1.4], [-.66, 1.8, -1.4]], .004, '#1d1a15')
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
  return { group: g, footprint: { width: 2.6, depth: 1.8 }, solids: [[-.95, .85, -1.25, -.48], [-1.3, 1.3, -1.8, -1.45]] }
}