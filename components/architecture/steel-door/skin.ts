import * as T from 'three'
import { random } from '../../../engine/objects'
import { lightGraphics, tier } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded } from '../../../materials/painted'

// The door sheet's own paint and wear, drawn once for each finish and tint. The wear is invented.
// Positions are in metres from the foot and the middle of the leaf, so it follows the fittings.
export type Finish = 'teal' | 'gate'
export type Fittings = { width: number; height: number; rails: number[]; hinges: number[]; vent: number; box: number; grip: number; lock: number; side: number; scabs: [number, number, number][] }

const coats: Record<Finish, string> = { teal: '#56796f', gate: '#8d8b80' }
const made = new Map<string, T.MeshStandardMaterial>()
// In the relief picture red is height and green is roughness.
const paintFace = 'rgb(128,140,0)'

export function doorSkin(finish: Finish, tint: string, fit: Fittings) {
  const key = [finish, tint, fit.width, fit.height].join()
  const known = made.get(key)
  if (known) return known
  const w = lightGraphics ? 192 : tier === 'high' ? 448 : 320
  const ppm = w / fit.width, h = Math.round(fit.height * ppm)
  const x = (m: number) => (m + fit.width / 2) * ppm, y = (m: number) => h - m * ppm

  const wear = (c: CanvasRenderingContext2D, r: CanvasRenderingContext2D) => {
    const next = random(911 + tint.charCodeAt(1) * 7 + (finish === 'teal' ? 3 : 0))
    const blot = (on: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, rgb: string, a: number) => {
      on.save(); on.translate(cx, cy); on.scale(rx, ry)
      const g = on.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`)
      on.fillStyle = g; on.fillRect(-1, -1, 2, 2); on.restore()
    }
    // A broken outline, so no patch reads as a drawn circle.
    const ragged = (on: CanvasRenderingContext2D, cx: number, cy: number, radius: number, seed: number, fill: string) => {
      const edge = random(seed)
      on.fillStyle = fill; on.beginPath()
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * Math.PI * 2, far = radius * (.45 + edge() * .9)
        on.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far * .8)
      }
      on.fill()
    }
    // Paint breaks away in clumps of small flakes: an old primer at the rim, then mottled rust.
    const chip = (mx: number, my: number, size: number) => {
      const cx = x(mx), cy = y(my), radius = size * ppm, seed = Math.floor(next() * 1e6), spot = random(seed)
      const bits = [...Array(7)].map((_, i) => [cx + (spot() - .5) * radius * 2.2, cy + (spot() - .5) * radius * 1.6, radius * (i ? .2 + spot() * .45 : .8)])
      bits.forEach(([bx, by, br], i) => ragged(c, bx, by + br * .12, br * 1.14, seed + i, 'rgba(172,156,126,.38)'))
      bits.forEach(([bx, by, br], i) => {
        ragged(c, bx, by, br, seed + i, i % 2 ? '#4e2f1d' : '#3b291d')
        ragged(r, bx, by, br, seed + i, 'rgb(96,232,0)')
      })
      for (let i = 0; i < 9; i++) ragged(c, cx + (spot() - .5) * radius, cy + (spot() - .5) * radius, radius * (.08 + spot() * .2), seed + 20 + i, 'rgba(154,86,38,.65)')
    }
    const run = (mx: number, top: number, long: number, wide: number, a: number) => {
      const g = c.createLinearGradient(0, y(top), 0, y(top - long))
      g.addColorStop(0, `rgba(104,55,24,${a})`); g.addColorStop(.35, `rgba(120,68,30,${a * .55})`); g.addColorStop(1, 'rgba(120,68,30,0)')
      c.strokeStyle = g; c.lineWidth = wide * ppm; c.lineCap = 'round'; c.beginPath()
      c.moveTo(x(mx), y(top))
      c.bezierCurveTo(x(mx + .004), y(top - long * .3), x(mx - .004), y(top - long * .7), x(mx + (next() - .5) * .012), y(top - long))
      c.stroke()
    }
    const half = fit.width / 2, anywhere = () => (next() - .5) * fit.width

    // Sun-faded and re-touched patches, and the sheet's slight buckling between its rails.
    for (let i = 0; i < 46; i++) {
      const light = next() < .45
      blot(c, x(anywhere()), y(next() * fit.height), (.05 + next() * .2) * ppm, (.08 + next() * .3) * ppm, light ? '206,204,186' : '34,36,30', .06 + next() * .1)
    }
    for (let i = 0; i < 14; i++)
      blot(r, x(anywhere()), y(next() * fit.height), (.07 + next() * .16) * ppm, (.06 + next() * .14) * ppm, next() < .5 ? '176,140,0' : '80,140,0', .55)
    // Rain and dirt drawn down the sheet.
    for (let i = 0; i < 60; i++) {
      const top = next() * fit.height
      blot(c, x(anywhere()), y(top), (.003 + next() * .012) * ppm, (.08 + next() * .3) * ppm, '42,36,26', .1 + next() * .16)
    }
    // Water sits on each rail and bleeds rust from under it.
    for (const rail of [...fit.rails, fit.vent - .085, fit.box - .085]) {
      const under = rail - (fit.rails.includes(rail) ? .023 : 0)
      const span = fit.rails.includes(rail) ? fit.width - .1 : .24
      const mid = rail === fit.box - .085 ? -.07 : 0
      blot(c, x(mid), y(under), span * .55 * ppm, .022 * ppm, '48,30,18', .55)
      for (let i = 0; i < span * 26; i++)
        run(mid + (next() - .5) * span, under, .04 + next() ** 2 * .3, .003 + next() * .008, .35 + next() * .5)
    }
    for (const hinge of fit.hinges) run(-half + .05, hinge - .045, .1 + next() * .16, .012, .7)
    // The foot: splash, standing water and rust eating up from the floor.
    const foot = c.createLinearGradient(0, y(0), 0, y(.46))
    foot.addColorStop(0, 'rgba(38,26,18,.92)'); foot.addColorStop(.3, 'rgba(84,52,30,.55)'); foot.addColorStop(1, 'rgba(84,66,44,0)')
    c.fillStyle = foot; c.fillRect(0, y(.46), w, .46 * ppm)
    for (let i = 0; i < 700; i++) {
      const up = next() ** 2.4 * .55
      ragged(c, x(anywhere()), y(up), (.0015 + next() * .005) * ppm, i + 5, next() < .5 ? 'rgba(52,34,22,.75)' : 'rgba(150,132,104,.45)')
    }
    for (let i = 0; i < 90; i++) chip(anywhere(), next() ** 2 * .34, .004 + next() ** 2 * .022)
    // Paint knocked off along the edges and here and there on the open sheet.
    for (let i = 0; i < 70; i++) chip((next() < .5 ? -1 : 1) * (half - .045 - next() ** 2 * .05), next() * fit.height, .003 + next() ** 3 * .016)
    for (let i = 0; i < 26; i++) {
      const mx = anywhere(), my = next() * fit.height, size = .002 + next() ** 3 * .014
      chip(mx, my, size)
      if (size > .008) run(mx, my - size, .05 + next() * .12, size * .7, .5)
    }
    // Bare rust where a curl of paint has pulled away.
    for (const [mx, my, size] of fit.scabs) {
      chip(mx, my - size * .15, size * .75)
      run(mx, my - size * .7, .04 + next() * .12, size * .6, .45)
    }
    // Years of hands round the pull and the lock, and keys scraping past the padlock.
    blot(c, x(fit.side), y(fit.grip), .09 * ppm, .17 * ppm, '30,24,16', .5)
    blot(c, x(fit.side), y(fit.lock - .04), .13 * ppm, .12 * ppm, '34,28,20', .45)
    blot(r, x(fit.side), y(fit.grip), .08 * ppm, .15 * ppm, '128,80,0', .8)
    c.lineCap = 'butt'
    for (let i = 0; i < 110; i++) {
      const near = i < 45
      const mx = near ? fit.side + (next() - .4) * .12 : anywhere(), my = near ? fit.lock - .04 - next() * .08 : next() ** 1.5 * fit.height
      c.strokeStyle = next() < .6 ? 'rgba(200,194,176,.35)' : 'rgba(40,30,20,.4)'
      c.lineWidth = Math.max(.6, .0008 * ppm)
      c.beginPath(); c.moveTo(x(mx), y(my)); c.lineTo(x(mx + (next() - .5) * .05), y(my - next() * .03)); c.stroke()
    }
    // Paint grain and orange peel.
    for (let i = 0; i < w * h / 26; i++) {
      c.fillStyle = next() < .5 ? 'rgba(20,18,12,.16)' : 'rgba(230,226,208,.1)'
      c.fillRect(next() * w, next() * h, 1.5, 1.5)
    }
  }

  let coat!: CanvasRenderingContext2D
  const relief = canvasMap(w, h, r => { r.fillStyle = paintFace; r.fillRect(0, 0, w, h) }, true)
  const draw = (picture?: HTMLImageElement | HTMLCanvasElement) => {
    coat.globalCompositeOperation = 'source-over'
    coat.fillStyle = coats[finish]; coat.fillRect(0, 0, w, h)
    if (picture) {
      const tile = 1.25 * ppm
      for (let i = 0; i < w; i += tile) for (let j = 0; j < h; j += tile) coat.drawImage(picture, i, j, tile, tile)
    }
    coat.globalCompositeOperation = 'multiply'
    coat.fillStyle = tint; coat.fillRect(0, 0, w, h)
    coat.globalCompositeOperation = 'source-over'
    const r = (relief.image as HTMLCanvasElement).getContext('2d')!
    r.fillStyle = paintFace; r.fillRect(0, 0, w, h)
    wear(coat, r)
  }
  const map = canvasMap(w, h, c => { coat = c; draw() }, true)
  onceLoaded(finish, picture => { draw(picture); map.needsUpdate = true; relief.needsUpdate = true })
  relief.colorSpace = T.NoColorSpace
  for (const texture of [map, relief]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  const skin = new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 2.2, roughnessMap: relief, roughness: 1, metalness: .12, envMapIntensity: .35 })
  made.set(key, skin)
  return skin
}
