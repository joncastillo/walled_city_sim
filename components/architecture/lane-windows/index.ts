import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { brokenEdge, roomGlow, wallShade } from '../opening-light'

// The studied windows resized to the four openings the lane's wall windows use now, so they can be swapped in.
// Like windowUnit with no recess: built facing +z, centred on the opening, set on a solid wall with nothing
// behind z = 0, and framed by a narrow surround of the wall's own material.
export const laneOpenings = { barred: [.4, 1.06], grille: [.48, 1.08], timber: [.66, .96], shutter: [.62, .86] } as const
export type LaneWindow = keyof typeof laneOpenings

export function laneWindow(o: T.Object3D, kind: LaneWindow, { wall, seed = 7 }: { wall: T.Material, seed?: number }) {
  const [w, h] = laneOpenings[kind], r = random(seed), j = .075
  const worn = (base: string) => new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(128, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(14,10,10,.3)' : 'rgba(215,208,205,.2)'; c.fillRect(r() * 128, r() * 256, 1 + r() * r() * 9, 1 + r() * r() * 30) }
  }) })
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, m: T.Material) => rod(o, a, b, radius, m, 6)
  const dark = worn('#0c0a0a')
  // Surround and sill, in one with the wall.
  for (const s of [-1, 1]) at(s * (w / 2 + j / 2), 0, .06, j, h + j * 2, .12, wall)
  for (const s of [-1, 1]) at(0, s * (h / 2 + j / 2), .06, w, j, .12, wall)
  wallShade(o, w + j * 2, h + j * 2)
  at(0, -h / 2 - j * .7, .07, w + j * 2.8, .045, .14, wall)
  at(0, 0, .006, w, h, .008, dark)
  if (kind !== 'shutter') roomGlow(o, w, h, { z: .012, seed, ...kind === 'timber' ? { tone: [112, 92, 128], lampAt: [.4, .2] } : kind === 'grille' ? { tone: [128, 120, 104], lampAt: [.7, .62] } : {} })
  // The sides of the reveal, in shadow.
  for (const s of [-1, 1]) { at(s * (w / 2 - .007), 0, .06, .012, h, .1, dark); at(0, s * (h / 2 - .007), .06, w - .026, .012, .1, dark) }
  if (kind === 'barred' || kind === 'grille') brokenEdge(o, w + j, h + j, wall, { seed, proud: .115 })
  if (kind === 'barred') {
    const wood = worn('#3a2a1c'), iron = worn('#5a4432'), lit = worn('#a89468'), paper = worn('#aaa390')
    for (const x of [-w / 2 + .018, w * .08, w / 2 - .018]) at(x, 0, .02, .03, h, .016, wood)
    for (const y of [-h / 2 + .018, h * .17, h / 2 - .018]) at(0, y, .02, w, .03, .016, wood)
    for (let i = 0; i < 4; i++) { const x = -w * .18 + i * w * .2; bar([x, -h / 2, .06], [x + (r() - .5) * .02, h / 2, .062], .007, iron) }
    for (const y of [-h * .36, 0, h * .37]) bar([-w * .3, y, .07], [w / 2, y + (r() - .5) * .03, .072], .008, iron)
    bar([w * .2, -h * .48, .035], [w * .17, h * .06, .035], .014, lit)
    for (const [x, y, len, wide, turn] of [[0, .32, .2, .045, .38], [.1, .1, .28, .06, .3]] as const) at(x * w / .4, y * h / 1.06, .045, wide, len * h / 1.06, .003, paper).rotation.z = turn
  } else if (kind === 'grille') {
    const frame = worn('#2a2a28'), wire = worn('#77746e'), stone = worn('#8e8c86')
    for (const s of [-1, 1]) { at(s * (w / 2 - .016), 0, .075, .032, h, .022, frame); at(0, s * (h / 2 - .016), .075, w, .032, .022, frame) }
    for (let x = -w / 2 + .05; x < w / 2 - .03; x += .03) bar([x, -h / 2, .068], [x + (r() - .5) * .008, h / 2, .068], .0014, wire)
    for (let y = -h / 2 + .05; y < h / 2 - .03; y += .046) bar([-w / 2, y, .071], [w / 2, y + (r() - .5) * .01, .071], .0016, wire)
    // A diamond pattern over the mesh, so the grille reads as the ornamental one the narration describes.
    const iron = worn('#4c4a44')
    for (let y = -h / 2 + .02; y < h / 2 - .2; y += .2) for (const [x0, x1] of [[-w / 2 + .03, 0], [0, w / 2 - .03]]) {
      bar([x0, y + .1, .08], [(x0 + x1) / 2, y + .2, .08], .005, iron); bar([(x0 + x1) / 2, y + .2, .08], [x1, y + .1, .08], .005, iron)
      bar([x1, y + .1, .08], [(x0 + x1) / 2, y, .08], .005, iron); bar([(x0 + x1) / 2, y, .08], [x0, y + .1, .08], .005, iron)
    }
    at(0, h / 2 + .008, .1, w + .03, .03, .05, stone); at(.02, -h / 2 - .014, .11, w + .07, .045, .06, stone)
    at(w * .28, -h * .28, .03, .07, h * .3, .004, worn('#cfcdc6'))
  } else if (kind === 'timber') {
    // Toned well down from the pink of the photo's cast, so it sits with the lane's own walls.
    const wood = worn('#564a46'), jamb = worn('#6e625c')
    for (const s of [-1, 1]) at(s * (w / 2 - .022), 0, .06, .044, h, .08, jamb)
    for (const x of [-.17, .07]) bar([x * w / .66, -h / 2, .05], [x * w / .66 + .008, h / 2, .05], .019, wood)
    for (const y of [-.22, .18]) bar([-w / 2, y * h + .03, .056], [w / 2, y * h - .03, .056], .014, wood)
    for (const s of [-1, 1]) at(0, s * (h / 2 - .02), .05, w, .04, .05, wood)
  } else {
    const slat = worn('#77626e'), frame = worn('#54475a')
    for (let y = -h / 2 + .045; y < h / 2 - .03; y += .042) at(0, y, .03, w - .04, .028, .01, slat).rotation.x = -.6
    for (const x of [-w / 2 + .012, 0, w / 2 - .012]) at(x, 0, .05, .024, h, .03, frame)
    for (const y of [-h / 2 + .012, -h * .2, h / 2 - .012]) at(0, y, .05, w, .026, .032, frame)
  }
}
