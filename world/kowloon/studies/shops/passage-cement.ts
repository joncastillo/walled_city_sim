// The cement render of the pier and ceiling at the mouth of the packing bay (passage-front.ts).
import { T, random, canvasMap } from './kit'

const W = 768, H = 1024
type Paint = CanvasRenderingContext2D

function blot(c: Paint, x: number, y: number, reach: number, colour: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, reach)
  g.addColorStop(0, colour)
  g.addColorStop(1, colour.slice(0, 7) + '00')
  c.fillStyle = g
  c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
}

// A patch with a ragged outline: many small soft spots walked out from one point.
function stain(c: Paint, r: () => number, x: number, y: number, reach: number, colour: string, spots: number) {
  for (let i = 0; i < spots; i++) {
    const a = r() * 6.3, far = r() ** .8 * reach
    blot(c, x + Math.cos(a) * far, y + Math.sin(a) * far * 1.3, reach * (.12 + r() * .25), colour)
  }
}

function cracks(c: Paint, r: () => number, count: number, colour: string) {
  c.strokeStyle = colour
  c.lineWidth = 1.2
  for (let i = 0; i < count; i++) {
    let x = r() * W, y = r() * H
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 18; k++) c.lineTo(x += (r() - .5) * 26, y += r() * 17)
    c.stroke()
  }
}

// Cement render: trowelled and mottled, damp running down from above, black mould and grime rising from the floor.
export function cement(tone: string, seed: number, wet = 1) {
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, W, H)
    // Broad unevenness of the mix, then patches of damp with ragged edges.
    for (let i = 0; i < 70; i++) blot(c, r() * W, r() * H, 80 + r() * 190, i % 2 ? '#45413828' : '#e6e1d21e')
    for (let i = 0; i < 13 * wet; i++) stain(c, r, r() * W, r() * H, 40 + r() * 100, '#3a362c14', 70)
    // Runs: a soft wide band with a few thin darker threads inside it.
    for (let i = 0; i < 34 * wet; i++) {
      const x = r() * W, y = r() ** 2 * 520, long = 160 + r() * 560, wide = 6 + r() ** 2 * 34
      const band = c.createLinearGradient(0, y, 0, y + long)
      band.addColorStop(0, '#2a272000')
      band.addColorStop(.12, i % 4 ? '#2a27202a' : '#ece8da22')
      band.addColorStop(1, '#2a272000')
      c.fillStyle = band
      c.beginPath()
      c.moveTo(x - wide / 2, y)
      c.lineTo(x + wide / 2, y)
      c.lineTo(x + wide * .15, y + long)
      c.lineTo(x - wide * .15, y + long)
      c.fill()
      c.strokeStyle = band
      for (let k = 0; k < 4; k++) {
        let at = x + (r() - .5) * wide
        c.lineWidth = .8 + r() * 2.4
        c.beginPath()
        c.moveTo(at, y)
        for (let down = y + 24; down < y + long * (.5 + r() * .5); down += 24) c.lineTo(at += (r() - .5) * 4, down)
        c.stroke()
      }
    }
    // Mould at the head and above the floor: clouds of fine specks, not round dots.
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = r() < .35 ? r() ** 2 * 190 : H - r() ** 1.6 * 330, reach = 14 + r() * 48
      stain(c, r, x, y, reach, '#1a1a1220', 18)
      for (let k = 0; k < 150; k++) {
        const a = r() * 6.3, far = r() ** 1.4 * reach * 1.3
        c.fillStyle = r() < .5 ? '#12120c70' : '#2a2a1c50'
        c.fillRect(x + Math.cos(a) * far, y + Math.sin(a) * far, .8 + r() * 1.8, .8 + r() * 1.8)
      }
    }
    // Grime splashed and brushed up from the floor, its top edge broken.
    const foot = c.createLinearGradient(0, 660, 0, H)
    foot.addColorStop(0, '#2a221c00')
    foot.addColorStop(.7, '#2a221c80')
    foot.addColorStop(1, '#16120ee0')
    c.fillStyle = foot
    c.fillRect(0, 660, W, H - 660)
    for (let i = 0; i < 60; i++) stain(c, r, r() * W, H - r() * 190, 18 + r() * 40, '#241c1630', 14)
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? '#fff8e020' : '#10100c2c'
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
    // Pock marks where grit has dropped out, lit on their lower lip.
    for (let i = 0; i < 260; i++) {
      const x = r() * W, y = r() * H, s = 1 + r() ** 3 * 4
      c.fillStyle = '#1a181290'; c.fillRect(x, y, s * 1.3, s)
      c.fillStyle = '#e8e4d450'; c.fillRect(x, y + s, s * 1.3, 1)
    }
    cracks(c, random(seed + 1), 9, '#1e1c1680')
  })
  // Relief of its own, so the stains stay flat: trowel sweeps, grit, pocks and the same cracks.
  const bumpMap = canvasMap(W, H, c => {
    const r = random(seed + 2)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 240; i++) blot(c, r() * W, r() * H, 20 + r() * 70, i % 2 ? '#40404040' : '#c0c0c040')
    c.lineCap = 'round'
    for (let i = 0; i < 130; i++) {
      const x = r() * W, y = r() * H
      c.strokeStyle = i % 2 ? '#b0b0b030' : '#50505030'
      c.lineWidth = 3 + r() * 9
      c.beginPath()
      c.arc(x, y + 90, 90, -2.1 + r() * .5, -1.1 + r() * .5)
      c.stroke()
    }
    for (let i = 0; i < 16000; i++) { c.fillStyle = i % 2 ? '#d0d0d060' : '#30303060'; c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3) }
    cracks(c, random(seed + 1), 9, '#101010')
  })
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.6, roughness: .86 })
}
