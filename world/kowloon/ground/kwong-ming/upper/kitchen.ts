import { conditionFor } from '../../../condition'
import { about, tag } from '../../../../../engine/tag'
import { crt } from '../../../../../components/household/crt'
import { reclaimed } from '../../../../../materials/reclaimed'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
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
  const steel = aged('#857e6d')
  const g = new T.Group()
  tag(g, 'home-water-urn')
  parent.add(g)
  g.position.y = floor
  about(g, 'home-kitchen-shelves', () => { for (const end of [c+.02,d-.02]) box(g,[x,.42,end],[b-a,.84,.034],wood)
  for (const h of [.065,.83,1.61,1.98]) box(g,[x,h,z],[b-a-.009,.035,d-c-.079],wood)
  // Uprights against the wall carry the two high shelves.
  for (const end of [c+.06,d-.06]) box(g,[b-.02,1.405,end],[.028,1.15,.04],wood) })
  about(g, 'home-kitchen-jars', () => { for (let i=0;i<3;i++) {
    const p = c+.09+i*.126
    const h = .14 + i%3*.042
    rod(g,[x,1.63,p],[x,1.63+h,p],.056,['#8f4430','#bbaa77','#597052'][i%3],18)
    rod(g,[x,1.63+h,p],[x,1.65+h,p],.057,'#b99557',16)
  } })
  const tv = crt(2, conditionFor(85, 'kitchen'))
  tv.name = 'kitchen-set'
  tv.scale.setScalar(.66)
  tv.position.set(x, floor+1.628, d-.22)
  tv.rotation.y = -Math.PI/2
  scene.add(tag(tv, 'home-kitchen-tv'))
  const pot = c+.21
  about(g, 'home-kitchen-stove', () => { box(g,[x,.893,pot],[.344,.09,.34],steel)
  rod(g,[x,.939,pot],[x,.97,pot],.115,'#25211e',24) })
  const wok = new T.Mesh(new T.LatheGeometry([[0,.97],[.07,.974],[.13,1.019],[.176,1.09],
    [.171,1.09],[.126,1.023],[.067,.98],[0,.977]].map(([r,h])=>new T.Vector2(r,h)),32),steel)
  wok.position.set(x,0,pot)
  g.add(tag(wok, 'home-wok'))
  about(g, 'home-wok', () => { rod(g,[x,1.075,pot+.164],[x,1.14,pot+.33],.014,'#422b1d') })
  const tap = d-.208
  const fridge = new T.Mesh(new RoundedBoxGeometry(.354,.685,.67,3,.023),
    new T.MeshPhongMaterial({ color:'#c6bf98',shininess:28 }))
  fridge.position.set(x,.433,z)
  g.add(tag(fridge, 'home-fridge'))
  about(g, 'home-fridge', () => { box(g,[a-.003,.43,z],[.031,.659,.646],'#adb598')
  rod(g,[a-.036,.42,z+.24],[a-.036,.68,z+.24],.017,steel) })
  const sink = new T.Mesh(new T.LatheGeometry([[0,.853],[.105,.853],[.154,.956],[.162,.968],
    [.155,.976],[.145,.966],[.1,.865],[0,.865]].map(([r,y])=>new T.Vector2(r,y)),32),steel)
  sink.position.set(x,0,tap)
  g.add(tag(sink, 'home-kitchen-sink'))
  about(g, 'home-kitchen-sink', () => { rod(g,[x,.866,tap],[x,.87,tap],.021,'#29221e',14) })
  box(g,[x,1.236,tap],[.306,.026,.32],wood)
  rod(g,[x,1.249,tap],[x,1.521,tap],.131,'#426563',28)
  rod(g,[x,1.52,tap],[x,1.534,tap],.14,'#234f4b',28)
  wire(g,[[x,1.47,tap-.132],[x-.134,1.381,tap],[x,1.47,tap+.132]],.006,steel)
  for(let i=0;i<4;i++) box(g,[x-.132,1.29+.05*i,tap],[.006,.009,.052],'#d2caa1')
  wire(g,[[x-.11,1.28,tap],[a+.02,1.23,tap],[a+.02,1.15,tap],[x,1.11,tap],[x,1.058,tap]],.012,steel)
  rod(g,[x,1.106,tap-.042],[x,1.106,tap+.042],.01,'#972d1c')
}
