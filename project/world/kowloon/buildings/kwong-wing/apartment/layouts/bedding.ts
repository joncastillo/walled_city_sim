// Cotton ticking, quilt prints and checked cloth. All geometry is in metres.
import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { random } from '../../../../../../../engine/objects'
import { lightGraphics } from '../../../../../../../engine/quality'

const shades = {
  checkBlue: '#34568a', ticking: '#c8b99d', calico: '#c9c0ab', rose: '#984338',
  indigo: '#385667', jade: '#59735d', checks: '#b68a81',
}
type Print = keyof typeof shades
const fabrics = new Map<Print, T.MeshStandardMaterial>()

export function cotton(name: Print) {
  if (fabrics.has(name)) return fabrics.get(name)!
  const rand = random(name.charCodeAt(1))
  const map = canvasMap(512, 512, c => {
    c.fillStyle = shades[name]
    c.fillRect(0, 0, 512, 512)
    if (name === 'checkBlue') {
      for (let i = 0; i < 512; i += 128) {
        c.fillStyle = '#f9efdae5'
        c.fillRect(i, 0, 59, 512)
        c.fillStyle = '#e3d9c991'
        c.fillRect(0, i, 512, 55)
        c.fillRect(i + 66, 0, 4, 512)
      }
    } else if (name === 'ticking' || name === 'checks') {
      for (let x = 0; x < 512; x += 32) {
        c.fillStyle = name === 'ticking' ? '#2d475785' : '#eee1beaa'
        c.fillRect(x, 0, name === 'ticking' ? 3 : 14, 512)
        c.fillRect(x + 6, 0, 1, 512)
        if (name === 'checks') c.fillRect(0, x, 512, 14)
      }
    } else {
      // Staggered sprays of flowers printed in three passes.
      for (let j = -1; j <= 4; j++) for (let i = -1; i <= 4; i++) {
        c.save()
        c.translate(i * 128 + (j % 2 ? 64 : 0), j * 128 + 64)
        c.rotate(Math.sin(i * Math.PI + j * Math.PI / 2))
        c.fillStyle = name === 'calico' ? '#5b766b' : '#232f2c99'
        for (const side of [-1, 1]) {
          c.beginPath()
          c.ellipse(side * 30, 11, 23, 7, side * .43, 0, 2 * Math.PI)
          c.fill()
        }
        for (let k = 0; k < 13; k++) {
          c.rotate(2.4)
          const radius = 17 - k
          c.fillStyle = name === 'calico' ? '#a34440b5' : k < 6 ? '#eed7a6ab' : '#f1c29add'
          c.beginPath()
          c.ellipse(radius, 0, radius * .82, radius * .63, .7, 0, Math.PI * 2)
          c.fill()
        }
        c.fillStyle = '#a35c29'
        c.fillRect(-3, -3, 6, 6)
        c.restore()
      }
    }
    // Warp and weft, with broken threads and uneven dye.
    const img = c.getImageData(0, 0, 512, 512)
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4
      const n = 34 * (rand() - .5) + (x % 3 ? 4 : -13) + (y % 3 ? 4 : -10)
      for (let k = 0; k < 3; k++) img.data[i + k] += n
    }
    c.putImageData(img, 0, 0)
  })
  const mat = new T.MeshStandardMaterial({ map, roughness: .94, bumpMap: lightGraphics ? null : map, bumpScale: .001 })
  mat.name = name
  fabrics.set(name, mat)
  return mat
}

// A soft rectangle with piping along the seam. A flat underside rests on the support.
// Taper the corners and gather the cloth more tightly close to the stitched edge.
export function bedding(g: T.Object3D, origin: T.Vector3Tuple, size: T.Vector3Tuple, print: Print,
  kind: 'mattress' | 'quilt' | 'pillow' | 'bolt') {
  const [w, h, d] = size, soft = kind === 'pillow', folded = kind === 'quilt'
  const steps = lightGraphics ? 10 : 20
  const nx = Math.ceil(steps * Math.max(.6, w)), nz = Math.ceil(steps * Math.max(.6, d))
  const geo = new T.BoxGeometry(w, h, d, nx, 6, nz)
  const { position: p, normal, uv } = geo.attributes
  const round = Math.min(.04, h * .38)
  const limit = new T.Vector3(w / 2 - round, h / 2 - round, d / 2 - round)
  const low = limit.clone().negate()
  const v = new T.Vector3(), a = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const layer = v.y / h
    a.copy(v).clamp(low, limit)
    v.sub(a).normalize().multiplyScalar(round).add(a)
    const x = v.x * 2 / w, z = v.z * 2 / d
    const middle = (1 - x * x) * (1 - z * z)
    const top = .5 + v.y / h
    const wrinkle = Math.sin(24 * z + 3 * x) * Math.sin(21 * x + z)
    // Compressed batting along the quilting lines and a turn-under at
    // the folded edge. Keep all gathers integral to the cloth.
    const puff = folded ? Math.sin(2 * Math.PI * x) ** 2 * Math.sin(2 * Math.PI * z) ** 2 : 0
    const loft = soft ? .32 * (middle - .7) : folded ? .43 * puff - .07 : -.025
    if (kind !== 'bolt') v.y += top * h * (loft + wrinkle * (soft ? .06 : .023))
    if (folded) {
      v.x += .008 * Math.sin(5 * z + x) + .005 * wrinkle * top
      v.z += .006 * Math.sin(4 * x + 2 * z)
      v.y -= top * h * .22 * (x ** 6 + z ** 6)
    }
    v.x *= 1 - (soft ? .13 : .02) * z ** 6
    v.z *= 1 - (soft ? .1 : .018) * x ** 6
    // Side boxing is cut from a separate strip. Run its warp vertically,
    // without shearing the print over the depth of the mattress.
    const end = Math.abs(normal.getX(i)) > .5, face = Math.abs(normal.getY(i)) > .5
    if (kind === 'mattress' && Math.abs(layer) < .45) {
      const edging = Math.abs(layer) > .29 ? .005 : -.001
      if (Math.abs(x) > .94) v.x += Math.sign(v.x) * edging
      if (Math.abs(z) > .94) v.z += Math.sign(v.z) * edging
    }
    p.setXYZ(i, v.x, v.y, v.z)
    const scale = kind === 'bolt' ? .285 : .44
    uv.setXY(i, (end ? v.z : v.x) / scale, (face ? v.z : v.y) / scale)
  }
  geo.computeVertexNormals()
  const piece = new T.Mesh(geo, cotton(print))
  piece.position.set(origin[0], origin[1] + h / 2, origin[2])
  g.add(piece)
  return piece
}
