import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics, tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded } from '../../../materials/painted'

// The door sheet's own paint and wear, drawn once for each finish and tint. The wear is invented.
// Positions are in metres from the foot and the middle of the leaf, so it follows the fittings.
export type Finish = 'teal' | 'gate'
export type Fittings = { width: number; height: number; rails: number[]; hinges: number[]; vent: number; box: number; grip: number; lock: number; side: number; scabs: [number, number, number][]; rivets: [number, number, number, number, boolean][] }

const coats: Record<Finish, string> = { teal: '#56796f', gate: '#8d8b80' }
const made = new Map<string, T.MeshStandardMaterial>()
// In the relief picture red is height and green is roughness.
const paintFace = 'rgb(128,140,0)'

export function doorSkin(finish: Finish, tint: string, fit: Fittings) {
  const key = [finish, tint, fit.width, fit.height].join()
  const known = made.get(key)
  if (known) return known
  const w = lightGraphics ? 192 : tier === 'high' ? 576 : 320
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
    // A torn outline: each side is split and nudged over and over, so the break is ragged at every size.
    const ragging = (points: number[][], rough: number, edge: () => number) => {
      for (let pass = 0; pass < 3; pass++) points = points.flatMap(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length], nudge = (edge() - .5) * rough
        return [[ax, ay], [(ax + bx) / 2 - (by - ay) * nudge, (ay + by) / 2 + (bx - ax) * nudge]]
      })
      return points
    }
    const torn = (cx: number, cy: number, rx: number, ry: number, edge: () => number) => ragging([...Array(7)].map((_, i) => {
      const a = (i + edge() * .7) / 7 * Math.PI * 2, far = .55 + edge() * .75
      return [cx + Math.cos(a) * rx * far, cy + Math.sin(a) * ry * far]
    }), .62, edge)
    const fill = (on: CanvasRenderingContext2D, points: number[][], colour: string, down = 0) => {
      on.fillStyle = colour; on.beginPath()
      for (const [px, py] of points) on.lineTo(px, py + down)
      on.fill()
    }
    // Paint breaks away to the metal: old primer at the rim, the shadow of the coat's edge, then mottled rust.
    // `tall` draws the break out along an edge of the sheet.
    const chip = (mx: number, my: number, size: number, tall = 1) => {
      const cx = x(mx), cy = y(my), rx = size * ppm / Math.sqrt(tall), ry = size * ppm * .8 * Math.sqrt(tall)
      const spot = random(Math.floor(next() * 1e6)), outline = torn(cx, cy, rx, ry, spot)
      const lip = Math.max(.8, .0016 * ppm)
      fill(c, outline.map(([px, py]) => [cx + (px - cx) * 1.16, cy + (py - cy) * 1.16]), 'rgba(150,134,104,.6)')
      // The lower lip of the coat catches the light; the upper one shades the hole.
      fill(c, outline, 'rgba(214,204,176,.55)', lip)
      fill(c, outline, '#24170f')
      c.save(); c.beginPath()
      for (const [px, py] of outline) c.lineTo(px, py)
      c.clip()
      fill(c, outline, ['#54301b', '#44291b', '#5e3920'][Math.floor(spot() * 3)], lip)
      const grains = Math.min(90, 6 + rx * ry * .5)
      for (let i = 0; i < grains; i++) ragged(c, cx + (spot() - .5) * rx * 2, cy + (spot() - .5) * ry * 2,
        (.0008 + spot() ** 2 * .0035) * ppm, i + 3, ['rgba(142,78,34,.7)', 'rgba(34,22,16,.75)', 'rgba(116,66,36,.7)', 'rgba(92,86,76,.55)'][i % 4])
      c.restore()
      fill(r, outline, 'rgb(84,232,0)')
      // Flecks lost round the main break.
      for (let i = 0; i < 4; i++)
        ragged(c, cx + (spot() - .5) * rx * 4, cy + (spot() - .5) * ry * 4, (.0006 + spot() * .0016) * ppm, i + 11, '#3a2416')
    }
    const run = (mx: number, top: number, long: number, wide: number, a: number) => {
      const stroke = (from: number, far: number, thick: number, alpha: number) => {
        const g = c.createLinearGradient(0, y(top), 0, y(top - far))
        g.addColorStop(0, `rgba(104,55,24,${alpha})`); g.addColorStop(.35, `rgba(120,68,30,${alpha * .55})`); g.addColorStop(1, 'rgba(120,68,30,0)')
        c.strokeStyle = g; c.lineWidth = Math.max(.7, thick * ppm); c.lineCap = 'round'; c.beginPath()
        let at = from
        c.moveTo(x(at), y(top))
        for (let k = 1; k <= 7; k++) c.lineTo(x(at += (next() - .5) * .004), y(top - far * k / 7))
        c.stroke()
      }
      stroke(mx, long * .7, wide * 2.4, a * .2)
      for (let k = 0; k < 3; k++) stroke(mx + (next() - .5) * wide, long * (.35 + next() * .65), wide * (.12 + next() * .28), a * (.5 + next() * .5))
    }
    const half = fit.width / 2, anywhere = () => (next() - .5) * fit.width

    // Sun-faded and re-touched patches, and the sheet's slight buckling between its rails.
    for (let i = 0; i < 46; i++) {
      const light = next() < .45
      blot(c, x(anywhere()), y(next() * fit.height), (.05 + next() * .2) * ppm, (.08 + next() * .3) * ppm, light ? '206,204,186' : '34,36,30', .06 + next() * .1)
    }
    for (let i = 0; i < 14; i++)
      blot(r, x(anywhere()), y(next() * fit.height), (.07 + next() * .16) * ppm, (.06 + next() * .14) * ppm, next() < .5 ? '176,140,0' : '80,140,0', .55)
    // Painted over in another batch of paint: a squarish brushed patch, ragged where each stroke ran dry.
    for (const [across, up, wide, high, rgb] of [[.14, .65, .22, .17, '156,152,130'], [-.13, .29, .28, .19, '62,68,58']] as const) {
      const cx = x(across * fit.width), cy = y(up * fit.height), rx = wide * fit.width * ppm, ry = high * ppm * .6
      const outline = ragging([[-1, -.9], [-.3, -1], [.4, -.86], [1, -1], [.93, 0], [1, .9], [.2, 1], [-.5, .84], [-1, 1], [-.94, .1]]
        .map(([px, py]) => [cx + px * rx, cy + py * ry]), .2, random(Math.floor(next() * 1e6)))
      c.save(); c.beginPath()
      for (const [px, py] of outline) c.lineTo(px, py)
      c.fillStyle = `rgba(${rgb},.2)`; c.fill(); c.clip()
      for (let i = 0; i < 90; i++) {
        c.fillStyle = next() < .55 ? `rgba(${rgb},.13)` : 'rgba(214,208,188,.04)'
        c.fillRect(cx + (next() - .5) * rx * 2, cy + (next() - .8) * ry * 2, (.002 + next() * .008) * ppm, (.04 + next() * .12) * ppm)
      }
      c.restore()
    }
    // Rain and dirt drawn down the sheet.
    for (let i = 0; i < 46; i++) {
      const top = next() * fit.height
      blot(c, x(anywhere()), y(top), (.003 + next() * .012) * ppm, (.08 + next() * .3) * ppm, '42,36,26', .06 + next() * .12)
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
    for (let i = 0; i < 46; i++) chip(anywhere(), next() ** 2 * .34, .003 + next() ** 3 * .028)
    // Paint knocked off along both edges, in long breaks.
    for (let i = 0; i < 44; i++)
      chip((next() < .5 ? -1 : 1) * (half - .008 - next() ** 2 * .06), next() * fit.height, .003 + next() ** 3 * .018, 1.4 + next() * 2.4)
    // Water lodged under each rail lifts the coat in a broken line.
    for (const rail of fit.rails.slice(1, -1)) for (let i = 0; i < 16; i++)
      chip(anywhere() * .86, rail - .027 - next() ** 3 * .012, .002 + next() ** 3 * .009, .5)
    // On the open sheet the coat fails in a few places, one break with its small neighbours, not evenly all over.
    for (const [across, up, size] of [[-.27, .43, .021], [.2, .31, .026], [.31, .91, .014], [-.3, .78, .012], [.08, .52, .01]]) {
      const mx = across * fit.width, my = up * fit.height
      chip(mx, my, size)
      run(mx, my - size * .7, .06 + next() * .14, size * .6, .5)
      for (let i = 0; i < 7; i++)
        chip(mx + (next() - .5) * size * 8, my + (next() - .65) * size * 9, .0015 + next() ** 2 * size * .4)
    }
    // Rust weeps from the hasp plate and from the feet of the pull.
    for (const [mx, top] of [[fit.side - .1, fit.lock - .032], [fit.side - .02, fit.lock - .032], [fit.side, fit.grip - .108], [fit.side, fit.grip + .074]]) {
      blot(c, x(mx), y(top), .022 * ppm, .009 * ppm, '74,38,18', .7)
      run(mx, top, .04 + next() * .1, .007, .65)
    }
    // Dirt packed along both edges of each rail, where no cloth reaches.
    for (const rail of fit.rails) for (const edge of [-.025, .025])
      for (let i = 0; i < fit.width * 90; i++)
        blot(c, x(anywhere() * .93), y(rail + edge + (next() - .5) * .003), (.01 + next() * .03) * ppm, (.003 + next() * .004) * ppm, '34,24,14', .12 + next() * .2)
    // Dirt traps where the raised stiles and vent surround meet the sheet.
    const dirt = random(801)
    for (const sign of [-1, 1]) {
      const seam = sign * (half - .042)
      for (let i = 0; i < fit.height * 85; i++) {
        const up = dirt() * fit.height
        blot(c, x(seam - sign * dirt() * .005), y(up), .013 * ppm, (.02 + dirt() * .09) * ppm, '29,24,18', .16)
      }
      const corner = sign * (fit.width * .25 + .012)
      blot(c, x(corner), y(fit.vent - .082), .034 * ppm, .024 * ppm, '57,34,18', .75)
      blot(c, x(corner), y(fit.vent - .108), .006 * ppm, .085 * ppm, '114,54,22', .6)
    }
    // A dark seat round every rivet. Those that have lost their paint bleed down the door.
    for (const [mx, my, , radius, bare] of fit.rivets) {
      blot(c, x(mx), y(my - radius * .3), radius * 2.1 * ppm, radius * 2.1 * ppm, bare ? '92,46,20' : '30,24,16', bare ? .85 : .5)
      if (bare) run(mx, my - radius, .02 + next() ** 2 * .11, radius * .7, .7)
    }
    // Bare rust where a curl of paint has pulled away.
    for (const [mx, my, size] of fit.scabs) {
      chip(mx, my - size * .15, size * .7)
      run(mx, my - size * .7, .04 + next() * .12, size * .6, .45)
    }
    // Years of hands round the pull and the lock, and keys scraping past the padlock.
    blot(c, x(fit.side), y(fit.grip), .09 * ppm, .17 * ppm, '30,24,16', .5)
    blot(c, x(fit.side), y(fit.lock - .04), .13 * ppm, .12 * ppm, '34,28,20', .45)
    blot(r, x(fit.side), y(fit.grip), .08 * ppm, .15 * ppm, '128,80,0', .8)
    c.lineCap = 'butt'
    // Keys swung at the padlock scratch short arcs below it; crates and barrows leave level scrapes lower down.
    for (let i = 0; i < 110; i++) {
      const near = i < 55
      c.strokeStyle = next() < .6 ? `rgba(200,194,176,.2)` : 'rgba(40,30,20,.35)'
      c.lineWidth = Math.max(.5, .0006 * ppm)
      c.beginPath()
      if (near) {
        const at = Math.PI * (.2 + next() * .6)
        c.arc(x(fit.side + .035 + (next() - .5) * .03), y(fit.lock - .02 - next() * .02), (.025 + next() * .05) * ppm, at, at + .2 + next() * .55)
      } else {
        const mx = anywhere(), my = .1 + next() ** 1.6 * fit.height * .48, long = .015 + next() ** 2 * .09
        c.moveTo(x(mx), y(my)); c.quadraticCurveTo(x(mx + long / 2), y(my + (next() - .5) * .012), x(mx + long), y(my + (next() - .5) * .016))
      }
      c.stroke()
    }
    // Paint grain and orange peel.
    for (let i = 0; i < w * h / 34; i++) {
      c.fillStyle = next() < .55 ? 'rgba(20,18,12,.11)' : 'rgba(230,226,208,.055)'
      const u = next() * w, v = next() * h
      c.fillRect(u, v, 1, 1)
      r.fillStyle = 'rgba(119,210,0,.38)'
      r.fillRect(u, v, 1, 1)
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
    // The old finish shows through a thin repaint, most clearly at the damp foot.
    const enamel = coat.createLinearGradient(0, h, 0, y(.72))
    enamel.addColorStop(0, coats[finish] + '18')
    enamel.addColorStop(1, coats[finish] + (finish === 'gate' ? 'cf' : '66'))
    coat.fillStyle = enamel
    coat.fillRect(0, 0, w, h)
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
