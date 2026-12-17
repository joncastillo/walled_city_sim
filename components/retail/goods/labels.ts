import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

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
