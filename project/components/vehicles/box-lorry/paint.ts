// The lorry's painted pictures, drawn once on canvases laid out in metres. model/cab.py and model/body.py give each
// panel its place in them: change both together.
import * as T from 'three'
import { doorWear } from './doors'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

type C = CanvasRenderingContext2D
// A part of a canvas that shows metres x0..x1 across and y0..y1 up.
type Area = { px: number, py: number, pw: number, ph: number, x0: number, x1: number, y0: number, y1: number }

const sheet = (w: number, h: number, draw: (c: C) => void) => {
  const map = canvasMap(w, h, draw)
  map.flipY = false
  return map
}

// Draws inside one area, in metres with y up.
function inArea(c: C, a: Area, draw: () => void) {
  c.save()
  c.beginPath(); c.rect(a.px, a.py, a.pw, a.ph); c.clip()
  c.translate(a.px, a.py + a.ph)
  c.scale(a.pw / (a.x1 - a.x0), -a.ph / (a.y1 - a.y0))
  c.translate(-a.x0, -a.y0)
  draw()
  c.restore()
}

function fade(c: C, x0: number, x1: number, y0: number, y1: number, rgb: string, at0: number, at1: number) {
  const g = c.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, `rgba(${rgb},${at0})`); g.addColorStop(1, `rgba(${rgb},${at1})`)
  c.fillStyle = g
  c.fillRect(x0, y0, x1 - x0, y1 - y0)
}

// Road spray: a soft rise from the foot and many small splashes, thickest low down.
function film(c: C, r: () => number, x0: number, x1: number, foot: number, high: number, count: number) {
  fade(c, x0, x1, foot, foot + high, '112,96,72', .5, 0)
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() < .7 ? 'rgba(92,76,52,.2)' : 'rgba(160,145,118,.16)'
    c.beginPath()
    c.ellipse(x0 + r() * (x1 - x0), foot + r() * r() * high * 1.3, .002 + r() * r() * .01, .0015 + r() * .004, 0, 0, 7)
    c.fill()
  }
}

// A rust weep running down from a seam, and the bitten paint where it starts.
function weep(c: C, r: () => number, x: number, y: number, long: number, strength = 1) {
  const run = c.createLinearGradient(0, y, 0, y - long)
  run.addColorStop(0, `rgba(122,62,22,${.6 * strength})`); run.addColorStop(1, 'rgba(122,62,22,0)')
  c.fillStyle = run
  c.fillRect(x - .002 - r() * .004, y - long, .004 + r() * .008, long)
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? `rgba(92,42,16,${.85 * strength})` : `rgba(60,34,20,${.7 * strength})`
    c.beginPath(); c.ellipse(x + (r() - .5) * .03, y + (r() - .5) * .012, .0015 + r() * .005, .001 + r() * .003, r() * 3, 0, 7); c.fill()
  }
}

// Small chips to the primer, a few of them rusted.
function chips(c: C, r: () => number, x0: number, x1: number, y0: number, y1: number, count: number) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = i % 3 ? 'rgba(150,146,132,.8)' : 'rgba(96,46,18,.85)'
    c.beginPath(); c.ellipse(x0 + r() * (x1 - x0), y0 + r() * r() * (y1 - y0), .001 + r() * .0035, .001 + r() * .002, r() * 3, 0, 7)
    c.fill()
  }
}

// Years of washing with a rag and standing in the sun: faint uneven patches and fine scratches.
function mottle(c: C, r: () => number, x0: number, x1: number, y0: number, y1: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), size = .03 + r() * r() * .16
    const g = c.createRadialGradient(x, y, 0, x, y, size)
    const rgb = r() < .5 ? '214,222,200' : '20,24,16'
    g.addColorStop(0, `rgba(${rgb},${.04 + r() * .06})`); g.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  c.lineWidth = .0012
  for (let i = 0; i < count * 2; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0)
    c.strokeStyle = 'rgba(220,220,200,.16)'
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * .16, y + (r() - .5) * .025); c.stroke()
  }
}

// The cab: right side top left, left side top right, front bottom left, roof bottom right.
export function cabPaint(color: string) {
  const area = (i: number, j: number, x0: number, x1: number, y0: number, y1: number): Area =>
    ({ px: i * 1024, py: (1 - j) * 1024, pw: 1024, ph: 1024, x0, x1, y0, y1 })
  return sheet(2048, 2048, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 2048, 2048)
    for (const s of [1, -1]) {
      // Across is x on the right side and runs the other way on the left.
      const a = s > 0 ? area(0, 1, 1.1, 3.1, .35, 2.35) : area(1, 1, -3.1, -1.1, .35, 2.35)
      inArea(c, a, () => {
        const r = random(s > 0 ? 301 : 302)
        c.scale(s, 1)
        mottle(c, r, 1.1, 3.1, .5, 2.35, 130)
        fade(c, 1.1, 3.1, 1.7, 2.3, '205,210,190', 0, .24)
        // Rain lines from the gutter and from the window seal.
        for (let i = 0; i < 46; i++) {
          const y = i % 2 ? 2.16 : 1.45
          const x = 1.3 + r() * 1.4
          fade(c, x, x + .004 + r() * .01, y - .08 - r() * .3, y, i % 3 ? '30,32,22' : '190,190,170', 0, .22)
        }
        film(c, r, 1.1, 3.1, .58, .55, 700)
        // Rust along the door's foot, round the arch and under the handle.
        for (let x = 1.38; x < 1.5; x += .03) weep(c, r, x, 1.0 - r() * .25, .06 + r() * .1)
        for (let k = 0; k < 16; k++) {
          const t = .25 + r() * 2.65
          weep(c, r, 1.86 + Math.cos(t) * (.535 + r() * .02), .385 + Math.sin(t) * (.535 + r() * .02), .04 + r() * .1, .8)
        }
        for (let k = 0; k < 6; k++) weep(c, r, 2.62 + r() * .05, .72 + r() * .2, .08)
        weep(c, r, 1.47, 1.23, .2, .5); weep(c, r, 2.56, 1.42, .28, .45); weep(c, r, 1.46, 1.44, .2, .6)
        chips(c, r, 1.3, 2.8, .65, 1.35, 55)
        // The paint rubbed pale round the handle and where the driver's hand shuts the door.
        for (const [x, y, size] of [[1.52, 1.27, .09], [1.45, 1.38, .06]] as const) {
          const g = c.createRadialGradient(x, y, 0, x, y, size)
          g.addColorStop(0, 'rgba(200,204,184,.28)'); g.addColorStop(1, 'rgba(200,204,184,0)')
          c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
        }
        doorWear(c, s, false)
      })
    }
    inArea(c, area(0, 0, -1.1, 1.1, .35, 2.35), () => {
      const r = random(303)
      mottle(c, r, -1.1, 1.1, .6, 2.35, 120)
      // Across runs from +z on the picture's left, so z is mirrored; the front is even enough for that not to show.
      film(c, r, -1.1, 1.1, .68, .42, 800)
      for (let i = 0; i < 40; i++) weep(c, r, (r() - .5) * 1.7, 1.5, .03 + r() * .12, .35)
      for (const z of [-.8, .8]) for (let k = 0; k < 4; k++) weep(c, r, z + (r() - .5) * .05, 1.16 + r() * .26, .12)
      for (let k = 0; k < 8; k++) weep(c, r, (r() - .5) * 1.6, 1.0, .12 + r() * .12, .6)
      chips(c, r, -.95, .95, .7, 1.5, 80)
      // Insects and grit thrown against the nose.
      for (let i = 0; i < 260; i++) {
        c.fillStyle = 'rgba(34,30,20,.45)'
        c.fillRect((r() - .5) * 1.9, .9 + r() * .62, .002 + r() * .005, .002 + r() * .004)
      }
    })
    inArea(c, area(1, 0, 1.1, 3.1, -1.1, 1.1), () => {
      const r = random(304)
      c.fillStyle = 'rgba(196,204,184,.2)'; c.fillRect(1.1, -1.1, 2, 2.2)
      mottle(c, r, 1.1, 3.1, -1, 1, 260)
      // Water stands between the ribs and dries to a ring of dust.
      for (let i = 0; i < 34; i++) {
        c.strokeStyle = 'rgba(96,82,56,.28)'; c.lineWidth = .006 + r() * .012
        c.beginPath(); c.ellipse(1.4 + r() * 1.3, (r() - .5) * 1.5, .02 + r() * .09, .015 + r() * .05, 0, 0, 7); c.stroke()
      }
      for (const z of [-.86, .86]) for (let i = 0; i < 18; i++) weep(c, r, 1.3 + r() * 1.35, z + (r() - .5) * .06, .05, .7)
      chips(c, r, 1.3, 2.8, -.85, .85, 80)
    })
  })
}

// Red stores height and green stores roughness. Both follow cab.py's side UVs.
export function cabFinish() {
  const map = sheet(1024, 1024, c => {
    c.fillStyle = '#805c00'
    c.fillRect(0, 0, 1024, 1024)
    c.fillStyle = '#809000'
    c.fillRect(512, 512, 512, 512)
    for (const s of [1, -1]) {
      c.save()
      c.translate(s > 0 ? 0 : 1024, 512)
      c.scale(s * 256, -256)
      c.translate(-1.1, -.35)
      fade(c, 1.1, 3.1, .58, 1.24, '128,229,0', .95, 0)
      fade(c, 1.1, 3.1, 1.7, 2.3, '128,155,0', 0, .85)
      doorWear(c, s, true)
      c.restore()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

const BOX = { px: 0, py: 0, pw: 2048, ph: 1024, x0: 0, x1: 4.1, y0: .85, y1: 2.95 }

// One flank of the box: cream paint, rust from the top rail, scrapes and road dust.
export function boxPaint(skin: string, s: number) {
  return sheet(2048, 1024, c => {
    const r = random(s > 0 ? 311 : 312)
    c.fillStyle = skin; c.fillRect(0, 0, 2048, 1024)
    inArea(c, BOX, () => {
      mottle(c, r, 0, 4.1, .9, 2.85, 220)
      fade(c, 0, 4.1, 2.2, 2.85, '236,232,216', 0, .3)
      // Dirt lies in the foot of every groove and streaks down from the rivets of the top rail.
      // body.py measures the ribs from the rear. The left atlas runs in reverse.
      c.save()
      if (s < 0) { c.translate(4.1, 0); c.scale(-1, 1) }
      for (let x = .16; x + .13 < 3.96; x += .29) {
        fade(c, x - .01, x + .014, .92, 2.8, '96,86,62', .2, .05)
        fade(c, x + .096, x + .12, .92, 2.8, '96,86,62', .26, .07)
      }
      for (let x = .16; x < 3.96; x += .145) {
        const length = .09 + r() * r() * .68
        fade(c, x - .012, x + .012, 2.8 - length, 2.8, '101,65,35', 0, .18)
        if (r() < .42) {
          const width = .008 + r() * .02
          fade(c, x - width, x + width, 2.8 - length * .42, 2.8, '181,78,18', 0, .54)
          weep(c, r, x, 2.8, length)
          weep(c, r, x + width * .6, 2.796, length * r(), .72)
        }
        if (r() < .55) weep(c, r, x, .946 + r() * .012, .03, .9)
      }
      c.restore()
      // Scrapes from walls and posts.
      for (let i = 0; i < 60; i++) {
        const x = r() * 3.7, y = 1 + r() * r() * .75, long = .02 + r() * r() * .4
        c.strokeStyle = i % 3 ? 'rgba(84,80,70,.4)' : 'rgba(122,72,40,.5)'; c.lineWidth = .002 + r() * .004
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + (r() - .5) * .025); c.stroke()
      }
      film(c, r, 0, 4.1, .9, .62, 1500)
      // A riveted patch over an old hole.
      const x = s > 0 ? 3.55 : .3, y = 1.2
      c.fillStyle = 'rgba(178,176,164,.92)'; c.fillRect(x, y, .28, .22)
      c.fillStyle = 'rgba(60,56,48,.85)'
      for (const dx of [.02, .14, .26]) for (const dy of [.02, .2]) { c.beginPath(); c.arc(x + dx, y + dy, .007, 0, 7); c.fill() }
      weep(c, r, x + .02, y, .12)
    })
  })
}

// Roof on the upper half, rear roll door bottom left, front wall bottom right.
export function boxEnds(skin: string) {
  return sheet(1024, 1024, c => {
    const r = random(313)
    c.fillStyle = skin; c.fillRect(0, 0, 1024, 1024)
    inArea(c, { px: 0, py: 0, pw: 1024, ph: 512, x0: 0, x1: 4.1, y0: -1.05, y1: 1.05 }, () => {
      c.fillStyle = 'rgba(92,84,62,.22)'; c.fillRect(0, -1.05, 4.1, 2.1)
      mottle(c, r, 0, 4.1, -1, 1, 240)
      for (let i = 0; i < 50; i++) weep(c, r, r() * 4.1, (r() < .5 ? -1 : 1) * (.9 + r() * .1), .06, .7)
    })
    inArea(c, { px: 0, py: 512, pw: 512, ph: 512, x0: -1.05, x1: 1.05, y0: .85, y1: 2.95 }, () => {
      c.fillStyle = '#b4b5aa'; c.fillRect(-1.05, .85, 2.1, 2.1)
      mottle(c, r, -1, 1, .9, 2.8, 90)
      for (let y = .94; y < 2.7; y += .129) fade(c, -.92, .92, y, y + .03, '56,50,36', .38, 0)
      film(c, r, -1.05, 1.05, .9, .7, 700)
      // Grease where hands haul the door up, and the scuffs of crates.
      for (let i = 0; i < 260; i++) {
        c.fillStyle = 'rgba(52,44,30,.09)'
        c.beginPath()
        c.ellipse(.25 + (r() - .5) * .5 * r(), 1.08 + r() * r() * .3, .004 + r() * .012, .006 + r() * .026, r() - .5, 0, 7); c.fill()
      }
      for (let i = 0; i < 18; i++) weep(c, r, (r() - .5) * 1.8, 1.0 + Math.floor(r() * 12) * .129, .09, .7)
      chips(c, r, -.9, .9, .9, 1.6, 90)
    })
    inArea(c, { px: 512, py: 512, pw: 512, ph: 512, x0: -1.05, x1: 1.05, y0: .85, y1: 2.95 }, () => {
      mottle(c, r, -1, 1, .9, 2.8, 70)
      for (let i = 0; i < 30; i++) weep(c, r, (r() - .5) * 1.9, 2.82, .1 + r() * .4, .6)
      film(c, r, -1.05, 1.05, .9, .5, 300)
    })
  })
}

// Dust on the windscreen with the two fans the wipers have swept. z -0.9..0.9 across, y 1.5..2.15 up.
export function screenDirt() {
  return sheet(1024, 384, c => {
    const r = random(317)
    inArea(c, { px: 0, py: 0, pw: 1024, ph: 384, x0: -.9, x1: .9, y0: 1.5, y1: 2.15 }, () => {
      fade(c, -.9, .9, 1.5, 2.15, '150,138,110', .32, .15)
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = 'rgba(160,148,120,.3)'
        c.fillRect(-.9 + r() * 1.8, 1.5 + r() * r() * .65, .002 + r() * .006, .002 + r() * .004)
      }
      // The picture's right is the passenger's side; each arm pivots below the glass.
      c.globalCompositeOperation = 'destination-out'
      for (const x of [-.56, .28]) {
        c.strokeStyle = 'rgba(0,0,0,.86)'; c.lineWidth = .4
        c.beginPath(); c.arc(x, 1.475, .33, .2, 2.75); c.stroke()
      }
      c.globalCompositeOperation = 'source-over'
      for (const x of [-.56, .28]) {
        c.strokeStyle = 'rgba(150,140,112,.16)'; c.lineWidth = .014
        c.beginPath(); c.arc(x, 1.475, .53, .5, 2.5); c.stroke()
      }
    })
  })
}

// Hong Kong plates: black on white to the front, on yellow to the rear. The number is invented.
export function platePaint(front: boolean, text: string) {
  return sheet(512, 128, c => {
    const r = random(front ? 321 : 322)
    c.fillStyle = front ? '#dcdad0' : '#d3a42a'; c.fillRect(0, 0, 512, 128)
    c.strokeStyle = '#1b1813'; c.lineWidth = 5; c.strokeRect(7, 7, 498, 114)
    c.fillStyle = '#15120e'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 90px "Arial Narrow",Arial'
    c.fillText(text, 256, 69, 450)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = 'rgba(86,70,44,.24)'
      c.fillRect(r() * 512, 128 - r() * r() * 110, 2 + r() * 7, 2 + r() * 3)
    }
    for (const x of [40, 472]) { c.fillStyle = '#6d5a44'; c.beginPath(); c.arc(x, 64, 7, 0, 7); c.fill() }
  })
}
