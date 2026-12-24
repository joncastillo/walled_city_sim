import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { reclaimed } from '../../../materials/reclaimed'

// A rooftop pigeon coop of scrap timber and wire, with a landing board and perches, as kept on Walled City
// roofs (Suenn Ho archive, Girard rooftop photographs). Origin on the floor at the centre. Front faces +z.
export function pigeonLoft(seed: number) {
  const g = new T.Group(), r = random(seed)
  const plank = [0, 1, 2, 3].map(i => reclaimed(i)), wire = aged('#6d6e68')
  const w = 1.8, d = .8, h = 1.45, leg = .35
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [sx * (w / 2 - .05), leg / 2, sz * (d / 2 - .05)], [.08, leg, .08], plank[2])
  box(g, [0, leg, 0], [w, .05, d], plank[0])
  for (let i = 0; i < 8; i++) box(g, [-w / 2 + (i + .5) * w / 8, leg + h / 2, -d / 2], [w / 8 - .004, h, .03], plank[Math.floor(r() * 4)])
  for (const sx of [-1, 1]) for (let i = 0; i < 4; i++)
    box(g, [sx * w / 2, leg + h / 2, -d / 2 + (i + .5) * d / 4], [.03, h - .012, d / 4 - .004], plank[Math.floor(r() * 4)])
  // Front: wire mesh above a plank skirt, with a hatch.
  box(g, [0, leg + .2, d / 2], [w, .35, .03], plank[1])
  for (let i = 0; i <= 12; i++) rod(g, [-w / 2 + i * w / 12, leg + .38, d / 2], [-w / 2 + i * w / 12, leg + h, d / 2], .004, wire, 4)
  for (let j = 0; j < 7; j++) rod(g, [-w / 2, leg + .5 + j * .15, d / 2], [w / 2, leg + .5 + j * .15, d / 2], .004, wire, 4)
  box(g, [0, leg + h + .03, 0], [w + .3, .05, d + .4], aged('#6a6f68')).rotation.x = -.12
  box(g, [-.2, leg + .12, d / 2 + .2], [.8, .03, .35], plank[3])
  for (let i = 0; i < 3; i++) rod(g, [-w / 2 + .1, leg + .7 + i * .3, d / 2 + .1], [w / 2 - .1, leg + .7 + i * .3, d / 2 + .1], .008, '#5c4630', 5)
  // Pigeons as one merged mesh: breast, neck with its green sheen, head, beak, folded barred wings, tail and feet.
  const tones = ['#7d8286', '#9aa0a3', '#5c5f63', '#8a7a6a'].map(c => new T.Color(c))
  const sheen = new T.Color('#3f5f55'), black = new T.Color('#1b1a1c'), pink = new T.Color('#a5655c'), horn = new T.Color('#4b4440')
  const parts: T.BufferGeometry[] = []
  const paint = (shape: T.BufferGeometry, tone: (x: number, y: number, z: number) => T.Color) => {
    const b = shape.index ? shape.toNonIndexed() : shape
    const at = b.attributes.position, col = new Float32Array(at.count * 3)
    for (let i = 0; i < at.count; i++) tone(at.getX(i), at.getY(i), at.getZ(i)).toArray(col, i * 3)
    b.setAttribute('color', new T.BufferAttribute(col, 3))
    b.deleteAttribute('uv')
    return b
  }
  const oval = (rx: number, ry: number, rz: number) => new T.SphereGeometry(1, 12, 9).scale(rx, ry, rz)
  // The bird stands on y = 0 and faces +z.
  const bird = (x: number, y: number, z: number, turn: number) => {
    const c = tones[Math.floor(r() * 4)], dark = c.clone().multiplyScalar(.55), pale = c.clone().multiplyScalar(1.15)
    const own: T.BufferGeometry[] = [
      paint(oval(.043, .045, .078).rotateX(-.28).translate(0, .072, -.005), (_x, py) => py < .06 ? pale : c),
      paint(new T.CylinderGeometry(.019, .031, .06, 10).rotateX(.35).translate(0, .11, .048), (_x, py) => py < .122 ? sheen : dark),
      paint(oval(.022, .022, .027).translate(0, .143, .064), () => dark),
      paint(new T.ConeGeometry(.007, .025, 8).rotateX(Math.PI / 2).translate(0, .139, .099), () => horn),
      paint(oval(.024, .008, .07).rotateX(-.16).translate(0, .061, -.098), (_x, _y, pz) => pz < -.14 ? black : dark),
    ]
    for (const s of [-1, 1]) {
      own.push(paint(oval(.012, .031, .076).rotateX(-.22).translate(s * .037, .078, -.022), (_x, _y, pz) =>
        (pz < -.04 && pz > -.054) || (pz < -.066 && pz > -.08) || pz < -.088 ? black : c))
      own.push(paint(oval(.0045, .0045, .003).translate(s * .02, .147, .072), () => pink))
      own.push(paint(new T.CylinderGeometry(.0035, .0035, .034, 6).translate(s * .017, .017, .002), () => pink))
      own.push(paint(new T.BoxGeometry(.014, .005, .03).translate(s * .017, .0025, .01), () => pink))
    }
    for (const part of own) parts.push(part.rotateY(turn).translate(x, y, z))
  }
  // Side on along the perches, then on the landing board.
  for (let i = 0; i < 7; i++) bird(-w / 2 + .2 + i * .22, leg + .708 + (i % 3) * .3, d / 2 + .1, (i % 2 ? 1 : -1) * (1.45 + r() * .3))
  for (let i = 0; i < 3; i++) bird(-.5 + i * .3, leg + .135, d / 2 + .2, (r() - .5) * 2.4)
  g.add(new T.Mesh(mergeGeometries(parts)!, new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 })))
  // A long bamboo pole with a rag, used to flush the flock.
  rod(g, [w / 2 + .2, 0, d / 2], [w / 2 + .45, 2.9, d / 2 - .1], .017, '#9a8b52', 6)
  box(g, [w / 2 + .55, 2.78, d / 2 - .1], [.2, .24, .01], '#a33a2e')
  return g
}
