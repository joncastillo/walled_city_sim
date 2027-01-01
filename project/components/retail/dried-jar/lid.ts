import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { shopReflection } from '../../../materials/shop-reflection'
import { jarLid } from '../jar-lid'

let paint: T.MeshStandardMaterial | undefined

// The bottom roll and the outer crown take the knocks. Small groups of
// scratches follow the turning direction, with dull metal in the deepest ones.
function wornPaint() {
  const r = random(721)
  const map = canvasMap(768, 192, c => {
    c.fillStyle = '#912517'
    c.fillRect(0, 0, 768, 192)
    for (let i = 0; i < 18000; i++) {
      const y = r() * 192
      c.fillStyle = r() < .55 ? '#351c1240' : y < 115 ? '#e9c69938' : '#ffd4ae1c'
      c.fillRect(r() * 768, y, 1 + r() * 2, 1)
    }
    for (const edge of [182, 119]) {
      for (let i = 0; i < 26; i++) {
        const x = r() * 768, y = edge + r() * 5 - 2.5
        const size = 2 + r() * 10
        for (let j = 0; j < size; j++) {
          const u = x + r() * size, v = y + (r() - .5) * 4
          c.fillStyle = '#471d11aa'
          c.fillRect(u, v, 1 + r() * 5, 2)
          c.fillStyle = r() < .5 ? '#a5937acc' : '#736956cc'
          c.fillRect(u, v, 1 + r() * 4, 1.3)
        }
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .18, roughness: .5, metalness: .32,
    envMap: shopReflection(), envMapIntensity: .7,
  })
}

export function lidOf() {
  const lid = jarLid(.064, .03, paint ??= wornPaint())
  const { position, uv } = lid.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i), radius = Math.hypot(position.getX(i), position.getZ(i))
    // Unroll the skirt, then run inwards across the pressed top.
    const distance = y <= .024 ? y : .029 + (.064 - radius)
    uv.setXY(i, uv.getX(i) / (.064 * 9), (.003 + distance) / .096)
  }
  // Return the open skirt to a lining just above the glass lip.
  const section = [[0, .0072], [.060, .0072], [.0616, .006], [.06208, 0]]
  const lining = new T.LatheGeometry(section.map(([x, y]) => new T.Vector2(x, y)), 96)
  lid.add(new T.Mesh(lining, new T.MeshStandardMaterial({ color: '#635747', roughness: .68 })))
  return lid
}
