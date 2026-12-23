import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'

// A concrete shop canopy seen from below and above: slab, beam edge with a drip nib, a kerb on top, weep
// pipes, broken cover over rusted bars, and the rubbish that lands on it. It runs along z, centred on the
// origin. The free edge is at x = 0 and the wall is at x = depth.
export function canopySlab(depth: number, length: number, concrete: T.Material, seed = 1) {
  const g = new T.Group(), r = random(seed * 557 + 3)
  const cement = wallFinish('cement', 90 + seed % 7, '#8f8a7d', .9)
  box(g, [depth / 2, 0, 0], [depth, .17, length], concrete)
  box(g, [.012, -.015, 0], [.07, .21, length - .004], cement)
  box(g, [.012, -.128, 0], [.032, .018, length - .008], cement)
  box(g, [.018, .118, 0], [.06, .06, length - .012], cement)
  const rust = new T.MeshStandardMaterial({ color: '#472a1e', roughness: .8, metalness: .3 })
  const hollow = new T.MeshStandardMaterial({ color: '#39322a', roughness: 1 })
  const drip = new T.MeshStandardMaterial({ color: '#2f3326', roughness: .7, transparent: true, opacity: .55, depthWrite: false })
  for (let z = -length / 2 + .5 + r() * .5; z < length / 2 - .2; z += 1.3 + r() * .9) {
    // A short pipe drains the top and leaves a run down the edge.
    rod(g, [.03, .04, z], [-.075, .026, z], .016, rust, 8)
    const run = new T.Mesh(new T.PlaneGeometry(.03 + r() * .04, .12), drip)
    run.rotation.y = -Math.PI / 2
    run.position.set(-.025, -.05, z + .01)
    g.add(run)
    // Further along the cover has burst off the reinforcement.
    const at = z + .45 + r() * .4, long = .09 + r() * .14
    if (at + long > length / 2) continue
    const outline = Array.from({ length: 14 }, (_, i) => {
      const a = i / 14 * Math.PI * 2, far = .75 + r() * .35
      return new T.Vector2(Math.cos(a) * long * far, Math.sin(a) * .055 * far)
    })
    const spall = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline)), hollow)
    spall.rotation.y = -Math.PI / 2
    spall.position.set(-.0245, -.04, at)
    g.add(spall)
    for (const y of [-.058, -.022]) rod(g, [-.028, y, at - long * .8], [-.028, y + (r() - .5) * .016, at + long * .8], .0055, rust, 6)
  }
  // Paper, offcuts and broken tile collect against the kerb and the wall.
  const scraps = ['#7d735c', '#86847c', '#6e5445', '#565a52'].map(color => new T.MeshStandardMaterial({ color, roughness: 1, flatShading: true }))
  const lump = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < length * 14; i++) {
    // Most of it is grit; a few pieces are as big as a hand.
    const size = .008 + r() * r() * r() * .075
    const piece = new T.Mesh(lump, scraps[i % scraps.length])
    piece.position.set(depth - .06 - r() * r() * Math.max(.05, depth - .14), .085 + size * .2, (r() - .5) * (length - .2))
    piece.scale.set(size, size * (.2 + r() * .3), size * (.5 + r() * .8))
    piece.rotation.y = r() * Math.PI
    g.add(piece)
  }
  return g
}
