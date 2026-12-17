import * as T from 'three'
import { box, light, random } from '../../../../engine/objects'
import { firstY, nextFlight } from './upper/plan'
import { near, center } from './stair-plan'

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
    scene.add(fixture)
    return { glass, lamp: light(scene, [x, y - .16, z - .05], '#c2ded0', 1.7, 3.5), seed: i * 137 + 11 }
  })
  const chance = (n: number) => random(n)()
  return (time: number) => {
    for (const { glass, lamp, seed } of tubes) {
      // Long steady spells, broken by bursts of stuttering.
      const failing = chance(seed + Math.floor(time / 2.3)) < .35
      const tick = chance(seed * 3 + Math.floor(time * 17))
      const level = failing && tick < .45 ? (tick < .2 ? .06 : .4) : .93 + .07 * Math.sin(time * 41 + seed)
      lamp.intensity = 1.7 * level
      glass.color.set('#d8f2dc').multiplyScalar(.25 + 1.5 * level)
    }
  }
}
