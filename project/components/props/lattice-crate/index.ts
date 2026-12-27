import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// A moulded plastic crate with slotted sides, a thick rim and ribbed corners. Metres, stands on y = 0.
const skins = new Map<string, T.MeshStandardMaterial>()
function plastic(tone: string) {
  let made = skins.get(tone)
  if (made) return made
  const map = canvasMap(256, 256, c => {
    const r = random(504)
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    // Scratches pale the plastic and grime collects in blots.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? 'rgba(20,14,8,.2)' : 'rgba(240,230,214,.2)'
      c.fillRect(r() * 256, r() * 256, 1 + r() * r() * 26, 1 + r() * 2)
    }
  })
  made = new T.MeshStandardMaterial({ map, roughness: .46 })
  skins.set(tone, made)
  return made
}

function wall(width: number, height: number, thick: number) {
  const shape = new T.Shape()
  shape.moveTo(-width / 2, 0); shape.lineTo(width / 2, 0); shape.lineTo(width / 2, height); shape.lineTo(-width / 2, height)
  const columns = Math.max(2, Math.round(width / .065)), pitch = (width - .04) / columns
  const rows = height > .24 ? 3 : 2, tall = (height - .055) / rows
  for (let i = 0; i < columns; i++) for (let k = 0; k < rows; k++) {
    const x = -width / 2 + .02 + i * pitch + .008, y = .022 + k * tall, w = pitch - .016, h = tall - .014, c = Math.min(w, h) * .25
    const hole = new T.Path()
    hole.moveTo(x + c, y); hole.lineTo(x + w - c, y); hole.quadraticCurveTo(x + w, y, x + w, y + c)
    hole.lineTo(x + w, y + h - c); hole.quadraticCurveTo(x + w, y + h, x + w - c, y + h)
    hole.lineTo(x + c, y + h); hole.quadraticCurveTo(x, y + h, x, y + h - c)
    hole.lineTo(x, y + c); hole.quadraticCurveTo(x, y, x + c, y)
    shape.holes.push(hole)
  }
  const geometry = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 3 })
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3)
  return geometry.translate(0, 0, -thick / 2)
}

export function latticeCrate(width: number, height: number, depth: number, tone: string) {
  const g = new T.Group(), skin = plastic(tone), thick = .008
  const add = (geometry: T.BufferGeometry, x: number, y: number, z: number, yaw = 0) => {
    const mesh = new T.Mesh(geometry, skin)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    g.add(mesh)
  }
  // The long walls stop inside the short ones, so no two faces share a plane.
  const long = wall(width - .032, height - .012, thick), short = wall(depth - .014, height - .012, thick)
  for (const s of [-1, 1]) {
    add(long, 0, .006, s * (depth / 2 - .01))
    add(short, s * (width / 2 - .011), .006, 0, Math.PI / 2)
    add(new RoundedBoxGeometry(width, .018, .022, 2, .006), 0, height - .009, s * (depth / 2 - .011))
    add(new RoundedBoxGeometry(.022, .016, depth - .046, 2, .005), s * (width / 2 - .011), height - .011, 0)
    for (const t of [-1, 1]) add(new RoundedBoxGeometry(.024, height - .022, .024, 2, .006), s * (width / 2 - .015), height / 2 - .006, t * (depth / 2 - .015))
  }
  add(new T.BoxGeometry(width - .034, .008, depth - .032), 0, .009, 0)
  return g
}
