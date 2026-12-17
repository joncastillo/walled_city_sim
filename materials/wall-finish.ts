import { weathering } from './patina'
import * as T from 'three'
import { random } from '../engine/objects'
import { canvasMap } from './canvas-map'

const size = 512
const finish = {
  plaster: { base: '#aca08a', bump: 0.003, specular: 0x121310, shininess: 10 },
  tile: { base: '#626c62', bump: 0.004, specular: 0x363a36, shininess: 42 },
  shutter: { base: '#626d68', bump: 0.008, specular: 0x292c29, shininess: 28 },
}

function drawTile(c: CanvasRenderingContext2D, r: () => number, relief: boolean) {
  const step = size / 16
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = Math.floor(r() * 22)
      c.fillStyle = relief ? '#a4a4a4' : `rgb(${145 + shade},${160 + shade},${149 + shade})`
      c.fillRect(x + 2, y + 2, step - 4, step - 4)
      c.fillStyle = relief ? '#767676' : '#adbbad'
      c.fillRect(x + 2, y + 1, step - 4, 1)
      c.fillRect(x + 1, y + 2, 1, step - 4)
    }
  }
}

function drawSlats(c: CanvasRenderingContext2D, r: () => number, relief: boolean) {
  const step = size / 32
  for (let y = 0; y < size; y += step) {
    const shade = 86 + Math.floor(r() * 18)
    const roll = c.createLinearGradient(0, y, 0, y + step)
    roll.addColorStop(0, relief ? '#393939' : '#39433f')
    roll.addColorStop(0.18, relief ? '#a3a3a3' : `rgb(${shade + 10},${shade + 19},${shade + 14})`)
    roll.addColorStop(0.45, relief ? '#b8b8b8' : `rgb(${shade},${shade + 10},${shade + 6})`)
    roll.addColorStop(0.83, relief ? '#9a9a9a' : `rgb(${shade},${shade + 10},${shade + 6})`)
    roll.addColorStop(1, relief ? '#393939' : '#39433f')
    c.fillStyle = roll
    c.fillRect(0, y, size, step)
  }
}

function stain(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
) {
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  const wash = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  wash.addColorStop(0, color)
  wash.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = wash
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

function drawPlaster(c: CanvasRenderingContext2D, r: () => number, relief: boolean) {
  c.fillStyle = relief ? '#858585' : '#59766a'
  c.fillRect(0, 326, size, size - 326)
  for (let i = 0; i < 85; i++) {
    const x = r() * size
    const y = r() * size
    const radius = 6 + r() ** 2 * 49
    const color = relief ? '#66666665' : y < 326 ? '#695e4b5c' : '#7a8b7a52'
    stain(c, x, y, radius, radius * 0.67, color)
  }
  for (let i = 0; i < 240; i++) {
    const x = r() * size
    const y = r() * size
    c.fillStyle = relief ? '#66666650' : '#483e3020'
    c.fillRect(x, y, 1 + r() * 2, 1 + r())
  }
}

export function wallFinish(kind: keyof typeof finish, seed: number) {
  const settings = finish[kind]
  const age = weathering(seed, size)
  const map = canvasMap(size, size, (c) => {
    const r = random(seed)
    c.fillStyle = settings.base
    c.fillRect(0, 0, size, size)
    if (kind === 'plaster') drawPlaster(c, r, false)
    if (kind === 'tile') drawTile(c, r, false)
    if (kind === 'shutter') drawSlats(c, r, false)

    for (let i = 0; i < 70; i++) {
      const x = r() * size
      const y = i < 40 ? r() ** 2 * size : size - r() ** 2 * size
      const width = 3 + r() ** 2 * 27
      const height = 15 + r() ** 2 * 106
      const color = kind === 'shutter' && i % 4 === 0 ? '#76412870' : '#353a2460'
      stain(c, x, y, width, height, color)
    }
    const damp = c.createLinearGradient(0, size * 0.67, 0, size)
    damp.addColorStop(0, '#292e2300')
    damp.addColorStop(1, '#292e239a')
    c.fillStyle = damp
    c.fillRect(0, 0, size, size)
    age(c, false)
  })
  const bumpMap = canvasMap(size, size, (c) => {
    const r = random(seed)
    c.fillStyle = '#646464'
    c.fillRect(0, 0, size, size)
    if (kind === 'plaster') drawPlaster(c, r, true)
    if (kind === 'tile') drawTile(c, r, true)
    if (kind === 'shutter') drawSlats(c, r, true)
    age(c, true)
  })
  bumpMap.colorSpace = T.NoColorSpace
  bumpMap.repeat = map.repeat
  return new T.MeshPhongMaterial({
    map,
    bumpMap,
    bumpScale: settings.bump,
    specular: settings.specular,
    shininess: settings.shininess,
  })
}
