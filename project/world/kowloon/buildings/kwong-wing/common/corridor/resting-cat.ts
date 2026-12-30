import * as T from 'three'
import { cat } from '../../../../../../components/animals/cat'
import { canvasMap } from '../../../../../../materials/canvas-map'

const { smoothstep } = T.MathUtils
const bell = (v: number) => Math.exp(-v * v)

// Local millimetres. The near knee comes forward as the hind leg folds
// under the flank. Leave room for the tail along the front of the shelf.
function contour(x: number, y: number, z: number, out: T.Vector3) {
  const side = Math.sign(z)
  const flank = smoothstep(Math.abs(z), 18, 72) * smoothstep(y, 26, 64)
  const knee = x + 56 + .49 * (y - 78) - 6 * side
  const thigh = 18 * bell(knee / 49) * bell((y - 82) / 56)
  const fold = 9 * bell((knee - 56) / 20) * bell((y - 73) / 49)
  const elbow = 11 * bell((x - 73 - .31 * (y - 70)) / 32) * bell((y - 79) / 44)
  const shoulder = 8 * bell((x - 72) / 38) * bell((y - 157) / 37)
  const back = 6 * bell((x + 91) / 54) * bell((y - 160) / 47)
  // Open the narrowed gaze a little, carrying lids and catchlights together.
  const eye = smoothstep(x, 106, 125) * (1 - smoothstep(x, 182, 198))
    * smoothstep(z, 5, 28) * (1 - smoothstep(z, 58, 72))
  const lid = (y - 167) * .38 * bell((y - 167) / 15) * eye
  const paw = smoothstep(x, 112, 153) * (1 - smoothstep(y, 8, 36)) * smoothstep(Math.abs(z), 0, 10)
  const toes = bell((Math.abs(Math.abs(z) - 31) - 5.5) / 2.6) * paw
  return out.set(x + paw * (side * 4 - 3 * toes), y * (1 - .16 * paw) + shoulder + back + lid,
    z + side * flank * (thigh - fold + elbow))
}

function shape(geometry: T.BufferGeometry) {
  const { position, normal, color } = geometry.attributes
  const p = new T.Vector3(), dx = new T.Vector3(), dy = new T.Vector3(), dz = new T.Vector3()
  const basis = new T.Matrix4(), rotation = new T.Matrix3(), n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) * 1000, y = position.getY(i) * 1000, z = position.getZ(i) * 1000
    contour(x, y, z, p)
    position.setXYZ(i, p.x / 1000, p.y / 1000, p.z / 1000)
    // Transform the existing combed normals with the local slope of the skin.
    contour(x + .1, y, z, dx).sub(p)
    contour(x, y + .1, z, dy).sub(p)
    contour(x, y, z + .1, dz).sub(p)
    rotation.getNormalMatrix(basis.makeBasis(dx, dy, dz))
    n.fromBufferAttribute(normal, i).applyNormalMatrix(rotation)
    normal.setXYZ(i, n.x, n.y, n.z)

    const dust = (1 - smoothstep(y, 3, 19)) * smoothstep(x, 96, 132)
    const shade = 1 - .32 * bell((y - 42) / 20) * smoothstep(z, 38, 76)
    color.setXYZ(i, color.getX(i) * shade * (1 - .09 * dust),
      color.getY(i) * shade * (1 - .17 * dust), color.getZ(i) * shade * (1 - .25 * dust))
  }
  geometry.computeBoundingSphere()
}

// The curled tail runs well outside the shared 150 mm wide shadow.
function shelfShadow() {
  return canvasMap(416, 236, c => {
    c.translate(208, 118)
    function shade(x: number, z: number, width: number, depth: number, angle = 0) {
      c.save()
      c.translate(x, z)
      c.rotate(angle)
      c.scale(width, depth)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, '#140e09ea')
      fade.addColorStop(.55, '#140e09ad')
      fade.addColorStop(1, '#140e0900')
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    shade(-8, 0, 190, 90)
    shade(-149, 43, 48, 25, -1)
    shade(-93, 85, 78, 25, .17)
    shade(4, 93, 111, 24, -.04)
    shade(88, 80, 58, 22, -.24)
    shade(128, 31, 47, 26)
    shade(137, -31, 47, 26)
  })
}

export function restingCat() {
  const group = cat(1, .6, false, true)
  for (const part of group.children) {
    if (!(part instanceof T.Mesh)) continue
    if (part.userData.contact) {
      part.material = part.material.clone()
      part.material.map = shelfShadow()
      part.scale.set(.416 / .36, .236 / .15, 1)
      part.position.y = -.0003
    } else {
      shape(part.geometry)
    }
  }
  return group
}
