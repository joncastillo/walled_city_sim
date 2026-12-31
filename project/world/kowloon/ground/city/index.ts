import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { paintedMap } from '../../../../materials/painted'
import { paintedAsphalt, paintedPaving } from '../../../../materials/street'
import { estateTile } from '../../north-block/farside'
import { tenement } from '../tung-tau-tsuen/shops/distance'
import { Blocks } from './surfaces'
import { shells } from './masonry'
import { services } from './services'
import { ground, taiChangPost } from './street'

function finish(key: string) {
  if (key.startsWith('facade')) {
    const mat = tenement(Number(key.slice(-1)),8)
    mat.vertexColors = true
    return mat
  }
  if (key === 'asphalt' || key === 'paving') {
    const mat = key === 'asphalt' ? paintedAsphalt() : paintedPaving()
    mat.vertexColors = true
    return mat
  }
  const surface = key === 'wall' ? 'grimycream' : key === 'metal' ? 'iron'
    : key === 'sheet' ? 'roof' : key === 'lane' ? 'lanefloor' : 'barecement'
  const map = key === 'estate' ? estateTile(411,'#c9b49c') : key === 'marks' ? null : paintedMap(surface,'color')
  return new T.MeshLambertMaterial({ map, vertexColors:true, emissiveMap:map, emissive:map ? 0x251f1b : 0 })
}

export function city() {
  const out = new Blocks()
  shells(out,undefined,tier !== 'low')
  ground(out)
  services(out,tier !== 'low')
  const root = out.finish('Walled City survey',finish)
  root.add(taiChangPost())
  root.updateMatrixWorld()
  root.traverse(part => { part.matrixAutoUpdate = false })
  return root
}
