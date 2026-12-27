import cream from './cream-cup.webp'
import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { turned } from '../../../../../../../components/household/fittings'

export function tumbler(g: T.Group, cx: number, base: number, cz: number, trim: string, bay: number) {
  const map = bay === 1 ? creamCup() : canvasMap(512, 256, c => {
    const r = random(401 + bay)
    c.fillStyle = '#d3ceb4'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 540; i++) {
      const x = r() * 512, y = i < 210 ? r() * 256 : 256 - r() ** 2 * 32
      c.fillStyle = i % 3 ? '#62391855' : '#92713d42'
      c.fillRect(x, y, .5 + r() * 2, .4 + r())
    }
    for (let i = 0; i < 13; i++) {
      const x = r() * 512, y = 245 + r() * 10
      for (let j = 0; j < 15; j++) {
        c.fillStyle = j < 8 ? '#874d24ab' : '#291e19c4'
        c.fillRect(x + (r() - .5) * (j < 8 ? 9 : 5), y + r() * 4, 1 + r(), 1 + r())
      }
    }
  })
  const enamel = new T.MeshPhongMaterial({ map, shininess: 12, specular: '#afa995' })
  const cup = turned(g, 'Enamel tumbler', [cx, base, cz], [
    [0, .002], [.026, .002], [.028, 0], [.03, 0], [.031, .001], [.031, .003],
    [.032, .004], [.033, .006], [.04, .09], [.04, .092], [.038, .092],
    [.031, .009], [.03, .007], [.027, .006], [0, .006],
  ], enamel, 48)
  const uv = cup.geometry.getAttribute('uv'), pos = cup.geometry.getAttribute('position')
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / .092)
  const factor = bay === 0 ? 1 : 2
  const rim = canvasMap(512 * factor, 48 * factor, c => {
    c.scale(factor, factor)
    const r = random(187 + bay)
    c.fillStyle = trim
    c.fillRect(0, 0, 512, 48)
    for (let i = 0; i < (bay === 2 ? 10 : 16); i++) {
      const x = r() * 512, y = 10 + r() * 29, w = 1 + r() * 4
      for (let j = 0; j < 23; j++) {
        c.fillStyle = j < 10 ? '#eac599b0' : '#412b20c0'
        c.beginPath()
        c.ellipse(x + r() * w, y + r() * 5, r(), 1 + r() * 2, 0, 0, 2 * Math.PI)
        c.fill()
      }
    }
  })
  const edge = new T.MeshPhongMaterial({ map: rim, shininess: bay === 0 ? 34 : 40, specular: '#726851' })
  turned(g, 'Enamel lip', [cx, base, cz], [
    [.0398, .088], [.041, .0885], [.042, .09], [.042, .092],
    [.041, .0935], [.039, .094], [.038, .0935], [.0375, .092], [.038, .089],
  ], edge, 48)
}

// P-H3-Image seed 231 from the 1B enamel body UV guide.
function creamCup() {
  const map = new T.TextureLoader().load(cream)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
