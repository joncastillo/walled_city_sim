import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, place, wire } from '../kit'

// A ball of straw string as it comes off the winder: a squat barrel built of turns laid crosswise, a dark hollow
// in the front and a loose end trailing over the table. Its origin is the centre of the ball.
export function twineBall(g: T.Object3D, x: number, y: number, z: number) {
  const r = random(1301), ball = place(g, new T.Group(), x, y, z)
  const straw = ['#c99a3c', '#d9b05a', '#b8862c'].map(color => new T.MeshStandardMaterial({ color, roughness: .72 }))
  // The body under the turns, so no gap shows through.
  const core = new T.SphereGeometry(.062, 28, 18)
  core.scale(1, 1.02, 1)
  ball.add(new T.Mesh(core, straw[2]))
  // Each turn is a ring round the core, tilted a little from the last, in one of three straws.
  const turns: T.BufferGeometry[][] = [[], [], []]
  for (let i = 0; i < 130; i++) {
    // Most turns girdle the ball, laid crosswise; every fourth climbs over its shoulders and crown.
    const lean = (i % 2 ? 1 : -1) * (i % 4 ? .15 + r() * .4 : .7 + r() * .75), spin = i * 2.4 + r()
    const height = i % 4 ? (r() - .5) * .09 : (r() - .5) * .012, radius = Math.sqrt(Math.max(.001, .0642 ** 2 - height ** 2)) + r() * .002
    const ring = new T.TorusGeometry(radius, .0017, 4, 36)
    ring.rotateX(Math.PI / 2 + lean * (i % 4 ? .5 : 1))
    ring.rotateY(spin)
    ring.translate(0, height, 0)
    turns[i % 3].push(ring)
  }
  turns.forEach((set, i) => ball.add(new T.Mesh(mergeGeometries(set), straw[i])))
  const hollow = new T.MeshStandardMaterial({ color: '#2a1c08', roughness: 1 })
  place(ball, new T.Mesh(new T.CircleGeometry(.014, 20), hollow), 0, 0, .068)
  place(ball, new T.Mesh(new T.TorusGeometry(.0165, .004, 8, 24), straw[1]), 0, 0, .068)
  wire(g, [[x, y, z + .07], [x + .03, y - .04, z + .09], [x + .055, y - .062, z + .07], [x + .11, y - .062, z + .045], [x + .15, y - .062, z + .075]], .0018, '#d9b05a')
}
