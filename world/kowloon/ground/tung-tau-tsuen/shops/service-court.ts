import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { road } from './plan'

// Scenery behind the shops, in road coordinates.
export function serviceCourt(g:T.Group) {
  const r = random(650)
  const iron=aged('#635e54'), tin=aged('#79827c')
  const cement=wallFinish('exterior',39,'#aea493',.78)
  const tar=wallFinish('cement',51,'#676359')
  const west=road.west-.18
  about(g, 'road-court-floor', () => { box(g,[-23.4,-.072,13.19],[12.36,.111,26.38],tar)
  for (const x of [-27.86,-19.24])
    box(g,[x,.027,12.58],[1.21,.082,25.16],cement) })
  about(g, 'road-court-side-windows', () => { for(const z of [1.58,4.67]) {
    rod(g,[west-.09,0,z+1.24],[west-.09,17.38,z+1.24],.066,iron)
    for(let j=0;j<6;j++) {
      const y=1.71+j*2.72
      box(g,[west-.036,y,z],[.095,1.53,1.94],'#252825')
      for (let k=0;k<3;k++)
        box(g,[west-.096,y,z+(k-1)*.6],[.038,1.39,.55],r()<.18?'#977651':'#414943')
      box(g,[west-.111,y-.78,z],[.34,.099,2.06],cement)
      if (r()<.42) box(g,[west-.2,y+.79,z],[.72,.055,2.1],tin).rotation.z=.11
    }
  } })
  about(g, 'road-court-back-windows', () => { for (let i=0;i<5;i++) {
    const x=-15.61+i*3.214, z=5.72-i*.13
    const levels=[4,5,4,4,4][i]
    for(let k=1;k<=levels;k++) {
      const y=k*2.72+1.5
      box(g,[x,y,z],[2.15,1.48,.14],'#222624')
      for(let j=-1;j<2;j++)
        box(g,[x+.69*j,y,z+.09],[.65,1.4,.07],r()<.23?'#795e42':'#39403b')
      box(g,[x,y-.77,z+.11],[2.29,.083,.38],cement)
    }
    rod(g,[x-1.36,.01,z+.08],[x-1.36,levels*2.72+2.56,z+.08],.071,iron)
  } })
  about(g, 'road-court-sheds', () => { for(const [x,z,w,d,h] of [[-28.88,7,1.49,12,3.32],[-26.85,17,4.1,7.23,6.63],
    [-17.54,12.02,6.13,9,7.14],[-16.31,21.09,9.31,8.9,11.24],[-24.2,23.85,6.22,4.15,5.57]]) {
    box(g,[x,h/2,z],[w,h,d],cement)
    const cover=box(g,[x,h+.03,z],[w+.21,.052,d+.21],r()<.48?tin:iron)
    cover.rotation.x=.038
    for(let j=0;j<w/.21;j++)
      box(g,[x-w/2+.08+j*.21,h+.063,z],[.027,.04,d+.18],iron).rotation.x=.038
    for(let k=0;k<Math.floor(w/2);k++)
      box(g,[x-w/2+1+k*2,h-1.32,z+d/2],[1.46,1.3,.08],'#242826')
  } })
  about(g, 'road-court-pipes', () => { for(const z of [3,11,18]){
    rod(g,[-27.61,.03,z],[-27.61,7.31,z],.085,iron)
    for(const d of [-.18,.18]) wire(g,[[-27.61,7.16,z+d],[-23,6.06,z+.47+d],[-16.95,7.51,z+.92+d]],.031)
  } })
}
