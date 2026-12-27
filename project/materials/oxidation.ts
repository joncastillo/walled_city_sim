import { lightGraphics, tier as textureTier } from '../../engine/quality'
import * as T from 'three'
import { canvasMap } from './canvas-map'
import { onceLoaded, paintedMap } from './painted'

const cache = new Map<string, T.Material>()

// Keep the base paint where the painted picture shows paint, and its rust where the paint has failed.
export function aged(base: string) {
  if (cache.has(base)) return cache.get(base)!
  const size = lightGraphics ? 128 : textureTier !== 'high' ? 256 : 512
  const hex = new T.Color(base).getHex(), color = [hex >> 16, hex >> 8 & 255, hex & 255]
  const map = canvasMap(size, size, c => {
    c.fillStyle = base
    c.fillRect(0, 0, size, size)
    onceLoaded('gate', image => {
      c.drawImage(image, 0, 0, size, size)
      const pixels = c.getImageData(0, 0, size, size), { data } = pixels
      for (let i = 0; i < data.length; i += 4) {
        const shade = .62 + (data[i] + data[i + 1] + data[i + 2]) / 765
        const rust = T.MathUtils.smoothstep(data[i] - data[i + 1], 34, 74) * .78
        for (let j = 0; j < 3; j++)
          data[i + j] = T.MathUtils.lerp(color[j] * shade, data[i + j], rust)
      }
      c.putImageData(pixels, 0, 0)
      map.needsUpdate = true
    })
  }, true)
  map.wrapS = map.wrapT = T.RepeatWrapping
  const made = new T.MeshStandardMaterial({
    map, normalMap: paintedMap('gate', 'normal'), normalScale: new T.Vector2(.6, .6),
    roughnessMap: paintedMap('gate', 'rough'), roughness: 1, metalness: .1, envMapIntensity: .3,
  })
  made.userData.grain = .9
  cache.set(base, made)
  return made
}
