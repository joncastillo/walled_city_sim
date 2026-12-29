import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { cartonLayers } from '../../../../components/retail/price-card'
import { canvasMap } from '../../../../materials/canvas-map'

const thickness = .0012

// A damp corner curls towards the aisle. Keep a flat strip where the bamboo bears on the back.
function cutCard(seed: number) {
  const cols = 24, rows = 12, stride = cols + 1
  const sheet = new T.PlaneGeometry(.124, .062, cols, rows)
  const p = sheet.attributes.position, r = random(861 + seed)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const across = Math.max(0, Math.abs(x) - .008) / .054
    const fold = Math.max(0, y - x - .071) / .022
    const bow = across * across * (.003 + .001 * Math.sin(y * 128 + seed))
    const cut = Math.abs(x) > .061 || Math.abs(y) > .030
    const nick = cut ? (r() - .5) * .0009 : 0
    p.setXYZ(i, x + nick + .002 * fold ** 2, y + nick - .0028 * fold ** 2, bow + .006 * fold ** 2)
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

// Origin at the centre of the front carton rim, in metres. The mounting is inferred.
export function wholeShrimpCard(seed: number) {
  const holder = new T.Group(), card = new T.Group()
  const tilt = .36, rise = .107, depth = .0014 + .0015
  card.rotation.set(0, -Math.PI / 2, 0)
  card.rotateX(-tilt)
  card.position.set(0, rise, depth).applyQuaternion(card.quaternion)
  holder.add(card)

  const { sheet, edge } = cutCard(seed)
  const [front, pulp, back] = cartonLayers('cardhagon')
  const reverse = new T.Mesh(sheet, back)
  reverse.position.z = -thickness
  card.add(new T.Mesh(sheet, front), new T.Mesh(edge, pulp), reverse)

  // Trim the bottom of the sloping stick level with the rim. Its top ends behind the pin.
  const stick = new T.BoxGeometry(.006, rise - .015, .003)
  const p = stick.attributes.position
  for (let i = 0; i < p.count; i++) {
    const foot = -rise - p.getZ(i) * Math.tan(tilt)
    p.setY(i, p.getY(i) < 0 ? foot : -.015)
  }
  stick.computeVertexNormals()
  const support = new T.Mesh(stick, splitBamboo())
  support.position.z = -depth
  card.add(support)

  const pin = new T.Mesh(new T.SphereGeometry(.0023, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#90724c', metalness: .62, roughness: .48 }))
  pin.rotation.x = Math.PI / 2
  pin.scale.y = .42
  pin.position.set(0, -.020, .0001)
  card.add(pin)
  return holder
}
