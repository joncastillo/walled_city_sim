import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { loose, thicket } from '../tangle'

// The roof of pipes, cables and struts that closes a passage overhead (public/references/city3.jpg): pipes thrown
// across at every angle, heavier slanting struts and poles, and a low bundle of cables slung from wall to wall.
// Spans x from -half to half and z from -reach / 2 to reach / 2; nothing reaches below low - .2.
export function serviceCanopy({ half = 1.1, reach = 2.6, low = 2.62, seed = 23 } = {}) {
  const g = new T.Group(), r = random(seed)
  const iron = ['#241f1b', '#35271f', '#2c3032', '#46342a'].map(aged)
  thicket(g, 0, reach, half, iron, 30, r, low)
  // Slanting struts and poles, some of wood, leaning from one wall up toward the light on the other.
  const grain = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(64, 256, c => {
    c.fillStyle = '#2e261c'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 160; i++) { c.fillStyle = r() < .5 ? '#0c0a0880' : '#7a664440'; c.fillRect(r() * 64, r() * 256, 1 + r() * 2, 8 + r() * 60) }
  }) })
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, z = (r() - .5) * reach
    const a: [number, number, number] = [side * half, low + .05 + r() * .25, z]
    const b: [number, number, number] = [-side * half * (r() < .5 ? 1 : r() * .5), low + .5 + r() * .65, z + (r() - .5) * 1.4]
    rod(g, a, b, i < 4 ? .032 + r() * .018 : .016 + r() * .012, i < 4 ? grain : iron[i % 4], 8)
    box(g, [a[0] - side * .02, a[1], a[2]], [.04, .11, .09], '#2a211a')
  }
  for (let i = 0; i < 4; i++) {
    const z = (i / 3 - .5) * reach * .9
    rod(g, [-half, low + .72 + r() * .2, z], [half, low + .76 + r() * .2, z + (r() - .5) * .5], .028 + r() * .016, iron[(i + 1) % 4], 10)
  }
  // The low bundle: a dozen runs side by side, sagging, tied together at two places.
  const zb = reach * .36
  for (let i = 0; i < 12; i++) {
    const y = low - .02 + (i % 4) * .035, z = zb + (i % 3) * .035, sag = .06 + r() * .08
    const path = new T.CatmullRomCurve3([new T.Vector3(-half, y + .06 + r() * .05, z), new T.Vector3(-half * .35, y - sag * .7, z + (r() - .5) * .05),
      new T.Vector3(half * .3, y - sag, z + (r() - .5) * .05), new T.Vector3(half, y + r() * .08, z)])
    g.add(new T.Mesh(new T.TubeGeometry(path, 24, i % 5 ? .007 + r() * .006 : .018, 6), iron[i % 4]))
  }
  for (const x of [-half * .42, half * .48]) rod(g, [x, low - .14, zb + .035], [x, low + .06, zb + .035], .006, '#8a7a58', 5)
  // Loose ends and loops hanging by the walls.
  loose(g, (rand, i) => [(i % 2 ? 1 : -1) * half * (.72 + rand() * .26), low - .02 + rand() * .5, (rand() - .5) * reach], 8,
    { count: 16, sag: .2, lowest: () => low - .2, radius: .005 }, r)
  return g
}
