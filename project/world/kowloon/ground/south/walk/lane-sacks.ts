import * as T from 'three'
import { random, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { mesh } from './lane-goods-kit'

// Width, offset along the wall, yaw, settled height and offset out from the wall (metres and radians).
const layers = [
  [.66, .065, .085, .165, -.02],
  [.75, -.014, -.02, .175, -.012],
  [.73, .03, .06, .16, -.014],
  [.72, -.035, .03, .155, -.024],
  [.64, -.07, -.11, .19, -.006],
]

function cloth() {
  const r = random(691)
  const map = canvasMap(512, 512, c => {
    c.fillStyle = '#c4bdac'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 420; i++) {
      const x = r() * 512, y = r() * 512, radius = 2 + r() ** 2 * 52
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, i % 3 ? '#593f241c' : '#fffef439')
      stain.addColorStop(1, '#917d6200')
      // Wrap stains across the edges of the repeating cloth.
      c.save()
      c.fillStyle = stain
      for (const dx of [0, x < 256 ? 512 : -512]) for (const dy of [0, y < 256 ? 512 : -512]) {
        if (dx && Math.abs(x - 256) + radius < 256 || dy && Math.abs(y - 256) + radius < 256) continue
        c.setTransform(1, 0, 0, 1, dx, dy)
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
      c.restore()
    }
  })
  // Keep the thread relief independent of stains and the larger scale of the colour map.
  const yarn = canvasMap(128, 128, c => {
    c.fillStyle = '#737373'
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) {
      const across = (x + y) % 8 === 0
      c.fillStyle = r() < .3 ? '#a0a0a0' : '#bcbcbc'
      c.fillRect(x, y, across ? 4 : 3, across ? 3 : 4)
    }
  })
  yarn.colorSpace = T.NoColorSpace
  yarn.repeat.set(6, 6)
  return new T.MeshStandardMaterial({ map, bumpMap: yarn, bumpScale: .22, roughness: .94, vertexColors: true })
}

const smooth = T.MathUtils.smoothstep
const depth = .38
const hemDrop = (q: number, i: number) => -.016 + .007 * Math.sin(6 * q + i) + .009 * q * q

// Neighbours share a sloping contact plane in stack coordinates, even when turned differently.
const slope = [0, -.025, .018, .035, -.028, -.048]
function settled(i: number, x: number, y: number, z: number) {
  const [, offset, yaw, height] = layers[i]
  const along = offset + x * Math.cos(yaw) + z * Math.sin(yaw)
  return y + along * T.MathUtils.lerp(slope[i], slope[i + 1], y / height + .5)
}

function filledSack(i: number) {
  const [width, , , height] = layers[i]
  const shape = new T.BoxGeometry(2, 2, 2, 48, 12, 28)
  const { position, uv, normal } = shape.attributes
  const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const loose = i === layers.length - 1
  for (let k = 0; k < position.count; k++) {
    const u = position.getX(k), v = position.getY(k), q = position.getZ(k)
    const end = smooth(Math.abs(u), .72, .97)
    const edge = smooth(Math.abs(q), .7, 1)
    // The load bears on a broad flat patch. Keep the two faces inside their own layer.
    const tuck = Math.sin(22 * u + 3 * q + 2 * v + i) * Math.sin(8 * q - 3 * v + i)
    const crown = loose && v > 0 ? .012 * (1 - Math.cos(4 * u + q + i) * Math.cos(4 * q)) : 0
    const half = height / 2 - crown - edge * (.019 + .004 * tuck)
    const lip = .005 + .003 * smooth(Math.abs(u), .96, 1)
    const y = v * T.MathUtils.lerp(half, lip, end) + end * hemDrop(q, i)
    // Diagonal tension folds fan out from the sewn ends into the rounded belly.
    const pinch = smooth(Math.abs(u), .25, .88) * (1 - end)
    const fold = Math.sin(35 * u + 4 * v + 2 * Math.sin(5 * v + i) + i)
    const ripple = .005 * tuck + pinch * (.006 * fold - .009 * Math.max(0, -fold) ** 4)
    const x = u * width / 2 + (1 - end) * .006 * Math.sin(5 * q + i)
    const z = q * (depth / 2 - .015 * v ** 6 - .018 * end + (1 - end) * ripple)
    position.setXYZ(k, x, settled(i, x, y, z), z)

    // Project each panel along its own grain, including the thin end gussets.
    const s = normal.getX(k) ? z : x
    const t = normal.getY(k) ? z : y
    uv.setXY(k, s / .48 + .21 * i, t / .48 + .37 * i)
    const damp = i ? 0 : 1 - smooth(y + height / 2, .015, .076 + .016 * Math.sin(21 * u + q))
    const shade = 1 - .09 * Math.sin(i * 2) - .18 * end - .24 * Math.abs(v) ** 4 * (loose && v > 0 ? 0 : 1)
    tint.setXYZ(k, shade * (1 - .42 * damp), shade * (1 - .49 * damp), shade * (1 - .57 * damp))
  }
  shape.setAttribute('color', tint)
  shape.computeVertexNormals()
  return shape
}

export function stackSacks(g: T.Group) {
  const fabric = cloth()
  const thread = new T.MeshStandardMaterial({ color: '#856646', roughness: .97 })
  let base = .001
  for (const [i, [width, x, turn, height, z]] of layers.entries()) {
    const sack = mesh(g, filledSack(i), fabric, x, base + height / 2, z)
    sack.rotation.y = turn
    for (const side of [-1, 1]) {
      const stitches = Array.from({ length: 33 }, (_, k): [number, number, number] => {
        const q = (k - 16) / 20
        const x = side * (width / 2 + .0013), z = q * (depth / 2 - .018)
        return [x, settled(i, x, hemDrop(q, i) + (k % 2 ? .002 : -.002), z), z]
      })
      wire(sack, stitches, .0011, thread)
    }
    base += height + .0006
  }
}
