import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { weave } from '../../household/cloth'

export type Household = {
  seed: number
  unit?: "left" | "right"
  transom?: number
  cage: boolean
  awning: boolean
  garments: number
  extension: number
}
const clothes = ['#dedbc1', '#ddbd95', '#cf271d', '#27456e', '#25444c', '#e8dbcd', '#f0e7cf', '#88645a']

function laundry(g: T.Group, r: () => number, x: number, y: number, z: number, spacing: number) {
  const fabric = clothes[Math.floor(r() * clothes.length)]
  const length = 0.52 + r() * 0.65
  const shirt = r() > 0.48
  const geo = new T.PlaneGeometry(Math.min(.42,spacing*.54), length, 12, 15)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i),
      t = 0.5 - v / length
    const sleeve = shirt && t < 0.34 ? 1 + 0.68 * Math.sin(t * 9) : 1
    pos.setXYZ(
      i,
      u * sleeve,
      v - length * 0.5 + 0.018 * Math.sin(19 * u),
      0.038 * Math.sin(33 * u + 2 * t) + 0.08 * t * t,
    )
  }
  geo.computeVertexNormals()
  const cloth = new T.Mesh(geo, laundryCloth(fabric))
  cloth.position.set(x, y, z)
  g.add(cloth)
  for (const offset of [-1,1].map(s=>s*Math.min(.16,spacing*.20))) box(g, [x + offset, y, z], [0.026, 0.095, 0.036], '#674622')
}

// One bay is 3.4 m wide. The slab faces local +Z.
const clothCache = new Map<string, T.MeshStandardMaterial>()
function laundryCloth(fabric: string | number | T.Color) {
  const key = String(fabric)
  if (!clothCache.has(key)) clothCache.set(key, weave(new T.MeshStandardMaterial({ color: fabric as T.ColorRepresentation, roughness: 1, side: T.DoubleSide }), .5, .8))
  return clothCache.get(key)!
}

export function balcony(g: T.Group, h: Household, finish: T.Material) {
  const r = random(h.seed),
    metal = aged(['#5b3b2c', '#3f3b36', '#6a4a35', '#4a4f44', '#57483c'][Math.floor(r() * 5)])
  const d = h.extension
  box(g, [0, 1.45, -0.16], [3.4, 2.9, 0.32], finish)
  box(g, [0, 1.54, 0.02], [2.83, 2.07, 0.08], '#1d211e')
  const unit = h.unit === 'left' ? 0 : h.unit === 'right' ? 3 : -1
  const open = Math.floor(r() * 4)
  const transom = h.transom ?? 1.94
  const tint = ['#394746', '#344446', '#51564c', '#424b45'][h.seed % 4]
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * .69
    const bottom = j === unit ? 1.04 : .58
    const top = 2.52
    box(g, [x, (top + transom) / 2, .082], [.66, top - transom, .05], tint)
    if (j !== open || j === unit) {
      const curtain = r() < .22 ? '#82745d' : tint
      box(g, [x, (transom + bottom) / 2, .079], [.66, transom - bottom, .05], curtain)
    }
    if (j === unit) windowUnit(g, x, metal)
  }
  for (let j = 0; j <= 4; j++)
    box(g, [(j - 2) * .69, 1.55, .133], [.036, 1.98, .055], metal)
  for (const y of [.56, transom, 2.54])
    box(g, [0, y, .128], [2.8, .04, .04], metal)
  // The floor is a thin deck of boards on steel angles and slanted brackets, not a concrete slab.
  box(g, [0, 0.0613, d * 0.5], [3.296, 0.0487, d + 0.097], aged('#4a3b2e'))
  for (const x of [-1.62, 1.62]) box(g, [x, 0.0413, d * 0.5], [0.0473, 0.0921, d + 0.0937], metal)
  box(g, [0, 0.0377, d + 0.0313], [3.2931, 0.0953, 0.0467], metal)
  for (const x of [-1.5, -0.5, 0.5, 1.5]) rod(g, [x, -0.34, 0.02], [x, 0.02, d - 0.05], 0.022, metal, 4)
  for (const x of [-1.5, -0.5, 0.5, 1.5]) box(g, [x, 0.0197, d * 0.5], [0.0431, 0.0413, d - 0.013], metal)
  for (const x of [-1.55, 1.55]) rod(g, [x, 0.08, d], [x, 2.84, d], 0.036, metal)
  // Side bars close the cage as well, as in the photographs.
  if (h.cage) for (const x of [-1.55, 1.55]) {
    for (let j = 1; j < 5; j++) box(g, [x, 1.4017, j * d / 5], [0.0211, 2.7571, 0.0211], metal)
    for (const y of [0.21, 1.1, 2.13, 2.72]) box(g, [x + 0.0013, y + 0.0031, d / 2], [0.0397, 0.0437, d - 0.011], metal)
  }
  const height = h.cage ? 2.83 : 1.05
  const bars = 14+h.seed%9
  for (let j = 0; j <= bars; j++) {
    const x = -1.52 + j * 3.04/bars
    box(g, [x, height * 0.5, d], [0.023, height, 0.023], metal)
  }
  for (const y of h.cage ? [0.21, 1, 1.11, 2.13, 2.72] : [0.21, 1])
    box(g, [0, y, d], [3.15, 0.052, 0.045], metal)
  const patch = random(h.seed+131)
  if (patch()<.51) {
    const side = patch()<.5 ? -1 : 1
    const width = .62+patch()*1.56
    const height = .39+patch()*.52
    const px = side*(1.51-width/2)
    box(g,[px,.19+height/2,d+.04],[width,height,.032],finish)
    for (const end of [-1,1])
      box(g,[px+end*(width/2-.039),.19+height/2,d+.066],[.038,height+.03,.025],metal)
  }
  if (h.awning) {
    const cover = box(g, [0, 2.65, d * 0.68], [3.28, 0.067, d * 1.6], aged('#746d54'))
    cover.rotation.x = 0.14
  }
  if (h.garments) {
    for (const x of [-1.31, 1.31]) rod(g, [x, 1.24, 0.08], [x, 1.91, d + 0.92], 0.025, '#9b8256')
    rod(g, [-1.37, 1.85, d + 0.78], [1.37, 1.85, d + 0.78], 0.017, metal)
    const spacing = Math.min(.78,2.42/h.garments)
    for (let i=0;i<h.garments;i++)
      laundry(g,r,(i-(h.garments-1)/2)*spacing,1.85,d+.78,spacing)
  }
  for (let j = 0; j < 3; j++) {
    if (r() < 0.42) continue
    const x = -1.27 + j * 0.33
    rod(g, [x, 0.09, d - 0.15], [x, 0.34, d - 0.15], 0.128, '#83462e')
    for (let i = 0; i < 5; i++)
      rod(
        g,
        [x, 0.34, d - 0.15],
        [x + r() * 0.32 - 0.16, 0.42 + r() * 0.36, d - r() * 0.29],
        0.043,
        '#486134',
        5,
      )
  }
  wire(
    g,
    [
      [-1.67, 2.68, d],
      [0.16, 2.2 + r() * 0.43, d + 0.18],
      [1.67, 2.66, d],
    ],
    0.013,
  )
}

function windowUnit(g: T.Group, x: number, frame: T.Material) {
  box(g, [x, .81, .24], [.63, .42, .35], '#b7ae94')
  box(g, [x, .8, .42], [.56, .32, .014], '#423f37')
  for (let i = 0; i < 6; i++)
    box(g, [x, .675 + i * .05, .432], [.554, .013, .019], '#968f7d')
  for (const dx of [-.22, .22]) {
    box(g, [x + dx, .583, .25], [.036, .034, .38], frame)
    rod(g, [x + dx, .31, .005], [x + dx, .566, .404], .014, frame, 5)
  }
}
