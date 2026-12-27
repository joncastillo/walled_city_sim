import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const cache = new Map<string, T.Material>()

export function pipeFinish(color: string, length: number, joints: number[]) {
  const key = [color, length, ...joints].join('/')
  const existing = cache.get(key)
  if (existing) return existing
  const rng = random(Math.round(length * 91) + parseInt(color.slice(1), 16))
  const h = Math.min(4096, Math.ceil(length * 260))
  const map = canvasMap(96, h, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 96, h)
    for (let i = 0; i < h / 4; i++) {
      c.fillStyle = rng() < .45 ? '#261c1726' : '#edddbb12'
      c.fillRect(96*rng(), h*rng(), .5 + rng()*3, 3 + rng()**3*165)
    }
    for (const z of joints) {
      const y = h * (1 - z / length)
      const r = h * .132 / length
      const shade = c.createLinearGradient(0, y-r, 0, y+r)
      for (const t of [0, .5, 1]) shade.addColorStop(t, t === .5 ? '#120d09ff' : '#160e0700')
      c.fillStyle = shade
      c.fillRect(0, y-r, 96, 2*r)
      const ox = rng()*96
      const spots = 8 + rng()**2*140
      for (let i = 0; i < spots; i++) {
        const x = (96 + ox + 26*(rng()-rng())) % 96
        c.fillStyle = ['#3d2016ae','#9a4922ac','#d7995966'][i%3]
        c.fillRect(x, y + r*(rng()-rng())*2, 1 + rng()*3, 1 + rng()**3*6)
      }
    }
    // Paint blisters and breaks to rust along the run: a pale lifted lip round an orange and brown core.
    // Drawn on both sides of the seam so the patches wrap round the pipe.
    for (let k = 0; k < length * 3.2; k++) {
      const x = 96*rng(), y = h*rng(), size = 3 + rng()**2*15
      const flecks = Array.from({ length: 46 }, () => [(rng()-rng())*size*1.2, (rng()-rng())*size*3.4, .5 + rng()**3*size*.34, rng()])
      for (const wrap of [-96, 0, 96]) {
        for (const [dx, dy, r, t] of flecks) {
          c.fillStyle = '#d6c4a426'
          c.beginPath(); c.ellipse(x+wrap+dx, y+dy, r+.8, r*1.9+.8, t, 0, 7); c.fill()
          c.fillStyle = t < .45 ? '#6a2f14e8' : t < .8 ? '#9c5224d8' : '#2a140ce0'
          c.fillRect(x+wrap+dx-r*.8, y+dy-r, r*1.7, r*(1.2+t*2.4))
        }
        // Rust weeps on from the patch.
        const weep = c.createLinearGradient(0, y, 0, y+size*9)
        weep.addColorStop(0, '#8a431c66'); weep.addColorStop(1, '#8a431c00')
        c.fillStyle = weep; c.fillRect(x+wrap-size*.3, y, size*.6, size*9)
      }
    }
    const pixels = c.getImageData(0,0,96,h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = (rng() - .5) * 24
      for (let j = 0; j < 3; j++) pixels.data[i+j] += grain
    }
    c.putImageData(pixels,0,0)
  })
  const material = new T.MeshPhongMaterial({
    map, bumpMap: map, bumpScale: .0022, specular: 0x3c3933, shininess: 43,
  })
  cache.set(key,material)
  return material
}
