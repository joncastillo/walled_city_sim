import * as T from 'three'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// A flat door of painted sheet, dark and scuffed, with a pale tag, a latch and bolt heads along its foot (moma96).
// The hinge is at the origin on the floor line; the leaf runs towards -z and its outer face looks +x.
let skin: T.MeshStandardMaterial | undefined
function paint() {
  if (skin) return skin
  const r = random(197)
  const map = canvasMap(384, 896, c => {
    c.fillStyle = '#262b2c'; c.fillRect(0, 0, 384, 896)
    // Soft clouds of old grime and faded paint, then dirty water run down from the head.
    for (let i = 0; i < 90; i++) {
      const x = r() * 384, y = r() * 896, size = 14 + r() * r() * 110, tone = i % 3 ? '8,8,7' : '96,108,104'
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, `rgba(${tone},.26)`); fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * 384, y = r() * 500, long = 60 + r() * 320
      const run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, 'rgba(92,70,44,0)'); run.addColorStop(.2, 'rgba(92,70,44,.3)'); run.addColorStop(1, 'rgba(92,70,44,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 4, long)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? 'rgba(6,6,5,.4)' : 'rgba(150,154,140,.22)'
      c.fillRect(r() * 384, r() * 896, 1 + r() * 2, 1 + r() * 2)
    }
    // Chips down to primer and rust, mostly low and along the latch side.
    for (let i = 0; i < 70; i++) {
      const x = i % 2 ? 300 + r() * 80 : r() * 384, y = 896 - r() * r() * 800, size = 1.5 + r() * r() * 11
      const edge = Array.from({ length: 9 }, (_, k) => {
        const a = k / 9 * Math.PI * 2, far = size * (.4 + r() * .9)
        return [x + Math.cos(a) * far, y + Math.sin(a) * far * 1.4]
      })
      for (const [drop, colour] of [[1.6, 'rgba(160,162,150,.55)'], [0, i % 3 ? '#4a2c1a' : '#6b6a60']] as const) {
        c.fillStyle = colour; c.beginPath(); edge.forEach(([u, v]) => c.lineTo(u, v + drop)); c.fill()
      }
    }
    // Hands have rubbed it pale round the latch; boots and trolleys have scraped the foot.
    for (let i = 0; i < 260; i++) {
      const hand = i < 110, x = hand ? 270 + r() * 100 : r() * 384, y = hand ? 420 + (r() - .5) * 170 : 720 + r() * 170
      c.strokeStyle = `rgba(150,146,130,${.08 + r() * .25})`; c.lineWidth = .5 + r() * 1.8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 30, y + (r() - .5) * 14); c.stroke()
    }
    // Rust bleeding from the edges.
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(112,58,28,${.2 + r() * .4})`
      const x = i % 2 ? (r() < .5 ? r() * 14 : 370 + r() * 14) : r() * 384
      c.fillRect(x, i % 2 ? r() * 896 : 870 + r() * 26, 2 + r() * 7, 2 + r() * 16)
    }
  })
  skin = new T.MeshStandardMaterial({ map, roughness: .55, metalness: .25, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
  return skin
}

export function paintedLeaf(width = .8, height = 1.84) {
  const g = new T.Group(), skin = paint()
  const iron = aged('#3b3a36'), tag = new T.MeshStandardMaterial({ color: '#b9b6a6', roughness: .6, emissive: '#b9b6a6', emissiveIntensity: .16 })
  const metal = new T.MeshStandardMaterial({ color: '#a9a89c', roughness: .28, metalness: .85, emissive: '#a9a89c', emissiveIntensity: .12 })
  box(g, [0, height / 2, -width / 2], [.032, height, width], skin)
  // A folded rim round the face, stopped short at the corners.
  for (const z of [-.014, -width + .014]) box(g, [.019, height / 2, z], [.006, height - .004, .026], skin)
  for (const y of [.015, height - .015]) box(g, [.019, y, -width / 2], [.006, .028, width - .056], skin)
  for (const y of [.22, height / 2, height - .22]) rod(g, [.012, y - .05, .006], [.012, y + .05, .006], .011, iron, 8)
  // Tag plate with its two screws.
  box(g, [.0195, height * .68, -width * .66], [.007, .11, .065], tag)
  for (const y of [-.042, .042]) rod(g, [.023, height * .68 + y, -width * .66], [.026, height * .68 + y, -width * .66], .005, iron, 8)
  // Latch: a backplate, a lever and a keyhole.
  const latch = height * .42, side = -width + .09
  box(g, [.019, latch, side], [.006, .16, .05], metal)
  rod(g, [.022, latch + .02, side], [.056, latch + .02, side], .01, metal, 8)
  rod(g, [.056, latch + .02, side - .008], [.056, latch + .02, side + .09], .009, metal, 10)
  rod(g, [.022, latch - .045, side], [.0245, latch - .045, side], .008, iron, 8)
  for (const [i, z] of [.2, .4, .6, .8].entries()) {
    rod(g, [.014, .07 + i % 2 * .008, -z * width], [.028, .07 + i % 2 * .008, -z * width], .016, metal, 10)
    rod(g, [.028, .07 + i % 2 * .008, -z * width], [.033, .07 + i % 2 * .008, -z * width], .008, iron, 8)
  }
  return g
}
