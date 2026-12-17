import { reclaimed } from '../../../../../materials/reclaimed'
import * as T from 'three'
import { box, glow, rod } from '../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { enamel } from '../../../../../components/signs/enamel'
import { homeY, secondY } from './plan'
import { household, extraDepth, rowEnd } from './households'
import { squatPan, washBucket } from '../washroom'

export function business(g: T.Group, level: number, bay: number) {
  const { x,y,door } = household(level,bay)
  const wood = reclaimed(1)
  const iron = aged('#51685d')
  box(g,[x,y+2.34,1.77],[1.01,.05,.075],glow(level?'#ffb974':'#e6f6eb',2))
  const rear=new T.Group()
  rear.position.z=extraDepth
  g.add(rear)
  if (!level && bay) {
    for (const h of [.18,.78,1.38]) {
      box(rear,[x,y+h,2.92],[2.29,.04,.66],wood)
      for (let i=0;i<4;i++)
        box(rear,[x-.84+i*.56,y+h+.22,2.88],[.49,.4,.51],i%2?'#997453':'#705032')
    }
    for (const dx of [-1.08,1.08]) box(rear,[x+dx,y+.87,2.9],[.05,1.74,.53],iron)
    return
  }
  const sign = enamel(level?'\u9152\u5427':'\u4e94\u91d1',.78,.221,'#eed7ab',level?'#652c2a':'#204440',.46)
  sign.rotation.y = Math.PI
  sign.position.set(door,y+2.17,-.13)
  g.add(sign)
  if (level && !bay) {
    const tableZ=3.16
    rod(g,[x,y,tableZ],[x,y+.71,tableZ],.052,iron,12)
    rod(g,[x,y+.71,tableZ],[x,y+.76,tableZ],.46,wood,32)
    for(const side of [-1,1]){
      const seat=x+side*.735
      rod(g,[seat,y,tableZ],[seat,y+.48,tableZ],.04,iron)
      rod(g,[seat,y+.44,tableZ],[seat,y+.51,tableZ],.218,'#773831',24)
      rod(g,[seat,y,tableZ],[seat,y+.042,tableZ],.19,iron,24)
      rod(g,[x+.247*side,y+.76,tableZ],[x+.247*side,y+.89,tableZ],.042,'#a99165',16)
    }
    return
  }
  if (level) {
    box(g,[x+.83,y+.493,1.77],[.66,.986,2.47],wood)
    box(g,[x+.83,y+1.016,1.77],[.83,.06,2.58],'#3b2922')
    for (const h of [.71,1.24,1.75]) {
      box(rear,[x,y+h,3.08],[2.28,.032,.39],wood)
      for (let j=0;j<13;j++) {
        const px=x-1+j*.166
        const top=y+h+.19+.023*(j%4)
        const glass = ['#302513','#294034','#723620'][j%3]
        rod(rear,[px,y+h+.017,3.02],[px,top,3.02],.048,glass,12)
        rod(rear,[px,top,3.02],[px,top+.083,3.02],.018,glass,12)
        rod(rear,[px,top-.126,3.02],[px,top-.05,3.02],.049,'#dcbc89',12)
      }
    }
  } else {
    box(rear,[x,y+.83,2.89],[2.19,.085,.74],wood)
    for (const dx of [-.97,.97]) box(rear,[x+dx,y+.391,2.94],[.084,.782,.58],iron)
    rod(rear,[x-.55,y+.87,2.95],[x-.55,y+1.88,2.95],.046,iron)
    box(rear,[x-.55,y+1.77,2.81],[.33,.21,.53],iron)
    rod(rear,[x-.55,y+1.74,2.61],[x-.55,y+1.34,2.61],.034,'#494039')
    box(rear,[x-.55,y+1.14,2.78],[.44,.05,.39],iron)
    for(let i=0;i<6;i++) rod(rear,[x+.08,y+.91,2.61+.1*i],[x+.95,y+.91,2.61+.1*i],.035,iron)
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

export function sharedToilet(g: T.Group, plaster: T.Material) {
  const x = rowEnd, y = homeY
  for (const z of [-2.05,-.15]) box(g,[x+.79,y+1.2,z],[1.58,2.4,.1],plaster)
  for (const h of [-.075,2.475]) box(g,[x+.79,y+h,-1.1],[1.58,.15,2],plaster)
  box(g,[x+1.63,y+1.2,-1.1],[.1,2.4,2],plaster)
  for(const z of [-1.79,-.41]) box(g,[x+.063,y+1.2,z],[.126,2.4,.42],plaster)
  box(g,[x+.063,y+2.23,-1.1],[.126,.34,.96],plaster)
  box(g,[x+.55,y+1,-1.54],[.82,1.99,.04],'#5c7064')
  const label = enamel('\u516c\u5ec1',.53,.198,'#f5f0dc','#304638',.47)
  label.rotation.y = -Math.PI/2
  label.position.set(x-.022,y+2.22,-1.1)
  g.add(label)
  const pan = new T.Group()
  pan.position.set(x+1.18,y,-1.09)
  squatPan(pan,0,0)
  washBucket(g,x+1.29,y,-.435)
  g.add(pan)
}
