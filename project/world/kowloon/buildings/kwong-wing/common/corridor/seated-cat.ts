import * as T from 'three'
import { cat } from '../../../../../../components/animals/cat'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Local millimetres from the sitting cat's origin. The nearer paw is set back.
const paws = [[101, 35], [117, -35]] as const
const { smoothstep } = T.MathUtils

// Carry the short hairs with the skin as the weight spreads the toes on the board.
function settlePaws(geometry: T.BufferGeometry) {
  const { position, color, normal } = geometry.attributes
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 1000, y = position.getY(i) * 1000, z = position.getZ(i) * 1000
    if (y > 45 || x < 65) continue
    const [heel, centre] = paws[z > 0 ? 0 : 1]
    const side = Math.sign(centre)
    const dx = x - heel, across = z - centre
    const load = smoothstep(dx, -36, -12) * (1 - smoothstep(y, 12, 45))
    const toe = load * smoothstep(dx, 0, 23)
    const cleft = Math.exp(-(((Math.abs(across) - 5.5) / 2.3) ** 2)) * toe
    const spread = .12 * load
    const reach = 3.6 * toe - 3 * cleft - .16 * toe * Math.abs(across)
    const height = 1 - .19 * load
    position.setXYZ(i, (x + reach) / 1000, y * height / 1000,
      (z + across * spread + side * toe * 2.5) / 1000)
    // Preserve the combed normals of the guard hairs.
    n.set(normal.getX(i), normal.getY(i) / height, normal.getZ(i) / (1 + spread)).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    const dust = load * (1 - smoothstep(y, 3, 17))
    const shade = 1 - .46 * cleft
    color.setXYZ(i, color.getX(i) * shade * (1 - .11 * dust),
      color.getY(i) * shade * (1 - .19 * dust), color.getZ(i) * shade * (1 - .28 * dust))
  }
  geometry.computeBoundingSphere()
}

// One footprint for the haunches, folded hind feet and two separate forepaws.
// The board ends at +80 mm. Keep the whole shadow inside its lip.
function footprint() {
  return canvasMap(360, 220, c => {
    c.translate(180, 142)
    function patch(x: number, z: number, rx: number, rz: number, opacity: number) {
      c.save()
      c.translate(x, z)
      c.scale(rx, rz)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, '#140e09')
      fade.addColorStop(.52, '#140e09bf')
      fade.addColorStop(1, '#140e0900')
      c.fillStyle = fade
      c.globalAlpha = opacity
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    patch(-44, -10, 130, 87, .86)
    for (const [x, z] of paws) {
      patch(6, Math.sign(z) * 51, 63, 27, .68)
      patch(x, z, 48, 36, .62)
      patch(x + 5, z, 32, 23, .84)
    }
  })
}

export function seatedCat() {
  const group = cat(2, 1.4, true, true)
  for (const part of group.children) {
    if (!(part instanceof T.Mesh)) continue
    if (part.userData.contact) {
      // The shared shadow material also serves the neighbouring cat.
      part.material = part.material.clone()
      part.material.map = footprint()
      part.scale.set(.36 / .24, .22 / .15, 1)
      part.position.set(0, -.0003, -.032)
    } else if (part.material.map) {
      settlePaws(part.geometry)
    }
  }
  return group
}
