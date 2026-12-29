import type { XYZ } from '../../../../engine/objects'
import type { Parts, Room } from './road-roof-kit'

const doc = 'road-roof-aerial'
type Random = () => number
type Head = { y: number, yaw: number, span: number, length: number, reflector: boolean }

// The notes for study-13.jpg and moma93.jpg describe stacked Yagis on bamboo and steel poles.
// Dimensions in metres are estimates. The boom clips to one side of a square clamp.
function array(kit: Parts, r: Random, x: number, z: number, head: Head, low: boolean) {
  const { y, yaw, span, length, reflector } = head
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  const point = (along: number, across: number, rise = 0): XYZ =>
    [x + sin * along + cos * across, y + rise, z + cos * along - sin * across]
  const tone = ['#74756e', '#595a54', '#90918b'][Math.floor(r() * 3)]
  const offset = .078
  kit.solid('cube', doc, [x, y, z], [.116, .105, .092], '#694e38', [0, yaw, 0])
  kit.solid('cube', doc, point(0, offset), [.036, .036, length], tone, [0, yaw, 0])

  // Keep a full space between elements at the clamp. Each tube rests on the top of the boom.
  const count = low ? 4 : 4 + 2 * Math.floor(r() * 3)
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), along = (.5 - t) * (length - .04)
    const half = span * (.31 + .19 * t)
    const bend = !low && r() < .13 ? -.065 : (r() - .5) * .016
    kit.rod(doc, point(along, offset - half, .035 - bend), point(along, offset + half, .035 + bend), .013, tone)
  }
  if (reflector) {
    // A screen behind the longest element, with its two uprights on the back of the ribs.
    const back = -length / 2 - .014
    for (let k = -3; k <= 3; k++) {
      kit.rod(doc, point(back, offset - span * .45, k * .075), point(back, offset + span * .45, k * .075), .012, tone)
    }
    for (const side of [-1, 1]) {
      const across = offset + side * span * .32
      kit.rod(doc, point(back - .027, across, -.24), point(back - .027, across, .24), .013, '#50483a')
    }
  }
}

// A stay starts on the side of the splice and ends on a separate anchor, inside the same roof.
function stay(kit: Parts, room: Room, x: number, roof: number, z: number, splice: number, dx: number) {
  if (Math.abs(dx) < .46) return
  const end = x + dx
  const space = room.box(Math.min(x, end) - .05, roof, z - .05, Math.max(x, end) + .05, splice + .02, z + .05)
  if (!room.clear(space)) return
  kit.solid('cube', doc, [end, roof + .032, z], [.076, .06, .076], '#5d4835')
  kit.rod(doc, [x + Math.sign(dx) * .063, splice, z], [end, roof + .067, z], .006, '#393832')
  room.take(space)
}

export function mast(kit: Parts, room: Room, r: Random, x: number, roof: number, z: number, height: number,
  low: boolean, left: number, right: number): XYZ | null {
  const top = roof + height
  const foot = room.box(x - .1, roof, z - .1, x + .1, roof + .09, z + .1)
  const shaft = room.box(x - .082, roof, z - .082, x + .082, top + .01, z + .082)
  if (!room.clear(foot) || !room.clear(shaft)) return null

  const heads: Head[] = []
  let yaw = (r() - .5) * 1.4
  const count = 1 + Math.floor(r() * 3)
  for (let i = 0, y = top - .1; i < count && y > roof + 1.6; i++, y -= .65 + r() * .53) {
    const span = .78 + r() * .6, length = .94 + r() * .49
    const reflector = !low && r() < .4
    // Project the full rotated rectangle, including the offset boom and the back of the screen.
    const a = length / 2 + .07, b = span / 2 + .1
    const sin = Math.abs(Math.sin(yaw)), cos = Math.abs(Math.cos(yaw))
    const w = sin * a + cos * b, d = cos * a + sin * b, h = reflector ? .26 : .12
    const space = room.box(x - w, y - h, z - d, x + w, y + h, z + d)
    if (room.clear(space)) {
      heads.push({ y, yaw, span, length, reflector })
      room.take(space)
    } else if (!heads.length) return null
    yaw += (r() - .5) * 1.8
  }
  if (!heads.length) return null
  const splice = Math.min(roof + height * .59, heads[heads.length - 1].y - .48)
  if (!low) {
    const side = r() < .5 ? -1 : 1
    stay(kit, room, x, roof, z, splice, side * Math.min(.84, side < 0 ? x - left - .05 : right - x - .05))
  }
  room.take(foot)
  room.take(shaft)

  const bamboo = r() < .45
  const lower = bamboo ? '#907647' : '#60554b', upper = bamboo ? '#af945e' : '#85857c'
  const at = (y: number): XYZ => [x, y, z]
  kit.solid('cube', doc, at(roof + .042), [.18, .08, .18], '#82796a')
  // Split the shaft at every binding and clamp so the tubes never run through their fittings.
  let from = roof + .084
  if (bamboo && !low) {
    for (let y = roof + .34; y < splice - .13; y += .38) {
      kit.rod(doc, at(from), at(y), .047, lower)
      kit.rod(doc, at(y), at(y + .028), .052, '#65502e')
      from = y + .028
    }
  }
  kit.rod(doc, at(from), at(splice - .08), bamboo ? .047 : .04, lower)
  kit.solid('cube', doc, at(splice), [.112, .156, .112], '#493e31')
  from = splice + .08
  for (const head of heads.reverse()) {
    kit.rod(doc, at(from), at(head.y - .054), bamboo ? .034 : .027, upper)
    array(kit, r, x, z, head, low)
    from = head.y + .054
  }
  kit.rod(doc, at(from), at(top), .032, '#51483e', 'drum')
  // Cable lug on the street side of the splice, clear of the stay on its flank.
  if (!low) kit.solid('cube', doc, [x, splice, z - .071], [.044, .052, .026], '#48382c')
  return [x, splice, z - .092]
}
