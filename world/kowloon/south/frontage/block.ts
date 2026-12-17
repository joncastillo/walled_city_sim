import * as T from 'three'
import { balcony, type Household } from '../../../../components/architecture/balcony'
import { box, random, rod } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'

const edits: Record<string, Partial<Household>> = {
  '0-3': { unit: 'right' },
  '1-4': { unit: 'left' },
  '2-1': { unit: 'left' },
  '4-4': { unit: 'right' },
  '5-2': { unit: 'right' },
  '5-5': { unit: 'right' },
  '2-3': { cage: true, awning: true, garments: 5 },
  '3-3': { cage: false, extension: 1.25 },
  '4-2': { cage: true, garments: 0 },
}

export function block() {
  const r = random(321)
  const facade = new T.Group()
  const finishes = [worn('plaster', 25), worn('tile', 7), worn('plaster', 184)]
  for (let col = 0; col < 7; col++) {
    const height = [6, 7, 7, 6, 6, 7, 5][col],
      x = (col - 3) * 3.4
    const depth = [-0.55, -0.34, -0.34, 0, 0, -0.62, -0.7][col]
    for (let floor = 0; floor < height; floor++) {
      const bay = new T.Group()
      bay.position.set(x, floor * 2.9, depth)
      const profile = {
        seed: Math.floor(r() * 129300),
        transom: [1.9, 2.06, 2.06, 1.82, 1.82, 2, 1.92][col],
        cage: r() > 0.21,
        awning: r() > 0.57,
        garments: Math.floor(r() * 6),
        extension: 0.68 + r() * 0.47,
        ...edits[col + '-' + floor],
      }
      balcony(bay, profile, finishes[Math.floor(r() * 3)])
      facade.add(bay)
    }
    const roof = height * 2.9
    box(facade, [x, roof, depth - 1.73], [3.4, 0.28, 5.9], finishes[2])
    box(facade, [x, roof / 2, depth - 2.4], [3.4, roof, 4.38], finishes[0])
    rod(facade, [x + 1.66, 0, depth + 0.18], [x + 1.66, roof, depth + 0.18], 0.069, '#735446')
    for (let a = 0; a < 3; a++) {
      const px = x + r() * 3 - 1.5,
        y = roof + 0.85 + r() * 2.67,
        z = depth - r() * 2
      rod(facade, [px, roof, z], [px, y, z], 0.021, '#332f29')
      rod(facade, [px - 0.64, y, z], [px + 0.64, y, z], 0.014, '#332f29')
      for (let k = -2; k < 3; k++)
        rod(facade, [px + 0.25 * k, y, z - 0.34], [px + 0.25 * k, y, z + 0.34], 0.012, '#332f29')
    }
  }
  return facade
}
