import { ClampToEdgeWrapping, NoColorSpace } from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The painted surfaces of the sheet door: its pressed zinc facing, its black-painted timber and its old iron.

type Brush = CanvasRenderingContext2D
type Rand = () => number

// How many ribs are pressed into the facing.
export const RIBS = 15

// A soft-edged blot, drawn taller than wide where `tall` is more than one.
function blot(c: Brush, x: number, y: number, radius: number, tone: string, alpha: number, tall = 1) {
  c.save(); c.translate(x, y); c.scale(1, tall)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
  g.addColorStop(0, `rgba(${tone},${alpha})`); g.addColorStop(1, `rgba(${tone},0)`)
  c.fillStyle = g; c.fillRect(-radius, -radius, radius * 2, radius * 2)
  c.restore()
}

// A ragged patch, for flaked paint and lost zinc.
function flake(c: Brush, q: Rand, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = fill
  c.beginPath()
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2, out = .45 + q() * .75
    c.lineTo(x + Math.cos(a) * w * out, y + Math.sin(a) * h * out)
  }
  c.fill()
}

// Old galvanised sheet. Across the canvas is across the leaf, so grime keeps to the grooves and wear to the crests.
export function zinc(
  seed: number, height: number, foot: number, straps: number[], tacks: [number, number][],
  ribs: { share: number, knock: number }[]
) {
  const W = 512, H = 2048, pitch = W / RIBS, at = (y: number) => H * (1 - (y - foot) / (height - foot))
  // Where old oxide has bloomed through the zinc: the colour and the gloss map share these.
  const b = random(seed + 90)
  const blooms = Array.from({ length: 34 }, (_, i) => {
    const x = b() * W, y = i < 16 ? H * (1 - b() * b() * .3) : i < 24 ? at(straps[i % straps.length] - .05 - b() * .12) : b() * H
    const reach = 10 + b() * b() * 70
    return Array.from({ length: 90 }, () => {
      const a = b() * Math.PI * 2, out = b() ** .7 * reach
      return [x + Math.cos(a) * out, y + Math.sin(a) * out * (.5 + b()), 1 + (1 - out / reach) * b() * 9] as const
    })
  })
  // The pressed part of each pitch ends at share. Loads polish the flattened crest and leave dirt in the trough.
  const wear = (c: Brush, surface: boolean) => {
    const q = random(seed + 93)
    ribs.forEach(({ share, knock }, i) => {
      const crest = (i + share / 2) * pitch, trough = (i + (1 + share) / 2) * pitch
      const width = pitch * (1 - share), held = .18 + q() * .42
      for (let y = -40; y < H + 80; y += 55) {
        const x = trough + (q() - .5) * width * .32
        const radius = width * (.5 + q() * .42)
        blot(c, x, y, radius, surface ? '123,226,32' : '24,21,15', held * (.35 + q() * .65), 94 / radius)
      }
      for (let k = 0; k < 15; k++) {
        const x = crest + (q() - .5) * 3, y = k ? q() * H : at(knock)
        const radius = k ? 1.5 + q() * 2 : 6
        blot(c, x, y, radius, surface ? '128,62,228' : '214,218,210', k ? .2 + q() * .36 : .62, (25 + q() * 74) / radius)
      }
    })
  }
  const colour = canvasMap(W, H, c => {
    const q = random(seed)
    c.fillStyle = '#8d918a'; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 900; i++) flake(c, q, q() * W, q() * H, 5 + q() * 20, 5 + q() * 20, i % 2 ? 'rgba(196,202,196,.17)' : 'rgba(70,76,76,.18)')
    // The crystal spangle of hot-dipped zinc, dulled but not gone.
    for (let i = 0; i < 2600; i++) flake(c, q, q() * W, q() * H, 3 + q() * 9, 2 + q() * 4, i % 2 ? `rgba(206,212,208,${.05 + q() * .14})` : `rgba(62,68,70,${.05 + q() * .14})`)
    // Each rib has weathered a little differently; the groove beside it holds black dirt.
    for (let i = 0; i < RIBS; i++) {
      const x = i * pitch
      c.fillStyle = `rgba(${q() < .5 ? '40,38,32' : '190,192,184'},${q() * .13})`; c.fillRect(x, 0, pitch, H)
    }
    wear(c, false)
    // White bloom and soot in broad, unequal clouds.
    for (let i = 0; i < 40; i++) blot(c, q() * W, q() * H, 30 + q() * 110, '206,208,198', .08 + q() * .16, 1.6)
    for (let i = 0; i < 46; i++) blot(c, q() * W, q() * H, 24 + q() * q() * 170, '30,26,20', .12 + q() * .34, 2.2)
    blot(c, W * .86, at(1.02), 130, '36,28,18', .72, 1.7)
    blot(c, W * .8, at(1.4), 90, '40,32,22', .4, 1.5)
    for (const bloom of blooms) bloom.forEach(([x, y, size], i) => {
      c.fillStyle = ['rgba(108,58,28,.5)', 'rgba(66,38,22,.55)', 'rgba(140,86,44,.34)'][i % 3]
      flake(c, q, x, y, size, size * .8, c.fillStyle as string)
    })
    // Tar and old paint slopped on the sheet, with the drips that left them.
    for (let i = 0; i < 9; i++) {
      const x = q() * W, y = H * (.2 + q() * .7), size = 6 + q() * 22, fill = i % 3 ? 'rgba(36,30,22,.4)' : 'rgba(92,104,88,.45)'
      for (let k = 0; k < 24; k++) flake(c, q, x + (q() - .5) * size * 3, y + (q() - .5) * size * 3, 1 + q() * size * .45, 1 + q() * size * .55, fill)
      c.fillStyle = fill; c.fillRect(x, y, 2 + q() * 3, 30 + q() * 150)
    }
    // Where water has splashed up from the paving and dried, a ragged pale tide line.
    for (let x = 0; x < W; x += 5) blot(c, x, at(.31 + Math.sin(x * .021) * .025 + Math.sin(x * .07) * .01), 7 + q() * 9, '168,156,132', .2 + q() * .2, .5)
    // Rust weeps from the straps and their screws.
    for (const y of straps) for (let i = 0; i < 46; i++) {
      const x = q() * W, from = at(y - .028), long = 18 + q() * q() * q() * 440, g = c.createLinearGradient(0, from, 0, from + long)
      g.addColorStop(0, `rgba(112,54,20,${.5 + q() * .4})`); g.addColorStop(1, 'rgba(128,72,32,0)')
      c.fillStyle = g; c.fillRect(x, from, 1.5 + q() * q() * 9, long)
      if (i % 5 === 0) blot(c, x, at(y + .03), 8 + q() * 16, '104,52,20', .75)
    }
    // Dirty water has run down from the head in thin trails, some leaving a chalky edge.
    for (let i = 0; i < 70; i++) {
      let x = q() * W, y = q() < .7 ? q() * H * .06 : q() * H * .7
      const long = 80 + q() * q() * 900, wide = 1 + q() * q() * 7
      for (let done = 0; done < long; done += 24) {
        const fade = 1 - done / long, next = x + (q() - .5) * 3
        c.fillStyle = `rgba(34,28,18,${.34 * fade})`; c.fillRect(x, y, wide * (.6 + fade * .4), 24)
        if (i % 3 === 0) { c.fillStyle = `rgba(212,210,196,${.3 * fade})`; c.fillRect(x + wide, y, 1.2, 24) }
        x = next; y += 24
      }
    }
    // Hands have left their grease beside the lock and the pull.
    for (let i = 0; i < 34; i++) blot(c, W * (.76 + q() * .24), at(.84 + q() * .36), 6 + q() * 30, '30,20,12', .14 + q() * .22, 1.4)
    // Each tack has broken the zinc round it and bleeds a short rust run.
    for (const [u, y] of tacks) {
      const x = u * W, from = at(y), long = 30 + q() * q() * 220, g = c.createLinearGradient(0, from, 0, from + long)
      g.addColorStop(0, 'rgba(104,48,16,.85)'); g.addColorStop(1, 'rgba(128,72,32,0)')
      c.fillStyle = g; c.fillRect(x - 3, from, 3 + q() * 7, long)
      blot(c, x, from, 12 + q() * 12, '96,46,18', .85)
    }
    // The foot has rotted: solid rust with an uneven edge, then freckles above it and thrown mud.
    for (let x = 0; x < W; x += 7) {
      const reach = 40 + q() * 100 + (x > W * .55 ? q() * 90 : 0)
      flake(c, q, x, H, 9, reach, 'rgba(96,48,20,.82)')
      flake(c, q, x, H, 7, reach * (.3 + q() * .3), 'rgba(42,22,12,.85)')
    }
    for (let i = 0; i < 2400; i++) {
      const up = q() * q() * q()
      c.fillStyle = ['rgba(124,66,28,.72)', 'rgba(48,32,18,.66)', 'rgba(132,116,90,.5)'][i % 3]
      c.beginPath(); c.arc(q() * W, H * (1 - up * .34), .6 + q() * q() * 5 * (1 - up), 0, 7); c.fill()
    }
    // Knocks and scrapes from loads carried past, mostly slanting.
    for (let i = 0; i < 90; i++) {
      const x = q() * W, y = H * (.38 + q() * .5), dx = (q() - .5) * 90, dy = (q() - .5) * 34
      c.strokeStyle = i % 3 ? 'rgba(206,208,200,.42)' : 'rgba(30,24,18,.6)'; c.lineWidth = .6 + q() * 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx, y + dy); c.stroke()
    }
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(14,12,8,.45)' : 'rgba(220,222,214,.2)'; c.fillRect(q() * W, q() * H, 1.5, 1.5) }
  })
  // Pack relief in red, roughness in green and metalness in blue. Stains alone do not raise the metal.
  const gloss = canvasMap(W / 2, H / 2, c => {
    const q = random(seed + 91)
    c.scale(.5, .5)
    c.fillStyle = 'rgb(128,128,150)'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 2000; i++) {
      const tone = i % 2 ? 'rgba(138,80,190,.3)' : 'rgba(115,178,100,.3)'
      flake(c, q, q() * W, q() * H, 4 + q() * 12, 3 + q() * 7, tone)
    }
    for (let i = 0; i < 70; i++) blot(c, q() * W, q() * H, 30 + q() * 100, '128,205,40', .25 + q() * .45, 2)
    wear(c, true)
    for (const bloom of blooms) for (const [x, y, size] of bloom) {
      flake(c, q, x, y, size, size * .8, 'rgba(173,225,35,.6)')
      flake(c, q, x, y, size * .58, size * .46, 'rgba(78,234,18,.7)')
    }
    const foot = c.createLinearGradient(0, at(.34), 0, at(.05))
    foot.addColorStop(0, 'rgba(128,228,30,0)'); foot.addColorStop(1, 'rgba(128,228,30,.95)')
    c.fillStyle = foot; c.fillRect(0, at(.34), W, H - at(.34))
  })
  for (const map of [colour, gloss]) map.wrapS = map.wrapT = ClampToEdgeWrapping
  gloss.colorSpace = NoColorSpace
  return { colour, gloss }
}

// Old black paint over softwood. Colour and height are drawn from the same strokes, so bare wood sits below the
// paint around it, a lifted lip stands above it and every split is cut in.
export function timber(seed: number) {
  const W = 256, H = 2048
  const paint = (relief: boolean) => canvasMap(W * 2, H, c => {
    c.scale(2, 1) // twice as fine across the grain, where a face is narrow
    const q = random(seed)
    const ink = (colour: string, height: string) => relief ? height : colour
    c.fillStyle = ink('#33332c', '#a8a8a8'); c.fillRect(0, 0, W, H)
    // Brush drag and raised grain under the paint.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? ink('rgba(8,8,6,.3)', 'rgba(70,70,70,.22)') : ink('rgba(112,110,96,.12)', 'rgba(205,205,205,.2)')
      c.fillRect(q() * W, q() * H, .8 + q() * 2, 30 + q() * q() * 300)
    }
    // Chalky fading and soot in broad clouds.
    for (let i = 0; i < 120; i++) blot(c, q() * W, q() * H, 14 + q() * 80, ink(i % 2 ? '10,9,7' : '132,128,112', '168,168,168'), .2 + q() * .34, 2.4)
    // Paint comes away in ragged islands that run with the grain, thickest at the foot, the hand and the arrises.
    for (let n = 0; n < 96; n++) {
      let x = n % 3 ? (q() < .5 ? q() * 60 : W - q() * 60) : q() * W
      let y = n % 4 === 0 ? H * (.46 + (q() - .5) * .2) : n % 4 === 1 ? H * (1 - q() * q() * .24) : q() * H
      const size = 2 + q() * q() * 9
      const crumbs = Array.from({ length: 8 + Math.floor(q() * q() * 64) }, () => {
        x += (q() - .5) * size * 1.5; y += (q() - .5) * size * 5
        return [x, y, size * (.35 + q() * .65), size * (.8 + q() * 2.2)] as const
      })
      const island = (dx: number, dy: number, fill: string) => {
        const same = random(seed + n * 7)
        for (const [cx, cy, w, h] of crumbs) flake(c, same, cx + dx, cy + dy, w, h, fill)
      }
      island(-1.2, -1.6, ink('#57564b', '#d4d4d4'))
      island(1, 1.4, ink('#11100c', '#505050'))
      island(0, 0, ink(['#5b584e', '#625d51', '#4c4a43', '#44483c'][n % 4], '#6c6c6c'))
      // Weathered grain shows inside the bare patch.
      for (const [cx, cy, w, h] of crumbs) for (let k = 0; k < 3; k++) {
        c.fillStyle = k ? ink('rgba(34,28,20,.6)', 'rgba(40,40,40,.6)') : ink('rgba(156,146,124,.4)', 'rgba(150,150,150,.5)')
        c.fillRect(cx + (q() - .5) * w * 1.4, cy - h * .6, .7 + q(), h * (.5 + q() * .8))
      }
    }
    // Greasy rub where the post has been gripped.
    if (!relief) { blot(c, W * .7, H * .5, 110, '120,98,70', .26, 2.6); blot(c, W * .25, H * .44, 70, '10,8,5', .4, 2.2) }
    // Grain stands through the thin paint in long wavering lines, ringed round the knots.
    for (let i = 0; i < 70; i++) {
      let x = q() * W
      const phase = q() * 6, sway = 2 + q() * 7, from = q() * H, to = from + 200 + q() * 900
      for (const [dx, tone] of [[0, ink('rgba(150,140,114,.2)', 'rgba(215,215,215,.55)')], [2, ink('rgba(6,5,3,.4)', 'rgba(62,62,62,.55)')]] as const) {
        c.strokeStyle = tone; c.lineWidth = 1.2; c.beginPath()
        for (let y = from; y < to; y += 20) c.lineTo(x + dx + Math.sin(y * .006 + phase) * sway, y)
        c.stroke()
      }
    }
    // A few knots, dark and tight, each with the split that opens from it.
    for (let i = 0; i < 4; i++) {
      const x = q() * W, y = q() * H, size = 3 + q() * 5
      c.fillStyle = ink('rgba(8,6,4,.7)', '#585858')
      flake(c, q, x, y, size, size * 2.6, c.fillStyle as string)
      c.fillRect(x - .6, y, 1.2, size * (4 + q() * 8))
    }
    // Keep colour-only splashes on a separate seed so the following splits match their relief.
    if (!relief) {
      const q = random(seed + 37)
      for (let i = 0; i < 26; i++) {
        const x = q() * W, y = i < 16 ? H * (1 - q() * q() * .22) : q() * H
        for (let k = 0; k < 40; k++) flake(c, q, x + (q() - .5) * 46, y + (q() - .5) * 90, .8 + q() * q() * 6, 1 + q() * q() * 9, `rgba(160,150,128,${.18 + q() * .4})`)
      }
      for (let i = 0; i < 24; i++) {
        const x = q() * W, y = q() * H, long = 40 + q() * 240, g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, 'rgba(108,58,28,.5)'); g.addColorStop(1, 'rgba(122,62,26,0)')
        c.fillStyle = g; c.fillRect(x, y, 2 + q() * 5, long); blot(c, x + 2, y, 8, '70,32,14', .9)
      }
    }
    // Checks opening down the grain.
    for (let i = 0; i < 22; i++) {
      let x = q() * W, y = q() * H
      const wide = .8 + q() * q() * 3.4
      c.strokeStyle = ink('rgba(3,3,2,.92)', '#141414'); c.lineWidth = wide; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) c.lineTo(x += (q() - .5) * 6, y += 8 + q() * 24)
      c.stroke()
    }
    const damp = c.createLinearGradient(0, H * .84, 0, H)
    damp.addColorStop(0, 'rgba(30,26,16,0)'); damp.addColorStop(1, 'rgba(14,12,6,.85)')
    if (!relief) { c.fillStyle = damp; c.fillRect(0, H * .84, W, H * .16) }
    for (let i = 0; i < 1600; i++) { c.fillStyle = i % 3 ? ink('rgba(130,108,76,.3)', 'rgba(190,190,190,.4)') : ink('rgba(4,4,3,.55)', 'rgba(40,40,40,.4)'); c.fillRect(q() * W, H * (1 - q() * q() * .2), 1 + q() * 3, 1 + q() * 3) }
    for (let i = 0; i < 2200; i++) { c.fillStyle = i % 2 ? ink('rgba(4,4,3,.45)', 'rgba(60,60,60,.4)') : ink('rgba(176,166,142,.16)', 'rgba(215,215,215,.3)'); c.fillRect(q() * W, q() * H, 1.4, 1.4) }
  })
  const bump = paint(true)
  bump.colorSpace = NoColorSpace
  return { colour: paint(false), bump }
}

// Sandy grain for old cement and the silt at its foot, pale enough to take its colour from the mesh.
export function cementGrain(seed: number) {
  return canvasMap(128, 128, c => {
    const q = random(seed)
    c.fillStyle = '#b4b0a8'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 60; i++) blot(c, q() * 128, q() * 128, 4 + q() * 22, ['60,52,42', '220,216,204'][i % 2], .2 + q() * .35)
    for (let i = 0; i < 1500; i++) flake(c, q, q() * 128, q() * 128, .5 + q() * q() * 2.4, .5 + q() * q() * 2.4, i % 3 ? 'rgba(48,40,30,.55)' : 'rgba(236,232,220,.55)')
  })
}

// A scrap of thin sheet cut from some old tin: dull grey, rusting in from its cut edges and round old holes.
export function scrapTin(seed: number) {
  return canvasMap(128, 256, c => {
    const q = random(seed)
    c.fillStyle = '#85877d'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 90; i++) blot(c, q() * 128, q() * 256, 5 + q() * q() * 34, ['58,54,44', '176,178,166', '128,82,48'][i % 3], .2 + q() * .45, 1.5)
    for (let i = 0; i < 360; i++) {
      const down = q() < .5, x = down ? (q() < .5 ? q() * q() * 16 : 128 - q() * q() * 16) : q() * 128
      const y = down ? q() * 256 : q() < .3 ? q() * q() * 14 : 256 - q() * q() * 44
      flake(c, q, x, y, 1.5 + q() * 5, 1.5 + q() * 6, ['rgba(112,56,22,.8)', 'rgba(62,34,18,.8)', 'rgba(150,90,44,.5)'][i % 3])
    }
    for (let i = 0; i < 14; i++) {
      const x = q() * 128, y = q() * 200, g = c.createLinearGradient(0, y, 0, y + 60)
      g.addColorStop(0, 'rgba(116,58,22,.7)'); g.addColorStop(1, 'rgba(116,58,22,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + q() * 4, 60); blot(c, x + 1, y, 5, '60,28,12', .9)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(18,14,8,.5)' : 'rgba(214,214,200,.3)'; c.fillRect(q() * 128, q() * 256, 1.2, 1.2 + q() * 3) }
  })
}

// Rusty, sooted iron for straps, hinges, hasp and nails.
export function iron(seed: number) {
  return canvasMap(512, 512, c => {
    const q = random(seed)
    c.fillStyle = '#575650'
    c.fillRect(0, 0, 512, 512)
    const oxides = ['108,60,32', '31,27,22', '145,142,128', '82,40,18']
    for (let i = 0; i < 150; i++) blot(c, q() * 512, q() * 512, 10 + q() ** 2 * 92, oxides[i % 4], .35 + q() * .5)
    // Broken islands of scale with a dark core and a thin orange rim.
    for (let i = 0; i < 190; i++) {
      let x = q() * 512, y = q() * 512
      const size = 1 + q() ** 2 * 9
      for (let j = 0; j < 14; j++) {
        x += (q() - .5) * size * 2
        y += (q() - .5) * size * 2
        const r = size * (.2 + q() * .7)
        flake(c, q, x, y, r, r, 'rgba(159,83,36,.48)')
        flake(c, q, x, y, r * .78, r * .76, 'rgba(55,30,17,.68)')
      }
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? 'rgba(10,8,5,.45)' : 'rgba(188,165,132,.35)'
      c.fillRect(q() * 512, q() * 512, .6 + q() * 2, .6 + q() * 1.5)
    }
  })
}
