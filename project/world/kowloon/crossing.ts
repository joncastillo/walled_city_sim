// Inspired by grand-panorama-3 and the resident openings in progress/updates/archive/2026-12-24-north-block-brief.md.
// The particular link from the landing to the brush workshop is an interpretation.
import { inner, lot as mei, floorY as meiY } from './buildings/mei-building/site'
import { floorY, lot, southEdge } from './buildings/kwong-wing/site'
import { opening } from '../../components/architecture/workshop-link'

export const link = {
  ...opening, y: floorY(opening.floor),
  north: lot.south, south: inner.north, a: southEdge(opening.from), b: mei.north,
}

if (link.y !== meiY(link.floor) || link.a >= link.b || link.from < inner.west || link.to > inner.east)
  throw Error('The workshop crossing must join two facing openings at the same height')

export function onLink(x: number, z: number, y: number, radius = 0) {
  return Math.abs(y - link.y) < .12 && z >= link.north - radius - .05 && z <= link.south + radius + .05 &&
    x > link.from + .05 + radius && x < link.to - .05 - radius
}
