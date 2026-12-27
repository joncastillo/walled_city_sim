import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { pipeFinish } from './finish'
import { riserFittings } from './fittings'

// Origin at the wall foot. Local +X points away from the wall.
export function riser(height: number, color: string, phase: number) {
  const g = new T.Group()
  const bands = [.5,1.3,2.1,2.9].filter(y => y < height)
  const tube = rod(g,[.042,0,0],[.042,height,0],.036,pipeFinish(color,height,bands),16)
  tube.rotation.y = phase
  const iron = aged('#514b40')
  for (const y of bands) {
    rod(g,[.042,y-.017,0],[.042,y+.017,0],.041,iron,16)
    box(g,[.005,y,0],[.01,.034,.145],iron)
    for (const z of [-.056,.056])
      rod(g,[.01,y,z],[.019,y,z],.008,aged('#95856e'),6)
  }
  riserFittings(g, height, phase)
  return g
}
