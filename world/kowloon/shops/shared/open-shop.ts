import { about } from '../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { shopEntry, type CounterShop } from './counter-plan'
import { aged } from '../../../../materials/oxidation'

function raisedShutter(g: T.Group, face: number, clinic: boolean) {
  const track = aged(clinic ? '#53645e' : '#625546')
  const w = shopEntry.halfWidth
  const z = face + .071
  box(g,[0,2.371,z+.064],[2*w+.18,.212,.251],track)
  for (const s of [-1,1]) {
    const x = s*(w+.047)
    box(g,[x,1.129,z],[.094,2.258,.108],track)
    box(g,[x,1.126,z-.056],[.027,2.235,.007],'#272923')
  }
  for (let i=0;i<3;i++)
    box(g,[0,2.238-i*.051,z],[2*w,.05,.025],track)
  box(g,[0,2.099,z],[2*w,.036,.064],track)
  for (const depth of [-.033,.033])
    box(g,[0,.004,z+depth],[2*w,.008,.022],track)
}

export function openShop(parent: T.Group, x: number, shop: CounterShop, face: number) {
  const g = new T.Group()
  parent.add(g)
  g.position.x = x
  const wood = reclaimed(2)
  const brass = '#bd9858'
  const clinic = shop.coolLight
  g.name = shop.id
  about(g, 'road-raised-shutter', () => { raisedShutter(g,face,clinic) })
  about(g, shop.tag + '-walls', () => { box(g,[0,-.042,1.9],[2.89,.084,3.8],wallFinish('cement',23,'#868078'))
  box(g,[0,1.21,3.76],[2.88,2.43,.07],clinic ? '#adbda6' : '#94856e') })
  about(g, 'road-shop-tube', () => { box(g,[0,2.39,1.6],[1.34,.081,.17],'#746b55')
  rod(g,[-.61,2.32,1.6],[.61,2.32,1.6],.028,glow('#ffedcf',1.1))
  for (const x of [-.45,.45]) rod(g,[x,2.43,1.6],[x,3.39,1.6],.006,'#2b2c29') })
  light(parent,[x,1.95,1.52],clinic ? '#edfff6' : '#ffe3b5',clinic ? 2.2 : 5,4)
  const r = random(shop.seed)
  about(g, shop.tag + '-counter', () => { box(g,[-1.11,.39,1.83],[.59,.78,2.49],wood)
  box(g,[-1.11,.812,shopEntry.counterStart+1.27],[.676,.064,2.54],clinic ? '#dfdcc0' : wood)
  for (const z of [.95,1.56,2.17,2.78]) {
    box(g,[-.8,.41,z],[.035,.665,.548],wood)
    box(g,[-.773,.66,z],[.022,.022,.158],brass)
  } })
  shop.fit({ g, wood, brass, r })
}
