import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'
import { run, soft, type Brush } from './wear'

// Work in the upright coordinates of build/cub.py, before kit.settle leans the bike.
// One square covers 56 cm across the apron and includes the rolled edges.
const span = .56
const size = 768
const u = (z: number) => .5 + z / span
const v = (y: number) => (.83 - y) / span

export function shapeShield(geometry: T.BufferGeometry) {
  const { position, normal, uv } = geometry.attributes
  const upright = new T.Matrix4().makeRotationX(.13)
  const parked = upright.clone().invert()
  const p = new T.Vector3(), n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).applyMatrix4(upright)
    n.fromBufferAttribute(normal, i).applyMatrix4(upright)
    // A shallow return just inside each lip. Bend both skins and the roll together,
    // leaving the centre, screw seats and footboard ends in their original places.
    const across = T.MathUtils.clamp((Math.abs(p.z) - .12) / .13, 0, 1)
    const height = T.MathUtils.clamp((p.y - .34) / .38, 0, 1)
    const wing = Math.sin(Math.PI * across) ** 2
    const rise = Math.sin(Math.PI * height) ** 2
    const depth = .012
    p.x -= depth * wing * rise
    // Inverse transpose of the bend preserves the smooth normals across UV splits.
    n.y += n.x * depth * wing * Math.PI * Math.sin(2 * Math.PI * height) / .38
    n.z += n.x * depth * rise * Math.PI * Math.sin(2 * Math.PI * across) * Math.sign(p.z) / .13
    uv.setXY(i, u(p.z), v(p.y))
    p.applyMatrix4(parked)
    n.transformDirection(parked)
    position.setXYZ(i, p.x, p.y, p.z)
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}

// The same grit dulls the gloss where it collects. The positions of the four
// fasteners come from leg_shields(). Dirt and boot marks are inferred.
function surface(c: Brush, rough: boolean) {
  const r = random(193)
  c.fillStyle = rough ? '#626262' : '#e2dbc3'
  c.fillRect(0, 0, size, size)
  const film = c.createLinearGradient(0, v(.54) * size, 0, v(.28) * size)
  film.addColorStop(0, rough ? '#cccccc00' : '#846b4700')
  film.addColorStop(1, rough ? '#cccccc' : '#846b4780')
  c.fillStyle = film
  c.fillRect(0, 0, size, size)
  for (const side of [-1, 1]) {
    for (const y of [.45, .6]) {
      const x = u(side * .075) * size, top = v(y) * size
      soft(c, x, top, 24, 22, rough ? '#dcdcdc' : '#493b24', .62)
      for (let i = 0; i < 4; i++) {
        run(c, x + r() * 15 - 8, top + 6, 24 + r() * 87, 1 + r() * 4, rough ? '#ededed' : '#79603e', .18)
      }
    }
    for (let i = 0; i < 36; i++) {
      const x = u(side * (.14 + r() * .072)) * size, y = v(.34 + r() * .11) * size
      c.strokeStyle = rough ? '#eaeaea70' : '#4a40352e'
      c.lineWidth = .6 + r() * 2
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x - side * 11, y + 7, x - side * (14 + r() * 36), y + r() * 25)
      c.stroke()
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = u((r() - .5) * .48) * size, y = v(.28 + r() ** 2 * .31) * size
    const radius = .5 + r() ** 3 * 3
    c.fillStyle = rough ? '#efefef88' : '#53432e59'
    c.beginPath()
    c.ellipse(x, y, radius, radius * (1 + r()), 0, 0, Math.PI * 2)
    c.fill()
  }
}

export function shieldFinish() {
  const map = canvasMap(size, size, c => surface(c, false))
  const roughnessMap = canvasMap(size, size, c => surface(c, true))
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, envMap: streetReflection(), envMapIntensity: .7 })
}
