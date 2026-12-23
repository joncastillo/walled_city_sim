import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// A nailed fruit crate: corner posts, gapped side slats and floor boards.
// Metres. Origin at the centre of its base, stencilled end faces -Z.
export function slatCrate(width = .41, height = .28, depth = .43, seed = 1) {
  const g = new T.Group(), r = random(seed * 613 + 5), iron = aged('#4a4238')
  const wood = [reclaimed(seed), reclaimed(seed + 1)]
  const post = .032, slat = .011
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(g, [sx * (width / 2 - post / 2 - slat), height / 2, sz * (depth / 2 - post / 2 - slat)], [post, height, post], wood[1])
  const board = (height - .04) / 3
  for (let i = 0; i < 3; i++) {
    const y = board * (i + .5) + i * .02
    for (const s of [-1, 1]) {
      const a = box(g, [(r() - .5) * .006, y, s * (depth / 2 - slat / 2)], [width, board, slat], wood[i % 2])
      a.rotation.z = (r() - .5) * .025
      box(g, [s * (width / 2 - slat / 2), y + (r() - .5) * .006, 0], [slat, board, depth - 2 * slat], wood[(i + 1) % 2])
      for (const e of [-1, 1]) {
        const x = e * (width / 2 - post / 2 - slat)
        rod(g, [x, y, s * (depth / 2 - .001)], [x, y, s * (depth / 2 + .0025)], .004, iron, 7)
      }
    }
  }
  for (let i = 0; i < 4; i++)
    box(g, [-width / 2 + (i + .5) * width / 4, .012, 0], [width / 4 - .014, .012, depth - .03], wood[i % 2])
  const stencil = new T.Mesh(new T.PlaneGeometry(width * .72, board * .86), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 64, c => {
    c.fillStyle = '#2a1a10cc'
    c.textAlign = 'center'
    c.font = 'bold 34px "Microsoft JhengHei","Noto Sans CJK TC",sans-serif'
    c.fillText('\u65b0\u754c\u679c\u83dc', 128, 36)
    c.font = 'bold 18px Arial,sans-serif'
    c.fillText('N.T. PRODUCE  ' + (seed * 7 % 40 + 10), 128, 58)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 500; i++) c.fillRect(r() * 256, r() * 64, 1 + r() * 4, 1 + r() * 2)
  }) }))
  stencil.position.set(0, board * 1.5 + .02, -depth / 2 - .0015)
  stencil.rotation.y = Math.PI
  g.add(stencil)
  return g
}
