import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap, worn } from '../../../../materials/surfaces'
import { pbrFinish } from '../../../../materials/pbr/maps'

const maps = import.meta.glob<string>('../../../../components/props/flour-bag/textures/*.webp', { eager: true, query: '?url', import: 'default' })
const baked = (name: string, metalness: number) => {
  const m = pbrFinish(maps, name, { metalness, envMapIntensity: .3 })
  m.userData.grain = .6
  return m
}

type Patch = [number, number, number, number, number]
const powder = [209, 197, 168]

function deposits(patches: Patch[], seed: number, size: number) {
  const r = random(seed)
  const mask = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const v = y / size
    for (let x = 0; x < size; x++) {
      const u = x / size
      const sampleX = u + 0.016 * Math.sin(v * 68 + u * 37)
      const sampleY = v + 0.013 * Math.sin(u * 56 - v * 29)
      let amount = 0
      for (const [cx, cy, rx, ry, opacity] of patches) {
        const distance = ((sampleX - cx) / rx) ** 2 + ((sampleY - cy) / ry) ** 2
        if (distance < 1) amount += opacity * (1 - distance) ** 1.6
      }
      const texture = 0.82 + 0.13 * Math.sin(42 * u + 78 * v) + 0.22 * r()
      mask[y * size + x] = Math.min(0.96, amount * texture)
    }
  }
  return mask
}

function surface(seed: number, color: string, metallic: number, grit: number, patches: Patch[],
  source?: HTMLCanvasElement) {
  const size = source ? 512 : 256
  const mask = deposits(patches, seed, size)
  const map = canvasMap(size, size, (c) => {
    const r = random(seed)
    if (source) c.drawImage(source, 0, 0, size, size)
    else {
      c.fillStyle = color
      c.fillRect(0, 0, size, size)
    }
    const pixels = c.getImageData(0, 0, size, size)
    for (let i = 0; i < mask.length; i++) {
      const flour = mask[i]
      const wear = (r() - 0.5) * (6 + 19 * flour)
      for (let channel = 0; channel < 3; channel++) {
        const pixel = i * 4 + channel
        pixels.data[pixel] = T.MathUtils.lerp(pixels.data[pixel], powder[channel], flour) + wear
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  const response = canvasMap(size, size, (c) => {
    const pixels = c.createImageData(size, size)
    for (let i = 0; i < mask.length; i++) {
      const flour = Math.min(1, mask[i] * 1.35)
      pixels.data[i * 4 + 1] = 255 * T.MathUtils.lerp(grit, 0.95, flour)
      pixels.data[i * 4 + 2] = 255 * metallic * (1 - flour)
      pixels.data[i * 4 + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  response.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, roughnessMap: response, metalnessMap: metallic ? response : null, metalness: metallic ? 1 : 0,
  })
}

export function flourFinishes() {
  const paving = worn('paving', 5).map!
  const floor = surface(16, '#574f45', 0, 0.76, [
    [0.43, 0.16, 0.22, 0.16, 0.47], [0.56, 0.23, 0.19, 0.13, 0.23],
    [0.78, 0.35, 0.09, 0.36, 0.30], [0.50, 0.69, 0.24, 0.13, 0.26],
    [0.42, 0.36, 0.11, 0.16, 0.13],
  ], paving.image as HTMLCanvasElement)
  paving.dispose()
  return {
    floor,
    bench: baked('prop-noodle-bench', 0),
    cast: baked('prop-noodle-cast', .35),
    steel: baked('prop-noodle-steel', .6),
  }
}
