import { MathUtils } from 'three'
import type { Item } from './pegged'

export type Draft = { at: number[], uv: number[], shade: number[], index: number[] }
type Panel = { left: number, right: number, length: number, cols: number }

// A continuous yoke or waistband splits into tubes below the armholes or crotch.
// Dimensions here are fractions of the item's width and drop.
function panels(kind: Item['kind']): Panel[] {
  switch (kind) {
    case 'shirt': return [
      { left: -.49, right: -.34, length: .79, cols: 6 },
      { left: -.29, right: .29, length: 1, cols: 20 },
      { left: .34, right: .49, length: .76, cols: 6 },
    ]
    case 'vest': return [{ left: -.49, right: .49, length: 1, cols: 20 }]
    case 'shorts': case 'trousers': {
      const gap = kind === 'shorts' ? .065 : .115
      return [
        { left: -.5, right: -gap, length: 1, cols: 10 },
        { left: gap, right: .49, length: .97, cols: 10 },
      ]
    }
    default: return []
  }
}

export function sew(d: Draft, item: Item, phase: number, unit: number, hold: number,
  height: (x: number) => number, z: number, radius: number) {
  const { kind, wide, drop, x, cloth } = item
  const parts = panels(kind)
  if (!parts.length) return false
  const shirt = kind === 'shirt', vest = kind === 'vest'
  const split = shirt ? .27 : vest ? .38 : kind === 'shorts' ? .45 : .31
  const cols = parts.reduce((sum, p) => sum + p.cols, 0)
  const rows = Math.max(5, Math.ceil(split * drop / .023))
  const mid = height(x)
  const { sin, abs, min, max, sqrt, PI } = Math
  const lerp = MathUtils.lerp

  // Each stitch holds the two faces at the same x,y. Even deep wrinkles
  // carry both faces together. Only the fullness between them changes.
  function stitch(local: number, down: number, u: number, rim: boolean, seam: boolean) {
    const v = down / drop, loose = MathUtils.smoothstep(down, .05, .23)
    const pin = abs(local) - hold / 2
    const fan = sin(pin * 62 / (1 + v * 1.8) + phase + v * 3)
    const wave = sin(local * 29 + phase + v * 2) + .42 * sin(local * 58 - v * 4 + phase * 2)
    const wrinkle = sin(down * 57 + local * 15 + phase + wave)
    const fold = loose * ((.007 + .012 * v) * wave + .009 * fan + .003 * wrinkle)
    const px = x + local * (1 - .042 * sin(v * PI)) + .008 * v * sin(phase + v * 4)
    const hem = (.012 * sin(local * 18 + phase) + .006 * sin(local * 45)) * v * v
    const y = lerp(height(px), mid, min(1, v * 1.5)) - down - hem - .001
    const fullness = sqrt(max(0, sin(u * PI))) * (.019 + .006 * sin(local * 31 + phase) + .004 * wrinkle)
    const depth = .001 + .003 * (1 - loose) + loose * (fullness + (seam ? .0018 : 0))
    const centre = z - radius - .006 + fold
    const id = d.at.length / 3
    for (const side of [-1, 1]) {
      d.at.push(px, y, centre + side * depth)
      if (cloth.fit) d.uv.push(local / wide + .5, 1 - v)
      else d.uv.push((local + phase * .1) / unit, -down / unit)
      const tone = (.91 + side * .115 * wave * loose + .032 * wrinkle - .08 * v ** 4)
        * (rim ? .74 : seam ? 1.06 : 1)
      d.shade.push(tone, tone, tone)
    }
    return id
  }

  // Walk the outer seam from top to bottom. Leave the lower edges open.
  function join(a: number[], b: number[], left: boolean, right: boolean) {
    for (let i = 1; i < a.length; i++) {
      const p = a[i - 1], q = a[i], r = b[i - 1], s = b[i]
      d.index.push(p, q, r, q, s, r, p + 1, r + 1, q + 1, q + 1, r + 1, s + 1)
    }
    if (left) d.index.push(a[0], b[0], a[0] + 1, a[0] + 1, b[0], b[0] + 1)
    const i = a.length - 1
    if (right) d.index.push(a[i], a[i] + 1, b[i], a[i] + 1, b[i] + 1, b[i])
  }

  const neck = shirt ? .145 : vest ? .205 : 0
  let last: number[] = []
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [], t = j / rows
    const span = shirt ? .425 + .045 * t : vest ? .35 + .135 * t ** 2 : .46 + .03 * sin(t * PI / 2)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols, local = (u * 2 - 1) * span * wide
      const across = abs(local) / wide
      const neckX = abs(2 * u - 1) * (vest ? .35 : .425)
      const scoop = neckX < neck ? sqrt(1 - (neckX / neck) ** 2) * (vest ? .245 : .094) : 0
      const shoulder = shirt ? max(0, across - .25) * .4 : 0
      const sag = .012 * max(0, 1 - (2 * local / hold) ** 2)
      const down = lerp((scoop + shoulder) * drop + sag, split * drop, t)
      const id = stitch(local, down, u, !j || !i || i === cols, j === 1)
      // Close the shoulders only, leaving a bound neck and open armholes.
      if (!j && i && neck && abs((u - .5) * 2 - 1 / cols) * span > neck) {
        const prev = row[i - 1]
        d.index.push(prev, prev + 1, id, id, prev + 1, id + 1)
      }
      row.push(id)
    }
    if (j) join(last, row, !vest, !vest)
    last = row
  }

  let start = 0
  for (const part of parts) {
    let prev = last.slice(start, start + part.cols + 1)
    const n = Math.max(5, Math.ceil((part.length - split) * drop / .026))
    for (let j = 1; j <= n; j++) {
      const row: number[] = []
      // A close double turn at the cuff catches the light above a dark seam.
      const t = j === n ? 1 : (j / (n - 1)) * (1 - .012 / ((part.length - split) * drop))
      for (let i = 0; i <= part.cols; i++) {
        const u = i / part.cols
        const a = ((start + i) / cols * 2 - 1) * (shirt ? .47 : vest ? .485 : .49)
        const local = wide * lerp(a, lerp(part.left, part.right, u), sqrt(t))
        row.push(stitch(local, lerp(split, part.length, t) * drop, u, j === n || !i || i === part.cols, j === n - 1))
      }
      join(prev, row, true, true)
      prev = row
    }
    start += part.cols
  }
  return true
}
