import * as T from 'three'
import { box, glow, rod } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { enamel } from '../../../../../components/signs/enamel'
import { flights, roof } from './ascent'
import { hall, nextFlight } from './plan'
import { block } from '../../../south/frontage/block'
import { aerials } from './aerials'

export function roofStairs(g:T.Group, concrete:T.Material) {
  const {steps,rise,tread} = nextFlight
  const mid = (hall[0]+hall[1])/2
  const muted = wallFinish('paint', 57, '#b2b393', .48)
  const old = wallFinish('plaster', 44, '#b69d87', .81)
  const metal = '#44504b'
  const tube = glow('#ecffdb',2.4)
  for (const [index,f] of flights.entries()) {
    const {start,end,landing,y,high} = f
    const ceiling = high+2.4
    const length = start-landing, center = (start+landing)/2
    const finish = index%2 ? old : muted
    for (let i=0;i<steps;i++) {
      const x = start-i*tread, level = y+(i+1)*rise
      box(g,[x-tread/2,level-.119,mid],[tread,.238,2],concrete)
      box(g,[x-.028,level+.0015,mid],[.044,.003,1.95],'#b8ae93')
    }
    box(g,[(end+landing)/2,high-.119,mid],[end-landing,.238,2],concrete)
    box(g,[center,ceiling+.085,mid],[length,.17,2],finish)
    box(g,[start-.07,y+2.4+(high-y)/2,mid],[.14,high-y,2],finish)
    for (const z of [hall[0]-.07,hall[1]+.07])
      box(g,[center,(ceiling+y)/2,z],[length,ceiling-y,.14],finish)
    const railZ=hall[1]-.126
    rod(g,[start,y+.92,railZ],[end,high+.92,railZ],.032,metal)
    for(const i of [0,5,10,15]){
      const x=start-i*tread, h=y+.92+i*rise
      rod(g,[x,h,railZ],[x,h,hall[1]],.016,metal)
    }
    const x=(end+landing)/2
    const plate = enamel((index+3)+' / F',.5,.22,'#d2c4a2','#34413d',.54)
    plate.position.set(x,high+1.68,hall[0]+.015)
    g.add(plate)
    box(g,[x,ceiling-.065,mid],[.13,.13,1.11],metal)
    rod(g,[x,ceiling-.15,mid-.51],[x,ceiling-.15,mid+.51],.025,tube)
    rod(g,[start,y+2.21,hall[0]+.034],[end,high+2.21,hall[0]+.034],.019,metal)
    rod(g,[end,high+2.21,hall[0]+.034],[landing,high+2.21,hall[0]+.034],.019,metal)
  }
  const {west,east,north,south,y}=roof
  const x=(west+east)/2, z=(north+south)/2
  box(g,[x,y-.11,z],[east-west,.22,south-north],concrete)
  for(const edge of [north,south])
    box(g,[x,y+.43,edge],[east-west,.86,.16],old)
  for(const [edge,a,b] of [[west,north+.08,south-.08],[east,north+.08,hall[0]-.14],[east,hall[1]+.14,south-.08]])
    box(g,[edge,y+.43,(a+b)/2],[.16,.86,b-a],old)
  box(g,[x,(y-.22)/2,z],[east-west,y-.22,south-north],muted)
  const opposite = block()
  opposite.rotation.y = Math.PI/2
  opposite.position.set(west-5.7,0,z)
  g.add(opposite)
  aerials(g,y)
}
