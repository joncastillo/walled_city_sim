import type { CounterShop } from '../shared/counter-plan'
import { clinic } from './plan'
import { about } from '../../../../engine/tag'
import { box, rod } from '../../../../engine/objects'
import { medicineCabinet } from '../shared/fittings'

export const counter: CounterShop = {
  ...clinic, seed: 702, tag: 'road-clinic', coolLight: true,
  fit(kit) {
    const { g, wood, r } = kit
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
    medicineCabinet(kit)
  },
}
