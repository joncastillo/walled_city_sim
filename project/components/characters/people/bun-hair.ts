import * as T from 'three'
import { random } from '../../../../engine/objects'
import { gathered } from './gathered'
import { crown } from '../mei/crown'
import { hairMaterial, locks, type Locks } from './hair-locks'
import type { Bones } from './skeleton'
import { tiedRoots } from './tied-hair'

// Double the gathered lengths back through the elastic. The roots and tips
// sit inside the tie. Outer loops twist around the shorter inner ones.
function loops(batch: Locks, rand: () => number) {
  for (let i = 0; i < 164; i++) {
    const fine = i >= 72
    const angle = i * 2.4, sweep = 1.22 + rand() * .48
    const radius = fine ? 33 + rand() ** 2 * 8 : Math.sqrt(rand()) * 31
    const depth = (fine ? 45 : 40) + 6 * rand()
    const path = Array.from({ length: 13 }, (_, j) => {
      const t = j / 12, arc = Math.sin(Math.PI * t)
      const turn = angle + t * sweep, bend = Math.sin(t * 2 * Math.PI)
      const spread = 7 + (radius - 7) * Math.abs(bend) ** .85
      return new T.Vector3(spread * Math.cos(turn) - 1.9 * arc,
        1256 + spread * Math.sin(turn) - 13 * arc, 126 + depth * arc - 3 * bend)
    })
    const r = fine ? .058 + rand() * .11 : 5 + rand() * 3.5
    batch.lock(path, t => r * (.4 + .66 * Math.sin(t * Math.PI)), 28, fine ? 3 : 6, .8 + rand() * 1.04, .79)
  }
}

// Short growth around the temples and at the nape, in bind millimetres.
function wisps(batch: Locks, rand: () => number) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 61; i++) {
      const s = rand() - .5, nape = i > 43, length = 26 * rand() ** 2
      const curve = nape
        ? [[53,1182,70], [46,1163,71], [40,1142,78], [36,1127,84], [35,1121-length,78]]
        : [[58,1232,4], [65,1212,6], [66,1199,5], [67,1186,8], [60,1179-length,14]]
      const twist = 8 * s, lift = rand() * 11
      const path = curve.map(([x,y,z], j) => new T.Vector3(
        side * (x + 3 * s + j * .39 * twist), y + lift * j * .25, z + twist - j * 1.1 * rand()))
      const r = .049 + rand() * .075
      batch.lock(path, t => r * (1 - t ** 1.7), 16, 3, 1.58 + rand() * 1.77)
    }
  }
}

// Very short growth in front of the combed lengths. Vary the root
// direction across the brow and catch a few loops over the top.
function softEdge(batch: Locks, rand: () => number) {
  for (const side of [-1, 1]) {
    const surface = gathered(side)
    for (let i = 0; i < 156; i++) {
      const u = rand() * .35
      const length = 1.2 + rand() ** 2 * 6.9, wind = (rand() - .5) * 14
      const path = Array.from({ length: 8 }, (_, j) => {
        const p = surface(u, j, 1.2)
        const tip = (1 - j / 7) ** 3
        p.y -= length * tip
        p.x += wind * tip + 1.8 * Math.sin(u * 39 + j * .82) * tip
        p.z -= (3.1 + rand() * .45) * tip
        return p
      })
      const r = .046 + rand() * .054
      batch.lock(path, t => r * Math.sin(t * Math.PI) ** .62, 13, 3, 1.62 + rand() * 2.33)
    }
    for (let i = 0; i < 29; i++) {
      const u = rand() * .48, lift = 1.8 + 6.9 * rand()
      const path = Array.from({ length: 14 }, (_, j) =>
        surface(u + .066 * Math.sin(j * .46), 2 * j, lift * Math.sin(j * Math.PI / 13)))
      const r = .061 + rand() * .085
      batch.lock(path, t => r * Math.sin(t * Math.PI) ** .7, 27, 3, 1.33 + rand() * 2.57)
    }
  }
}

export function bunHair(head: T.SkinnedMesh, bones: Bones) {
  const root = tiedRoots(head, bones), batch = locks(), rand = random(38025)
  crown(batch, gathered)
  loops(batch, rand)
  wisps(batch, rand)
  softEdge(batch, rand)
  const shell = new T.Mesh(batch.finish(), hairMaterial())
  shell.name = 'sweptHair'
  const band = new T.Mesh(new T.TorusGeometry(.015, .003, 8, 32), new T.MeshStandardMaterial({ color: '#232127' }))
  band.position.set(0, 1.256, .13)
  root.add(shell, band)
}
