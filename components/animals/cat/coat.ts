import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// One atlas per coat. The seam is behind the ears and on the wall side of the body.
// An ivory bib, dark eye lines and the branching forehead stripes follow the skin.
export function shelfCoat(sit: boolean) {
  const r = random(sit ? 723 : 452)
  const map = canvasMap(512, 640, c => {
    const img = c.createImageData(512, 640)
    const { abs, sin, cos, exp, max } = Math
    const blend = (v: number) => T.MathUtils.smoothstep(v, -.018, .018)
    const bar = (v: number) => exp(-v * v)
    for (let j = 0; j < 640; j++) for (let i = 0; i < 512; i++) {
      const a = (i / 512 - .5) * Math.PI * 2, v = (j % 256) / 256
      const grain = (r() + r() - 1) * .041
      const ripple = sin(12 * a + 16 * v) * .025 + .015 * sin(27 * a - v * 32) + grain
      let white: number, black: number, shade: number
      if (j < 256) {
        const x = abs(a), y = v - .5
        white = blend(y - .16 + .12 * cos(a * 2) + ripple) * max(0, cos(a))
        if (sit) white = max(white, blend(.16 + .64 * y - x + ripple))
        const wave = .035 * sin(17 * y + .5) + ripple * .38
        const brow = max(bar((x - .12 + wave + y * .4) / .046), bar((x - .26 - .47 * y + wave) / .066),
          bar((x - .59 - .35 * y + wave) / .071)) * blend(-y - .1 + .038 * sin(x * 18))
        const cheek = max(bar((y + .15 * x - .14 + ripple * .4) / .035),
          bar((y + .2 * x - .28 + ripple * .3) / .042)) * blend(x - .56) * blend(1.6 - x)
        black = max(brow, cheek, .6 * blend(x - .95) * blend(-y + .12))
        const liner = bar((x - .44) / .24) * bar((y + .05) / .14)
        shade = 1.03 - .4 * liner - .24 * v + .15 * cos(a)
      } else {
        const x = sin(a), y = cos(a)
        const band = sit ? x * .34 + v * 2.85 + .15 * sin(a * 4 + v * 11) : 3.7 * v + .078 * sin(a * 2 + v * 7) + .09 * x
        const waves = sin(band * 23 + y * 3 + sin(22 * v + a * 7) * .94 + ripple * 6)
        const back = sit ? .6 - x : 1.34 - x
        white = sit ? T.MathUtils.smoothstep(x - .36 + ripple * 2 + .16 * sin(8 * v), -.13, .13)
          : max(blend(-x - .53 + ripple), T.MathUtils.smoothstep(v + ripple * .36, .78, .99))
        black = (.18 + .55 * T.MathUtils.smoothstep(waves, .12, .94)
          * T.MathUtils.smoothstep(.7 + sin(22 * v - a * 4) * .6 + ripple, .05, .91))
          * T.MathUtils.smoothstep(back + ripple, .09, .78)
        shade = sit ? 1 - .46 * v : .77 + .24 * x
        if (j >= 512) { white = 1; black = 0; shade = 1.03 }
      }
      const tint = (shade + grain * 5.6) * (1 - black * .64)
      const base = sit ? [186, 148, 103] : [167, 137, 106]
      for (let k = 0; k < 3; k++) img.data[(j * 512 + i) * 4 + k] =
        (base[k] * tint * (1 - white) + (242 - 13 * k) * (shade + grain * 3.3) * white)
      img.data[(j * 512 + i) * 4 + 3] = 255
    }
    c.putImageData(img, 0, 0)
    // Short tapered streaks break up the boundaries between guard hairs.
    c.lineWidth = .75
    for (let i = 0; i < 15000; i++) {
      const x = r() * 512, y = r() * 640, d = 2 + 5 * r()
      c.strokeStyle = i % 2 ? '#fff6d82f' : '#20140944'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (x - 256) * .016 + r() - .5, y + d)
      c.stroke()
    }
    c.fillStyle = '#ffffff'
    c.fillRect(0, 606, 32, 34)
  })
  return new T.MeshStandardMaterial({ map, roughness: .89, vertexColors: true, side: T.DoubleSide })
}
