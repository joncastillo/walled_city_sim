// The strap and the cable runs fixed to a lane pier (pier-wear.ts).
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'

// A bent strip with two feet. Leave room for the jacket even at the flats between bends.
function saddle(a: number, near: number, radius: number) {
  const inside = radius + .0014, outside = inside + .0013, foot = radius + .006
  const arch = (r: number) => Array.from({ length: 9 }, (_, i): [number, number] => {
    const angle = i * Math.PI / 8
    return [a - r * Math.cos(angle), near + r * Math.sin(angle)]
  })
  const points: [number, number][] = [
    [a - foot, .0904], [a - inside, .0904], ...arch(inside), [a + inside, .0904], [a + foot, .0904],
    [a + foot, .0917], [a + outside, .0917], ...arch(outside).reverse(), [a - outside, .0917], [a - foot, .0917],
  ]
  return points
}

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
  const path: [number, number][] = [[-.074, -.0932], [.0832, -.0932], [.0832, .0932], [.044, .0932],
    [.037, .107], [-.04, .107], [-.047, .0932], [-.074, .0932]]
  const outer: [number, number][] = [[-.074, -.0932 - thick], [.0832 + thick, -.0932 - thick], [.0832 + thick, .0932 + thick],
    [.0455, .0932 + thick], [.0385, .107 + thick], [-.0415, .107 + thick], [-.0485, .0932 + thick], [-.074, .0932 + thick]]
  flat([...path, ...outer.reverse()], .04, y, iron)
  for (const b of [-1, 1]) {
    add(rod(g, at(-.063, y, b * .0958), at(-.063, y, b * .0975), .0105, iron, 12))
    add(rod(g, at(-.063, y, b * .0977), at(-.063, y, b * .104), .0075, tin, 6))
  }
  // One turned profile per entry. The cable ends at the narrow neck, clear of the metal.
  const gland = (a: number, b: number, radius: number, direction: 1 | -1) => {
    const base = 1.9 + direction * .0702
    const lip = radius + .003, neck = radius + .0012
    const profile = [[0, 0], [lip, 0], [lip, .002], [neck, .003], [neck, .005],
      [lip, .0055], [lip, .011], [neck, .013], [neck, .014], [0, .014]]
    const geometry = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 10)
    const fitting = new T.Mesh(geometry, tin)
    fitting.position.set(...at(a, base, b))
    if (direction < 0) fitting.rotation.x = Math.PI
    g.add(add(fitting))
    return at(a, base + direction * .0142, b)
  }
  // Three runs of different make. Each lies on the face at its saddles and has worked loose between them.
  const cables = [[-.028, .0062, '#171614'], [0, .0048, '#55524a'], [.026, .0056, '#1d1b18']] as const
  const saddles = [2.07, 2.52, 2.86]
  cables.forEach(([a, radius, color], i) => {
    const near = .0913 + radius, slack = () => near + .001 + r() * .009, sway = () => a + (r() - .5) * .011
    add(wire(g, [at(a * .7, 3.0908, .103), at(a * .7, 3.07, .103), at(sway(), 3, slack()),
      at(a, 2.86, near), at(sway(), 2.69, slack()),
      at(a, 2.52, near), at(sway(), 2.39, near + .002), at(a, y, near + .001), at(sway(), 2.16, slack()),
      at(a, 2.07, near), at(a * .8, 2.01, .105), gland(a * .8, .105, radius, 1)], radius, color))
    for (const [n, up] of saddles.entries()) {
      // One saddle has rusted through and gone.
      if (n === seed % 3 && i === 2) continue
      flat(saddle(a, near, radius), .011, up, iron)
    }
  })
  add(box(g, at(0, 3.114, .1042), [.09, .046, .027], iron))
  // Rolled edges belong to the casing and lid. Keep the lid seam visible from along the lane.
  const casing = (b: number, width: number, height: number, depth: number, roll: number) => {
    const geometry = new RoundedBoxGeometry(width, height, depth, 1, roll)
    const mesh = new T.Mesh(geometry, tin)
    mesh.position.set(...at(0, 1.9, b))
    g.add(add(mesh))
  }
  casing(.1075, .105, .14, .033, .004)
  casing(.1265, .096, .13, .004, .0016)
  for (const up of [1.85, 1.95]) add(rod(g, at(0, up, .1287), at(0, up, .131), .006, iron, 8))
  add(box(g, at(.038, 1.9, .1302), [.012, .026, .003], iron))
  // Spare length, left hanging in a loop under the box and led back into it.
  const start = gland(.022, .108, .0055, -1), end = gland(-.022, .108, .0055, -1)
  const drop = r() * .06
  add(wire(g, [start, at(.022, 1.799, .108), at(.025, 1.75, .103), at(.012, 1.69 - drop, .099),
    at(-.018, 1.68 - drop, .098), at(-.036, 1.74 - drop / 2, .101), at(-.022, 1.799, .108), end], .0055, '#171614'))
}
