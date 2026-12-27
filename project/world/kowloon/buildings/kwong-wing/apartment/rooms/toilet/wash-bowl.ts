import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { rolledBasin } from '../../../../../../../components/plumbing/wash-fittings/index'

let finish: T.MeshPhongMaterial

// Map height follows distance along the profile, from the underside at
// the bottom of the image to the waste at the top. Keep one map for 1/F.
function basinChina() {
  if (finish) return finish
  const map = canvasMap(512, 256, c => {
    const r = random(85)
    const color = c.createLinearGradient(0, 0, 0, 256)
    color.addColorStop(0, '#87785c')
    color.addColorStop(.06, '#b6a88a')
    color.addColorStop(.17, '#d7cfb9')
    color.addColorStop(.51, '#ded9c8')
    color.addColorStop(.65, '#cac3ae')
    color.addColorStop(1, '#aa9f84')
    c.fillStyle = color
    c.fillRect(0, 0, 512, 256)
    // Small runs in the glaze collect under the lip. The waves meet
    // at the seam of the turned profile.
    for (let x = 0; x < 512; x++) {
      const a = Math.PI * x / 256
      const h = 15 + 4 * Math.sin(5 * a) + 3 * Math.sin(9 * a)
      const run = c.createLinearGradient(0, 138, 0, 138 + h)
      run.addColorStop(0, '#6a48243b')
      run.addColorStop(1, '#8a715000')
      c.fillStyle = run
      c.fillRect(x, 138, 1, h)
    }
    // The shoes sit on opposite meridians. Carry the stain across
    // the UV seam and rotate the finish only in half turns.
    for (const x of [0, 256, 512]) {
      c.save()
      c.translate(x, 219)
      c.scale(3, 1)
      const rust = c.createRadialGradient(0, 0, 2, 0, 0, 15)
      rust.addColorStop(0, '#6243269a')
      rust.addColorStop(.55, '#92502e49')
      rust.addColorStop(1, '#87573100')
      c.fillStyle = rust
      c.fillRect(-15, -15, 30, 30)
      c.restore()
    }
    for (let i = 0; i < 2100; i++) {
      c.fillStyle = i % 2 ? '#8b795220' : '#fffbe222'
      c.fillRect(r() * 512, 9 + r() * 232, r() * 2, r() * 1.1)
    }
    for (let i = 0; i < 750; i++) {
      const x = r() * 512
      const y = 13 + Math.sin(x * Math.PI / 64) + r() ** 3 * 11
      c.fillStyle = '#69432522'
      c.fillRect(x, y, r() * 8, 1)
    }
    for (const [x, y] of [[42, 124], [46, 124], [183, 128], [360, 121]]) {
      for (let i = 0; i < 24; i++) {
        c.fillStyle = '#70523c31'
        c.fillRect(x + r() * 4, y + r() * 2, r() * 1.6, r())
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  finish = new T.MeshPhongMaterial({ map, shininess: 47, specular: '#766f5d' })
  return finish
}

export function washBowl(g: T.Group, x: number, y: number, z: number, bay: number) {
  const first = g.children.length
  rolledBasin(g, x, y, z, false, bay)
  const bowl = g.children[first] as T.Mesh<T.LatheGeometry>
  const { points: original, segments } = bowl.geometry.parameters
  // The pressed curve starts outside the support shoes, tangent to
  // the bottom and the near-vertical wall at the rolled lip.
  const shoulder = new T.CubicBezierCurve(original[1], new T.Vector2(.128, -.139),
    new T.Vector2(.136, -.085), original[4])
  const points = [original[0], ...shoulder.getPoints(10), ...original.slice(5)]
  const profile = new T.LatheGeometry(points, segments * 2)
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]))
  const uv = profile.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) + bay / 2, lengths[i % points.length] / lengths[lengths.length - 1])
  bowl.geometry.dispose()
  bowl.geometry = profile
  bowl.material = basinChina()
}
