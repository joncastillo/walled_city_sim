import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

const cache = new Map<string, T.Material>()

// A slip of paper pasted over a shelf edge with the name and price brushed on. Faces +Z; centre at the origin.
export function shelfTag(name: string, price: string, width = .085, paper = '#e8dab2') {
  const key = name + price + paper
  let material = cache.get(key)
  if (!material) {
    const map = canvasMap(256, 128, c => {
      c.fillStyle = paper
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#7a5a2a2e'
      for (let i = 0; i < 320; i++) c.fillRect((i * 89) % 256, (i * 47) % 128, 1 + i % 6, 1)
      c.textAlign = 'center'
      c.fillStyle = '#1d140c'
      c.font = '900 ' + Math.min(62, 236 / name.length) + 'px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(name, 128, 62)
      c.fillStyle = '#9c2416'
      c.font = 'bold 48px "Comic Sans MS",cursive'
      c.fillText(price, 128, 116, 236)
    })
    cache.set(key, material = new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 }))
  }
  const tag = new T.Mesh(new T.PlaneGeometry(width, width / 2), material)
  tag.rotation.z = ((name.charCodeAt(0) % 7) - 3) * .014
  return tag
}
