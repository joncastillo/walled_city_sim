import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A rooftop pigeon coop of scrap timber and wire, with a landing board and perches, as kept on Walled City
// roofs (Suenn Ho archive, Girard rooftop photographs). Origin on the floor at the centre. Front faces +z.
export function pigeonLoft(seed: number) {
  const g = new T.Group(), r = random(seed)
  const plank = ['#7b5a3c', '#8a6a48', '#6a5038', '#92714e'], wire = aged('#6d6e68')
  const w = 1.8, d = .8, h = 1.45, leg = .35
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [sx * (w / 2 - .05), leg / 2, sz * (d / 2 - .05)], [.08, leg, .08], '#5c4630')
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
  // Birds as merged blocks: body, head and tail, in grey, blue-grey and brown.
  const tones = ['#7d8286', '#9aa0a3', '#5c5f63', '#8a7a6a'].map(c => new T.Color(c))
  const parts: T.BufferGeometry[] = []
  const piece = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: T.Color) => {
    const b = new T.BoxGeometry(sx, sy, sz).toNonIndexed()
    b.translate(x, y, z)
    const n = b.attributes.position.count, col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3)
    b.setAttribute('color', new T.BufferAttribute(col, 3))
    b.deleteAttribute('uv')
    parts.push(b)
  }
  const bird = (x: number, y: number, z: number, turn: number) => {
    const c = tones[Math.floor(r() * 4)], s = Math.sin(turn), co = Math.cos(turn)
    const at = (dx: number, dz: number): [number, number] => [x + dx * co + dz * s, z - dx * s + dz * co]
    const [bx, bz] = at(0, 0), [hx, hz] = at(0, .09), [tx, tz] = at(0, -.1)
    piece(.1, .09, .17, bx, y + .06, bz, c)
    piece(.055, .06, .06, hx, y + .13, hz, c.clone().multiplyScalar(.85))
    piece(.06, .02, .08, tx, y + .07, tz, c.clone().multiplyScalar(.7))
  }
  for (let i = 0; i < 7; i++) bird(-w / 2 + .2 + i * .22, leg + .7 + (i % 3) * .3 + .0, d / 2 + .1, (r() - .5) * 1.6)
  for (let i = 0; i < 3; i++) bird(-.5 + i * .3, leg + .15, d / 2 + .2, (r() - .5))
  g.add(new T.Mesh(mergeGeometries(parts)!, new T.MeshLambertMaterial({ vertexColors: true })))
  // A long bamboo pole with a rag, used to flush the flock.
  rod(g, [w / 2 + .2, 0, d / 2], [w / 2 + .45, 2.9, d / 2 - .1], .017, '#9a8b52', 6)
  box(g, [w / 2 + .55, 2.78, d / 2 - .1], [.2, .24, .01], '#a33a2e')
  return g
}
