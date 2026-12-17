import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { good } from '../../../../components/retail/goods'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed, board } from '../../../../materials/reclaimed'

export function keeperCounter(g:T.Group,wood:T.Material) {
  board(g,[3.29,.421,1.47],[1.11,.842,.36],wood)
  board(g,[3.29,.865,1.47],[1.18,.046,.44],reclaimed(3))
  for(const x of [3.12,3.4]) for(const z of [1.91,2.19])
    rod(g,[x,.01,z],[x,.51,z],.022,wood)
  rod(g,[3.26,.5,2.05],[3.26,.55,2.05],.215,'#8a4031',24)
  good(g,'cashbox',[3.58,.888,1.47],-.06,{Print:glossy({color:'#495347',shininess:18,specular:'#2c2e28'},.03)},[1.12,1,1.12])
  for(let i=0;i<4;i++)
    box(g,[3.03,.895+i*.013,1.48],[.255,.012,.183],i===3?'#dccda9':'#967a51').rotation.y=.05*i
  rod(g,[2.95,.95,1.41],[3.08,.95,1.54],.005,'#1b3037')
}
