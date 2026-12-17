import * as T from 'three'
import { canvasMap } from './canvas-map'

// A dim room with one ceiling tube and a daylit doorway, for small glossy goods.
let map: T.Texture | undefined
export function shopReflection() {
  if (map) return map
  map = canvasMap(256, 128, c => {
    const room = c.createLinearGradient(0, 0, 0, 128)
    room.addColorStop(0, '#2f2a21')
    room.addColorStop(.5, '#191612')
    room.addColorStop(1, '#0b0a08')
    c.fillStyle = room
    c.fillRect(0, 0, 256, 128)
    c.filter = 'blur(1.5px)'
    c.fillStyle = '#fff3d6'
    for (const x of [30, 158]) c.fillRect(x, 27, 66, 6)
    c.fillStyle = '#62757a'
    for (const x of [8, 120]) c.fillRect(x, 48, 15, 34)
  })
  map.mapping = T.EquirectangularReflectionMapping
  return map
}

export function glossy(options: T.MeshPhongMaterialParameters, reflectivity = .2) {
  return new T.MeshPhongMaterial({ shininess: 70, specular: '#8a8272', envMap: shopReflection(),
    combine: T.MixOperation, reflectivity, ...options })
}
