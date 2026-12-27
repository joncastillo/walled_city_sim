import * as T from 'three'
import { describe } from '../../../../../../engine/entities'
import { balcony, type Household } from '../../../../../components/architecture/balcony'
import { box, random, rod } from '../../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { painted } from '../../../../../materials/painted'
import { shanty, waterTank } from '../../../../../components/architecture/rooftop'
import { enamel } from '../../../../../components/signs/enamel'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dressBlock, type Flat, type Roof } from './block-dressing'

// Boards for clinics, dentists, herbalists and tea rooms. Their textures are shared by every copy.
const boards = [
  ['\u{897f}\u{91ab}\u{8a3a}\u{6240}', '#dacbb0', '#342820'], ['\u{7259}\u{79d1}\u{91ab}\u{751f}', '#e5d9bb', '#772c22'],
  ['\u{4e2d}\u{91ab}\u{85e5}\u{884c}', '#d5b36a', '#3c3123'], ['\u{570b}\u{8853}\u{8dcc}\u{6253}', '#383e43', '#e2bc6a'],
  ['\u{8336}\u{9910}\u{5ef3}', '#8a2c23', '#e7c078'], ['\u{4e94}\u{91d1}\u{96dc}\u{8ca8}', '#d7cfb7', '#29352a'],
].map(([text, paper, ink], i) => enamel(text, .5, 1.5 + (i % 3) * .3, paper, ink))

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

// A tapered clay pot and a spray of pointed leaves arching out of it.
function potted(r: () => number, x: number, y: number, z: number, clay: T.Color, green: T.Color) {
  const tint = (shape: T.BufferGeometry, colour: T.Color) => {
    const count = shape.attributes.position.count, col = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) col.set([colour.r, colour.g, colour.b], i * 3)
    shape.setAttribute('color', new T.BufferAttribute(col, 3))
    shape.deleteAttribute('uv')
    return shape
  }
  const pot = new T.CylinderGeometry(.13, .09, .2, 8).toNonIndexed().translate(x, y, z)
  const points: number[] = []
  for (let k = 0; k < 22; k++) {
    const turn = r() * Math.PI * 2, out = .06 + r() * .2, up = .08 + r() * .3, wide = .028 + r() * .03
    const root = new T.Vector3(x, y + .09, z)
    const tip = new T.Vector3(x + Math.cos(turn) * out, y + .09 + up - out * r() * .6, z + Math.sin(turn) * out * .6)
    const mid = root.clone().lerp(tip, .55).add(new T.Vector3(0, up * .3, 0))
    const side = new T.Vector3(-Math.sin(turn) * wide, 0, Math.cos(turn) * wide)
    for (const v of [root, mid.clone().add(side), tip, root, tip, mid.clone().sub(side)]) points.push(v.x, v.y, v.z)
  }
  const leaves = new T.BufferGeometry()
  leaves.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  leaves.computeVertexNormals()
  return [tint(pot, clay), tint(leaves, green)]
}

export function block() {
  const r = random(321), scrap = random(907)
  const sheets = painted('patchwork', '#d6cfc4', 1.6)
  const facade = new T.Group()
  const cement = wallFinish('bare', 61, undefined, 1)
  // Each tenant painted their own front: cream, pale green, ochre, blue-grey and old pink, as in city4.
  const finishes = ['#b9ad8c','#6f9478','#b09064','#7d909a','#a98678']
    .map((tint,i)=>wallFinish('exterior',25+i,tint,.65+i*.09))
  const flats: Flat[] = [], roofs: Roof[] = []
  for (let col = 0; col < 7; col++) {
    const height = [10, 11, 12, 10, 13, 13, 10][col],
      x = (col - 3) * 3.4
    const depth = [-.85, -.28, -.28, .29, -.63, -.62, -1.09][col]
    for (let floor = 0; floor < height; floor++) {
      const bay = new T.Group()
      bay.position.set(x, floor * 2.9, depth)
      describe(bay, 'object', `South block column ${col + 1}, ${floor || 'G'}/F flat`)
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
      const plain = patched || r()<.28
      flats.push({ x, y: floor * 2.9, z: depth, patched: plain })
      if (plain) {
        box(bay,[0,1.45,-.15],[3.4,2.9,.3],patched ? cement : finish)
        if (patched && scrap() < .6) {
          // Sheets of plywood, tin and cardboard nailed over a repair, as on the top storeys in the photograph.
          const sw = .9 + scrap() * 1.2, sh = .8 + scrap() * 1.1, sx = scrap() * 1.2 - .6
          box(bay, [sx, 2.1 + scrap() * .5, .045], [sw, sh, .035], sheets)
        }
        const w = 1.24+r()*.94, dx = r()*.45-.22
        flats[flats.length - 1].window = { dx, width: w, finish }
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
    roofs.push({ x, y: roof + .14, z: depth, finish: finishes[col % 5] })
    if (col % 2 === 0 || r() > .4) {
      const tank = waterTank(col * 13 + 5)
      tank.scale.setScalar(1.25)
      describe(tank, 'object', `South block column ${col + 1} water tank`)
      tank.position.set(x + (col % 2 ? -.8 : .7), roof + .14, depth - .5 - r() * .4)
      facade.add(tank)
    }
    for (let s = 0; s < 1 + (col % 3 === 0 ? 1 : 0); s++) {
      const hut = shanty(col * 31 + s * 7 + 3, 1.6 + r() * 1.1, 1.4 + r() * .7)
      describe(hut, 'object', `South block column ${col + 1} rooftop hut ${s + 1}`)
      hut.position.set(x + (s ? -.9 : -.5), roof + .14, depth - 1.9 - s * 1.5)
      hut.rotation.y = (r() - .5) * .5
      facade.add(hut)
    }
    // Boards stand out from the wall over the street, as in the photographs of the main road.
    const sign = random(col * 53 + 11)
    for (let floor = 1; floor < Math.min(height - 2, 6); floor++) {
      if (sign() < .45) continue
      const src = boards[Math.floor(sign() * boards.length)]
      const board = new T.Mesh(src.geometry, src.material)
      board.rotation.y = Math.PI / 2
      board.position.set(x + (sign() - .5) * 2.6, floor * 2.9 + 1.2 + sign() * .6, depth + .75 + sign() * .3)
      facade.add(board)
      rod(facade, [board.position.x, board.position.y + .6, depth + .05], [board.position.x, board.position.y + .6, board.position.z], .012, '#2a2926', 5)
    }
    // The rain stack: a hopper at the roof, a socket joint each storey and a strap holding it to the wall.
    rod(facade, [x + 1.66, 0, depth + 0.18], [x + 1.66, roof, depth + 0.18], 0.069, '#735446')
    box(facade, [x + 1.59, roof - .26, depth + .18], [.21, .24, .22], '#5e463b')
    for (let floor = 0; floor < height; floor++) {
      const at = floor * 2.9
      rod(facade, [x + 1.66, at + .24, depth + .18], [x + 1.66, at + .36, depth + .18], .084, '#5e463b', 8)
      box(facade, [x + 1.66, at + 1.55, depth + .18], [.17, .035, .16], '#332f29')
      box(facade, [x + 1.66, at + 1.55, depth + .06], [.035, .035, .12], '#332f29')
    }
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
  // Potted plants on balcony rails and sills, as in city4 and study-5. One merged mesh keeps the draw count at one.
  const pots: T.BufferGeometry[] = []
  const green = ['#4f6b3a', '#5c7a40', '#3f5b34', '#6b8545'].map(c => new T.Color(c)), clay = new T.Color('#7a4a35')
  const plant = random(77)
  for (let col = 0; col < 7; col++) {
    const x0 = (col - 3) * 3.4, z0 = [-.85, -.28, -.28, .29, -.63, -.62, -1.09][col]
    for (let floor = 0; floor < [10, 11, 12, 10, 13, 13, 10][col] - 2; floor++) {
      if (plant() > .3) continue
      const x = x0 + (plant() - .5) * 2.4, y = floor * 2.9 + .95, z = z0 + .58 + plant() * .15
      pots.push(...potted(plant, x, y, z, clay, green[Math.floor(plant() * 4)]))
    }
  }
  const plants = new T.Mesh(mergeGeometries(pots)!, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
  facade.add(plants)
  dressBlock(facade, flats, roofs, cement)
  return facade
}
