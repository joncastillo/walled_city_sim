import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// One atlas per coat. The seam is behind the ears and on the wall side of the body.
// Warm only the pigmented fur on the ginger cat. Keep the bib, socks,
// whiskers and nose in their original colours.
export const ginger = '#ffbf7a'
const made = new Map<string, T.MeshStandardMaterial>()
export function shelfCoat(sit: boolean, tint = '#ffffff') {
  let coat = made.get(sit + tint)
  if (!coat) made.set(sit + tint, coat = paintCoat(sit, tint))
  return coat
}
function paintCoat(sit: boolean, tint: string) {
  const r = random(sit ? 723 : 452)
  const map = canvasMap(512, 640, c => {
    const img = c.createImageData(512, 640)
    const { abs, sin, cos, exp, max } = Math
    const blend = (v: number) => T.MathUtils.smoothstep(v, -.018, .018)
    const bar = (v: number) => exp(-v * v)
    const base = tint === ginger ? [190, 126, 73] : sit ? [167, 126, 86] : [144, 120, 98]
    const contrast = tint === ginger ? .57 : .76
    for (let j = 0; j < 640; j++) for (let i = 0; i < 512; i++) {
      const a = (i / 512 - .5) * Math.PI * 2, v = (j % 256) / 256
      const grain = (r() + r() - 1) * .041
      const ripple = sin(12 * a + 16 * v) * .025 + .015 * sin(27 * a - v * 32) + grain
      let white: number, black: number, shade: number
      if (j < 256) {
        const x = abs(a), y = v - .5
        white = T.MathUtils.smoothstep(y - .21 + .08 * cos(a * 2) + ripple, -.08, .04) * max(0, cos(a))
        if (sit) white = max(white, T.MathUtils.smoothstep(.114 + .53 * y - x + ripple, -.09, .025))
        const wave = .035 * sin(17 * y + .5) + ripple * .38
        const brow = max(bar((x - .12 + wave + y * .4) / .046), bar((x - .26 - .47 * y + wave) / .066),
          bar((x - .59 - .35 * y + wave) / .071)) * blend(-y - .1 + .038 * sin(x * 18))
        const cheek = max(bar((y + .15 * x - .14 + ripple * .4) / .035),
          bar((y + .2 * x - .28 + ripple * .3) / .042)) * blend(x - .56) * blend(1.6 - x)
        const temple = T.MathUtils.smoothstep(x + ripple, .79, 1.4) * T.MathUtils.smoothstep(-y, -.25, .14)
        black = max(brow, cheek, .45 * temple + .24 * sin(a * 14 + y * 31) * temple)
        const liner = bar((x - .44) / .24) * bar((y + .05) / .14)
        const tear = bar((x - .16 - .9 * y) / .061) * bar((y - .04) / .11)
        shade = 1.05 - .48 * liner - .21 * tear - .29 * v + .14 * cos(a)
      } else if (j >= 512) {
        white = 1
        black = 0
        shade = 1.03
      } else {
        const x = sin(a), y = cos(a)
        const band = sit ? x * .34 + v * 2.85 + .15 * sin(a * 4 + v * 11) : 3.7 * v + .078 * sin(a * 2 + v * 7) + .09 * x
        const fork = bar((v - .47) / .27) * bar((a + .04) / .79)
        const waves = sin(band * 23 + y * 3 + sin(22 * v + a * 7) * .94 + ripple * 6
          + fork * .72 * sin(15 * a + 38 * v + cos(a * 7)))
        const back = sit ? .6 - x : 1.34 - x
        white = sit ? T.MathUtils.smoothstep(x - .36 + ripple * 2 + .16 * sin(8 * v), -.13, .13)
          : max(blend(-x - .53 + ripple), T.MathUtils.smoothstep(v + ripple * .36, .78, .99))
        black = (.12 + .73 * T.MathUtils.smoothstep(waves, .12, .94)
          * T.MathUtils.smoothstep(.7 + sin(22 * v - a * 4) * .6 + ripple, .05, .91))
          * T.MathUtils.smoothstep(back + ripple, .09, .78)
        const joint = sit ? bar((x - .57) / .26) * bar((v - .59) / .15)
          : bar((x + .35) / .45) * bar((v - .64) / .42)
        // The chin, shoulders and tucked paws shade the coat beneath them.
        shade = (sit ? 1.14 - .52 * v : .82 + .29 * x) - .28 * joint
        shade -= .21 * bar((v - .33) / .14) * bar(a / .65)
        shade -= sit ? .42 * bar((v - .08) / .14) : .35 * bar((v - .75) / .1) * max(x, 0)
      }
      const flecks = sin(a * 58 + v * 19 + 4 * cos(a * 38 - v * 22))
      const pigment = (shade + grain * 3.1 + .045 * flecks) * (1 - black * contrast)
      for (let k = 0; k < 3; k++) img.data[(j * 512 + i) * 4 + k] =
        (base[k] * pigment * (1 - white) + (234 - 11 * k) * (shade + grain * 2.1) * white)
      img.data[(j * 512 + i) * 4 + 3] = 255
    }
    // Comb the pigment along the hair direction. Sampling nearby colours
    // carries individual dark hairs over the edge of each tabby stripe.
    const pixels = img.data
    for (let i = 0; i < 59000; i++) {
      const x = Math.floor(r() * 512), y = Math.floor(r() * 640)
      const start = (y * 512 + x) * 4
      const light = .69 + .62 * r()
      const d = 3 + Math.floor(7 * r())
      const fan = Math.sin((x - 256) * .012)
      const angle = (r() - .5) * .4 + (y < 256 ? fan * .94 : sit ? -.38 : -.9)
      const dx = Math.sin(angle), dy = Math.cos(angle)
      for (let step = 1; step < d; step++) {
        const u = Math.round(x + dx * step), v = Math.round(y + dy * step)
        if (u < 0 || u > 511 || v > 639 || Math.floor(v / 256) !== Math.floor(y / 256)) break
        const a = 1 - step / d, target = (v * 512 + u) * 4
        for (let k = 0; k < 3; k++) {
          pixels[target + k] += .74 * a * (pixels[start + k] * light - pixels[target + k])
        }
      }
    }
    c.putImageData(img, 0, 0)
    c.fillStyle = '#ffffff'
    c.fillRect(0, 606, 32, 34)
  })
  const color = tint === ginger ? '#ffffff' : tint
  return new T.MeshStandardMaterial({ map, color, roughness: .89, vertexColors: true, side: T.DoubleSide })
}
