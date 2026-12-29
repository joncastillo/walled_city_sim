import * as T from 'three'
import { asWater } from '../../../materials/water'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Metres from the pail axis and foot. Keep both polygons in phase so the water follows each facet.
const sides = 48
const yaw = 8 * Math.PI * 2 / sides
const offset = .047
const level = .222
const cupBase = .19
const lip = .066
const cupRadius = (h: number) => .055 + (h - .008) * .009 / .056
const wallRadius = (h: number) => .12 + (h - .026) * .035 / .272

// Two little upturns catch light at the edges. The middle stays level and the hollow scoop stays dry.
export function pailWater(wall: string, rim: string, immersion: number) {
  const rings = [
    [cupRadius(level + .0015 - cupBase + immersion) + .0001, .0015, -offset],
    [cupRadius(level - cupBase + immersion) + .001, .0004, -offset],
    [cupRadius(level - cupBase + immersion) + .003, 0, -offset],
    [wallRadius(level) - .003, 0, 0],
    [wallRadius(level) - .001, .0004, 0],
    [wallRadius(level + .0015) - .0001, .0015, 0],
  ]
  const geo = new T.RingGeometry(0, 1, sides, rings.length - 1)
  rings.forEach(([radius, rise, centre], j) => {
    for (let i = 0; i <= sides; i++) {
      const a = i * Math.PI * 2 / sides
      geo.attributes.position.setXYZ(j * (sides + 1) + i,
        Math.sin(a) * radius + centre * Math.sin(yaw), rise, Math.cos(a) * radius + centre * Math.cos(yaw))
    }
  })
  geo.computeVertexNormals()
  const water = new T.Mesh(geo)
  const cup = new T.Vector4(-offset * Math.sin(yaw), -offset * Math.cos(yaw),
    cupRadius(level - cupBase + immersion), cupBase + .078 - immersion - level)
  asWater(water, { depth: level - .016, freeboard: .3062 - level, wall, rim, cup })
  water.position.y = level
  return water
}

// Scrubbed plastic, palest on the rolled edge. Both faces of the cup use height for v.
function bluePlastic() {
  const map = canvasMap(512, 128, c => {
    const r = random(71)
    const fade = c.createLinearGradient(0, 0, 0, 128)
    fade.addColorStop(0, '#739cbb')
    fade.addColorStop(.08, '#426f9c')
    fade.addColorStop(1, '#325e87')
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 450; i++) {
      const x = r() * 512, y = r() ** 2 * 128
      c.strokeStyle = i % 3 ? 'rgba(222,239,245,.23)' : 'rgba(10,27,39,.16)'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 16, y + r() * 6 - 3)
      c.stroke()
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, roughness: .32, userData: { fresh: true } })
}

// A flat paddle with a punched hanging hole. Shear it uphill so its base butts against
// the vertical band of the lip and its underside bears on the crown of the pail.
function paddle(immersion: number) {
  const shape = new T.Shape()
  shape.moveTo(-.013, .001)
  shape.lineTo(-.009, .13)
  shape.lineTo(-.014, .176)
  shape.absarc(0, .176, .014, Math.PI, 0, true)
  shape.lineTo(.009, .13)
  shape.lineTo(.013, .001)
  shape.closePath()
  const hole = new T.Path()
  hole.absarc(0, .176, .006, 0, Math.PI * 2)
  shape.holes.push(hole)
  const geo = new T.ExtrudeGeometry(shape, {
    depth: .005, bevelThickness: .001, bevelSize: .001, bevelSegments: 3, curveSegments: 12,
  })
  const pos = geo.attributes.position, uv = geo.attributes.uv
  const slope = (.3057 - (cupBase - immersion + .069)) / (.1573 + offset - lip)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), run = pos.getY(i), depth = pos.getZ(i)
    pos.setXYZ(i, x, .075 - depth + slope * run, lip + run)
    uv.setXY(i, run * 2.5, .53 + x * 12)
  }
  geo.computeVertexNormals()
  return geo
}

let finish: T.MeshStandardMaterial | undefined

export function dipper(immersion: number) {
  const plastic = finish ??= bluePlastic()
  const section = [
    [0, 0], [.046, 0], [.051, .002], [.055, .008], [.064, .064], [lip, .068], [lip, .076],
    [.065, .0775], [.063, .078], [.061, .077], [.0605, .074], [.06, .064], [.051, .012],
    [.047, .007], [.042, .005], [0, .005],
  ]
  const geo = new T.LatheGeometry(section.map(([r, h]) => new T.Vector2(r, h)), sides)
  for (let i = 0; i < geo.attributes.position.count; i++) geo.attributes.uv.setY(i, geo.attributes.position.getY(i) / .078)
  const cup = new T.Mesh(geo, plastic)
  cup.add(new T.Mesh(paddle(immersion), plastic))
  cup.rotation.y = yaw
  cup.position.set(-offset * Math.sin(yaw), cupBase - immersion, -offset * Math.cos(yaw))
  return cup
}
