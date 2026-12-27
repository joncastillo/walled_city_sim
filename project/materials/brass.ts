import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../../engine/objects'

let made: T.MeshStandardMaterial | undefined

// Handled brass: warm metal, browned by use, with verdigris where water sits.
export function brass() {
  if (made) return made
  const map = canvasMap(256, 256, c => {
    const r = random(914)
    c.fillStyle = '#a5854a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      const x = r() * 256, y = r() * 256, s = 2 + r() ** 3 * 22
      c.fillStyle = i % 11 === 0 ? '#5f7d6470' : i % 3 ? '#4a351838' : '#e6c98730'
      c.beginPath(); c.ellipse(x, y, s, s * (.4 + r() * .6), r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? '#2c1f0c50' : '#f3dca650'; c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 6) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  made = new T.MeshStandardMaterial({ map, roughness: .36, metalness: .72 })
  return made
}
