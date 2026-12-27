import type { XYZ } from '../../../../engine/objects'
import type { Parts, Room } from './road-roof-kit'

// One television mast as public/references/study-13.jpg and moma93.jpg show them close and against the sky: a tall
// bamboo or steel pole carrying one to three Yagi arrays turned their own ways, some with a ribbed reflector,
// held by wire stays. Returns the pole's head, or null where it would pass through something.
export function mast(kit: Parts, room: Room, r: () => number, x: number, roof: number, z: number, height: number, low: boolean): XYZ | null {
  const doc = 'road-roof-aerial', bamboo = r() < .45
  const lean = (r() - .5) * .07, lz = (r() - .5) * .05
  const at = (h: number): XYZ => [x + lean * h, roof + h, z + lz * h]
  const top = at(height)
  if (!room.clear(room.box(Math.min(x, top[0]) - .05, roof + .02, Math.min(z, top[2]) - .05, Math.max(x, top[0]) + .05, top[1], Math.max(z, top[2]) + .05))) return null

  const heads: { h: number, yaw: number, span: number, long: number }[] = []
  let yaw = (r() - .5) * .9
  for (let i = 0, n = 1 + Math.floor(r() * 3), h = height - .05; i < n && h > 1.6; i++, h -= .45 + r() * .7) {
    const head = { h, yaw, span: .55 + r() * .75, long: .5 + r() * .9 }
    const p = at(h), reach = Math.max(head.span, head.long) / 2 + .05
    const b = room.box(p[0] - reach, p[1] - .06, p[2] - reach, p[0] + reach, p[1] + .08, p[2] + reach)
    if (room.clear(b)) { heads.push(head); room.take(b) }
    yaw += (r() - .5) * 1.8
  }

  const wood = ['#8c7646', '#6f5d38', '#9a8a5c', '#5d5036'][Math.floor(r() * 4)]
  if (bamboo) {
    kit.rod(doc, at(0), at(height * .6), .048, wood)
    kit.rod(doc, at(height * .55), top, .033, wood)
    for (let h = .3; h < height; h += .42) kit.rod(doc, at(h), at(h + .035), h < height * .58 ? .049 : .035, '#4c3e26')
    // The splice is lashed with wire.
    kit.rod(doc, at(height * .555), at(height * .6), .056, '#2e2a22')
  } else {
    const steel = r() < .5 ? '#55564f' : '#6e4c36'
    kit.rod(doc, at(0), at(height * .65), .036, steel)
    kit.rod(doc, at(height * .62), top, .019, '#77776e')
    kit.rod(doc, at(height * .62), at(height * .66), .042, '#3a3830')
  }
  kit.solid('cube', doc, [x, roof + .04, z], [.18, .08, .18], '#6e6a5e')
  room.take(room.box(x - .07, roof, z - .07, x + .07, top[1], z + .07))

  const metal = () => ['#3b3b35', '#57574e', '#2c2b27', '#8a8a80'][Math.floor(r() * 4)]
  for (const { h, yaw, span, long } of heads) {
    const [cx, cy, cz] = at(h), tone = metal()
    const fx = Math.sin(yaw), fz = Math.cos(yaw)
    const on = (along: number, across: number, rise = 0): XYZ => [cx + fx * along + fz * across, cy + rise, cz + fz * along - fx * across]
    kit.rod(doc, on(-long / 2, 0), on(long / 2, 0), .014, tone)
    const n = low ? 3 : 4 + Math.floor(r() * 6)
    for (let i = 0; i < n; i++) {
      const along = long / 2 - i * long / (n - 1), half = span / 2 * (.55 + .45 * i / (n - 1))
      // A few elements have been bent by pigeons and typhoons.
      const droop = r() < .12 ? -.09 : (r() - .5) * .02
      kit.rod(doc, on(along, -half, droop), on(along, 0), .011, tone)
      kit.rod(doc, on(along, 0), on(along, half, (r() - .5) * .02), .011, tone)
    }
    if (!low && r() < .28) {
      // A ribbed corner reflector behind the driven element.
      for (let k = -3; k <= 3; k++) kit.rod(doc, on(-long / 2 - .04 * Math.abs(k), -span * .42, k * .065), on(-long / 2 - .04 * Math.abs(k), span * .42, k * .065), .006, tone)
      for (const s of [-1, 0, 1]) kit.rod(doc, on(-long / 2 - .12, s * span * .4, -.2), on(-long / 2, s * span * .4, 0), .006, tone)
      for (const s of [-1, 0, 1]) kit.rod(doc, on(-long / 2, s * span * .4, 0), on(-long / 2 - .12, s * span * .4, .2), .006, tone)
    }
  }

  // Stays to the roof, and the lead looping down.
  if (!low) {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + r(), end: XYZ = [x + Math.cos(a) * .7, roof + .02, z + Math.abs(Math.sin(a)) * .7]
      if (room.lineClear(at(height * .58), end)) kit.rod(doc, at(height * .58), end, .0045, '#34332d')
    }
    const foot: XYZ = [x + .09, roof + .1, z + .1]
    if (room.lineClear(at(height - .1), foot)) kit.cable(doc, at(height - .1), foot, .12, .006, '#1d1c19')
  }
  return top
}
