import * as T from 'three'
import { box } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { shopReturns } from './plan'

export function shopReveals(g:T.Group) {
  const stone=wallFinish('exterior',19,'#938f7f',.75)
  const render=wallFinish('cement',29,'#9c998d',.92)
  const tile=wallFinish('tile',83,'#b1af9c',.46)
  for(const [side,a,b,edge] of shopReturns){
    const depth=1.5-edge, x=side*(edge+depth/2)
    const material=side<0 ? stone : render
    const window = a===.24 || a===1.16
    const top = a===-3.96 ? 2.31 : 2.39
    const sill = a===.24 ? .63 : .78
    box(g,[x,(window?sill:top)/2,(a+b)/2],
      [depth,window?sill:top,b-a],window?tile:material)
    if(window) {
      for(const z of [a+.049,b-.049])
        box(g,[x,(top+sill)/2,z],[depth,top-sill,.098],material)
      box(g,[x,sill+.022,(a+b)/2],[depth+.052,.044,b-a-.201],stone)
    }
    box(g,[x,top+.095,(a+b)/2],[depth-.012,.19,b-a],material)
  }
}
