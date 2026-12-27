import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { tag } from '../../../../../../engine/tag'
import { aged } from '../../../../../materials/oxidation'

// Refuse piled across the passage from wall to wall: sacks, crates, cartons, timber and a broken chair.
export function heap(g: T.Group, half: number) {
  const r = random(881)
  const wood = aged('#6e5236'), tin = aged('#6b665c')
  const bags = ['#22241f', '#2d2b33', '#35402f', '#5c5a52', '#7a3b30'].map(color => new T.MeshPhongMaterial({ color, shininess: 18 }))
  const cartons = ['#8a6c45', '#a3855a', '#6f5636']
  const lumpy = () => {
    const sack = new T.SphereGeometry(1, 14, 10), p = sack.attributes.position
    const phase = r() * 6
    for (let i = 0; i < p.count; i++) {
      const fold = 1 + .14 * Math.sin(11 * p.getX(i) + 7 * p.getY(i) + phase) + .08 * Math.sin(17 * p.getZ(i) + phase)
      p.setXYZ(i, p.getX(i) * fold, p.getY(i) * fold, p.getZ(i) * fold)
    }
    sack.computeVertexNormals()
    return sack
  }
  const bag = (x: number, y: number, z: number, size: number) => {
    const mesh = new T.Mesh(lumpy(), bags[Math.floor(r() * bags.length)])
    mesh.position.set(x, y, z)
    mesh.scale.set(size * (1 + r() * .3), size * (.7 + r() * .25), size)
    mesh.rotation.set((r() - .5) * .5, r() * 6, (r() - .5) * .5)
    g.add(tag(mesh, 'road-litter-bag'))
    rod(g, [x, y + size * .6, z], [x + (r() - .5) * .08, y + size * .95, z], size * .12, '#4a4842')
  }
  // A solid core of cartons and crates, stacked unevenly, so nothing shows through.
  let y = 0
  for (let row = 0; y < 2.2; row++) {
    const high = .28 + r() * .14
    for (let x = -half + .02; x < half - .05;) {
      const wide = Math.min(half - .02 - x, .34 + r() * .3)
      const piece = box(g, [x + wide / 2, y + high / 2, -.1 + (r() - .5) * .1], [wide, high, .24 + r() * .1], cartons[Math.floor(r() * 3)])
      piece.rotation.y = (r() - .5) * .12
      tag(piece, 'road-litter-scraps')
      if ((row + Math.floor(x * 9)) % 4 === 0)
        for (const dy of [-.3, 0, .3]) tag(box(g, [x + wide / 2, y + high * (.5 + dy), .08], [wide * .96, .035, .02], wood), 'road-litter-scraps')
      x += wide
    }
    y += high
  }
  // Sacks banked against it, deepest at the foot.
  for (const [level, count, size] of [[.17, 8, .2], [.46, 7, .18], [.78, 5, .17], [1.12, 4, .15], [1.5, 3, .15], [2.28, 6, .16]] as const)
    for (let i = 0; i < count; i++) {
      const x = -half + size + (i + r() * .6) * (2 * (half - size)) / count
      bag(x, level + r() * .07, level > 2 ? -.06 : .06 + r() * .08 + Math.max(0, .5 - level) * .2, size)
    }
  // Old timber, a bent sheet and a bamboo pole leaning on the pile.
  for (const [a, b] of [[[-.95, 0, .42], [-.6, 1.9, .06]], [[-.8, 0, .4], [-.3, 1.55, .08]], [[.9, 0, .45], [.35, 2.1, .06]]] as const)
    tag(rod(g, [...a], [...b], .028, wood, 6), 'road-litter-scraps')
  tag(rod(g, [-1.05, .9, .14], [1.02, 2.38, .1], .022, '#b59a5c', 8), 'road-litter-scraps')
  const sheet = box(g, [.62, .72, .2], [.62, 1.2, .012], tin)
  sheet.rotation.set(-.12, -.1, .14)
  tag(sheet, 'road-litter-scraps')
  // A chair with a leg gone, thrown on top, and loose wire.
  for (const [a, b] of [[[-.3, 1.72, .12], [.02, 1.66, .16]], [[-.3, 1.72, .12], [-.36, 2.12, .14]], [[.02, 1.66, .16], [-.04, 2.06, .18]], [[-.36, 2.12, .14], [-.04, 2.06, .18]], [[-.3, 1.72, .12], [-.2, 1.36, .24]], [[.02, 1.66, .16], [.2, 1.34, .26]], [[-.35, 1.98, .14], [-.03, 1.92, .18]]] as const)
    tag(rod(g, [...a], [...b], .017, wood, 6), 'road-litter-scraps')
  wire(g, [[-half, 1.9, .05], [-.4, 1.5, .2], [.1, 1.75, .22], [.7, 1.35, .24], [half, 1.6, .06]], .006, '#1e1f1c')
}
