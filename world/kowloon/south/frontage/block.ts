import * as T from 'three'
import { balcony, type Household } from '../../../../components/architecture/balcony'
import { box, random, rod } from '../../../../engine/objects'
import { wallFinish } from '../../../../materials/wall-finish'
import { painted } from '../../../../materials/painted'
import { shanty, waterTank } from '../../../../components/architecture/rooftop'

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
  const r = random(321), scrap = random(907)
  const sheets = painted('patchwork', '#d6cfc4', 1.6)
  const facade = new T.Group()
  const cement = wallFinish('bare', 61, undefined, 1)
  const finishes = ['#8c8576','#77776f','#968d7b','#6b6a62','#857a6c']
    .map((tint,i)=>wallFinish('exterior',25+i,tint,.65+i*.09))
  for (let col = 0; col < 7; col++) {
    const height = [9, 11, 12, 10, 13, 13, 10][col],
      x = (col - 3) * 3.4
    const depth = [-.85, -.28, -.28, .29, -.63, -.62, -1.09][col]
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
      const finish = finishes[r()<.67 ? col%5 : Math.floor(r()*5)]
      // The top storeys were added later: bare cement with rough openings, never painted.
      const patched = floor >= height - 2 && r() < .75
      if (patched || r()<.28) {
        box(bay,[0,1.45,-.15],[3.4,2.9,.3],patched ? cement : finish)
        if (patched && scrap() < .6) {
          // Sheets of plywood, tin and cardboard nailed over a repair, as on the top storeys in the photograph.
          const sw = .9 + scrap() * 1.2, sh = .8 + scrap() * 1.1, sx = scrap() * 1.2 - .6
          box(bay, [sx, 2.1 + scrap() * .5, .045], [sw, sh, .035], sheets)
        }
        const w = 1.24+r()*.94, dx = r()*.45-.22
        box(bay,[dx,1.61,.032],[w,1.37,.085],'#202322')
        for (let j=0;j<3;j++) {
          const center = dx + (j-1)*w/3
          if (j!==col%3) box(bay,[center,1.61,.082],[w/3-.05,1.28,.026],'#45504d')
          box(bay,[center,1.94,.106],[w/3,.044,.048],'#777766')
        }
        box(bay,[dx,.91,.11],[w+.21,.09,.36],finish)
      } else balcony(bay, profile, finish)
      facade.add(bay)
    }
    const roof = height * 2.9
    box(facade, [x, roof, depth - 1.73], [3.4, 0.28, 5.9], finishes[2])
    box(facade, [x, roof / 2, depth - 2.4], [3.4, roof, 4.38], finishes[0])
    if (col % 2 === 0 || r() > .4) {
      const tank = waterTank(col * 13 + 5)
      tank.scale.setScalar(1.25)
      tank.position.set(x + (col % 2 ? -.8 : .7), roof + .14, depth - .5 - r() * .4)
      facade.add(tank)
    }
    for (let s = 0; s < 1 + (col % 3 === 0 ? 1 : 0); s++) {
      const hut = shanty(col * 31 + s * 7 + 3, 1.6 + r() * 1.1, 1.4 + r() * .7)
      hut.position.set(x + (s ? -.9 : -.5), roof + .14, depth - 1.9 - s * 1.5)
      hut.rotation.y = (r() - .5) * .5
      facade.add(hut)
    }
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
