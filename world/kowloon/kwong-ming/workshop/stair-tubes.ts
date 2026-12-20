import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { box, light, random } from '../../../../engine/objects'
import { firstY, nextFlight } from './upper/plan'
import { near, center, rear, bend, landing } from './stair-plan'
import { hall } from './upper/plan'
import { flights } from './upper/ascent'
import { trades, tradeY } from './upper/trades'

// One tired fluorescent tube to each flight. Placements are inferred.
export function stairTubes(scene: T.Scene) {
  const storey = nextFlight.steps * nextFlight.rise, mid = (nextFlight.start + nextFlight.end) / 2
  // [x, y, z]. The ground flight carries its tube on the wall, the others under the landing above.
  const places: T.Vector3Tuple[] = [[-3.7, 3.05, near - .06],
    ...[0, 1, 2, 3, 4].map(level => [mid, firstY + level * storey + 2.6, center] as T.Vector3Tuple)]
  const tubes = places.map(([x, y, z], i) => {
    const fixture = new T.Group()
    fixture.position.set(x, y, z)
    box(fixture, [0, .035, 0], [.68, .05, .085], '#8b8d80')
    for (const s of [-1, 1]) box(fixture, [s * .315, -.012, 0], [.035, .045, .05], '#5c5d54')
    const glass = new T.MeshBasicMaterial({ color: '#d8f2dc' })
    const tube = new T.Mesh(new T.CylinderGeometry(.018, .018, .6, 10), glass)
    tube.rotation.z = Math.PI / 2
    tube.position.y = -.014
    fixture.add(tube)
    scene.add(tag(fixture, 'home-stair-tube'))
    return { glass, lamp: light(scene, [x, y - .16, z - .05], '#c2ded0', .7, 3.5), seed: i * 137 + 11 }
  })
  // Weaker tubes that stay lit at the turns. They share one lamp, moved to the turn nearest the viewer.
  const back = hall[0] - nextFlight.tread * nextFlight.steps / 2 - 1.3
  const turns: T.Vector3Tuple[] = [[-(bend + landing) / 2, firstY + 2.05, rear + .06],
    ...Array.from({ length: flights }, (_, level) => [mid, firstY + (level + .5) * storey + 2.15, back + .06] as T.Vector3Tuple)]
  const steady = new T.MeshBasicMaterial({ color: new T.Color('#cfe6d4').multiplyScalar(.5) })
  for (const [x, y, z] of turns) {
    tag(box(scene, [x, y + .03, z - .025], [.5, .045, .05], '#7d8075'), 'home-stair-night-tube')
    const tube = new T.Mesh(new T.CylinderGeometry(.015, .015, .44, 10), steady)
    tube.rotation.z = Math.PI / 2
    tube.position.set(x, y, z + .01)
    scene.add(tag(tube, 'home-stair-night-tube'))
  }
  const shared = light(scene, turns[0], '#bcd8cc', .4, 3.6)
  // One lamp serves the three upstairs rooms, kept on the floor nearest the viewer.
  const room = light(scene, [-10, tradeY(trades[0].level) + 2.1, -.6], '#e6eee4', 3.2, 6.5)
  const at = new T.Vector3(), best = new T.Vector3()
  const chance = (n: number) => random(n)()
  return (time: number, pos: T.Vector3) => {
    let nearest = Infinity
    for (const turn of turns) {
      const gap = at.set(...turn).distanceToSquared(pos)
      if (gap < nearest) { nearest = gap; best.copy(at) }
    }
    shared.position.set(best.x, best.y - .15, best.z + .2)
    const nearest3 = trades.reduce((a, b) => Math.abs(tradeY(b.level) - pos.y) < Math.abs(tradeY(a.level) - pos.y) ? b : a)
    room.position.y = tradeY(nearest3.level) + 2.1
    for (const { glass, lamp, seed } of tubes) {
      // Long steady spells, broken by bursts of stuttering.
      const failing = chance(seed + Math.floor(time / 2.3)) < .35
      const tick = chance(seed * 3 + Math.floor(time * 17))
      const level = failing && tick < .45 ? (tick < .2 ? .06 : .4) : .93 + .07 * Math.sin(time * 41 + seed)
      lamp.intensity = .7 * level
      glass.color.set('#d8f2dc').multiplyScalar(.15 + .8 * level)
    }
  }
}
