import { brownLedge } from './brown-ledge'
import ochre from './ochre-enamel.webp'
import brown from './brown-enamel.webp'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, soft } from '../../../../../../../components/household/fittings'

export function cupShelf(g: T.Group, wall: number, base: number, cz: number, trim: string, bay: number) {
  if (bay === 1) return brownLedge(g, wall, base, cz, wrappedEnamel(brown))
  const map = bay ? wrappedEnamel(ochre) : canvasMap(256, 256, c => {
    const r = random(281 + bay)
    c.fillStyle = trim
    c.fillRect(0, 0, 256, 256)
    const border = 18
    const scattered = 260
    for (let i = 0; i < 670; i++) {
      const x = r() * 256
      const y = i < scattered ? r() * 256 : i % 2 ? r() ** 2 * border : 256 - r() ** 2 * border
      c.fillStyle = i % 3 ? '#d5c38c51' : '#3b271791'
      c.fillRect(x, y, .5 + r() ** 4 * 5, .3 + r())
    }
  })
  const shelf = new T.MeshPhongMaterial({ map, shininess: bay === 0 ? 18 : 15, specular: '#6d6554' })
  const top = new T.Mesh(new RoundedBoxGeometry(.11, .018, .135, 4, .006), shelf)
  top.name = 'Tumbler ledge'
  top.position.set(wall - .055, base - .009, cz)
  g.add(top)
  soft(g, 'Shelf mounting flange', [wall - .005, base - .041, cz], [.01, .066, .118], .004, shelf)
  for (const sign of [-1, 1]) {
    const at = cz + sign * .044
    rod(g, [wall - .01, base - .056, at], [wall - .014, base - .056, at], .005, metal('#78674c'), 20)
    soft(g, 'Shelf screw slot', [wall - .0141, base - .056, at], [.0003, .001, .008], .0001, '#392f20').rotation.x = sign * .55
    const profile = new T.Shape()
    profile.moveTo(-.009, -.017)
    profile.lineTo(-.077, -.017)
    profile.lineTo(-.077, -.021)
    profile.quadraticCurveTo(-.022, -.024, -.014, -.058)
    profile.lineTo(-.009, -.058)
    profile.closePath()
    const rib = new T.Mesh(new T.ExtrudeGeometry(profile, {
      depth: .006, curveSegments: 32, bevelThickness: .001, bevelSize: .001, bevelSegments: 2,
    }), shelf)
    const pos = rib.geometry.getAttribute('position'), uv = rib.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, -pos.getX(i) * 11, -pos.getY(i) * 15)
    rib.name = 'Shelf rib'
    rib.position.set(wall, base, cz + sign * .029 - .003)
    g.add(rib)
  }
}

// P-H3-Image seeds 221 and 224 from the 1B and 1C shelf enamel UV guides.
function wrappedEnamel(url: string) {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
