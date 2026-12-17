import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { washroom } from '../washroom'
import { firstY, counter } from './plan'

export function kitchenette(parent: T.Group, scene: T.Scene) {
  washroom(parent,scene)
  const [a,b,c,d] = counter
  const x = (a+b)/2, z = (c+d)/2
  const wood = '#765033'
  const steel = aged('#857e6d')
  const g = new T.Group()
  parent.add(g)
  g.position.y = firstY
  for (const end of [c+.02,d-.02]) box(g,[x,.42,end],[b-a,.84,.034],wood)
  for (const h of [.065,.83,1.61,1.98]) box(g,[x,h,z],[b-a-.009,.035,d-c-.079],wood)
  for (let i=0;i<6;i++) {
    const p = c+.09+i*.126
    const h = .14 + i%3*.042
    rod(g,[x,1.63,p],[x,1.63+h,p],.056,['#8f4430','#bbaa77','#597052'][i%3],18)
    rod(g,[x,1.63+h,p],[x,1.65+h,p],.057,'#b99557',16)
  }
  const pot = c+.21
  box(g,[x,.893,pot],[.344,.09,.34],steel)
  rod(g,[x,.939,pot],[x,.97,pot],.115,'#25211e',24)
  const wok = new T.Mesh(new T.LatheGeometry([[0,.97],[.07,.974],[.13,1.019],[.176,1.09],
    [.171,1.09],[.126,1.023],[.067,.98],[0,.977]].map(([r,h])=>new T.Vector2(r,h)),32),steel)
  wok.position.set(x,0,pot)
  g.add(wok)
  rod(g,[x,1.075,pot+.164],[x,1.14,pot+.33],.014,'#422b1d')
  const tap = d-.208
  rod(g,[x,.086,tap],[x,.654,tap],.156,'#356975',32)
  for (const h of [.13,.57,.656]) rod(g,[x,h,tap],[x,h+.023,tap],.162,'#294f59',32)
  rod(g,[x,.245,tap],[a-.038,.245,tap],.019,steel)
  rod(g,[a-.033,.26,tap],[a-.033,.196,tap],.018,steel)
  for (let i=0;i<5;i++) box(g,[x-.156,.32+.048*i,tap],[.006,.008,.057],'#e7d5ac')
  rod(g,[x,.85,tap],[x,.96,tap],.081,'#d9cfb4',22)
  wire(g,[[x,.94,tap+.076],[x,.964,tap+.118],[x,.89,tap+.118],[x,.88,tap+.076]],.007,'#d9cfb4')
  rod(g,[x,.086,pot],[x,.413,pot],.145,'#c5b079',24)
  rod(g,[x,.414,pot],[x,.438,pot],.15,steel,24)
}
