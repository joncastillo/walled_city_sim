import { about } from '../../../../engine/tag'
import { box, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'
import { shopEntry, type CounterKit } from './counter-plan'

export function medicineCabinet({ g, wood, brass }: CounterKit) {
  about(g, 'road-medicine-cabinet', () => { box(g,[0,1.04,3.545],[2.7,2.08,.34],wood)
  for(let i=0;i<8;i++) for(let j=0;j<7;j++){
    const u=(i-3.5)*.33, v=.32+j*.26
    box(g,[u,v,3.351],[.319,.248,.06],reclaimed((i+3*j)%4))
    box(g,[u,v+.052,3.316],[.148,.057,.012],'#d6c59f')
    rod(g,[u,v-.04,3.324],[u,v-.04,3.281],.026,brass)
  } })
}

export function stockShelves({ g, wood, brass, r }: CounterKit, stock: string, jars: string) {
  about(g, stock, () => { for(const y of [.88,1.29,1.70]) {
    box(g,[1.16,y,shopEntry.counterStart+1.445],[.54,.045,2.89],wood)
    for(let i=0;i<10;i++){
      const z=.78+i*.27, h=.16+r()*.15
      const finish=['#97854a','#935235','#a69267','#737952'][Math.floor(r()*4)]
      rod(g,[1.09,y+.023,z],[1.09,y+h,z],.094,finish)
      rod(g,[1.09,y+h,z],[1.09,y+h+.025,z],.099,brass)
      rod(g,[1.09,y+.077,z],[1.09,y+.14,z],.095,'#dfd3ad')
    }
  } })
  about(g, stock, () => { for(const z of [.61,3.42]) box(g,[1.36,.91,z],[.066,1.82,.073],wood) })
  about(g, jars, () => { for(let i=0;i<7;i++){
    const z=.83+i*.32
    rod(g,[-1.1,.844,z],[-1.1,1.14,z],.133,i%2?'#9b5734':'#b29560')
    rod(g,[-1.1,1.14,z],[-1.1,1.18,z],.139,'#842c25')
  } })
}
