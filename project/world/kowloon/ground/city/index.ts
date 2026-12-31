import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { sceneImage } from '../../../../../engine/scene-image'
import { hold, paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/surfaces'
import { paintedAsphalt, paintedPaving } from '../../../../materials/street'
import { estateTile } from '../../north-block/farside'
import { tenement } from '../tung-tau-tsuen/shops/distance'
import { Blocks } from './surfaces'
import { shells } from './masonry'
import { rooftops } from './rooftops'
import { services } from './services'
import { ground, taiChangPost } from './street'

// Dark panes of each painted facade are holes, so the floors show behind them. tools/city/window_holes.py finds them.
const masks = import.meta.glob<string>('../../../../materials/facades/openings/*.png', { eager: true, query: '?url', import: 'default' })

function openWindows(kind: string) {
  const mask = new T.Texture()
  hold(sceneImage(masks['../../../../materials/facades/openings/tenement-'+kind+'.png']).then(image => {
    mask.image = image
    mask.needsUpdate = true
  }))
  return mask
}

// Upright bars with a rail at the top, middle and foot. One picture is half a metre wide and a metre high.
function barMap() {
  return canvasMap(64,128,c => {
    c.clearRect(0,0,64,128)
    c.fillStyle = '#fff'
    for (const x of [4,20,36,52]) c.fillRect(x,0,3,128)
    for (const y of [0,60,120]) c.fillRect(0,y,64,5)
  })
}

function finish(key: string) {
  if (key === 'bars') return new T.MeshLambertMaterial({ map:barMap(), alphaTest:.4, vertexColors:true, side:T.DoubleSide })
  if (key === 'thin') return new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide })
  if (key.startsWith('facade')) {
    const mat = tenement(Number(key.slice(-1)),8)
    mat.vertexColors = true
    mat.alphaMap = openWindows(key.slice(-1))
    mat.alphaTest = .5
    mat.side = T.DoubleSide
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
  // The backs of walls and roofs show through the open windows and doors.
  const side = key === 'wall' || key === 'roof' ? T.DoubleSide : T.FrontSide
  return new T.MeshLambertMaterial({ map, side, vertexColors:true, emissiveMap:map, emissive:map ? 0x251f1b : 0 })
}

export function city() {
  const out = new Blocks()
  shells(out,undefined,tier !== 'low')
  ground(out)
  services(out,tier !== 'low')
  rooftops(out,tier !== 'low')
  const root = out.finish('Walled City survey',finish)
  root.add(taiChangPost())
  root.updateMatrixWorld()
  root.traverse(part => { part.matrixAutoUpdate = false })
  return root
}
