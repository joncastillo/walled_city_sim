import { about } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, glow, light, rod } from '../../../../../../engine/objects'
import { reclaimed } from '../../../../../materials/reclaimed'

export function furnishRear(g:T.Group, scene:T.Scene, level:number, y:number, left:number, right:number) {
  const timber = reclaimed(level%4)
  const x = left+.42, center = (left+right)/2
  about(g, 'home-rear-lamp', () => { rod(g,[center,y+2.4,-3.44],[center,y+2.12,-3.44],.012,'#38302c')
  box(g,[center,y+2.08,-3.44],[.09,.11,.09],glow('#ffedbb',2)) })
  light(scene,[center,y+1.98,-3.44],'#ffdda3',3.6,3.6)
  if (!level) {
    about(g, 'home-storeroom-crates', () => { for (let i=0;i<7;i++)
      box(g,[x,.21+y+Math.floor(i/3)*.43,-5.27+i%3*.6],[.72,.42,.57],i%2?'#847052':'#957854') })
    return
  }
  {
    about(g, 'home-rear-bed', () => { for (const xx of [left+.09,left+.75]) for (const z of [-5.43,-3.65])
      box(g,[xx,y+.18,z],[.07,.36,.07],timber)
    box(g,[x,y+.39,-4.55],[.79,.1,1.98],timber)
    box(g,[x,y+.49,-4.55],[.76,.12,1.90],'#bcb298')
    box(g,[x,y+.6,-5.25],[.58,.12,.36],'#ded3bc')
    box(g,[x,y+.58,-4.21],[.78,.07,1.24],level===3?'#696f75':left< -11?'#986157':'#56796f') })
  }
  about(g, 'home-rear-drawers', () => { box(g,[right-.24,y+.81,-5.37],[.44,1.62,.65],timber)
  for (let i=0;i<4;i++) {
    box(g,[right-.467,y+.2+i*.4,-5.37],[.023,.383,.61],timber)
    box(g,[right-.49,y+.27+i*.4,-5.37],[.035,.026,.14],'#443835')
  } })
}
