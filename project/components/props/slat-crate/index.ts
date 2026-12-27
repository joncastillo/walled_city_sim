import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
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
    c.fillStyle = '#e2d2a8e8'
    c.textAlign = 'center'
    c.font = 'bold 38px "SignBrush","Microsoft JhengHei","Noto Sans CJK TC",sans-serif'
    c.fillText('\u65b0\u754c\u679c\u83dc', 128, 36)
    c.font = 'bold 18px Arial,sans-serif'
    c.fillText('N.T. PRODUCE  ' + (seed * 7 % 40 + 10), 128, 58)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 500; i++) c.fillRect(r() * 256, r() * 64, 1 + r() * 4, 1 + r() * 2)
  }) }))
  stencil.position.set(0, board * 1.5 + .02, -depth / 2 - .0015)
  stencil.rotation.y = Math.PI
  g.add(stencil)
  // Wood-wool packing left in the bottom, and a rope handle through each end.
  const straw = new T.MeshStandardMaterial({ color: '#c2a566', roughness: 1 })
  for (let i = 0; i < 260; i++) {
    const x = (r() - .5) * (width - .1), z = (r() - .5) * (depth - .1), y = .022 + r() * r() * height * .42, a = r() * 6.3, long = .025 + r() * .05
    const to = (k: number, lim: number) => Math.max(-lim, Math.min(lim, k))
    wire(g, [[x, y, z], [to(x + Math.cos(a) * long * .5, width / 2 - .04), y + r() * .02, to(z + Math.sin(a) * long * .5, depth / 2 - .04)],
      [to(x + Math.cos(a + .6) * long, width / 2 - .04), y + (r() - .4) * .015, to(z + Math.sin(a + .6) * long, depth / 2 - .04)]], .0014, straw)
  }
  const rope = new T.MeshStandardMaterial({ color: '#8c7248', roughness: 1 })
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + .001), y = board * 2.5 + .04
    wire(g, [[x, y, -.07], [x + s * .022, y - .03, -.035], [x + s * .026, y - .042, 0], [x + s * .022, y - .03, .035], [x, y, .07]], .0065, rope)
    for (const z of [-.07, .07]) rod(g, [x - s * .002, y, z], [x + s * .006, y, z], .011, rope, 9)
  }
  return g
}
