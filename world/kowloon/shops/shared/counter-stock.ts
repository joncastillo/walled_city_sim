//<sign-ice-cold
import { iceSignFixings } from './counter-goods'
//sign-ice-cold>
import { sections } from './said'
//<counter
import { freezerFittings, freezerEnamel, counterTopWear } from './counter-wear'
//counter>
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'
import { stool } from '../../../../components/props/stool'
import { enamel } from '../../../../components/signs/enamel'
import { aged } from '../../../../materials/oxidation'
import { cashBox, looseChange } from '../../../../components/props/cash-box'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'

export function keeperCounter(g:T.Group,wood:T.Material) {
  const said=sections(g)
  // A worn drinks freezer serves as the counter.
  const freezer=new T.Mesh(new RoundedBoxGeometry(1.11,.784,.36,3,.018),freezerEnamel())
  freezer.position.set(3.29,.45,1.47)
  g.add(freezer)
  box(g,[3.29,.03,1.47],[1.05,.06,.31],'#191712')
  for(const side of [-1,1]) box(g,[3.29,.79,1.47+side*.182],[1.12,.03,.008],aged('#9a9d96'))
  //<counter
  freezerFittings(g)
  //counter>
  said('shop-counter')
  const sign=enamel('\u{6c7d}\u{6c34}',.36,.2,'#c5362a','#f5e6c6',0,'ICE COLD')
  sign.position.set(3.02,.5,1.286)
  sign.rotation.y=Math.PI
  g.add(sign)
  //<sign-ice-cold
  iceSignFixings(g)
  //sign-ice-cold>
  said('shop-sign-ice-cold')
  const top=new T.Mesh(new RoundedBoxGeometry(1.18,.046,.44,3,.008),reclaimed(3))
  top.position.set(3.29,.865,1.47)
  g.add(top)
  counterTopWear(g)
  said('shop-counter')
  const seat=stool(wood,.55,.21)
  seat.position.set(3.26,0,2.05)
  g.add(seat)
  said('shop-keeper-stool')
  const takings=cashBox()
  takings.position.set(3.46,.888,1.445)
  takings.rotation.y=-.06
  g.add(takings)
  const change=looseChange(3)
  change.position.set(3.245,.888,1.51)
  g.add(change)
  said('shop-cashbox')
  for(let i=0;i<4;i++)
    box(g,[3.0,.895+i*.013,1.51],[.255,.012,.183],i===3?'#dccda9':'#967a51').rotation.y=.05*i
  rod(g,[2.92,.95,1.44],[3.05,.95,1.57],.005,'#1b3037')
  // A brass bar holds the loose slips down, clear of the abacus in front.
  rod(g,[2.9,.954,1.56],[3.1,.954,1.53],.011,glossy({color:'#9a7a35',shininess:60},.3))
  for(const [x,z] of [[2.9,1.56],[3.1,1.53]]) rod(g,[x,.954,z],[x+(x<3?-.01:.01),.954,z+(x<3?.0015:-.0015)],.014,'#6e5425')
  said('shop-account-slips')
}
