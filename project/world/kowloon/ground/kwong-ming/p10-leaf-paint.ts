import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { headHigh, headPaint, headWide } from './pierced-head'

// The old grey paint on the leaves of the P10 gate, one column a leaf. Every mark has a ragged or faded edge:
// ruled bars and round dots read as a drawing close up. The wear is inferred.

// Sizes below are in these units, whatever the sheet is painted at.
const wide = 96, high = 1024

type Context = CanvasRenderingContext2D

// A broken-edged patch.
function patch(c: Context, r: () => number, x: number, y: number, rx: number, ry: number, fill: string) {
  c.fillStyle = fill; c.beginPath()
  for (let k = 0; k < 13; k++) {
    const a = k / 13 * Math.PI * 2, d = .4 + r() * .85
    c.lineTo(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d)
  }
  c.fill()
}

// Water carrying dirt or rust: it wanders as it falls, thins to a point and fades out.
function run(c: Context, r: () => number, x: number, y: number, thick: number, long: number, rgb: string, alpha: number) {
  const fade = c.createLinearGradient(0, y, 0, y + long)
  fade.addColorStop(0, `rgba(${rgb},0)`); fade.addColorStop(.08, `rgba(${rgb},${alpha})`); fade.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = fade
  const bend = (r() - .5) * 3, left = x - thick / 2
  c.beginPath(); c.moveTo(left, y)
  c.lineTo(left + thick, y)
  c.quadraticCurveTo(x + thick * .3 + bend, y + long * .5, x + bend * .4, y + long)
  c.quadraticCurveTo(x - thick * .4 + bend, y + long * .5, left, y)
  c.fill()
}

// Paint lifted to brown primer and dark rusted steel, the lower lip catching the light.
function chip(c: Context, r: () => number, x: number, y: number, size: number) {
  const tall = size * (1 + r())
  patch(c, r, x, y + 1.1, size, tall, 'rgba(186,188,182,.32)')
  patch(c, r, x, y, size * 1.45, tall * 1.35, 'rgba(112,72,52,.5)')
  patch(c, r, x, y, size, tall, r() < .7 ? 'rgba(62,36,24,.92)' : 'rgba(34,28,26,.92)')
  if (size > 2) patch(c, r, x + (r() - .5) * size, y + (r() - .5) * tall, size * .45, tall * .4, 'rgba(142,76,34,.7)')
}

// `head` is the height in picture pixels of the pierced panel at the top of a leaf.
export function p10LeafPaint(count: number, head: number) {
  // Sharper than the other gates, within the largest sheet a phone takes.
  const sharp = Math.min(1.5, 4096 / (wide * count))
  return canvasMap(Math.floor(wide * count * sharp), Math.round(high * sharp), c => {
    c.scale(sharp, sharp)
    const r = random(317)
    const rust = random(332)
    for (let i = 0; i < count; i++) {
      const x = i * wide, tone = 80 + Math.round((r() - .5) * 24)
      c.save()
      c.beginPath(); c.rect(x, 0, wide, high); c.clip()
      c.fillStyle = `rgb(${tone},${tone + 2},${tone + 3})`; c.fillRect(x, 0, wide, high)
      // Sun-chalked and greasy patches, broken up so no edge is smooth.
      for (let k = 0; k < 26; k++) {
        const px = x + r() * wide, py = r() * high, R = 8 + r() * r() * 70
        for (let n = 0; n < 3; n++) patch(c, r, px + (r() - .5) * R, py + (r() - .5) * R * 2, R * .7, R * 1.3,
          ['rgba(18,18,20,.075)', 'rgba(176,180,178,.05)', 'rgba(94,66,46,.08)'][k % 3])
      }
      for (let k = 0; k < 60; k++) run(c, r, x + r() * wide, r() * high, 1 + r() * r() * 5, 25 + r() * r() * 230, k % 3 ? '16,15,14' : '186,188,180', k % 3 ? .3 : .09)
      // Turned edges are dark in the joint and rubbed pale, in broken lengths, on the shoulders.
      for (const [at, w] of [[0, 6], [.95, 5]]) { c.fillStyle = 'rgba(6,6,8,.45)'; c.fillRect(x + at * wide, 0, w, high) }
      for (const at of [.17, .83]) for (let y = r() * 30; y < high; y += 12 + r() * 46)
        run(c, r, x + at * wide + (r() - .5) * 3, y, 1.5 + r() * 3, 8 + r() * 36, '192,194,188', .08 + r() * .18)
      // Chips gather in a few places, mostly along the folds and low down.
      for (let k = 0; k < 9; k++) {
        const px = x + (k % 2 ? r() * wide : (r() < .5 ? 4 + r() * 10 : wide - 4 - r() * 10)), py = high * (k % 3 ? r() : 1 - r() * r() * .45)
        const big = 1 + r() * r() * r() * 7
        chip(c, r, px, py, big)
        for (let n = 0; n < 9; n++) chip(c, r, px + (r() - .5) * 18, py + (r() - .5) * 60, .4 + r() * r() * 1.8)
        if (big > 3) run(c, r, px, py + big, big * .8, 30 + r() * 110, '116,62,30', .5)
      }
      // Rust weeps from under the head rail and from each hinge.
      for (const [from, long] of [[0, 150], [high * .28, 60], [high * .63, 80], [high * .92, 40]]) for (let n = 0; n < 3; n++)
        run(c, r, x + (n % 2 ? wide * (.02 + r() * .1) : wide * (.88 + r() * .1)), from + r() * 8, 2 + r() * 5, long * (.4 + r()), '128,68,30', .4 + r() * .3)
      c.save(); c.translate(x + .1 * wide, 0); c.scale(.8 * wide / headWide, head / headHigh)
      headPaint(c, r)
      c.restore()
      // Water collects where the panel runs into the two pressed grooves.
      for (const t of [.34, .66]) {
        const px = x + t * wide, length = 26 + rust() ** 2 * 145
        patch(c, rust, px, head + 4, 2 + rust() * 3, 3, 'rgba(74,41,24,.48)')
        run(c, rust, px, head + 4, 3 + rust() * 4, length, '88,46,24', .42)
        run(c, rust, px, head + 5, 1.5, length * .72, '143,74,32', .55)
      }
      // Dust lies on each pressed ledge of the head and washes off it in dirty tails.
      for (let k = 1; k <= 5; k++) for (let n = 0; n < 5; n++) {
        const px = x + wide * (.16 + r() * .68), py = head * k / 5 - 5
        patch(c, r, px, py, 3 + r() * 9, 1 + r() * 2.5, 'rgba(120,104,78,.35)')
        if (n < 2) run(c, r, px, py, 1 + r() * 2.5, 12 + r() * 45, n ? '112,66,36' : '22,19,16', .5)
      }
      // Rot climbs from the wet foot to a different height on every leaf.
      for (let k = 0; k < 90; k++) {
        const up = r() * r()
        patch(c, r, x + r() * wide, high * (1 - up * (.1 + .14 * (i * .618 % 1))), 3 + r() * 13 * (1 - up), 2 + r() * 16 * (1 - up),
          ['rgba(104,58,30,.34)', 'rgba(38,24,16,.4)', 'rgba(132,82,44,.2)'][k % 3])
      }
      c.restore()
    }
    const all = wide * count
    // Hands drag it shut at the leading leaves: the grime is polished off in short strokes.
    for (let k = 0; k < 420; k++) {
      const px = all * (1 - r() * r() * .55), py = high * (.47 + (r() - .5) * .16 * (r() + .4))
      c.fillStyle = `rgba(188,188,178,${.03 + r() * .09})`
      c.beginPath(); c.ellipse(px, py, 1 + r() * r() * 9, .6 + r() * 1.4, (r() - .5) * .6, 0, 7); c.fill()
    }
    // Dust kicked up from the lane dulls the lower half, thickest near the floor and uneven from leaf to leaf.
    for (let k = 0; k < 150 * count; k++) {
      const px = r() * all, up = r() * r(), lie = .7 + .3 * Math.sin(px * .021) * Math.sin(px * .0057 + 2)
      patch(c, r, px, high * (.985 - up * .42), 2 + r() * 11, 3 + r() * 22, `rgba(138,120,94,${(.02 + .09 * (1 - up)) * lie})`)
    }
    // Shoulders and palms leave greasy smears where people stand against it.
    for (let k = 0; k < 9 * count; k++) {
      const px = r() * all, py = high * (.3 + r() * .28)
      for (let n = 0; n < 5; n++) patch(c, r, px + (r() - .5) * 20, py + (r() - .5) * 46, 2 + r() * 9, 3 + r() * 17, 'rgba(14,12,10,.06)')
    }
    // Barrows and crates scrape the leaves below the waist: thin slanting cuts to bright or rusted steel.
    for (let k = 0; k < 14 * count; k++) {
      const px = r() * all, py = high * (.6 + r() * .22 + (k % 3 ? 0 : .08)), long = 4 + r() * r() * 36
      c.strokeStyle = k % 4 ? `rgba(176,176,166,${.06 + r() * .16})` : 'rgba(124,70,34,.5)'
      c.lineWidth = .6 + r()
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + long, py + (r() - .5) * long * .25); c.stroke()
    }
    // Thrown-up mud, with a ragged tide line and fine grit above it.
    const mud = c.createLinearGradient(0, high * .86, 0, high)
    mud.addColorStop(0, 'rgba(92,70,46,.12)'); mud.addColorStop(1, 'rgba(70,54,38,.8)')
    c.fillStyle = mud; c.beginPath(); c.moveTo(0, high)
    for (let x = 0, top = .93; x <= all; x += 7) {
      top = Math.min(.965, Math.max(.885, top + (r() - .5) * .022))
      c.lineTo(x, high * (top + r() * .006))
    }
    c.lineTo(all, high); c.fill()
    for (let k = 0; k < 500 * count; k++) {
      const up = r() * r() * r()
      c.fillStyle = ['rgba(128,96,64,.45)', 'rgba(24,18,12,.5)', 'rgba(164,150,124,.3)'][k % 3]
      c.fillRect(r() * all, high * (1 - up * .26), .5 + r() * r() * 2.2, .5 + r() * r() * 2.6)
    }
    for (let k = 0; k < 500 * count; k++) { c.fillStyle = k % 2 ? 'rgba(8,8,10,.3)' : 'rgba(212,214,208,.15)'; c.fillRect(r() * all, r() * high, .8, .8 + r()) }
  })
}
