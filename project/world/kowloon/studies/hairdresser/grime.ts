import * as T from 'three'
import { stain as place, type StainKind, type Facing } from '../../../../materials/stains'
import { layout } from './layout'
import { random } from '../../../../../engine/objects'

const stain = (p: T.Object3D, k: StainKind, at: [number, number, number], s: [number, number], f: Facing, tint?: string, op = .5, spin?: number) => place(p, k, at, s, f, tint, Math.min(.9, op * 1.4), spin)

// Years of damp, hair oil and hands on a small shop. Placed where grime gathers, and left uneven on purpose.
export function grime(g: T.Group, advance: number, fitted = false) {
  const { depth, width, ceiling, chairX, seats } = layout
  const back = -depth + .004, side = width / 2 - .004, top = ceiling - .004
  const damp = '#5d4d2e', oil = '#3a2f1f', soot = '#241f1a', yellow = '#8a6b2a'
  // Water finds the corners first and runs down below the ceiling.
  stain(g, 'run', [back, ceiling - .5, 1.46], [.56, 1.0], 'x+', damp, .55)
  stain(g, 'run', [back, ceiling - .43, -.92], [.4, .86], 'x+', damp, .4)
  stain(g, 'run', [-1.5, ceiling - .55, side], [.5, 1.1], 'z-', damp, .5)
  stain(g, 'run', [-.62, ceiling - .45, -side], [.46, .9], 'z+', damp, .45, .04)
  stain(g, 'run', [advance - .35, ceiling - .5, -side], [.42, 1.0], 'z+', damp, .35)
  // Rust bled from the counter brackets down the tile.
  for (const [i, z] of [-1.6, -.79, 0, .79, 1.6].entries()) stain(g, 'run', [back, .31 - (i % 2) * .03, z], [.035, .2 + (i % 2) * .06], 'x+', '#6a3f20', .3)
  // Hands, shoulders and the backs of chairs.
  stain(g, 'smudge', [-.2, 1.34, side], [.46, .4], 'z-', oil, .32)
  stain(g, 'smudge', [-1.58, 1.42, -side], [.5, .44], 'z+', oil, .3, .3)
  stain(g, 'scuff', [chairX - .1, 1.03, -side], [.95, .22], 'z+', oil, .45)
  stain(g, 'scuff', [chairX + .25, 1.0, side], [.7, .2], 'z-', oil, .38, .02)
  if (!fitted) stain(g, 'smudge', [advance - .1, 1.25, layout.entryEnd + .12], [.4, .5], 'x-', oil, .3)
  // Tube soot and a yellow water mark on the ceiling.
  stain(g, 'smudge', [-1.84, top, .35], [.55, 2.6], 'y-', soot, .42)
  stain(g, 'smudge', [-1.9, top, -1.38], [1.2, .9], 'y-', yellow, .4, .5)
  stain(g, 'soot', [back, top, side - .02], [.9, .9], 'y-', soot, .5)
  // Broad, soft unevenness: darker upper corners, a damp tide line above the tile and fading near the ceiling.
  for (const [x, z, face] of [[back, side - .02, 1], [back, -side + .02, 2]] as const)
    stain(g, 'soot', [x, top, z], [1.9, 1.9], 'y-', soot, .55, face === 1 ? 0 : Math.PI / 2)
  stain(g, 'soot', [advance - .3, top, side - .02], [1.6, 1.6], 'y-', soot, .4, -Math.PI / 2)
  stain(g, 'smudge', [-1.1, 1.18, side], [2.6, .5], 'z-', damp, .5, 0)
  stain(g, 'smudge', [-1.0, 1.2, -side], [2.8, .5], 'z+', damp, .5, 0)
  stain(g, 'smudge', [back, 1.8, 0], [3.0, 1.4], 'x+', damp, .4, 0)
  stain(g, 'smudge', [-1.1, top - .25, side], [3.2, .9], 'z-', soot, .35)
  stain(g, 'smudge', [-1.1, top - .25, -side], [3.2, .9], 'z+', soot, .35)
  // More years of it: streaks from the ceiling and greasy patches all round, from a fixed seed (study-9).
  const r = random(958)
  const walls: [Facing, (u: number, y: number) => [number, number, number], number, number][] = [
    ['x+', (u, y) => [back + .001, y, u], -side + .3, side - .3],
    ['z-', (u, y) => [u, y, side - .001], -depth + .3, advance - .3],
    ['z+', (u, y) => [u, y, -side + .001], -depth + .3, advance - .3],
  ]
  for (const [face, at, from, to] of walls) {
    for (let i = 0; i < 5; i++) {
      const tall = .5 + r() * .9
      stain(g, 'run', at(from + r() * (to - from), ceiling - tall / 2 - .01), [.14 + r() * .34, tall], face, i % 2 ? damp : yellow, .35)
    }
    for (let i = 0; i < 7; i++)
      stain(g, i % 3 ? 'smudge' : 'splash', at(from + r() * (to - from), 1 + r() * 1.35), [.22 + r() * .5, .18 + r() * .45],
        face, i % 2 ? oil : damp, .4)
  }
  // Foot traffic, wet and dirty around the chairs and the door.
  for (const [i, z] of seats.entries()) stain(g, 'smudge', [chairX - .05, .004, z], [1.05 + i * .2, 1.0], 'y+', oil, .3, i)
  stain(g, 'smudge', [advance - .45, .004, .98], [.9, .8], 'y+', '#2b2418', .32)
  stain(g, 'splash', [-.55, .004, -.1], [.8, .7], 'y+', '#1f1a12', .35)
}
