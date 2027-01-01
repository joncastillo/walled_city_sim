import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { cartonLayers } from '../../../../components/retail/price-card'
import { canvasMap } from '../../../../materials/canvas-map'

const thickness = .0012

// A damp corner curls towards the aisle. Keep a flat strip where the bamboo bears on the back.
function cutCard(seed: number) {
  const cols = 40, rows = 20, stride = cols + 1
  const sheet = new T.PlaneGeometry(.124, .062, cols, rows)
  const p = sheet.attributes.position, r = random(861 + seed)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const across = Math.max(0, Math.abs(x) - .008) / .054
    const fold = Math.max(0, y - x - .071) / .022
    const bow = across * across * (.003 + .001 * Math.sin(y * 128 + seed))
    const cut = Math.abs(x) > .061 || Math.abs(y) > .030
    const nick = cut ? (r() - .5) * .0009 : 0
    const corner = Math.abs(x) > .061 && Math.abs(y) > .030 ? .0011 : 0
    const wet = T.MathUtils.smoothstep(-y, .012, .031) * T.MathUtils.smoothstep(across, 0, .55)
    const curl = wet * (.0016 + .0008 * Math.sin(210 * x + seed) + .0004 * Math.cos(377 * x))
    p.setXYZ(i, x + nick + .002 * fold ** 2 - Math.sign(x) * corner,
      y + nick - .0028 * fold ** 2 - Math.sign(y) * corner, bow + .006 * fold ** 2 + curl)
  }
  sheet.computeVertexNormals()

  // Follow the same perimeter on both sides, with separate normals for the exposed pulp.
  const loop: number[] = []
  for (let x = 0; x < cols; x++) loop.push(rows * stride + x)
  for (let y = rows; y > 0; y--) loop.push(y * stride + cols)
  for (let x = cols; x > 0; x--) loop.push(x)
  for (let y = 0; y < rows; y++) loop.push(y * stride)
  const edge = new T.PlaneGeometry(1, 1, loop.length, 1)
  const rim = edge.attributes.position
  for (let j = 0; j <= loop.length; j++) {
    const i = loop[j % loop.length]
    rim.setXYZ(j, p.getX(i), p.getY(i), p.getZ(i))
    rim.setXYZ(j + loop.length + 1, p.getX(i), p.getY(i), p.getZ(i) - thickness)
  }
  edge.computeVertexNormals()
  return { sheet, edge }
}

let bamboo: T.MeshStandardMaterial | undefined
function splitBamboo() {
  if (bamboo) return bamboo
  const map = canvasMap(64, 256, c => {
    const r = random(293)
    c.fillStyle = '#b58c51'
    c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 120; i++) {
      c.fillStyle = i % 2 ? '#61381538' : '#ffedb633'
      c.fillRect(r() * 64, r() * 300 - 80, 1 + r(), 40 + r() * 180)
    }
  })
  return bamboo = new T.MeshStandardMaterial({ map, roughness: .76 })
}

// The painted tack is centred at (255, 25) on the 512 by 256 face.
const pinY = .031 - 25 * .062 / 256
const head = new T.LatheGeometry([
  [0, 0], [2.85, 0], [3, .13], [2.96, .28], [2.74, .39], [2.48, .42],
  [2.31, .58], [1.8, .83], [1, 1.02], [0, 1.08],
].map(([radius, height]) => new T.Vector2(radius / 1000, height / 1000)), 24)
const brass = new T.MeshStandardMaterial({ color: '#c6984e', metalness: .56, roughness: .38 })

// A folded strip grips the 5 mm carton wall. Follow its outward belly below the rim.
// Profile in mm relative to the stick foot. Leave clearance on both sides of the fold.
function rimClip() {
  const profile = new T.Shape()
  profile.moveTo(-3.87, -14)
  profile.lineTo(-3.5, -1)
  profile.quadraticCurveTo(-3.5, .55, -2.5, .55)
  profile.lineTo(2, .55)
  profile.quadraticCurveTo(3.35, .55, 3.25, -1)
  profile.lineTo(2.75, -12)
  profile.lineTo(2.2, -12)
  profile.lineTo(2.7, -1)
  profile.quadraticCurveTo(2.75, 0, 2, 0)
  profile.lineTo(-2.5, 0)
  profile.quadraticCurveTo(-2.95, 0, -2.95, -1)
  profile.lineTo(-3.32, -14)
  profile.closePath()
  const strip = new T.ExtrudeGeometry(profile, { depth: 8, curveSegments: 4, bevelEnabled: false })
  strip.translate(0, 0, -4).scale(.001, .001, .001)
  return new T.Mesh(strip, brass)
}

// Origin at the centre of the front carton rim, in metres. The mounting is inferred.
export function wholeShrimpCard(seed: number) {
  const holder = new T.Group(), card = new T.Group()
  const tilt = .36, rise = .107, depth = thickness + .00005 + .0015
  card.rotation.set(0, -Math.PI / 2, 0)
  card.rotateX(-tilt)
  card.position.set(0, rise, depth).applyQuaternion(card.quaternion)
  holder.add(card, rimClip())

  const { sheet, edge } = cutCard(seed)
  const [front, pulp, back] = cartonLayers('cardhagon')
  const reverse = new T.Mesh(sheet, back)
  reverse.position.z = -thickness
  card.add(new T.Mesh(sheet, front), new T.Mesh(edge, pulp), reverse)

  // Trim the bottom of the sloping stick level with the rim. Its top ends behind the pin.
  const stick = new T.BoxGeometry(.006, rise + pinY + .004, .003)
  const p = stick.attributes.position
  for (let i = 0; i < p.count; i++) {
    const foot = -rise + .0006 / Math.cos(tilt) - p.getZ(i) * Math.tan(tilt)
    p.setY(i, p.getY(i) < 0 ? foot : pinY + .004)
  }
  stick.computeVertexNormals()
  const support = new T.Mesh(stick, splitBamboo())
  support.position.z = -depth
  card.add(support)

  const pin = new T.Mesh(head, brass)
  pin.rotation.x = Math.PI / 2
  pin.position.set(-.124 / 512, pinY, .00003)
  card.add(pin)
  return holder
}
