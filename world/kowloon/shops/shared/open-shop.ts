import { about, tag } from '../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, light, random, rod } from '../../../../engine/objects'
import { bicycle } from '../../../../components/street/bicycle'
import { wallFinish } from '../../../../materials/wall-finish'
import { shopEntry } from '../../ground/tung-tau-tsuen/shops/plan'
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

export function openShop(parent: T.Group, x: number, bay: number, face: number) {
  const g = new T.Group()
  parent.add(g)
  g.position.x = x
  const wood = reclaimed(2)
  const brass = '#bd9858'
  const clinic = bay === 6
  about(g, 'road-raised-shutter', () => { raisedShutter(g,face,clinic) })
  about(g, clinic ? 'road-clinic-walls' : bay===7 ? 'road-herbalist-walls' : 'road-grocer-walls', () => { box(g,[0,-.042,1.9],[2.89,.084,3.8],wallFinish('cement',23,'#868078'))
  box(g,[0,1.21,3.76],[2.88,2.43,.07],clinic ? '#adbda6' : '#94856e') })
  about(g, 'road-shop-tube', () => { box(g,[0,2.39,1.6],[1.34,.081,.17],'#746b55')
  rod(g,[-.61,2.32,1.6],[.61,2.32,1.6],.028,glow('#ffedcf',1.1)) })
  light(parent,[x,1.95,1.52],clinic ? '#edfff6' : '#ffe3b5',clinic ? 2.2 : 5,4)
  const r = random(bay*117)
  about(g, clinic ? 'road-clinic-counter' : bay===7 ? 'road-herbalist-counter' : 'road-grocer-counter', () => { box(g,[-1.11,.39,1.83],[.59,.78,2.49],wood)
  box(g,[-1.11,.812,shopEntry.counterStart+1.27],[.676,.064,2.54],clinic ? '#dfdcc0' : wood)
  for (const z of [.95,1.56,2.17,2.78]) {
    box(g,[-.8,.41,z],[.035,.665,.548],wood)
    box(g,[-.773,.66,z],[.022,.022,.158],brass)
  } })
  if (bay === 1) {
    const cycle = bicycle('#416053',false)
    cycle.position.set(1.1,0,1.36)
    cycle.rotation.y = Math.PI/2
    g.add(tag(cycle, 'road-bicycle'))
    for (let i=0;i<5;i++) {
      const rim = new T.Mesh(new T.TorusGeometry(.33,.029,8,36),new T.MeshLambertMaterial({color:0x292826}))
      rim.position.set(-1+i*.48,1.59-i%2*.56,3.63)
      g.add(tag(rim, 'road-bicycle-wheels'))
      rod(g,[-1+i*.48,1.91-i%2*.56,3.72],[-1+i*.48,1.91-i%2*.56,3.56],.014,brass)
      rod(g,[-1.33,.85,.82+i*.19],[-.95,.85,.82+i*.19],.018,'#777570')
    }
    return
  }
  if (clinic) {
    about(g, 'road-clinic-stools', () => { for (const z of [1.1,2.52]) {
      rod(g,[.989,.424,z],[.989,.483,z],.224,wood)
      for (const s of [-1,1]) for (const d of [-1,1])
        rod(g,[.989+s*.15,0,z+d*.15],[.989+s*.11,.43,z+d*.11],.024,wood)
    } })
    about(g, 'road-clinic-table', () => { box(g,[1.09,.756,1.8],[.65,.07,.72],wood)
    for(const s of [-1,1]) box(g,[1.09,.36,1.8+s*.296],[.54,.72,.048],wood) })
    about(g, 'road-clinic-pulse-pillow', () => { rod(g,[.91,.862,1.8],[1.24,.862,1.8],.073,'#864632') })
    about(g, 'road-clinic-books', () => { for(let i=0;i<9;i++)
      box(g,[-1.07,.86+i*.032,1.31+r()*.12],[.32,.03,.238],i%3?'#cbbb99':'#526961') })
  }
  if (clinic || bay===7) {
    about(g, 'road-medicine-cabinet', () => { box(g,[0,1.04,3.545],[2.7,2.08,.34],wood)
    for(let i=0;i<8;i++) for(let j=0;j<7;j++){
      const u=(i-3.5)*.33, v=.32+j*.26
      box(g,[u,v,3.351],[.319,.248,.06],reclaimed((i+3*j)%4))
      box(g,[u,v+.052,3.316],[.148,.057,.012],'#d6c59f')
      rod(g,[u,v-.04,3.324],[u,v-.04,3.281],.026,brass)
    } })
    if (clinic) return
  }
  about(g, bay===2 ? 'road-grocer-tins' : 'road-herbalist-jars', () => { for(const y of [.88,1.29,1.70]) {
    box(g,[1.16,y,shopEntry.counterStart+1.445],[.54,.045,2.89],wood)
    for(let i=0;i<10;i++){
      const z=.78+i*.27, h=.16+r()*.15
      const finish=['#97854a','#935235','#a69267','#737952'][Math.floor(r()*4)]
      rod(g,[1.09,y+.023,z],[1.09,y+h,z],.094,finish)
      rod(g,[1.09,y+h,z],[1.09,y+h+.025,z],.099,brass)
      rod(g,[1.09,y+.077,z],[1.09,y+.14,z],.095,'#dfd3ad')
    }
  } })
  about(g, bay===2 ? 'road-grocer-tins' : 'road-herbalist-jars', () => { for(const z of [.61,3.42]) box(g,[1.36,.91,z],[.066,1.82,.073],wood) })
  about(g, bay===2 ? 'road-grocer-counter-jars' : 'road-herbalist-counter-jars', () => { for(let i=0;i<7;i++){
    const z=.83+i*.32
    rod(g,[-1.1,.844,z],[-1.1,1.14,z],.133,i%2?'#9b5734':'#b29560')
    rod(g,[-1.1,1.14,z],[-1.1,1.18,z],.139,'#842c25')
  } })
}
