import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { plain } from '../worn-kit'

function rind() {
  const r = random(391)
  const map = canvasMap(256, 128, c => {
    c.fillStyle = '#de831e'
    c.fillRect(0, 0, 256, 128)
    // Uneven ripening at the stem, brown rubs and the pits in the skin.
    const green = c.createLinearGradient(0, 0, 0, 38)
    green.addColorStop(0, '#85821ed0')
    green.addColorStop(1, '#95932b00')
    c.fillStyle = green
    c.fillRect(0, 0, 256, 38)
    for (let i = 0; i < 30; i++) {
      const x = 20 + r() * 216, y = r() * 128, size = 2 + r() * 17
      const spot = c.createRadialGradient(x, y, 0, x, y, size)
      spot.addColorStop(0, i % 4 ? '#ffc94766' : '#74351988')
      spot.addColorStop(1, '#ab531000')
      c.fillStyle = spot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 5500; i++) {
      c.fillStyle = i % 3 ? '#7a371636' : '#ffdc8552'
      c.fillRect(r() * 256, r() * 128, .5 + r(), .8)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00042, roughness: .54, vertexColors: true })
}

let peel: T.MeshStandardMaterial | undefined

// Keep each orange inside a 30 mm radius, including the recessed stem.
function orange(tint: number) {
  const shape = new T.SphereGeometry(1, 24, 16), at = shape.attributes.position
  const colours = [], colour = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    const dimple = Math.abs(y) ** 38
    const radius = .03 - .0004 * (1 + Math.sin(5 * a + y)) * y * y
    at.setXYZ(i, x * radius, y * (.0295 - .004 * dimple), z * radius)
    colour.setRGB(.9 + .1 * tint, .76 + .4 * tint, .85)
    if (y > .97) colour.setRGB(.26, .42, .28)
    colour.multiplyScalar((.91 + .09 * y) * (1 - .48 * dimple))
    colours.push(colour.r, colour.g, colour.b)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shape.computeVertexNormals()
  return new T.Mesh(shape, peel ??= rind())
}

// Height above the gather and half spans in mm. The middle pair lies across the other two.
const rows = [
  [0, 11, 11], [3, 32, 18], [11, 56, 31], [26, 64, 40], [41, 66, 47],
  [56, 62, 56], [72, 54, 64], [87, 53, 65], [102, 59, 60], [117, 65, 51],
  [132, 65, 44], [147, 60, 37], [163, 51, 32], [181, 41, 26],
  [199, 31, 21], [217, 21, 16], [232, 12, 12], [240, 9, 9],
]

// Sample every crossing even where the diamonds shorten near the gathers.
class NetPath extends T.CatmullRomCurve3 {
  getPointAt(t: number, target?: T.Vector3) {
    return this.getPoint(t, target)
  }

  getTangentAt(t: number, target?: T.Vector3) {
    return this.getTangent(t, target)
  }
}

// Cut both ends flush against the binding.
function strand(points: T.Vector3[], steps: number, radius: number) {
  const cord = new T.TubeGeometry(new NetPath(points), steps, radius, 5)
  const at = cord.attributes.position
  for (let i = 0; i < 6; i++) {
    at.setY(i, points[0].y)
    at.setY(at.count - 1 - i, points[points.length - 1].y)
  }
  return cord
}

// The string bag hangs from a nail at the origin. Keep the same drop on short and long loops.
export function netBag(neck: number, turn: number) {
  const g = new T.Group(), r = random(Math.round(turn * 997) + 3), z = .085
  const basket = new T.Group()
  basket.position.set(0, neck - .24, z)
  basket.rotation.y = .32 * Math.sin(turn)
  g.add(basket)
  for (let row = 0; row < 3; row++) for (const side of [-1, 1]) {
    const fruit = orange(r()), offset = side * .0302
    fruit.position.set(row === 1 ? 0 : offset, .0353 + row * .0426, row === 1 ? offset : 0)
    fruit.rotation.set(r() * 3, r() * 6, r() * 3)
    basket.add(fruit)
  }

  // Pass alternately over and under the crossing thread at each row of diamonds.
  const thread = plain('#963f2f', .89), faded = plain('#ad553e', .93)
  const step = Math.PI / 10
  for (const way of [-1, 1]) for (let i = 0; i < 10; i++) {
    const path = rows.map(([h, w, d], k) => {
      const a = (2 * i + way * (k === 0 ? .44 : k)) * step
      // Under the fruit the cords cross on a near-horizontal surface.
      const lift = k === 0 ? 0 : way * (k % 2 ? 1.35 : -1.35)
      const out = k === 1 ? 0 : lift
      const down = k === 1 ? lift : k === 2 ? lift * .8 : 0
      return new T.Vector3(Math.cos(a) * (w + out), h - down, Math.sin(a) * (d + out)).multiplyScalar(.001)
    })
    const cord = strand(path, (rows.length - 1) * 3, .0009)
    basket.add(new T.Mesh(cord, i % 3 ? thread : faded))
  }

  // Two turns of binding close each end of the net.
  const profile = [[0, 0], [13.5, 0], [14, 1.5], [13, 3], [14, 4.5], [13, 6], [0, 6]]
  const binding = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x * .001, y * .001)), 20)
  for (const side of [-1, 1]) {
    const tie = new T.Mesh(side < 0 ? binding.clone() : binding, thread)
    if (side < 0) tie.rotation.x = Math.PI
    else tie.position.y = .24
    basket.add(tie)
  }

  const loop = [new T.Vector3(-.009, neck + .006, z)]
  for (let i = 0; i <= 8; i++) {
    const a = i * Math.PI / 8
    loop.push(new T.Vector3(-.007 * Math.cos(a), .005 + .007 * Math.sin(a), .034))
  }
  loop.push(new T.Vector3(.009, neck + .006, z))
  g.add(new T.Mesh(strand(loop, 30, .0027), thread))
  return g
}
