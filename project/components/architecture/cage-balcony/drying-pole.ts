import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { cottonFace, overLine } from '../../household/rooftop-washing/cloth'

function towelling(base: string, band: string, seed: number) {
  const r = random(seed)
  return cottonFace(canvasMap(192, 256, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 192, 256)
    c.fillStyle = band
    for (const [y, h] of [[220, 2], [225, 8], [236, 2]]) c.fillRect(0, y, 192, h)

    // Worn pile, with paler threads across the raised binding.
    for (let i = 0; i < 4600; i++) {
      c.fillStyle = r() < .6 ? 'rgba(255,244,217,.12)' : 'rgba(50,36,23,.11)'
      c.fillRect(r() * 192, r() * 256, 1 + r() * 3, 1)
    }
    c.fillStyle = 'rgba(65,43,28,.28)'
    c.fillRect(0, 248, 192, 2)
    c.fillRect(2, 0, 1, 256)
    c.fillRect(189, 0, 1, 256)
    c.fillStyle = 'rgba(255,247,220,.45)'
    for (let x = 0; x < 192; x += 4) c.fillRect(x, 251, 2, 1)
  }))
}

// Width between cage post centres in metres. Local +z faces the street.
// Preview on the second level of the road front, west of the passage.
export function dryingPole(width: number) {
  const g = new T.Group()
  const half = width / 2, z = .232
  const iron = aged('#554338')
  // The posts project 12 mm beyond the cage depth. Leave a millimetre at each joint.
  for (const x of [-half, half]) {
    box(g, [x, -.023, .134], [.028, .024, .242], iron)
    box(g, [x, -.072, .022], [.032, .072, .018], iron)
    box(g, [x, .001, .248], [.025, .022, .01], iron)
  }
  rod(g, [-half - .03, 0, z], [half + .03, 0, z], .0095, aged('#938671'), 12)

  // Keep both the short return and the wind-blown hems clear of the bags on the grille.
  const pieces = [
    { base: '#d4ceba', band: '#627581', drop: .54, share: .86 },
    { base: '#566880', band: '#abb1ae', drop: .68, share: 1 },
    { base: '#b77e72', band: '#814e41', drop: .39, share: .71 },
    { base: '#e2dfcf', band: '#849688', drop: .61, share: .96 },
  ]
  const count = Math.min(pieces.length, Math.floor((width - .16) / .5))
  const step = (width - .16) / count
  for (let i = 0; i < count; i++) {
    const { base, band, drop, share } = pieces[i]
    const x = (i + .5 - count / 2) * step
    overLine(g, { line: () => 0, z }, x, (step - .11) * share, drop, towelling(base, band, 61 + i), 27 + i,
      { flap: drop * .42, fold: .027, breeze: .008 })
  }
  return g
}
