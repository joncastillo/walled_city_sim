import * as T from 'three'
import { box, rod, glow } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { worn } from '../../../../materials/surfaces'
import { layout } from './layout'
import { dryer, station } from './fittings'
import { chair, chairLeather } from './chair'

export function hairdresser() {
  const g = new T.Group()
  const { depth, width, ceiling, gateStart, gateEnd } = layout
  const wall = worn('plaster', 41),
    tile = worn('tile', 74),
    steel = aged('#78634a')
  const span = width + 0.44
  box(g, [-depth / 2, -0.055, 0], [depth, 0.11, span], tile)
  box(g, [-depth / 2, ceiling + 0.095, 0], [depth, 0.19, span], wall)
  box(g, [-0.084, (3.4 + ceiling + 0.19) / 2, 0], [0.168, 3.4 - ceiling - 0.19, span], wall)
  box(g, [-depth - 0.08, ceiling / 2, 0], [0.16, ceiling, span], wall)
  for (const s of [-1, 1]) {
    const z = s * (width / 2 + 0.11)
    box(g, [-depth / 2, 0.455, z], [depth, 0.91, 0.22], tile)
    box(g, [-depth / 2, (ceiling + 0.91) / 2, z], [depth, ceiling - 0.91, 0.22], wall)
  }
  const half = width / 2
  box(g, [-0.045, 0.45, (gateStart - half) / 2], [0.09, 0.9, half + gateStart], tile)
  box(g, [-0.045, 0.929, (gateStart - half) / 2], [0.142, 0.058, half + gateStart], steel)
  box(g, [-0.045, ceiling / 2, (half + gateEnd) / 2], [0.09, ceiling, half - gateEnd], steel)
  for (const z of [gateStart, gateEnd]) box(g, [0, 1.12, z], [0.12, 2.24, 0.055], steel)
  for (let i = 0; i < 5; i++)
    box(g, [0.043, 1.065, gateEnd + 0.048 + i * 0.041], [0.11, 2.13, 0.018], steel).rotation.y =
      i % 2 ? 0.3 : -0.3
  box(g, [0, 2.27, 0], [0.159, 0.06, width], steel)
  box(g, [-depth + 0.025, 1.43, 0], [0.05, 1.046, 3.22], steel)
  box(g, [-depth + 0.055, 1.43, 0], [0.01, 0.986, 3.16], '#68726c')
  rod(g, [-1.84, 2.12, -0.73], [-1.84, 2.12, 1.4], 0.024, glow('#fff2c4', 2))
  station(g)
  dryer(g)
  const leather = chairLeather()
  for (const z of layout.seats) chair(g, layout.chairX, z, leather)
  return g
}
