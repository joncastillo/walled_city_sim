import { sections } from '../../ground/kwong-ming/said'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { sack } from '../../../../components/props/sack'

export function factoryStock(group: T.Group, wood: T.Material) {
  const said=sections(group)
  for(let i=0;i<3;i++)
    sack(group,[2.94+i*.47,.35,-4.88],[.216,.43,.237],[.03,i*.64,.08-i*.076],7+i)
  said('shop-flour-sacks')
  for(let i=0;i<7;i++){
    const tray=new T.Group()
    tray.position.set(4.19,.911+.058*i,-4.94)
    tray.rotation.y=.058*Math.sin(i*4)
    group.add(tray)
    box(tray,[0,.007,0],[.491,.014,.56],wood)
    for(const s of [-1,1]){
      box(tray,[s*.238,.036,0],[.015,.044,.56],wood)
      box(tray,[0,.036,s*.272],[.461,.044,.016],wood)
    }
  }
  said('shop-noodle-trays')
}

// Shelves and sacks over and under the rear bench.
export function rearStock(group: T.Group, wood: T.Material, metal: string) {
  const said = sections(group)
  sack(group, [5.12, 0.33, -2.4], [0.26, 0.41, 0.26], [0.06, -0.2, -0.14], 4)
  sack(group, [5.18, 0.29, -2.0], [0.2, 0.36, 0.2], [0.14, -0.28, 0.03], 2)
  said('shop-flour-sacks')
  for (const y of [1.62, 2.06]) {
    box(group, [5.27, y, -1.82], [0.45, 0.045, 2.2], wood)
    for (const z of [-2.8, -1.82, -.84]) {
      box(group, [5.38, y - 0.095, z], [0.13, 0.14, 0.045], metal)
    }
  }
  for (const [y, z] of [
    [1.66, -2.04],
    [1.7, -2.21],
    [2.1, -1.1],
  ]) {
    rod(group, [5.23, y, z], [5.23, y + 0.11, z], 0.08, '#8b8773', 14)
    rod(group, [5.23, y + 0.103, z], [5.23, y + 0.114, z], 0.093, '#a49c84', 14)
  }
  for (const [y, z] of [
    [1.66, -1.2],
    [2.1, -2.48],
    [2.1, -2.82],
  ]) {
    const packet = box(group, [5.25, y + 0.05, z], [0.23, 0.1, 0.19], '#a88e62')
    packet.rotation.y = (z % 1) * 0.32
  }
  box(group, [5.25, 1.74, -2.62], [0.32, 0.192, 0.31], '#625341')
  box(group, [5.25, 1.844, -2.62], [0.34, 0.022, 0.33], '#817054')
}
