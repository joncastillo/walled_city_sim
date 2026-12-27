// A red silk knot with a bound tassel. The origin is where its cord is tied on; it hangs down -Y in the XY plane.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let silks: T.MeshStandardMaterial[] | undefined
// Twisted floss: fine slanting strands. The second tone has faded where the light reaches it.
function silk() {
  return silks ??= ['#b0261a', '#963022'].map((tone, n) => {
    const map = canvasMap(64, 64, c => {
      const r = random(143 + n)
      c.fillStyle = tone
      c.fillRect(0, 0, 64, 64)
      c.lineWidth = 2
      for (let i = -64; i < 64; i += 5) {
        c.strokeStyle = i % 2 ? '#4a080460' : '#ff9a7a48'
        c.beginPath()
        c.moveTo(i, 0)
        c.lineTo(i + 64, 64)
        c.stroke()
      }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = '#2a140c38'
        c.fillRect(r() * 64, r() * 64, 1 + r() * 2, 1)
      }
    })
    map.repeat.set(6, 1)
    return new T.MeshStandardMaterial({ map, roughness: .62 })
  })
}

function tube(points: number[][], radius: number, segments = points.length * 4, sides = 5) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), segments, radius, sides)
}

// A length of the same silk cord through the given points.
export const silkCord = (points: number[][], radius: number) => new T.Mesh(tube(points, radius, points.length * 8), silk()[0])

export function knotTassel(band: T.Material, seed = 19) {
  const g = new T.Group(), [bright, faded] = silk(), r = random(seed), cord = .0013

  // The knot: four cords each way, woven over and under, with a bight turned at every edge, stood on its corner.
  const lanes = [-.0075, -.0026, .0026, .0075], edge = .0108, weave: T.BufferGeometry[] = []
  for (const way of [0, 1]) {
    const at = (along: number, across: number, z: number) => way ? [across, along, z] : [along, across, z]
    for (const [j, lane] of lanes.entries()) {
      const over = (k: number) => ((j + k + way) % 2 ? 1 : -1) * .0012
      weave.push(tube([at(-edge, lane, 0), ...lanes.map((x, k) => at(x, lane, over(k))), at(edge, lane, 0)], cord, 24))
    }
    for (const end of [-1, 1]) for (const j of [0, 2]) {
      const [a, b] = [lanes[j], lanes[j + 1]]
      // A bead of cord closes each joint between a run and its bight.
      for (const lane of [a, b]) weave.push(new T.SphereGeometry(cord * 1.04, 6, 4).translate(...at(end * edge, lane, 0) as [number, number, number]))
      weave.push(tube([at(end * edge, a, 0), at(end * (edge + .0028), (a * 3 + b) / 4, 0), at(end * (edge + .0028), (a + b * 3) / 4, 0), at(end * edge, b, 0)], cord, 12))
    }
  }
  // The two long ears at the side corners, and the doubled cord it hangs by.
  const knot = new T.Mesh(mergeGeometries(weave), bright)
  knot.position.y = -.044
  knot.rotation.z = Math.PI / 4
  g.add(knot)
  for (const s of [-1, 1]) {
    g.add(new T.Mesh(tube([[s * .012, -.042, 0], [s * .025, -.038, 0], [s * .029, -.046, 0], [s * .022, -.05, 0], [s * .012, -.046, 0]], cord), bright))
    g.add(new T.Mesh(tube([[s * .0015, 0, 0], [s * .0016, -.012, .0006], [s * .0008, -.033, 0]], cord), bright))
  }
  g.add(new T.Mesh(tube([[0, -.055, 0], [0, -.069, 0]], .0018, 4), bright))

  // The bound head: a domed cap over the threads, wrapped with metal thread.
  const cap = [[.0015, -.066], [.0052, -.0685], [.0068, -.073], [.0064, -.082], [.0058, -.0845]]
  g.add(new T.Mesh(new T.LatheGeometry(cap.map(([x, y]) => new T.Vector2(x, y)).reverse(), 20), bright))
  for (const y of [-.0755, -.0775, -.0795]) {
    const wrap = new T.Mesh(new T.TorusGeometry(.0067, .00095, 5, 20), band)
    wrap.position.y = y
    wrap.rotation.x = Math.PI / 2
    g.add(wrap)
  }

  // The threads fall from the head, flare and hang in uneven clumps, each with its own kink and length. A few have
  // worked loose and stand away from the rest.
  const threads: T.BufferGeometry[][] = [[], []], count = 170
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, d = Math.sqrt((i + .5) / count), clump = 1 + .28 * Math.sin(a * 3 + 1)
    const loose = i % 43 === 7 ? 1.35 + r() * .4 : 1
    const x = Math.cos(a) * d, z = Math.sin(a) * d, spread = .0105 * clump * loose
    const foot = -.148 - r() * r() * .016 - (i % 31 ? 0 : .007), kink = () => (r() - .5) * .0022
    threads[i % 4 ? 0 : 1].push(tube([[x * .005, -.081, z * .005], [x * .0075, -.096, z * .007],
      [x * spread * .8 + kink(), -.115, z * spread * .65 + kink()], [x * spread + kink(), -.133, z * spread * .7 + kink()],
      [x * spread * 1.04 + kink() * 2, foot, z * spread * .72 + kink()]], .00036, 9, 3))
  }
  for (const [i, set] of threads.entries()) g.add(new T.Mesh(mergeGeometries(set), i ? faded : bright))
  return g
}
