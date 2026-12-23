import type { CounterShop } from '../shared/counter-plan'
import * as T from 'three'
import { tag } from '../../../../engine/tag'
import { rod } from '../../../../engine/objects'
import { bicycle } from '../../../../components/street/bicycle'

export const counter: CounterShop = {
  id: 'cycles', seed: 117, tag: 'road-grocer', coolLight: false,
  fit(kit) {
    const { g, brass } = kit
    const cycle = bicycle('#416053',false)
    cycle.position.set(1.1,0,1.36)
    cycle.rotation.y = Math.PI/2
    g.add(tag(cycle, 'road-bicycle'))
    for (let i=0;i<5;i++) {
      const rim = new T.Mesh(new T.TorusGeometry(.33,.029,8,36),new T.MeshLambertMaterial({color:0x292826}))
      rim.position.set(-1+i*.48,1.59-i%2*.56,3.63)
      g.add(tag(rim, 'road-bicycle-wheels'))
      rod(g,[-1+i*.48,1.91-i%2*.56,3.72],[-1+i*.48,1.91-i%2*.56,3.56],.014,brass)
      rod(g,[-1.33,.857,.82+i*.19],[-.95,.857,.82+i*.19],.006,'#8d8a80')
      for (const x of [-1.31,-.98]) rod(g,[x,.857,.82+i*.19],[x+.016,.857,.82+i*.19],.011,'#5b5a55',6)
    }
  },
}
