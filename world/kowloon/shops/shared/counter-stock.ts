//<sign-ice-cold
import { iceSignFixings } from './counter-goods'
//sign-ice-cold>
import { sections } from './said'
//<counter
import { freezerFittings } from '../provisions/counter-wear'
//counter>
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { stool } from '../../../../components/props/stool'
import { enamel } from '../../../../components/signs/enamel'
import { aged } from '../../../../materials/oxidation'
import { good } from '../../../../components/retail/goods'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'

export function keeperCounter(g:T.Group,wood:T.Material) {
  const said=sections(g)
  // A worn drinks freezer serves as the counter.
  box(g,[3.29,.45,1.47],[1.11,.784,.36],aged('#8fa09e'))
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
  box(g,[3.29,.865,1.47],[1.18,.046,.44],reclaimed(3))
  said('shop-counter')
  const seat=stool(wood,.55,.21)
  seat.position.set(3.26,0,2.05)
  g.add(seat)
  said('shop-keeper-stool')
  good(g,'cashbox',[3.58,.888,1.47],-.06,{Print:glossy({color:'#495347',shininess:18,specular:'#2c2e28'},.03)},[1.12,1,1.12])
  said('shop-cashbox')
  for(let i=0;i<4;i++)
    box(g,[3.03,.895+i*.013,1.48],[.255,.012,.183],i===3?'#dccda9':'#967a51').rotation.y=.05*i
  rod(g,[2.95,.95,1.41],[3.08,.95,1.54],.005,'#1b3037')
  said('shop-account-slips')
}
