import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { barredWindow } from './barred'
import { timberCasement } from './timber'
import { louvreWindow } from './louvre'
import { grilleWindow } from './grille'

// The studied windows resized to the four openings the lane's wall windows use now, so they can be swapped in.
// Like windowUnit with no recess: built facing +z, centred on the opening, set on a solid wall with nothing
// behind z = 0, and framed by a narrow surround of the wall's own material.
export const laneOpenings = { barred: [.4, 1.06], grille: [.48, 1.08], timber: [.66, .96], shutter: [.62, .86] } as const
export type LaneWindow = keyof typeof laneOpenings

export function laneWindow(o: T.Object3D, kind: LaneWindow, { wall, seed = 7 }: { wall: T.Material, seed?: number }) {
  const [w, h] = laneOpenings[kind], r = random(seed), j = .075
  // The painted casement draws its own surround, room and shade.
  if (kind === 'timber') return timberCasement(o, w, h, wall, seed)
  const worn = (base: string) => new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(128, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(14,10,10,.3)' : 'rgba(215,208,205,.2)'; c.fillRect(r() * 128, r() * 256, 1 + r() * r() * 9, 1 + r() * r() * 30) }
  }) })
  // The broken hole of P13 is shallow: its whole depth is drawn in, so it reads as a break and not a frame.
  if (kind === 'barred') {
    const set = new T.Group(); set.scale.z = .65; o.add(set); o = set
  }
  // Surround and sill, in one with the wall. The barred window of P13 has neither: it is a ragged hole in old
  // plaster, so it has no surround to throw a shadow round it.
  if (kind === 'grille') wallShade(o, w + j * 2, h + j * 2)
  // The broken arris wanders inside the barred opening, so its backing stops short and never cuts through it.
  const short = kind === 'barred' ? .06 : 0
  box(o, [0, 0, .006], [w - short, h - short, .008], worn('#0c0a0a'))
  if (kind !== 'shutter') roomGlow(o, w - short, h - short, { z: .012, seed, ...kind === 'grille' ? { tone: [128, 120, 104], lampAt: [.7, .62] } : {} })
  if (kind === 'barred') barredWindow(o, w, h, r, { wall, seed, worn })
  else if (kind === 'grille') grilleWindow(o, w, h, r)
  else louvreWindow(o, w, h, r)
}
