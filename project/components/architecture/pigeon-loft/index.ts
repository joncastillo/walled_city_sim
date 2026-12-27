import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { dressLoft, flag } from './dressing'
import { pigeon } from './pigeon'
import { timberFinish } from './timber'

// A rooftop pigeon coop of scrap timber and wire, with a landing board and perches, as kept on Walled City
// roofs (Suenn Ho archive, Girard rooftop photographs). Metres. Origin on the floor at the centre. Front faces +z.
export function pigeonLoft(seed: number) {
  const g = new T.Group(), r = random(seed)
  const w = 1.8, d = .8, h = 1.45, leg = .35
  const plank = () => timberFinish(Math.floor(r() * 4))
  // Mei's baked floor light counts the large boards below by size. Change their finish freely, not their sizes.
  const boards: T.Object3D[] = []
  const board = (at: [number, number, number], size: [number, number, number], finish: T.Material) => {
    const mesh = box(g, at, size, finish)
    boards.push(mesh)
    return mesh
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) board([sx * (w / 2 - .05), leg / 2, sz * (d / 2 - .05)], [.08, leg, .08], timberFinish(3))
  board([0, leg, 0], [w, .05, d], timberFinish(1))
  for (let i = 0; i < 8; i++) board([-w / 2 + (i + .5) * w / 8, leg + h / 2, -d / 2], [w / 8 - .004, h, .03], plank())
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++)
    board([sx * w / 2, leg + h / 2, -d / 2 + (i + .5) * d / 4], [.03, h - .012, d / 4 - .004], plank())
  board([0, leg + .2, d / 2], [w, .35, .03], timberFinish(1))
  const roof = board([0, leg + h + .03, 0], [w + .3, .05, d + .4], timberFinish(3))
  roof.rotation.x = -.12
  board([-.2, leg + .12, d / 2 + .2], [.8, .03, .35], timberFinish(2))
  for (let i = 0; i < 3; i++) rod(g, [-w / 2 + .1, leg + .7 + i * .3, d / 2 + .1], [w / 2 - .1, leg + .7 + i * .3, d / 2 + .1], .011, timberFinish(3), 8)
  // The perches are lashed to brackets off the frame.
  for (let i = 0; i < 3; i++) for (const x of [-w / 2 + .11, -.3, .3, w / 2 - .11])
    rod(g, [x, leg + .688 + i * .3, d / 2 + .02], [x, leg + .69 + i * .3, d / 2 + .1], .007, aged('#5c4630'), 6)
  dressLoft(g, { w, d, h, leg }, roof)

  const bird = (x: number, y: number, z: number, turn: number) => {
    const one = pigeon(Math.floor(r() * 5))
    one.position.set(x, y, z)
    one.rotation.y = turn
    g.add(one)
  }
  // On the perches they stand across the bar.
  for (let i = 0; i < 7; i++) {
    const row = i % 3, x = -w / 2 + .2 + i * .22
    bird(x, leg + .71 + row * .3, d / 2 + .1, (r() - .5) * 1.1)
  }
  for (let i = 0; i < 3; i++) bird(-.47 + i * .27, leg + .135, d / 2 + .22, (r() - .5) * 3)
  bird(-.34, leg + .534, -d / 2 + .17, .4)
  bird(.38, leg + .534, -d / 2 + .15, -.7)
  // A long bamboo pole leaning by the front corner, with a rag to flush the flock.
  const foot: [number, number, number] = [w / 2 + .14, 0, d / 2 + .3], tip: [number, number, number] = [w / 2 + .06, 2.9, d / 2 + .23]
  rod(g, foot, tip, .017, '#9a8b52', 8)
  for (const t of [.14, .3, .47, .62, .79]) {
    const at = (u: number) => foot.map((v, i) => v + (tip[i] - v) * u) as [number, number, number]
    rod(g, at(t), at(t + .006), .021, '#6f6238', 8)
  }
  g.add(flag(tip[0] - .016, 2.75, tip[2]))
  rod(g, [tip[0], 2.72, tip[2]], [tip[0], 2.79, tip[2]], .022, '#7c2e27', 8)
  // Everything but the counted boards stays out of the baked light.
  g.traverse(o => { if (!boards.includes(o)) o.userData.excludeFromBake = true })
  delete g.userData.excludeFromBake
  return g
}
