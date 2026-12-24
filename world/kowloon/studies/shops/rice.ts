import { T, box, rod, plaster, tube, place, random, glow, light, wire, drum, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { floorContact } from './contact'
import { room } from './rice-room'
import { passage } from './rice-passage'
import { counter } from './rice-counter'
import { bottles } from './rice-bottles'
import { riceTrays } from './rice-trays'
import { riceSacks } from './rice-sacks'
import { riceFreezers } from './rice-freezer'
import { wallGoods, cornerCases, crowded } from './rice-goods'
import { hungGoods, hungCentre, pouch } from './rice-hanging'
import { wares, cartons, jar, bottle, board, print } from './wares'
import { bag } from './crumple'
import { grimy } from './flour-wear'
import { loadRubbish } from '../../../../components/props/rubbish'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { shopFinish } from '../../../../materials/shop-finish'
import { reclaimed } from '../../../../materials/reclaimed'

// The soft bloom round a bare lamp.
let halo: T.Texture | undefined
function glare(g: T.Object3D, x: number, y: number, z: number, size: number, strength = .8) {
  halo ??= canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    fade.addColorStop(0, '#fff6e0ff')
    fade.addColorStop(.2, '#ffecc466')
    fade.addColorStop(1, '#ffecc400')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  })
  const bloom = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, opacity: strength }))
  bloom.scale.setScalar(size)
  return place(g, bloom, x, y, z)
}

// P39's lamp: a spun enamel pan with a rolled rim, white inside, on a ribbed brass neck.
function panShade(g: T.Object3D, x: number, y: number, z: number) {
  const spin = (points: number[][]) => new T.LatheGeometry(points.map(([a, b]) => new T.Vector2(a, b)), 40)
  const enamel = new T.MeshStandardMaterial({ map: canvasMap(256, 128, c => {
    const r = random(3920)
    c.fillStyle = '#56625a'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = ['#1c140c90', '#8a4a1a70', '#c8ccc030'][i % 3]
      c.beginPath(); c.ellipse(r() * 256, i % 3 ? r() * 30 : r() * 128, .5 + r() * r() * 7, .5 + r() * 3, 0, 0, Math.PI * 2); c.fill()
    }
  }), roughness: .3, metalness: .2 })
  place(g, new T.Mesh(spin([[.155, 0], [.148, .014], [.12, .036], [.078, .056], [.042, .066], [.03, .078], [.028, .098], [.012, .106], [0, .106]]), enamel), x, y, z)
  place(g, new T.Mesh(spin([[0, .058], [.04, .056], [.08, .044], [.118, .026], [.15, .002]]), new T.MeshStandardMaterial({ color: '#e8e2d0', emissive: '#ffe2ac', emissiveIntensity: .45, side: T.DoubleSide, roughness: .35 })), x, y, z)
  place(g, new T.Mesh(new T.TorusGeometry(.154, .0045, 6, 48).rotateX(Math.PI / 2), enamel), x, y, z)
  for (let i = 0; i < 3; i++) place(g, new T.Mesh(new T.TorusGeometry(.022, .004, 5, 24).rotateX(Math.PI / 2), aged('#8a6a2a')), x, y + .11 + i * .009, z)
}

// Everything that has collected overhead: flex, pipes, hooks, loose rag and cloudy film bags on strings.
function overhead(g: T.Group) {
  const r = random(3107), dark = ['#17140f', '#2b261e', '#453d2e', '#5c5444']
  for (let i = 0; i < 46; i++) {
    const x = -1.6 + r() * 3.2, z = -.15 - r() * 1.7, y = 2.34 + r() * .24
    wire(g, [[x, 2.6, z], [x + (r() - .5) * .5, y - r() * .2, z + (r() - .5) * .3], [x + (r() - .5) * .8, y + .1, z + (r() - .5) * .5]], .002 + r() * .006, dark[i % 4])
  }
  for (let i = 0; i < 12; i++) {
    const z = -.2 - r() * 1.7, y = 2.3 + r() * .27
    rod(g, [-1.64, y, z], [-.1 + r() * 1.7, y - r() * .2, z + (r() - .5) * .6], .006 + r() * .016, dark[1 + i % 3], 6)
  }
  for (let i = 0; i < 18; i++) {
    const x = .94 + i % 6 * .13 + r() * .03, z = -.86 - Math.floor(i / 6) * .3 - r() * .04, y = 1.56 + r() * .4, size = .03 + r() * .022
    pouch(g, x, y, z, size, size * 2.6, ['#d8d4c4', '#a5906c', '#b9b4a2', '#8a6a48'][i % 4], 500 + i)
    rod(g, [x, y + size * 2.5, z], [x + (r() - .5) * .04, 2.6, z], .0016, '#4a4438', 3)
  }
}

// The hanging bags are the shared rubbish pieces, so load those first.
export const riceFigures = () => loadRubbish()

// Rice and bottle store beside a passage, after P39.
export function riceStore(): Shop {
  const g = new T.Group(), wood = reclaimed(3), r = random(915), back = -2.15
  const said = sections(tag(g, 'lane-rice-store'))
  room(g, back)
  said('lane-rice-store')
  passage(g, back)
  // The stair over the passage, seen from underneath: it climbs from the store post up to the left, with its
  // two strings, the backs of the steps and the pipes that follow it up.
  const foot = [.02, 1.66] as const, head = [-1.5, 2.72] as const
  const up = (t: number, drop = 0): [number, number] => [foot[0] + (head[0] - foot[0]) * t, foot[1] + (head[1] - foot[1]) * t - drop]
  for (let i = 0; i < 9; i++) {
    // No two steps were cast alike: each sits a little out of true, worn to its own depth, one corner knocked off.
    const k = random(520 + i), [x, y] = up((i + .5 + (k() - .5) * .34) / 9)
    const step = place(g, new T.Group(), x, y + (k() - .5) * .022, back + .36 + (k() - .5) * .035, (k() - .5) * .09)
    step.rotation.z = (k() - .5) * .08
    const deep = .17 + k() * .055, wide = .56 + k() * .07, broken = k() < .5 ? .07 + k() * .1 : 0
    box(step, [0, .05, -broken / 2], [deep, .03 + k() * .012, wide - broken], plaster('#4a453a', 40 + i % 4, 2.4))
    if (broken) box(step, [-.03, .05, wide / 2 - broken / 2], [deep - .06, .03, broken], plaster('#3a362e', 44, 2.4))
    box(step, [deep / 2 - .01, 0, 0], [.025, .08 + k() * .035, wide - broken], '#2a2620')
    // A rusted angle iron bolted along most nosings, its ends bent down on to the string.
    if (i !== 3) box(step, [deep / 2 + .003, .066, -broken / 2], [.012, .012, wide + .02 - broken], aged('#6a4228'))
    for (const d of [-.26, .26]) rod(step, [deep / 2 + .004, -.02, d], [deep / 2 + .012, -.02, d], .012, aged('#7a5030'), 8)
    // Grit and paper trodden to the front of the tread.
    for (let j = 0; j < 5; j++) box(step, [deep / 2 - .01 - k() * .05, .07, (k() - .5) * wide * .8], [.008 + k() * .022, .004 + k() * .006, .008 + k() * .03], ['#5a5446', '#8a826c', '#2a261e'][j % 3]).rotation.y = k() * 3
  }
  // The handrail: a greasy pipe on flat stays up the open side of the stair.
  const [rx, ry] = up(0, -.62), [tx, ty] = up(.92, -.62)
  rod(g, [rx, ry, back + .68], [tx, ty, back + .68], .022, glossy({ color: '#6a5a44' }, .35), 12)
  for (const t of [.08, .48, .88]) rod(g, [...up(t, .02), back + .66], [...up(t, -.62), back + .68], .009, aged('#4a3a2c'), 6)
  for (const z of [back + .08, back + .64]) rod(g, [...up(0, .03), z], [...up(1, .03), z], .035, '#2e2a22', 8)
  for (const [i, drop] of [.11, .17, .25, .36, .41].entries()) rod(g, [...up(0, drop), back + .1 + i * .07], [...up(1, drop), back + .14 + i * .09], .011 + (i % 3) * .007, ['#1c1a15', '#4c463a', '#2a2620'][i % 3], 8)
  for (const y of [1.56, 1.66]) rod(g, [-1.0, y + .12, back + .1], [.0, y, back + .2], .014, '#3b362c', 7)
  for (let i = 0; i < 7; i++) {
    const [x, y] = up(.1 + r() * .7, .12)
    wire(g, [[x, y, back + .3 + r() * .3], [x + (r() - .5) * .16, y - .28 - r() * .2, back + .2], [x + .1 + r() * .2, y - .1, back + .14]], .005, '#15130f')
  }
  said('lane-rice-passage')
  counter(g, r)
  said('lane-rice-rolls')
  // Black damp patches climbing the left wall and lost paint under the window.
  const damp = canvasMap(256, 256, c => {
    const s = random(77)
    for (let i = 0; i < 1400; i++) {
      const x = s() * 256, y = 256 - s() * s() * 250
      c.fillStyle = i % 9 ? '#15130f1c' : '#b7b0a022'
      c.beginPath()
      c.ellipse(x, y, 2 + s() * 12, 2 + s() * 20, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(2.1, 2.55), new T.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: .9 })), -1.646, 1.28, -1.07, Math.PI / 2)
  // Sheets of film and a cloth heaped under the printed bags and along the left cases.
  for (let i = 0; i < 9; i++) bag(g, .72 + r() * .7, .02, -.5 - r() * .2, .13 + r() * .06, .2 + r() * .14, ['#6e685a', '#4a453a', '#8f897a'][i % 3], 300 + i)

  // Coils of rope, stacked tins and stained cartons along the foot of the counter and passage mouth.
  for (let i = 0; i < 4; i++) place(g, new T.Mesh(new T.TorusGeometry(.07 - i * .006, .012, 6, 24), grimy('#8a744c', 204, { dirt: 1 })), -1.44, .04 + i * .022, -.2).rotation.x = Math.PI / 2
  for (const [x, y, z, w, h] of [[-1.5, 1.45, -1.56, .26, .16], [1.5, .0, -.05, .24, .22]] as const) box(g, [x, y + h / 2, z], [w, h, .24], grimy('#97774c', Math.round(w * 700), { carton: true, dirt: 1 })).rotation.y = (r() - .5) * .3

  said('lane-rice-store')
  bottles(g, r)
  said('lane-rice-bottles')
  wallGoods(g, back)
  said('lane-rice-goods')
  riceTrays(g, r)
  said('lane-rice-trays')
  // Big glass jars of dried goods behind the trays.
  for (const [i, x] of [.72, .92, 1.1].entries()) jar(g, x, .86, -1.5, .085, .2, ['#8a5a28', '#b0843c', '#6a3a20'][i], '#8d8c84', 10 + i)
  box(g, [.92, .43, -1.5], [.66, .86, .2], wood)

  cornerCases(g)
  said('lane-rice-goods')
  riceSacks(g, r)
  said('lane-rice-sacks')
  riceFreezers(g)
  said('lane-rice-freezer')
  hungGoods(g)
  said('lane-rice-hanging')
  hungCentre(g)
  // Rows of bottles climbing the right wall.
  for (const [row, y] of [1.14, 1.5, 1.86, 2.2].entries()) {
    board(g, 1.3, 1.65, y, -.95 - row * .05, .2)
    for (let i = 0; i < 6; i++) bottle(g, 1.33 + i * .056, y, -.95 - row * .05, .2 + r() * .04, ['#241208', '#2e5a2c', '#c8d4c0'][(row + i) % 3], wares.soda)
  }
  // Loose cartons and tins crowding the back of the counter.
  for (let i = 0; i < 6; i++) cartons(g, [wares.soap, wares.milk, wares.candy, wares.sardine][i % 4], .7 + (i % 3) * .31, .86 + Math.floor(i / 3) * .14, -1.66, 2, 2, [.12, .065, .1], 120 + i)
  // A hanging pan lamp.
  const iron = aged('#3a342a')
  panShade(g, .66, 2.03, -.9)
  rod(g, [.66, 2.1, -.9], [.66, 2.6, -.9], .005, iron, 4)
  place(g, new T.Mesh(new T.SphereGeometry(.032, 18, 12), glow('#ffe8c0', 2)), .66, 2.02, -.9)
  tube(g, 1.05, 2.4, -.5, .7, 1.6, '#ffe0b0')
  light(g, [.6, 1.4, .2], '#ffc888', .8, 3)
  crowded(g, back)
  said('lane-rice-goods')
  // Wet litter and seepage down the passage floor, and a drain hose along the left case.
  for (let i = 0; i < 46; i++) {
    const q = random(i + 2400)
    box(g, [-.95 + q() * .95, .008, back + .25 - q() * 1.9], [.02 + q() * .09, .004, .012 + q() * .05], ['#8a887c', '#4a4a42', '#c8c4b4'][i % 3]).rotation.y = q() * 3
  }
  wire(g, [[-1.15, .03, .1], [-.95, .03, -.6], [-.85, .03, -1.5], [-.9, .03, back - .4]], .02, '#2a2a26')
  // The photo's stair side is a thicket of pipes and drooping cable, and the passage doorway catches the lamp.
  for (let i = 0; i < 26; i++) {
    const q = random(i + 2700), x = -.95 + q() * .9, z = back + .1 + q() * .45, top = 2.6, low = 1.75 + q() * .5
    if (i % 3) rod(g, [x, top, z], [x + (q() - .5) * .12, low, z - q() * .1], .006 + q() * .022, ['#3a362c', '#57524a', '#1c1a15', '#6a6458'][i % 4], 7)
    else wire(g, [[x, top, z], [x + .15, low - .1, z + .1], [x + .42, low + .25, z]], .006, '#15130f')
  }
  light(g, [-.55, 1.5, back - 1.7 + .75], '#f0f0e0', 2.4, 2.2)
  // Slack washing cord strung along the left wall to the rolls, and coiled rope under the counter mouth.
  wire(g, [[-1.63, 1.86, -.1], [-1.6, 1.72, -.5], [-1.62, 1.82, -.85], [-1.6, 1.7, -1.3]], .004, '#2a261e')
  for (let i = 0; i < 5; i++) {
    const coil = place(g, new T.Mesh(new T.TorusGeometry(.09 - i * .006, .012, 6, 22), new T.MeshStandardMaterial({ color: '#6a624c', roughness: .95 })), .08 + i * .006, .03 + i * .022, -.3)
    coil.rotation.x = Math.PI / 2
  }
  said('lane-rice-passage')
  overhead(g)
  // Small and faint: the hanging goods have to read through them from the lane.
  glare(g, .66, 2.02, -.86, .24, .5)
  glare(g, 1.05, 2.4, -.46, .42, .35)
  glare(g, .34, 2.14, -1.4, .2, .25)
  glare(g, -.72, 1.95, back - 1.32, .55, .75)
  floorContact(g)
  return { group: g, footprint: { width: 3.3, depth: 3.97 }, solids: [[-1.65, -1.18, -1.8, 0], [-.1, 1.65, -2.2, -.08]] }
}
