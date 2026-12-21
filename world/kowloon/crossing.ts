// Inspired by grand-panorama-3 and the resident openings in docs-project/north-block.md.
// The particular link from the landing to the brush workshop is an interpretation.
import { floorY, lot, shell } from './kwong-ming/wing-on/plan'
import { opening } from '../../components/architecture/workshop-link'

export const link = {
  ...opening, y: floorY(opening.floor),
  north: lot.south, south: -4.15, a: lot.south + shell - .004, b: -4.3,
}

export function onLink(x: number, z: number, y: number, radius = 0) {
  return Math.abs(y - link.y) < .12 && z >= link.north - radius - .05 && z <= link.south + radius + .05 &&
    x > link.from + .05 + radius && x < link.to - .05 - radius
}
