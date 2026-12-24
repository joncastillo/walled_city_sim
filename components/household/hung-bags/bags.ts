import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wire, random } from '../../../engine/objects'
import { plain } from '../worn-kit'
import { bagShape } from './shape'
import { film, type Film } from './film'

// Each bag hangs from a nail at its origin, against a wall facing +Z with the face of its batten at z .024.
const hang = .026

// A knotted film bag, its two handles drawn up over the nail and its ears sticking out above the knot.
export function filmBag(kind: Film, width: number, drop: number, neck: number, turn: number) {
  const g = new T.Group(), skin = film(kind), deep = width * .5, z = hang + deep * .5
  const bag = new T.Mesh(bagShape(turn), skin)
  bag.scale.set(width, drop / 2, deep)
  bag.position.set(0, neck - drop / 2, z)
  g.add(bag)
  const knot = new T.Mesh(new T.SphereGeometry(.016, 12, 10).scale(1.2, .8, 1), skin)
  knot.position.set(0, neck - .006, z)
  g.add(knot)
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(new T.ConeGeometry(.015, .05, 7, 3, true).scale(1, 1, .35), skin)
    ear.position.set(side * .022, neck + .008, z + .006)
    ear.rotation.z = -side * .9
    g.add(ear)
    wire(g, [[side * .012, neck - .008, z], [side * .03, neck * .55, (z + hang) / 2], [side * .006, .002, hang + .008]], .0036, skin)
  }
  return g
}

// A paper bag with a folded top and twisted cord handles.
export function paperBag(width: number, drop: number, neck: number, turn: number) {
  const g = new T.Group(), skin = film('paper'), deep = width * .7, z = hang + deep / 2
  const shape = new RoundedBoxGeometry(width * 1.8, drop, deep, 5, .012), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), up = y / drop + .5
    // Pinched toward the mouth, bellied where its load sits and creased from years of reuse.
    const low = Math.sin(Math.PI * Math.min(1, up * 1.35))
    const crumple = .0045 * Math.sin(x * 95 + y * 40 + turn) + .003 * Math.sin(y * 120 - x * 55)
    const bulge = 1 + .55 * low * Math.max(0, Math.cos(x / width * 1.1)) + .2 * low * Math.sin(x * 48 + turn) * Math.sin(y * 37)
    at.setXYZ(i, x * (1 - .14 * up) + crumple, y + (up < .1 ? .006 * Math.sin(x * 70 + turn) : 0), at.getZ(i) * bulge * (1 - .6 * up * up) + crumple)
  }
  shape.computeVertexNormals()
  const sack = new T.Mesh(shape, skin)
  sack.position.set(0, neck - drop / 2 - .02, z)
  g.add(sack)
  const fold = new T.Mesh(new RoundedBoxGeometry(width * 1.58, .034, deep * .48, 2, .006), skin)
  fold.position.set(0, neck - .024, z)
  fold.rotation.z = .04 * Math.sin(turn)
  g.add(fold)
  for (const face of [-1, 1]) wire(g, [[-width * .45, neck - .014, z + face * deep * .2], [-width * .2, neck * .35, z], [0, .003, hang + .008], [width * .2, neck * .35, z], [width * .45, neck - .014, z + face * deep * .2]], .0032, plain('#6d5434', .9))
  return g
}

// A string bag of oranges: the fruit settled in the bottom and the knotted net drawn tight round them.
export function netBag(neck: number, turn: number) {
  const g = new T.Group(), r = random(Math.round(turn * 997) + 3), z = .085, floor = neck - .24, string = plain('#8d3a2c', .85)
  const peel = plain('#cf7a1e', .55), stem = plain('#46521f', .8)
  for (const [x, y, out] of [[-.031, 0, -.012], [.033, .004, .004], [0, .001, .034], [-.012, .05, .012], [.026, .056, -.014], [0, .098, .004]]) {
    const fruit = new T.Mesh(new T.SphereGeometry(.034, 18, 14).scale(1, .93, 1), peel)
    fruit.position.set(x, floor + .035 + y, z + out)
    fruit.rotation.set(r() - .5, r() * 6, r() - .5)
    g.add(fruit)
    const cap = new T.Mesh(new T.SphereGeometry(.005, 6, 5).scale(1, .5, 1), stem)
    cap.position.set(0, .0315, 0)
    fruit.add(cap)
  }
  // Two families of cords wind opposite ways and cross in diamonds.
  const profile = [[.004, .002], [.05, .014], [.069, .046], [.07, .075], [.052, .115], [.034, .15], [.012, .19], [.006, .24]]
  for (const way of [-1, 1]) for (let i = 0; i < 9; i++) {
    const points = profile.map(([radius, y], k): [number, number, number] => {
      const a = i / 9 * Math.PI * 2 + way * k * .42
      return [Math.cos(a) * radius * 1.06, floor + y, z + Math.sin(a) * radius * .92]
    })
    wire(g, points, .0016, string)
  }
  wire(g, [[0, neck, z], [-.02, neck / 2, (z + hang) / 2], [0, .003, hang + .008], [.02, neck / 2, (z + hang) / 2], [0, neck, z]], .0032, string)
  const tie = new T.Mesh(new T.TorusGeometry(.009, .0045, 8, 16), string)
  tie.rotation.x = Math.PI / 2
  tie.position.set(0, neck, z)
  g.add(tie)
  return g
}
