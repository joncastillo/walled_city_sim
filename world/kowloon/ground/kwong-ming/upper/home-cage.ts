import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { corrugatedSheet } from '../../../../../components/architecture/corrugated-sheet'
import { crate, mop, peelTray, potPlant, sausages } from '../../../../../components/household/balcony-things'
import { flat, homeY, partition } from './plan'
import { cageFittings } from './home-cage-fittings'

export function homeCage(parent: T.Group) {
  const g = new T.Group()
  tag(g, 'home-balcony-cage')
  g.position.set(-9.28,homeY,flat[2]-partition)
  parent.add(g)
  const metal = aged('#416456')
  const rail = aged('#655445')
  // A steel floor tray on an angle frame, boards laid across it with gaps.
  box(g,[0,.562,-.405],[2.7,.012,.8],rail)
  for (let i=0;i<5;i++) box(g,[0,.592,-.08-i*.163],[2.66+(i%2)*.02,.046,.15],aged(i%2 ? '#6f5a44' : '#5d4a38'))
  for (const z of [-.012,-.806]) box(g,[0,.59,z],[2.74,.075,.018],metal)
  for (const side of [-1,1]) box(g,[side*1.362,.59,-.405],[.018,.075,.81],metal)
  // The roof: a rusting corrugated sheet on two cross bars, lapping past the front.
  g.add(corrugatedSheet(-1.42,1.42,2.325,0,-.9,.07,aged('#77685a'),{ pitch:.076, rise:.012, seed:41 }))
  for (const z of [-.05,-.78]) box(g,[0,2.29,z],[2.76,.028,.03],metal)
  for (const side of [-1,1]) box(g,[side*1.34,2.29,-.41],[.028,.028,.76],metal)
  cageFittings(g,metal,rail)
  for (const y of [.65,1.05,1.85,2.24]) {
    box(g,[0,y,-.79],[2.71,.028,.01],metal)
    for (const side of [-1,1]) box(g,[side*1.34,y,-.387],[.01,.028,.774],metal)
  }
  for (let i=-10;i<=10;i++) {
    const x = i*.134
    rod(g,[x,.62,-.79],[x,2.27,-.79],i%5 ? .009 : .016,metal,8)
    // The weld bead where each bar crosses a flat.
    for (const y of [.65,1.05,1.85,2.24]) box(g,[x,y,-.797],[i%5 ? .024 : .038,.018,.012],rail)
  }
  // Diamonds of bent strip between the two middle flats, the smith's one ornament.
  for (let i=-9;i<=9;i+=2) {
    const x = i*.134
    for (const [a,b] of [[[-.067,0],[0,.075]],[[0,.075],[.067,0]],[[.067,0],[0,-.075]],[[0,-.075],[-.067,0]]])
      rod(g,[x+a[0],1.85+a[1]+.14,-.796],[x+b[0],1.85+b[1]+.14,-.796],.0055,metal,6)
  }
  for (const side of [-1,1]) {
    const x = side*1.34
    for (let j=1;j<=5;j++) rod(g,[x,.62,-j*.13],[x,2.27,-j*.13],.01,metal,8)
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

  for (const [i,x] of [-.94,-.56,.99].entries()) {
    const length = [.58,.38,.72][i]
    const cloth = new T.PlaneGeometry(.32,length,16,8)
    const p = cloth.attributes.position
    for (let j=0;j<p.count;j++) {
      const u=p.getX(j), v=p.getY(j)
      p.setXYZ(j,u,v+.014*Math.cos(u*24),.021*Math.sin(u*51+v))
    }
    cloth.computeVertexNormals()
    const towel = new T.Mesh(cloth,new T.MeshLambertMaterial({
      color:['#a45347','#e1cd9a','#5e8991'][i],side:T.DoubleSide,
    }))
    towel.position.set(x,1.93-length/2,-.48)
    g.add(tag(towel, 'home-towels'))
    for (const dx of [-.12,.12]) tag(box(g,[x+dx,1.94,-.48],[.016,.082,.039],'#b1814e'), 'home-towels')
  }
}
