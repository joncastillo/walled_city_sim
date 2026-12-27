import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { decal } from './roadwork'
import { canvasMap } from '../../../../../materials/surfaces'

// Things left on a window sill, and now and then a lamp burning behind the panes.
export function sillThings(g: T.Group, x: number, y: number, z: number) {
  const r = random(Math.round(x * 97 + y * 13 + z * 7) + 5000)
  if (r() < .24) {
    const lit = new T.Mesh(new T.PlaneGeometry(.52, 1.24), new T.MeshBasicMaterial({ color: '#d8a55c', transparent: true, opacity: .42, depthWrite: false }))
    lit.position.set(x + (Math.floor(r() * 3) - 1) * .69, y, z + .044)
    g.add(lit)
  }
  for (let i = 0, n = Math.floor(r() * 4); i < n; i++) {
    const at = x + (r() - .5) * 1.8, high = .08 + r() * .14
    rod(g, [at, y - .73, z + .16], [at, y - .73 + high, z + .16], .03 + r() * .045, ['#9a5a40', '#5a7a62', '#c4c0b0', '#3d5a80'][Math.floor(r() * 4)], 10)
    if (r() < .5) for (let k = 0; k < 4; k++) box(g, [at + (r() - .5) * .1, y - .73 + high + .03 + r() * .1, z + .16], [.04 + r() * .06, .05 + r() * .08, .02], k % 2 ? '#4f6b3a' : '#5c7a40').rotation.z = r() * 2
  }
}

// What collects in the yard: stacked brick, basins, a mop against the wall and wet ground under each riser.
export function yardThings(g: T.Group) {
  const r = random(3301), top = -.0165
  for (const [x, z] of [[-24.9, 3.2], [-20.4, 8.4], [-25.6, 13.4]]) {
    for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++)
      box(g, [x + i * .23 + k * .11, top + .035 + k * .07, z + (r() - .5) * .03], [.215, .065, .11], ['#8a4a32', '#7a3f2c', '#94593f'][(i + k) % 3]).rotation.y = (r() - .5) * .12
    const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.2, .006], [.29, .15], [.31, .16], [.27, .155], [.18, .025], [0, .02]].map(([a, b]) => new T.Vector2(a, b)), 24), new T.MeshStandardMaterial({ color: ['#7c3a30', '#46627c', '#a9a698'][Math.floor(r() * 3)], roughness: .5, side: T.DoubleSide }))
    basin.position.set(x + 1.3, top, z + .5)
    g.add(basin)
    const water = new T.Mesh(new T.CircleGeometry(.235, 24).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ color: '#2c332e', shininess: 90, specular: '#8a9698' }))
    water.position.set(x + 1.3, top + .07, z + .5)
    g.add(water)
    rod(g, [x - .5, top + .03, z + .3], [x - .92, top + 1.25, z + .42], .014, '#8a6c48', 8)
    for (let i = 0; i < 16; i++) wire(g, [[x - .5, top + .07, z + .3], [x - .46 + (r() - .5) * .22, top + .015, z + .3 + (r() - .5) * .22]], .006, '#8c8678')
  }
}

export function riserWet(g: T.Group, z: number) {
  const map = canvasMap(128, 128, c => {
    const r = random(Math.round(z) + 71)
    for (let i = 0; i < 40; i++) {
      const x = 64 + (r() - .5) * 60, y = 64 + (r() - .5) * 60, size = 6 + r() * 30
      const wet = c.createRadialGradient(x, y, 0, x, y, size)
      wet.addColorStop(0, i % 6 ? '#0c100e80' : '#34482660')
      wet.addColorStop(1, '#0c100e00')
      c.fillStyle = wet
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  decal(g, map, -27.3, -.008, z + .5, 1.1, 1.9, .1)
  // Sacking lagging wired round one length of the riser.
  rod(g, [-27.61, 2.3, z], [-27.61, 2.95, z], .097, '#8c7c5a', 14)
  for (const y of [2.34, 2.6, 2.9]) rod(g, [-27.61, y, z], [-27.61, y + .016, z], .102, '#3c342a', 14)
}
