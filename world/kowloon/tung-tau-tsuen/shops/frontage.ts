import { about, tag } from '../../../../engine/tag'
import * as T from 'three'
import { balcony } from '../../../../components/architecture/balcony'
import { box, glow, light, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { worn } from '../../../../materials/surfaces'
import { openShop } from './open-shop'
import { bayWidth, businesses, gateHalfWidth, road } from './plan'
import { dentalWindow } from './dentist'
import { frontageSigns } from './signs'

const wallColors = ['#777966', '#9e8f79', '#a29377', '#73786d', '#9a937e']
const awningSheet = new T.MeshStandardMaterial({
  vertexColors: true, side: T.DoubleSide, roughness: 0.68, metalness: 0.24,
})

// Floors above the ground floor: 10 to 14 storeys in all. No record gives each building, so these are inferred.
const floorsAbove = [10, 12, 11, 13, 9, 11, 13, 10, 12, 11]

export function frontage(g: T.Group) {
  const lime = worn('plaster', 14)
  const cement = wallFinish('cement', 61, '#a19b8c')
  const shutter = worn('shutter', 35)
  const metal = aged('#5e5849')
  const tube = glow('#ffe2ae', 1.0)
  const sign = frontageSigns(g)
  const r = random(212)
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < 5; bay++) {
      const i = bay + (side === 1 ? 5 : 0)
      const x = side * (gateHalfWidth + (bay + 0.5) * bayWidth)
      const finish = i % 4 === 2 ? lime : cement
      const bayStart = g.children.length
      const face = [0.09, 0.01, 0.23, 0.12, 0.26][bay]
      const beam = 3.12 + [0.00, 0.25, 0.08, 0.38, 0.17][i % 5]
      const closed = i === 1 || i === 3 || i === 8
      shopBay(g, x, face, bayWidth, beam, i, finish, closed ? shutter : undefined)
      if (!closed && !businesses.some(b => b.bay === i)) {
        about(g, 'road-shop-tube', () => { box(g, [x - 0.32, 2.54, face + 0.43], [1.45, 0.036, 0.095], tube) })
        if (i === 5) light(g, [x, 1.95, face + .51], '#e9fffa', 1.0, 2.1)
        else if (i === 0 || i === 6)
          light(g, [x, 1.95, face + 0.14], '#ffdb9e', 3.1, 3.1)
      }
      // The cycle shop's board left with it for South Street.
      // The shop's own board hangs out past the balcony brackets and above the folding shade, as in the road photos.
      const out = face - (i % 4 ? .84 + (i % 3) * .29 : .9) - .14, hang = Math.max(2.83, beam - .12)
      sign(i === 1 ? 20 : i < 6 ? 6 + i : 18 + i - 6, x - 0.17, hang, out, 0.87 + r() * 0.34, false)
      for (const dx of [-.62, .28]) rod(g, [x + dx, hang + .25, out + .05], [x + dx, hang + .25, face], .018, metal)
      // Signs and their brackets start above the highest balcony cage in the bay, so none cuts through one.
      const clear = beam + ((i + 1) % 3 !== 1 ? 5.44 : 2.72) + .3
      sign(i % 6, x + 0.74 - r() * 1.46, clear + 1.3 + r() * .8, -0.85 - r() * 0.54,
        0.92 + r() * 0.29, true)
      if (i % 3 !== 1)
        sign(12 + (i + 3) % 6, x - 0.86 + r() * 0.38, clear + 4.4 + r() * .5,
          -0.82 - r() * 0.21, 0.93, true)
      sign(12 + (i + 2) % 6, x + 1.17, clear + 7.2 + (i % 3) * .67, -1.31, 1.27, true)
      const board = clear + .45
      sign(18 + (i + 1) % 6, x - .2, board, -1.17, 1.16, false)
      for (const dx of [-.94, .54])
        about(g, 'road-sign-brackets', () => { rod(g, [x + dx, board + .18, -1.15], [x + dx, board + .54, .62], .023, metal) })
      if (i % 4 !== 0)
        about(g, 'road-awning', () => { canopy(g, x - 0.06, beam - 0.50, face, bayWidth - 0.27, i) })

      const storeys = floorsAbove[i]
      for (let level = 0; level < storeys; level++) {
        const y = beam + level * 2.72
        const z = face + (level > 2 ? 0.24 : 0) + 0.06
        if (level < 2 && (i + level) % 3 !== 1) {
          const room = new T.Group()
          room.position.set(x, y, z)
          room.rotation.y = Math.PI
          room.scale.set((bayWidth - 0.014) / 3.4, 2.72 / 2.9, 1)
          g.add(tag(room, 'road-balcony-cage'))
          balcony(room, { seed: i * 133 + 175 + level * 21,
            cage: (i + level) % 4 !== 0, awning: i % 2 === 0,
            garments: (i + level) % 4, extension: 0.49 + r() * 0.42 }, finish)
          // The washing is the only flat sheet in a balcony, and the pots the only short wide tubs.
          room.traverse(part => {
            const shape = (part as T.Mesh).geometry as { type?: string, parameters?: { radiusTop?: number } } | undefined
            if (shape?.type === 'PlaneGeometry') tag(part, 'road-balcony-laundry')
            if (shape?.parameters?.radiusTop === .128 || shape?.parameters?.radiusTop === .043) tag(part, 'road-balcony-plants')
          })
        } else {
          upperBay(g, x, y, z, bayWidth, i, level, level === 2 ? finish : wallColors[i % 5], metal, r)
        }
      }
      const roof = beam + storeys * 2.72
      const back = 5.2 + bay * .13
      const front = face + .413 + i * .001
      box(g, [x, (beam + roof) / 2, (front + back) / 2],
        [bayWidth + .018, roof - beam - .02, back - front], finish)
      box(g, [x, (beam + 2.48) / 2, 2.261], [bayWidth - .019, beam - 2.44, 4.08], finish)
      for (const s of [-1, 1])
        box(g, [x + s * (bayWidth / 2 - .083), 1.24, 2.23], [.157, 2.494, 4.32], finish)
      box(g, [x, 1.24, 3.92], [bayWidth - .034, 2.5, .24], finish)
      about(g, 'road-roof-shed', () => { box(g, [x - bayWidth * 0.18, roof + 0.20, face + 0.31],
        [1.03 + r() * 0.48, 0.4, 1.02], wallColors[i % 5]) })
      if (i % 3 !== 2) {
        about(g, 'road-roof-aerial', () => { rod(g, [x + 0.48, roof + 0.03, face + 0.44], [x + 0.48, roof + 1.18, face + 0.44], 0.027, metal)
        rod(g, [x - 0.13, roof + 1.16, face + 0.44], [x + 1.06, roof + 1.16, face + 0.44], 0.018, metal) })
      }
      about(g, 'road-drainpipe', () => { rod(g, [x + bayWidth * 0.47, 0.14, face - 0.04], [x + bayWidth * 0.47, beam + 4.4, face - 0.04],
        0.036, metal) })
      if (bay < 4) {
        about(g, 'road-front-wires', () => { wire(g, [[x, beam + 1.84, face - 0.68], [x + side * 1.35, beam + 1.4, face - 0.90],
          [x + side * bayWidth, beam + 1.92, face - 0.60]], 0.018, '#282821') })
      }
      for (const part of g.children.slice(bayStart)) part.userData.doc ??= 'road-walled-city-block'
    }
  }
  about(g, 'road-gateway', () => { box(g, [0, 3.26, 0.29], [gateHalfWidth * 2, 0.48, 0.58], lime) })
  for (const side of [-1, 1]) {
    about(g, 'road-walled-city-block', () => { box(g, [side * (road.east + .06), 17.3, 3.2], [.24, 34.64, 6.3], cement) })
    about(g, 'road-shop-floor', () => { box(g, [side * 11, -.09, 2.3], [20, .16, 4.6], cement) })
  }
  about(g, 'road-gate-tower', () => { box(g, [0, 6.39, 0.50], [gateHalfWidth * 2, 5.76, 0.64], cement)
  box(g, [0, 6.37, .94], [2.31, 5.77, .84], cement)
  for (const side of [-1, 1]) {
    const h = side === 1 ? 30.2 : 35.6
    box(g, [side * 1.94, (h + 8) / 2, 2.18], [1.31, h - 8, 3.16], cement)
    for (let y = 14.7; y < h; y += 2.72) {
      box(g, [side * 1.94, y, .576], [.82, 1.19, .058], '#404641')
      box(g, [side * 1.94, y - .63, .53], [.94, .08, .17], cement)
    }
  } })
  about(g, 'road-gate-windows', () => { for (const x of [-0.48, 0.48]) {
    box(g, [x, 5.13, 0.15], [0.65, 1.31, 0.07], '#3e4037')
    box(g, [x, 5.14, 0.098], [0.052, 1.23, 0.048], metal)
  } })
}

function shopBay(g: T.Group, x: number, z: number, w: number, height: number,
  i: number, wall: T.Material, shutter?: T.Material) {
  const width = w - 0.38
  const sill = 2.48
  const trim = ['#665648', '#54625c', '#8c6d45', '#7e4534'][i % 4]
  box(g, [x, (height + sill) / 2, z + 0.22], [w, height - sill, 0.44], wall)
  for (const s of [-1, 1]) {
    box(g, [x + s * (w + width) / 4, sill / 2, z + 0.39], [0.19, sill, 0.78], wall)
    box(g, [x + s * width * 0.48, sill / 2, z - 0.035], [0.08, sill, 0.07], trim)
  }
  if (businesses.some(b => b.bay === i)) return openShop(g, x, i, z)
  tag(box(g, [x, 1.24, z + (shutter ? 0.105 : 0.91)], [width - 0.06, 2.46, 0.12],
    shutter ?? '#383a30'), shutter ? 'road-closed-shutter' : 'road-shop-backwall')
  if (shutter) return
  about(g, 'road-shop-floor', () => { box(g, [x, -0.035, (z + 0.83) / 2], [width - 0.012, 0.07, z + 0.83], '#77745b') })
  if (i === 5) return dentalWindow(g, x, z)
  if (i % 2 === 0) {
    about(g, 'road-shop-counter', () => { box(g, [x - 0.51, 0.49, z + 0.30], [1.35, 0.98, 0.59], trim)
    box(g, [x - 0.51, 1.0, z + 0.30], [1.42, 0.04, 0.66], '#ad9b7a') })
  }
  const r = random(551 + i * 29)
  about(g, 'road-shop-shelves', () => { for (const y of [0.68, 1.16, 1.62]) {
    box(g, [x + 0.10, y, z + 0.71], [width - 0.52, 0.048, 0.28], trim)
    for (let j = 0; j < 8; j++) {
      if (r() < 0.19) continue
      const h = 0.10 + r() * 0.24
      const xx = x - 0.99 + j * 0.266
      const shade = ['#b39a60', '#8d5540', '#6c7a50', '#c6b487'][Math.floor(r() * 4)]
      if ((j + i) % 3) box(g, [xx, y + 0.026 + h / 2, z + 0.66], [0.12 + r() * 0.1, h, 0.139], shade)
      else rod(g, [xx, y + 0.025, z + 0.64], [xx, y + 0.025 + h, z + 0.64], 0.07, shade)
    }
  } })
}

function canopy(g: T.Group, x: number, y: number, z: number, w: number, i: number) {
  const awning = new T.Group()
  const paint = new T.Color(['#596d57', '#9b956f', '#416460', '#727b7b', '#866347'][i % 5])
  const exposed = new T.Color(i % 2 ? '#89877a' : '#776049')
  awning.position.set(x, y, z)
  awning.rotation.x = -0.19 - (i % 4) * 0.053
  g.add(awning)
  const depth = 0.84 + (i % 3) * 0.29
  const r = random(271 + i * 37)
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const pitch = i % 2 ? 0.105 : 0.082
  const steps = Math.round(w / pitch) * 4
  const shade = new T.Color()
  let panelWear = 0
  // Each column runs from the wall to the folded, uneven drip edge.
  for (let j = 0; j <= steps; j++) {
    if (j % 24 === 0) panelWear = r() * 0.45
    const xx = w * (j / steps - 0.5)
    const rib = Math.cos(j * Math.PI / 2) * 0.013
    const edge = depth - 0.026 + 0.014 * Math.sin(xx * 6 + i) - r() * 0.018
    const drop = 0.08 + (i % 3) * 0.048 + 0.023 * Math.sin(xx * 4 - i) + r() * 0.013
    positions.push(xx, rib, 0, xx, rib, -edge, xx, rib - drop, -edge + 0.015)
    shade.copy(paint).lerp(exposed, panelWear).multiplyScalar(0.91 + r() * 0.13)
    colors.push(shade.r, shade.g, shade.b)
    shade.lerp(exposed, 0.21)
    colors.push(shade.r, shade.g, shade.b)
    shade.lerp(exposed, r() * 0.48).multiplyScalar(0.83)
    colors.push(shade.r, shade.g, shade.b)
    if (j === 0) continue
    const a = (j - 1) * 3
    indices.push(a, a + 3, a + 1, a + 1, a + 3, a + 4,
      a + 1, a + 4, a + 2, a + 2, a + 4, a + 5)
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  sheet.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  sheet.setIndex(indices)
  sheet.computeVertexNormals()
  awning.add(new T.Mesh(sheet, awningSheet))
  for (const dx of [-w * 0.43, w * 0.43])
    rod(g, [x + dx, y + 0.14, z + 0.01], [x + dx, y - 0.24, z - depth * 0.92], 0.022, '#665a49')
}

function upperBay(g: T.Group, x: number, y: number, z: number, w: number, i: number,
  level: number, wall: string | T.Material, metal: T.Material, r: () => number) {
  about(g, 'road-walled-city-block', () => { box(g, [x, y + 1.36, z + 0.40], [w - 0.015, 2.72, 0.8], wall) })
  about(g, 'road-upper-windows', () => { for (let j = 0; j < 3; j++) {
    const xx = x + (j - 1) * 0.91
    const h = 1.12 + r() * 0.31
    const yy = y + 1.43 + (j === 0 ? 0.09 : 0)
    box(g, [xx, yy, z - 0.017], [0.78, h, 0.035], '#414741')
    box(g, [xx + 0.02, yy, z - 0.041], [0.68, h - 0.11, 0.022],
      ['#526363', '#958d73', '#354145', '#68736d'][(i + j + level) % 4])
    for (const dx of [-0.28, -0.09, 0.10, 0.29])
      box(g, [xx + dx, yy, z - 0.062], [0.022, h - 0.066, 0.018], metal)
  } })
  if ((i + level) % 3 === 0) {
    about(g, 'road-window-aircon', () => { box(g, [x + 0.75, y + 0.56, z - 0.14], [0.65, 0.39, 0.28], '#a4a393')
    for (let j = 0; j < 5; j++)
      box(g, [x + 0.75, y + 0.43 + j * 0.062, z - 0.29], [0.53, 0.016, 0.013], '#5a5c51') })
  }
}
