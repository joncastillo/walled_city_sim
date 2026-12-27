import { tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { corrugatedSheet } from '../../../../../components/architecture/corrugated-sheet'
import { crate, mop, peelTray, potPlant, sausages } from '../../../../../components/household/balcony-things'
import { flat, homeY, partition } from './plan'
import { cageFittings, type Opening } from './home-cage-fittings'
import { reclaimed } from '../../../../../materials/reclaimed'
import { poleTowel } from '../../../../../components/household/pole-towel'

// The window behind the cage, as [left, right, sill, head] in the cage's frame.
const laneWindow: Opening = [-1.17, 1.17, .73, 2.12]

export function homeCage(parent: T.Group, opening = laneWindow) {
  const g = new T.Group()
  tag(g, 'home-balcony-cage')
  g.position.set(-9.28,homeY,flat[2]-partition)
  parent.add(g)
  const metal = aged('#416456')
  const rail = aged('#655445')
  // A steel floor tray on an angle frame, boards laid across it with gaps.
  box(g,[0,.562,-.405],[2.7,.012,.8],rail)
  for (let i=0;i<5;i++) {
    const z = -.08-i*.163
    box(g,[0,.592,z],[2.66+(i%2)*.02,.046,.15],reclaimed(i%2 ? 1 : 3))
    // Two nails into every joist.
    for (let x=-1.32; x<=1.33; x+=.44) for (const dz of [-.045,.045]) box(g,[x,.6155,z+dz],[.008,.002,.008],rail)
  }
  for (const z of [-.012,-.806]) box(g,[0,.59,z],[2.74,.075,.018],metal)
  for (const side of [-1,1]) box(g,[side*1.362,.59,-.405],[.018,.075,.81],metal)
  // The roof: a rusting corrugated sheet on two cross bars, lapping past the front.
  // The bars are welded up to the front one; the back one stands higher on short stubs, so the rain runs off.
  const pitch = .076, rise = .012, sheetY = (z: number) => 2.36 + .07*z/.9
  g.add(corrugatedSheet(-1.42,1.42,2.36,0,-.9,.07,aged('#77685a'),{ pitch, rise, seed:41 }))
  const [backY, frontY] = [2.33, 2.273]
  box(g,[0,backY,-.05],[2.76,.028,.03],metal)
  box(g,[0,frontY,-.78],[2.76,.028,.03],metal)
  for (const x of [-1.34,0,1.34]) rod(g,[x,2.22,-.008],[x,backY,-.05],.014,metal,8)
  const sideY = (z: number) => backY + (frontY-backY)*(-z-.05)/.73
  for (const side of [-1,1]) rod(g,[side*1.34,backY,-.05],[side*1.34,frontY,-.78],.015,metal,8)
  // Roofing nails on washers, through the crests into both cross bars.
  const rust = aged('#7a4b2c')
  for (let k=-17;k<=16;k+=3) {
    const x = pitch*(k+.25)
    for (const z of [-.05,-.77]) {
      const y = sheetY(z)+rise
      rod(g,[x,y-.002,z],[x,y+.003,z],.012,rust,10)
      rod(g,[x,y+.003,z],[x,y+.01,z],.0045,rust,6)
    }
  }
  cageFittings(g,metal,rail,opening)
  for (const y of [.65,1.05,1.85,2.24]) {
    box(g,[0,y,-.79],[2.71,.028,.01],metal)
    for (const side of [-1,1]) box(g,[side*1.34,y,-.387],[.01,.028,.774],metal)
  }
  for (let i=-10;i<=10;i++) {
    const x = i*.134
    const radius = i%5 ? .009 : .016
    // The bars stop at the hatch, which swings out with its own.
    if (i>=3 && i<=6) {
      rod(g,[x,.62,-.79],[x,1.05,-.79],radius,metal,8)
      rod(g,[x,1.85,-.79],[x,2.27,-.79],radius,metal,8)
      rod(g,[x,1.063,-.806],[x,1.837,-.806],.009,metal,8)
    } else rod(g,[x,.62,-.79],[x,2.27,-.79],radius,metal,8)
    // The weld bead where each bar crosses a flat.
    for (const y of [.65,1.05,1.85,2.24]) box(g,[x,y,-.797],[i%5 ? .024 : .038,.018,.012],rail)
  }
  // Diamonds of bent strip between the two upper flats, the smith's one ornament.
  for (let i=-10;i<=10;i+=2) box(g,[i*.134,1.99,-.798],[.022,.018,.012],rail)
  for (let i=-9;i<=9;i+=2) {
    const x = i*.134
    // Wide enough that their points meet, and are welded, on the bars either side.
    for (const [a,b] of [[[-.134,0],[0,.075]],[[0,.075],[.134,0]],[[.134,0],[0,-.075]],[[0,-.075],[-.134,0]]])
      rod(g,[x+a[0],1.99+a[1],-.796],[x+b[0],1.99+b[1],-.796],.0055,metal,6)
  }
  for (const side of [-1,1]) {
    const x = side*1.34
    for (let j=1;j<=5;j++) rod(g,[x,.62,-j*.13],[x,sideY(-j*.13),-j*.13],.01,metal,8)
    rod(g,[x,.12,0],[x,.56,-.74],.025,rail)
    // Bolted plates where the struts meet the wall.
    box(g,[x,.12,-.008],[.09,.11,.016],rail)
  }
  rod(g,[-1.34,1.94,-.48],[1.34,1.94,-.48],.014,'#876642')

  const put = (thing: T.Object3D, x: number, y: number, z: number, turn = 0) => {
    thing.position.set(x,y,z)
    thing.rotation.y = turn
    g.add(thing)
    return thing
  }
  const deck = .615
  put(potPlant('leafy',12), -1.12, deck, -.62)
  put(potPlant('aloe',5), -.72, deck, -.67)
  put(potPlant('onions',7), .12, deck, -.66)
  put(potPlant('leafy',31), .5, deck, -.63, 1.7).scale.setScalar(.86)
  put(potPlant('onions',19), .33, deck, -.42, 2).scale.setScalar(.82)
  put(crate(), 1.08, deck, -.55, -.12)
  put(potPlant('aloe',23), 1.08, deck+.2, -.55).scale.setScalar(.7)
  put(peelTray(), -.3, deck, -.52, .4)
  put(mop(), -1.24, deck, -.18).rotation.set(-.04,0,.07)
  for (const [x,drop,seed] of [[.56,.02,5],[.72,.09,11]]) {
    wire(g,[[x,2.24,-.78],[x,2.18,-.7],[x,1.7-drop,-.7]],.0022,'#55524a')
    put(sausages(seed), x, 1.7-drop, -.7, .3)
  }

  // Two towels on the drying pole.
  const inside = { pole: .014, sways: true }
  put(tag(poleTowel({ ...inside, seed: 47, wide: .31, front: .55, back: .27, colour: '#5e8991', band: '#cfd6c4',
    skew: .055, gather: .2 }), 'home-towels'), -.6, 1.94, -.48)
  put(tag(poleTowel({ ...inside, seed: 41, wide: .3, front: .4, back: .36, colour: '#a45347', band: '#e1cd9a',
    skew: -.04, gather: .07, corner: { side: -1, size: .11 } }), 'home-towels'), .98, 1.94, -.48)
  // The greeting towel is out on the thin pole, in front of the bars, clear of the hatch and the pole's joints.
  // The pole climbs .025 over its 2.99, and the bars are just behind it, so this one hangs still with a flat back.
  const x = -.315
  put(tag(poleTowel({ seed: 43, pole: .013, wide: .29, front: .43, back: .2, colour: '#d6cdb4', band: '#a3322a',
    skew: .028, gather: .06, word: true, flatBack: true }), 'home-towels'), x, 1.035+(x+1.52)/2.99*.025, -.835)
    .rotation.z = Math.atan(.025/2.99)
}
