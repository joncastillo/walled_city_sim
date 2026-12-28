import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { basinWaste } from './basin-waste'
import { rolledBasin } from '../../../../../../../components/plumbing/wash-fittings/index'

const finishes = new Map<boolean, T.MeshPhongMaterial>()

// Broken patches of scale follow the outside edge of the metal seat.
function wasteScale(c: CanvasRenderingContext2D) {
  const r = random(79)
  for (let i = 0; i < 180; i++) {
    const u = r() * 512
    const a = u * Math.PI / 256
    const spread = 5 + 3 * Math.sin(3 * a) + 2 * Math.cos(7 * a)
    const v = 8 + r() ** 2 * spread
    const size = 2 + r() * 10
    for (const x of [u, u < 256 ? u + 512 : u - 512]) {
      if (x < -size || x > 512 + size) continue
      c.save()
      c.translate(x, v)
      c.scale(size, size * .23)
      const patch = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      patch.addColorStop(0, i % 4 ? '#76421932' : '#f8ebc653')
      patch.addColorStop(1, '#86582800')
      c.fillStyle = patch
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  }
}

// Map height follows distance along the profile, from the underside at
// the bottom of the image to the waste at the top. Keep one map for 1/F.
function basinChina(open = false) {
  const finish = finishes.get(open)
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
    if (open) wasteScale(c)
    else for (let i = 0; i < 750; i++) {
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
  const china = new T.MeshPhongMaterial({
    map, shininess: 47, specular: open ? '#aca797' : '#766f5d', specularMap: open ? map : null,
  })
  finishes.set(open, china)
  return china
}

// Inferred 1A section in mm. Leave 1 mm to the wall and a flat
// bearing surface over both shoes. The last edge seats the waste.
function openBowl(g: T.Group, x: number, y: number, z: number) {
  const section = [
    [18.5, -116.9], [66, -116.9], [78, -116], [88, -113], [96, -108],
    [102, -101], [107, -90], [111, -74], [114, -52], [117, -6],
    [118, -2], [120, 0], [133, 0], [136, .6], [138, 2], [139, 4.5],
    [138.8, 7], [137.4, 9], [135, 10.5], [131, 11], [117, 10],
    [113, 9], [110, 6], [108, 1], [107, -6], [103, -53],
    [100, -73], [96, -86], [91, -94], [84, -99], [75, -102],
    [61, -104], [29, -107], [26, -108], [18.5, -108], [18.5, -116.9],
  ]
  const points = section.map(([r, h]) => new T.Vector2(r / 1000, h / 1000))
  const bowl = new T.Mesh(glazedProfile(points, 64, 0), basinChina(true))
  bowl.name = 'Rolled basin and rim'
  bowl.position.set(x, y, z)
  g.add(bowl)
  basinWaste(g, x, y, z)
}

export function washBowl(g: T.Group, x: number, y: number, z: number, bay: number) {
  if (bay === 0) return openBowl(g, x, y, z)
  const first = g.children.length
  rolledBasin(g, x, y, z, false, bay)
  const bowl = g.children[first] as T.Mesh<T.LatheGeometry>
  const { points: original, segments } = bowl.geometry.parameters
  // The pressed curve starts outside the support shoes, tangent to
  // the bottom and the near-vertical wall at the rolled lip.
  const shoulder = new T.CubicBezierCurve(original[1], new T.Vector2(.128, -.139),
    new T.Vector2(.136, -.085), original[4])
  const points = [original[0], ...shoulder.getPoints(10), ...original.slice(5)]
  bowl.geometry.dispose()
  bowl.geometry = glazedProfile(points, segments * 2, bay)
  bowl.material = basinChina()
}

function glazedProfile(points: T.Vector2[], segments: number, bay: number) {
  const profile = new T.LatheGeometry(points, segments)
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]))
  const uv = profile.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) + bay / 2, lengths[i % points.length] / lengths[lengths.length - 1])
  return profile
}
