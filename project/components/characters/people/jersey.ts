import * as T from 'three'

// The current boys' atlas repeats the collar inside the front shirt
// panel. Read a patch from the back until the next people.py export.
// Keep the normal map so the boy's original folds still catch the light.
const jerseys = new WeakMap<T.Texture, T.Texture>()
export function jersey(map: T.Texture) {
  const found = jerseys.get(map)
  if (found) return found
  const canvas = document.createElement('canvas')
  const { width, height } = map.image
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')!
  const cloth = map.image as CanvasImageSource
  // Blend inside the chest panel. Keep the original folds at its seams.
  pen.save()
  pen.scale(width, height)
  pen.drawImage(cloth, .435 * width, .255 * height, .13 * width, .132 * height, .414, .576, .172, .158)
  pen.globalCompositeOperation = 'destination-in'
  const fade = pen.createRadialGradient(.5, .655, .051, .5, .655, .076)
  fade.addColorStop(0, '#fff')
  fade.addColorStop(1, 'transparent')
  pen.fillStyle = fade
  pen.fillRect(0, 0, 1, 1)
  pen.restore()
  pen.globalCompositeOperation = 'destination-over'
  pen.drawImage(cloth, 0, 0)
  const plain = map.clone()
  plain.source = new T.Source(canvas)
  plain.needsUpdate = true
  jerseys.set(map, plain)
  return plain
}
