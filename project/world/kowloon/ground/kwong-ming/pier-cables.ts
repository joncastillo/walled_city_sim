// The strap and the cable runs fixed to a lane pier (pier-wear.ts).
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'

// Iron strap bolted round three sides of the pier, behind the drain, bellied out over the cables on one flank.
// The cables drop from a sleeve under the cap, saddled to the face, into a terminal box, with a loop of spare
// cable hanging under it.
export function services(g: T.Group, x: number, z: number, d: number, way: number, seed: number) {
  const r = random(seed + 40), iron = aged('#4a2e1e'), tin = aged('#55564c'), y = 2.25, thick = .0024
  const add = <O extends T.Object3D>(o: O) => tag(o, 'lane-wall-pier')
  // a: from the pier's middle toward the lane. b: from its middle toward the cable flank.
  const at = (a: number, up: number, b: number): [number, number, number] => [x + d * a, up, z + way * b]
  const flat = (points: [number, number][], tall: number, up: number, finish: T.Material) => {
    const shape = new T.Shape(points.map(([a, b]) => new T.Vector2(d * a, -way * b)))
    const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: tall, bevelEnabled: false }).rotateX(-Math.PI / 2), finish)
    mesh.position.set(x, up - tall / 2, z)
    g.add(add(mesh))
  }
  const path: [number, number][] = [[-.074, -.0932], [.0832, -.0932], [.0832, .0932], [.044, .0932], [.037, .1052], [-.04, .1052], [-.047, .0932], [-.074, .0932]]
  const outer: [number, number][] = [[-.074, -.0932 - thick], [.0832 + thick, -.0932 - thick], [.0832 + thick, .0932 + thick],
    [.0455, .0932 + thick], [.0385, .1052 + thick], [-.0415, .1052 + thick], [-.0485, .0932 + thick], [-.074, .0932 + thick]]
  flat([...path, ...outer.reverse()], .04, y, iron)
  for (const b of [-1, 1]) {
    add(rod(g, at(-.064, y, b * .0956), at(-.064, y, b * .0975), .012, iron, 12))
    add(rod(g, at(-.064, y, b * .0975), at(-.064, y, b * .104), .0075, tin, 6))
  }
  // Three runs of different make. Each lies on the face at its saddles and has worked loose between them.
  const cables = [[-.028, .0062, '#171614'], [0, .0048, '#55524a'], [.026, .0056, '#1d1b18']] as const
  const saddles = [2.07, 2.52, 2.86]
  cables.forEach(([a, radius, color], i) => {
    const near = .0906 + radius, slack = () => near + .001 + r() * .009, sway = () => a + (r() - .5) * .011
    add(wire(g, [at(a * .7, 3.115, .103), at(sway(), 3, slack()), at(a, 2.86, near), at(sway(), 2.69, slack()),
      at(a, 2.52, near), at(sway(), 2.39, near + .002), at(a, y, near + .001), at(sway(), 2.16, slack()),
      at(a, 2.07, near), at(a * .8, 2.01, .101), at(a * .8, 1.955, .105)], radius, color))
    for (const [n, up] of saddles.entries()) {
      // One saddle has rusted through and gone.
      if (n === seed % 3 && i === 2) continue
      const foot = radius + .0058, arm = radius + .0007, top = near + radius + .0005
      flat([[a - foot, .0904], [a - arm, .0904], [a - arm, top], [a + arm, top], [a + arm, .0904], [a + foot, .0904],
        [a + foot, .0919], [a + arm + .0015, .0919], [a + arm + .0015, top + .0015], [a - arm - .0015, top + .0015],
        [a - arm - .0015, .0919], [a - foot, .0919]], .011, up, iron)
    }
  })
  add(box(g, at(0, 3.114, .1042), [.09, .046, .027], iron))
  add(box(g, at(0, 1.9, .1075), [.105, .14, .033], tin))
  add(box(g, at(0, 1.9, .126), [.092, .126, .004], tin))
  for (const up of [1.85, 1.95]) add(rod(g, at(0, up, .128), at(0, up, .131), .006, iron, 8))
  // Glands where the runs go in, a rolled lip on the lid and the hasp that holds it.
  for (const [a, radius] of cables) add(rod(g, at(a * .8, 1.969, .105), at(a * .8, 1.984, .105), radius + .0028, tin, 8))
  for (const up of [1.837, 1.963]) add(rod(g, at(-.046, up, .1282), at(.046, up, .1282), .0022, tin, 6))
  add(box(g, at(.038, 1.9, .1295), [.012, .026, .003], iron))
  // Spare length, left hanging in a loop under the box and led back into it.
  for (const a of [-.022, .022]) add(rod(g, at(a, 1.831, .108), at(a, 1.812, .108), .0085, tin, 8))
  const drop = r() * .06
  add(wire(g, [at(.022, 1.815, .108), at(.025, 1.75, .103), at(.012, 1.69 - drop, .099), at(-.018, 1.68 - drop, .098),
    at(-.036, 1.74 - drop / 2, .101), at(-.022, 1.815, .108)], .0055, '#171614'))
}
