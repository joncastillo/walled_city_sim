import { about, tag } from '../../../../../../engine/tag'
import { reclaimed } from '../../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { enamel } from '../../../../../components/signs/enamel'
import { secondY } from './plan'
import { corridorEdge, household, extraDepth } from './households'

export function business(g: T.Group, level: number, bay: number) {
  const { x,y,door } = household(level,bay)
  const wood = reclaimed(1)
  const iron = aged('#51685d')
  about(g, 'home-shop-tube', () => { box(g,[x,y+2.34,1.77],[1.01,.05,.075],glow(level?'#ffb974':'#e6f6eb',2)) })
  const rear=new T.Group()
  rear.position.z=extraDepth
  g.add(rear)
  if (!level && bay) {
    about(rear, 'home-stockroom-shelves', () => { for (const h of [.18,.78,1.38]) {
      box(rear,[x,y+h,2.92],[2.29,.04,.66],wood)
      for (let i=0;i<4;i++)
        box(rear,[x-.84+i*.56,y+h+.22,2.88],[.49,.4,.51],i%2?'#997453':'#705032')
    }
    for (const dx of [-1.08,1.08]) box(rear,[x+dx,y+.87,2.9],[.05,1.74,.53],iron) })
    return
  }
  const sign = enamel('\u4e94\u91d1',.78,.221,'#eed7ab','#204440',.46)
  sign.rotation.y = Math.PI
  sign.position.set(door,y+2.17,corridorEdge-.03)
  g.add(tag(sign, 'home-sign-hardware'))
  {
    about(rear, 'home-workbench', () => { box(rear,[x,y+.83,2.89],[2.19,.085,.74],wood)
    for (const dx of [-.97,.97]) box(rear,[x+dx,y+.391,2.94],[.084,.782,.58],iron) })
    about(rear, 'home-drill-press', () => { rod(rear,[x-.55,y+.87,2.95],[x-.55,y+1.88,2.95],.046,iron)
    box(rear,[x-.55,y+1.77,2.81],[.33,.21,.53],iron)
    rod(rear,[x-.55,y+1.74,2.61],[x-.55,y+1.34,2.61],.034,'#494039')
    box(rear,[x-.55,y+1.14,2.78],[.44,.05,.39],iron) })
    about(rear, 'home-metal-stock', () => { for(let i=0;i<6;i++) rod(rear,[x+.08,y+.91,2.61+.1*i],[x+.95,y+.91,2.61+.1*i],.035,iron) })
  }
}

export function closedFrontage(g: T.Group) {
  const y = secondY
  box(g,[-10.07,y+1,-2.056],[.98,2,.067],'#5c2727')
  for(const x of [-10.59,-9.55]) box(g,[x,y+1.02,-2.038],[.057,2.04,.106],'#482823')
  for(const h of [.55,1.49]) box(g,[-10.07,y+h,-2.014],[.76,.78,.029],'#692d2e')
  rod(g,[-9.71,y+.98,-1.99],[-9.71,y+.98,-1.927],.032,'#aa8155')
  box(g,[-10.07,y+2.2,-2.01],[.89,.353,.066],'#311e21')
}
