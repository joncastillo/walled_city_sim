import * as T from 'three'
import { pipePaint } from '../../../materials/service-finishes'
import type { Parts, Room } from './road-roof-kit'

// Dimensions in metres, inferred from the road-front notes. The floor bands
// project 63 mm. Keep the whole run outside them except for the wall irons.
const offset = .15
const doc = 'road-drainpipe'

export function fitStack(room: Room, x: number, z: number, floors: number[]) {
  const bottom = floors[0] + .28, top = floors[floors.length - 1] + 2.3
  const mounts = floors.flatMap(y => [y + .55, y + 1.91])
  const boxes = [
    room.box(x - .078, bottom - .14, z - .25, x + .078, top + .12, z - .072),
    ...mounts.map(y => room.box(x - .078, y - .04, z - .12, x + .078, y + .04, z))
  ]
  if (!boxes.every(room.clear)) return
  boxes.forEach(room.take)
  return { bottom, top, mounts }
}

// Sweep a single wall from the mouth of the shoe to the hopper lip and
// back down the bore. The sockets are steps in that wall.
export function drainStack(kit: Parts, x: number, z: number, run: NonNullable<ReturnType<typeof fitStack>>, paint: string, low: boolean) {
  const { bottom, top, mounts } = run
  const sides = low ? 8 : 16
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], indices: number[] = []
  const centre = z - offset
  let distance = 0
  function ring(y: number, radius: number, light: number, angle = 0, out = 0) {
    const start = positions.length / 3
    if (start) {
      const prev = positions.length - 3
      distance += Math.hypot(y - positions[prev + 1], centre - out + radius * Math.cos(angle) - positions[prev + 2])
    }
    for (let j = 0; j <= sides; j++) {
      const turn = j / sides * Math.PI * 2
      const back = Math.cos(turn) * radius
      positions.push(x + Math.sin(turn) * radius, y - back * Math.sin(angle), centre - out + back * Math.cos(angle))
      uv.push(distance / .6 + x, j / sides)
      colours.push(light, light, light)
      if (!start || j === sides) continue
      const b = start + j, a = b - sides - 1
      indices.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }

  function bend(step: number, radius: number, light: number, extension = 0) {
    const angle = step * Math.PI / 12
    const drop = .085 * Math.sin(angle) + extension * Math.cos(angle)
    const reach = .085 * (1 - Math.cos(angle)) + extension * Math.sin(angle)
    ring(bottom - drop, radius, light, angle, reach)
  }
  bend(4, .041, .8, .025)
  bend(4, .041, 1, .012)
  bend(4, .037, .75, .009)
  for (let i = 4; i >= 0; i--) bend(i, .037, 1)
  for (const y of mounts) {
    ring(y - .04, .037, .85)
    ring(y - .025, .047, .57)
    ring(y + .025, .047, .78)
    ring(y + .03, .051, 1)
    ring(y + .042, .051, 1.15)
    ring(y + .045, .037, .5)
    ring(y + .07, .037, 1)

    // The tongue ends just behind the socket. Bolt heads sit on the plate.
    kit.solid('cube', doc, [x, y, z - .01], [.134, .048, .01], '#49382c')
    kit.solid('cube', doc, [x, y, z - .059], [.022, .026, .086], '#50392b')
    if (!low) for (const side of [-1, 1]) {
      const at = x + side * .053
      kit.rod(doc, [at, y, z - .016], [at, y, z - .025], .009, '#765440', 'drum')
    }
  }
  ring(top - .05, .037, 1)
  ring(top + .03, .065, .95)
  ring(top + .077, .065, .8)
  ring(top + .08, .07, 1)
  ring(top + .095, .07, 1.2)
  ring(top + .095, .059, .72)
  ring(top + .032, .059, .33)
  ring(top - .05, .031, .1)
  for (let i = 0; i <= 4; i++) bend(i, .031, .12 + i * .055)
  bend(4, .031, .48, .025)
  bend(4, .041, .8, .025)

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, pipePaint(paint))
  mesh.userData.doc = doc
  return mesh
}
