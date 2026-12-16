import * as T from 'three'
import { random } from '../engine/objects'

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  draw(surface.getContext('2d')!)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// Layer coarse water damage, aggregate, chipped paint and runoff at different scales.
export function worn(kind: 'plaster' | 'tile' | 'paving' | 'shutter', seed: number) {
  const r = random(seed)
  const map = canvasMap(768, 768, (c) => {
    c.fillStyle = { plaster: '#938875', tile: '#92a59a', paving: '#504f48', shutter: '#485451' }[kind]
    c.fillRect(0, 0, 768, 768)
    if (kind === 'plaster') {
      c.fillStyle = '#406059'
      c.fillRect(0, 468, 768, 300)
      c.fillStyle = '#263d38'
      c.fillRect(0, 462, 768, 6)
    }
    if (kind === 'tile' || kind === 'paving') {
      const step = kind === 'tile' ? 40 : 192
      for (let y = 0; y < 768; y += step)
        for (let x = 0; x < 768; x += step) {
          c.strokeStyle = '#252822'
          c.lineWidth = 2
          c.strokeRect(x, y, step, step)
          c.fillStyle = 'rgba(245,230,182,' + r() * 0.21 + ')'
          c.fillRect(x + 2, y + 2, step - 4, step - 4)
        }
    }
    if (kind === 'shutter')
      for (let y = 0; y < 768; y += 19) {
        c.fillStyle = '#141916'
        c.fillRect(0, y, 768, 4)
        c.fillStyle = '#80847a'
        c.fillRect(0, y + 4, 768, 2)
      }
    for (let i = 0; i < 460; i++) {
      const x = r() * 768,
        y = r() * 768,
        rad = 2 + 75 * r() ** 3
      const stain = c.createRadialGradient(x, y, 0, x, y, rad)
      stain.addColorStop(0, r() < 0.7 ? '#1a130960' : '#f6d8a333')
      stain.addColorStop(1, '#150e0500')
      c.fillStyle = stain
      c.fillRect(x - rad, y - rad, 2 * rad, 2 * rad)
      for (let j = 0; j < 26; j++) {
        c.fillStyle = r() < 0.65 ? '#15140d58' : '#c6bba750'
        c.fillRect(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad, 1 + r() * 4, 1 + r() * 6)
      }
    }
    if (kind !== 'paving') {
      const edge = c.createLinearGradient(0, 0, 0, 768)
      edge.addColorStop(0, '#070701ee')
      edge.addColorStop(0.35, '#130e0400')
      edge.addColorStop(0.8, '#06090500')
      edge.addColorStop(1, '#0c0e08ed')
      c.fillStyle = edge
      c.fillRect(0, 0, 768, 768)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = 'rgba(31,19,7,' + r() * 0.35 + ')'
        c.fillRect(768 * r(), r() < 0.45 ? 768 : 0, 1 + 7 * r(), (r() - 0.5) * 1000)
      }
    }
    const image = c.getImageData(0, 0, 768, 768)
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (r() - 0.5) * 50
      for (let j = 0; j < 3; j++) image.data[i + j] += n
    }
    c.putImageData(image, 0, 0)
  })
  return new T.MeshLambertMaterial({ map })
}
