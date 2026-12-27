import { textureURL, tier as textureTier } from '../../../../engine/quality'
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

const sources = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' })
const art = new Map<string, HTMLImageElement>()

export async function loadArt() {
  await Promise.all(Object.entries(sources).map(async ([path, url]) => {
    const image = new Image()
    image.src = textureURL(path.slice('./art/'.length), url)
    await image.decode()
    art.set(path.replace(/^.*art-|\.webp$/g, ''), image)
  }))
}

export type Pack = { name: string, caption: string, color: string, accent: string, picture: string }

// One printed package face with an illustration, rubbed corners, scratches and shelf dust.
export function packLabel({ name, caption, color, accent, picture }: Pack, seed = 1) {
  const scale = textureTier !== 'high' ? 1 : 2
  const map = canvasMap(256 * scale, 320 * scale, c => {
    const r = random(seed * 397 + 11), paper = '#f3e6c8', layout = seed % 3
    c.scale(scale, scale)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = accent
    if (layout === 0) for (let i = 0; i < 40; i++) {
      c.beginPath()
      c.moveTo(128, 178)
      c.arc(128, 178, 260, i * Math.PI / 20, (i + .5) * Math.PI / 20)
      c.globalAlpha = .28
      c.fill()
    }
    c.globalAlpha = 1
    c.fillRect(0, 84, 256, 4)
    c.fillRect(0, 268, 256, 4)
    const shape = new Path2D()
    if (layout === 0) shape.ellipse(128, 178, 104, 82, 0, 0, Math.PI * 2)
    else if (layout === 1) shape.rect(0, 92, 256, 172)
    else shape.roundRect(16, 98, 224, 160, 26)
    c.fillStyle = paper
    c.fill(shape)
    c.save()
    c.clip(shape)
    c.globalCompositeOperation = 'multiply'
    const image = art.get(picture)
    if (image) c.drawImage(image, 38, 88, 180, 180)
    c.restore()
    c.strokeStyle = accent
    c.lineWidth = 3
    c.stroke(shape)
    c.textAlign = 'center'
    c.font = '900 60px "Microsoft JhengHei","PingFang TC",serif'
    c.lineWidth = 7
    c.strokeStyle = '#2a140c'
    c.fillStyle = paper
    for (const [i, letter] of [...name].entries()) {
      const x = 128 + (i - (name.length - 1) / 2) * 84
      c.strokeText(letter, x, 64)
      c.fillText(letter, x, 64)
    }
    c.font = 'bold 21px Georgia,serif'
    c.fillText(caption, 128, 295, 230)
    c.font = '9px Georgia,serif'
    c.fillText('NET WT. 227 g    8 OZ.', 128, 310)
    // Rubbed edges line up with the corners of a carton.
    for (let i = 0; i < 260; i++) {
      const near = r() ** 3 * 9
      c.fillStyle = i % 4 ? '#efe2c455' : '#efe2c4aa'
      c.fillRect(i % 2 ? near : 256 - near, r() * 320, 1 + r() * 2, 1 + r() * 9)
      c.fillRect(r() * 256, i % 3 ? 320 - near : near, 1 + r() * 8, 1 + r() * 2)
    }
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = i % 3 ? '#fff3d638' : '#2a180f33'
      c.lineWidth = .5 + r()
      c.beginPath()
      const x = r() * 256, y = r() * 320
      c.moveTo(x, y)
      c.lineTo(x + r() * 60 - 30, y + r() * 50 - 25)
      c.stroke()
    }
    for (let i = 0; i < 5; i++) {
      const x = r() * 256, y = r() * 320, reach = 14 + r() * 40
      const stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, '#5b3c1c30')
      stain.addColorStop(1, '#5b3c1c00')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    const dust = c.createLinearGradient(0, 0, 0, 320)
    dust.addColorStop(0, '#b9a78440')
    dust.addColorStop(.2, '#b9a78410')
    dust.addColorStop(.8, '#4a382412')
    dust.addColorStop(1, '#3a2a1a52')
    c.fillStyle = dust
    c.fillRect(0, 0, 256, 320)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 2 ? '#fff4d41c' : '#2a18101f'
      c.fillRect(r() * 256, r() * 320, 1, 1)
    }
  })
  return new T.MeshLambertMaterial({ map })
}

export type Label = { name: string, caption: string, ink: string, paper: string, accent: string }

// A worn paper label. It repeats three times around round goods.
export function paperLabel({ name, caption, ink, paper, accent }: Label, seed = 1) {
  const map = canvasMap(256, 320, c => {
    const r = random(seed * 733 + 19)
    c.fillStyle = paper
    c.fillRect(0, 0, 256, 320)
    c.fillStyle = ink
    c.fillRect(0, 0, 256, 36)
    c.fillRect(0, 270, 256, 50)
    c.fillStyle = accent
    for (const y of [40, 262]) c.fillRect(0, y, 256, 4)
    c.beginPath()
    c.ellipse(128, 152, 74, 98, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = paper
    c.beginPath()
    c.ellipse(128, 152, 67, 91, 0, 0, Math.PI * 2)
    c.fill()
    c.textAlign = 'center'
    c.fillStyle = ink
    c.font = '900 74px "Microsoft JhengHei","PingFang TC",serif'
    const step = 156 / name.length
    for (const [i, letter] of [...name].entries()) c.fillText(letter, 128, 178 + (i - (name.length - 1) / 2) * step)
    c.fillStyle = paper
    c.font = 'bold 24px Georgia,serif'
    c.fillText(caption, 128, 303, 236)
    c.fillStyle = accent
    for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) c.fillRect(13 + i * 203, 96 + j * 13, 18 + r() * 9, 3)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 3 ? '#fff4d426' : '#3a22122e'
      c.fillRect(r() * 256, r() * 320, 1 + r() * 2, 1 + r() * 2)
    }
    c.fillStyle = '#5b3c1c1f'
    for (let i = 0; i < 7; i++) {
      c.beginPath()
      c.ellipse(r() * 256, r() * 320, 8 + r() * 34, 5 + r() * 21, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.MeshLambertMaterial({ map })
}
