import { local, northExit } from '../../kwong-ming/workshop/map'
import { gateHalfWidth, roadsideAt } from '../shops/plan'

export const points = [
  { x: 0, z: northExit },
  local([701, 302]),
  { x: -2.8, z: northExit - 19 },
]
export const gate = points[points.length - 1]
export const noticeAt = { x: 0.81, z: -3.4, width: 0.64 }

export function centerAt(z: number) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (z >= b.z) return a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)
  }
  return gate.x
}

export function northAt(x: number, z: number, r: number) {
  if (z > northExit + 0.6) return false
  if (roadsideAt(x - gate.x, z - gate.z, r)) return true
  const offset = x - centerAt(z)
  if (Math.abs(z - northExit + 3.6) < 0.35 + r && offset < -0.67 + r) return false
  if (z > northExit - 3 - r && z < northExit + r && offset < -0.86 + r) return false
  if (Math.abs(z - northExit - noticeAt.z) < 0.18 + r &&
    offset > noticeAt.x - noticeAt.width / 2 - r) return false
  return z >= gate.z && Math.abs(offset) < gateHalfWidth - r * 1.05
}
export const northStalls = [
  { side: 1, bay: 2, trade: 'plumber', title: '\u6c34\u5589\u4fee\u7406' },
  { side: -1, bay: 2, trade: 'soap', title: '\u80a5\u7682' },
  { side: -1, bay: 3, trade: 'tea', title: '\u8336\u8449' },
  { side: 1, bay: 4, trade: 'metal', title: '\u4e94\u91d1\u4fee\u7406' },
  { side: -1, bay: 4, trade: 'treatment', title: '\u91dd\u7078\u63a8\u62ff' },
] as const
