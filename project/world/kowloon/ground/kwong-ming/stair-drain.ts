import * as T from 'three'
import { random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Metres in the stair window bay. The offset follows the old run behind the sacks.
const lower = -.312, upper = -.24, depth = .062, radius = .017
const wall = .0045

export function clearOfSocket({ x, z }: T.Vector3, size: number) {
  return Math.hypot(x - lower, z - depth) > .027 + size
}

export function sackClearance(x: number, y: number) {
  const pipe = T.MathUtils.lerp(lower, upper, T.MathUtils.clamp((y - 1.18) / .24, 0, 1))
  return Math.abs(x - pipe) < .038 ? depth + radius + .012 : .036
}

// The long texture axis follows the tube from the damp foot to the wall return.
function enamel() {
  const r = random(138)
  const map = canvasMap(1024, 96, c => {
    c.fillStyle = '#b7b6aa'
    c.fillRect(0, 0, 1024, 96)
    const damp = c.createLinearGradient(0, 0, 140, 0)
    damp.addColorStop(0, 'rgba(42,36,19,.8)')
    damp.addColorStop(1, 'rgba(58,54,27,0)')
    c.fillStyle = damp
    c.fillRect(0, 0, 140, 96)
    for (let i = 0; i < 650; i++) {
      c.fillStyle = i % 3 ? 'rgba(65,53,31,.09)' : 'rgba(255,248,219,.12)'
      c.fillRect(r() * 1024, r() * 96, 2 + r() ** 3 * 110, .5 + r() * 2)
    }
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = i % 4 ? 'rgba(45,39,27,.38)' : 'rgba(151,86,38,.6)'
      c.fillRect(r() ** 2 * 1024, r() * 96, .5 + r() ** 3 * 3, .6 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .18, roughness: .63 })
}

// A single bent strip, including the two feet against the plaster.
function strap(o: T.Group, x: number, y: number, iron: T.Material, rust: T.Material) {
  const inner = radius + .0005, outer = inner + .0025
  const strip = new T.Shape()
  strip.moveTo(-.038, wall)
  strip.lineTo(-inner, wall)
  strip.lineTo(-inner, depth)
  strip.absarc(0, depth, inner, Math.PI, 0, true)
  strip.lineTo(inner, wall)
  strip.lineTo(.038, wall)
  strip.lineTo(.038, wall + .003)
  strip.lineTo(outer, wall + .003)
  strip.lineTo(outer, depth)
  strip.absarc(0, depth, outer, 0, Math.PI, false)
  strip.lineTo(-outer, wall + .003)
  strip.lineTo(-.038, wall + .003)
  strip.closePath()
  const band = new T.ExtrudeGeometry(strip, { depth: .021, bevelEnabled: false, curveSegments: 10 })
  band.rotateX(Math.PI / 2).translate(x, y + .0105, 0)
  o.add(new T.Mesh(band, iron))
  for (const side of [-1, 1]) {
    const at = x + side * .029
    rod(o, [at, y, wall + .0032], [at, y, wall + .0047], .007, iron, 16)
    rod(o, [at, y, wall + .0049], [at, y, wall + .01], .005, rust, 6)
  }
}

// Hollow sockets with a rolled lip. The upper bend stands clear of the crossing conduit.
export function stairDrain(o: T.Group) {
  const iron = new T.MeshStandardMaterial({ color: '#595b4a', roughness: .69, metalness: .36 })
  const rust = new T.MeshStandardMaterial({ color: '#79462b', roughness: .86 })
  const path = new T.CurvePath<T.Vector3>()
  let last = new T.Vector3(lower, .006, depth)
  function run(x: number, y: number, z = depth, via?: T.Vector3) {
    const end = new T.Vector3(x, y, z)
    path.add(via ? new T.QuadraticBezierCurve3(last, via, end) : new T.LineCurve3(last, end))
    last = end
  }
  run(lower, 1.14)
  run(lower + .012, 1.22, depth, new T.Vector3(lower, 1.18, depth))
  run(upper - .012, 1.38)
  run(upper, 1.46, depth, new T.Vector3(upper, 1.42, depth))
  run(upper, 1.79)
  run(upper, 1.91, .088, new T.Vector3(upper, 1.86, depth))
  run(upper, 2.01, .114, new T.Vector3(upper, 1.96, .114))
  run(upper, 2.12, .114)
  run(upper, 2.19, .044, new T.Vector3(upper, 2.19, .114))
  run(upper, 2.19, wall)
  o.add(new T.Mesh(new T.TubeGeometry(path, 160, radius, 20), enamel()))
  // The sill cable starts at the right edge of this strap, 70 mm below the window.
  strap(o, lower, .68 - .07, iron, rust)
  strap(o, upper, 1.72, iron, rust)

  const profile = [[.0175, 0], [.026, 0], [.026, .007], [.022, .01], [.022, .025],
    [.0235, .026], [.0235, .032], [.021, .034], [.0175, .034], [.0175, 0]]
  const socket = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 24)
  const foot = new T.Mesh(socket, iron), head = new T.Mesh(socket, iron)
  foot.position.set(lower, .005, depth)
  head.rotation.x = Math.PI / 2
  head.position.set(upper, 2.19, wall)
  o.add(foot, head)
}
