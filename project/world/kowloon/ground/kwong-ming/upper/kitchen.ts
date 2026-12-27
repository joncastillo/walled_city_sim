import { conditionFor } from '../../../condition'
import { about, tag } from '../../../../../../engine/tag'
import { dryJar, gasCylinder, gasStove, oilTinAndPot, footGrime, splashback, teaCloth, utensilRail, worktop, washBasin, waterUrn, wok } from '../../../../../components/household/cooking-things'
import { crt } from '../../../../../components/household/crt'
import { reclaimed } from '../../../../../materials/reclaimed'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { box, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { washroom } from '../../../interiors/washroom'
import { homeY, counter } from './plan'

export function kitchenette(parent: T.Group, scene: T.Scene) {
  about(parent, 'home-toilet-corner', () => { washroom(parent,scene) })
  kitchenCounter(parent, scene, homeY)
}

// The narrow counter: stove and wok, fridge, sink with its water urn, shelves and a small set.
export function kitchenCounter(parent: T.Group, scene: T.Object3D, floor: number) {
  const [a,b,c,d] = counter
  const x = (a+b)/2, z = (c+d)/2
  const wood = reclaimed(1)
  const g = new T.Group()
  tag(g, 'home-water-urn')
  parent.add(g)
  g.position.y = floor
  about(g, 'home-kitchen-shelves', () => { for (const end of [c+.02,d-.02]) box(g,[x,.42,end],[b-a,.84,.034],wood)
  for (const h of [.065,.83,1.61,1.98]) box(g,[x,h,z],[b-a-.009,.035,d-c-.079],wood)
  // Uprights against the wall carry the two high shelves.
  for (const end of [c+.06,d-.06]) box(g,[b-.02,1.405,end],[.028,1.15,.04],wood) })
  // Built facing +Z, then turned so their fronts face out from the wall.
  const put = (thing: T.Object3D, id: string, px: number, py: number, pz: number, turn = -Math.PI / 2) => {
    thing.position.set(px, py, pz)
    thing.rotation.y = turn
    g.add(tag(thing, id))
  }
  for (let i=0;i<3;i++) put(dryJar(i as 0|1|2), 'home-kitchen-jars', x, 1.63, c+.09+i*.126, -Math.PI/2+(i-1)*.18)
  const tv = crt(2, conditionFor(85, 'kitchen'))
  tv.name = 'kitchen-set'
  tv.scale.setScalar(.66)
  tv.position.set(x, floor+1.628, d-.22)
  tv.rotation.y = -Math.PI/2
  scene.add(tag(tv, 'home-kitchen-tv'))
  const pot = c+.21, tap = d-.208
  put(splashback(d-c, .745, pot-c), 'home-kitchen-shelves', b-.003, 1.22, z)
  // The aluminium top lies on the board; what stands on it stands 3 mm up.
  put(worktop(d-c-.024, b-a-.008, (pot-c-.012)/(d-c-.024), (tap-c-.012)/(d-c-.024)), 'home-kitchen-shelves', x-.004, .8475, z)
  put(teaCloth(), 'home-kitchen-shelves', a, .8505, pot+.215)
  // The rubber collar where the gas hose comes up through the top.
  about(g, 'home-kitchen-stove', () => {
    const collar = new T.Mesh(new T.TorusGeometry(.013, .0045, 8, 18).rotateX(Math.PI/2), new T.MeshStandardMaterial({ color:'#26221e', roughness:.7 }))
    collar.position.set(b-.052, .8515, pot+.127)
    g.add(collar)
  })
  put(footGrime(b-a), 'home-kitchen-shelves', x, 0, c+.0022, Math.PI)
  put(footGrime(b-a), 'home-kitchen-shelves', x, 0, d-.0022, 0)
  put(gasStove(), 'home-kitchen-stove', x-.008, .851, pot)
  // The handle lies along the counter, out of the way of a passer-by.
  put(wok(), 'home-wok', x-.008, .972, pot, -Math.PI/2-.3)
  put(gasCylinder(), 'home-kitchen-stove', x, .083, pot, -.6)
  wire(g,[[x,1.043-.56,pot],[x+.04,.56,pot+.11],[b-.06,.7,pot+.15],[b-.05,.9,pot+.12],[x+.12,.89,pot+.02]],.009,'#c9762e')
  // Hung from the front of the jar shelf, over the wok.
  put(utensilRail(), 'home-kitchen-stove', x-.162, 1.575, pot+.07)
  about(g, 'home-kitchen-stove', () => { for (const side of [-.14,.14]) box(g,[x-.163,1.5845,pot+.07+side],[.004,.022,.014],'#55534c') })
  put(oilTinAndPot(), 'home-kitchen-shelves', x, .083, tap-.02)
  const fridge = new T.Mesh(new RoundedBoxGeometry(.354,.685,.67,3,.023),
    new T.MeshPhongMaterial({ color:'#c6bf98',shininess:28 }))
  fridge.position.set(x,.433,z)
  g.add(tag(fridge, 'home-fridge'))
  about(g, 'home-fridge', () => { box(g,[a-.003,.43,z],[.031,.659,.646],'#adb598')
  rod(g,[a-.036,.42,z+.24],[a-.036,.68,z+.24],.017,'#857e6d') })
  put(washBasin(), 'home-kitchen-sink', x, .851, tap)
  box(g,[x,1.236,tap],[.306,.026,.32],wood)
  for (const side of [-.12,.12]) { rod(g,[b-.012,1.07,tap+side],[x-.08,1.222,tap+side],.008,'#3c3b37',8); rod(g,[b-.012,1.07,tap+side],[b-.012,1.224,tap+side],.008,'#3c3b37',8) }
  put(waterUrn(), 'home-water-urn', x+.015, 1.249, tap)
}
