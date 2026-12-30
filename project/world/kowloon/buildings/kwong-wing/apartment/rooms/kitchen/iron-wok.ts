import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { tier } from '../../../../../../../../engine/quality'
import { metal } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// Provisional 1C twin-ear wok. Keep the old footprint and the flat seat
// over the 77 mm burner ring. Coordinates in metres from the burner top.
const radius = (t: number) => .078 + .066 * t * (1.55 - .55 * t)
const thickness = .0016

export function ironWok(g: T.Group, x: number, y: number, z: number) {
  const low = tier === 'low'
  const steps = low ? 10 : 18
  const wall = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    return new T.Vector2(radius(t), .084 * t * t)
  })
  const profile = [
    new T.Vector2(0, 0), ...wall,
    new T.Vector2(.1448, .0846), new T.Vector2(.145, .0856),
    new T.Vector2(.1446, .0866), new T.Vector2(.1437, .087),
    new T.Vector2(.1428, .0866),
    ...wall.slice().reverse().map(p => new T.Vector2(p.x - thickness, p.y + thickness)),
    new T.Vector2(0, thickness),
  ]
  const shell = new T.LatheGeometry(profile, low ? 64 : 96)
  const { position, uv } = shell.attributes
  const colors = new Float32Array(3 * position.count)
  // Map across the pan so scouring strokes cross the centre without a pole.
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    // Give the steep sides extra space to keep oil spots round near the lip.
    const scale = (1 + 3.5 * position.getY(i)) / .39
    uv.setXY(i, .5 + position.getX(i) * scale, .5 + position.getZ(i) * scale)
    const row = i % profile.length
    if (row < wall.length + 1) tint.setRGB(.42, .34, .28)
    else tint.setScalar(1)
    tint.toArray(colors, 3 * i)
  }
  shell.setAttribute('color', new T.BufferAttribute(colors, 3))
  const pan = new T.Mesh(shell, seasoning())
  pan.name = 'Seasoned wok'
  pan.position.set(x, y + .0002, z)
  g.add(pan)

  const ear = loop(low)
  const head = rivet()
  const fittings = [ear, head, head.clone().rotateY(2 * earAngle)]
  const pair = mergeGeometries([...fittings, ...fittings.map(p => p.clone().rotateY(Math.PI))])
  const grips = new T.Mesh(pair, metal('#544e43'))
  grips.name = 'Wok grips and rivets'
  grips.position.copy(pan.position)
  g.add(grips)
}

const earAngle = .3
const mount = .066

function loop(low: boolean) {
  const depth = Math.sin(earAngle) * radius(Math.sqrt(mount / .084))
  const path = new T.CatmullRomCurve3([
    new T.Vector3(.133, mount, -depth), new T.Vector3(.158, .078, -.041),
    new T.Vector3(.179, .091, -.03), new T.Vector3(.182, .093, 0),
    new T.Vector3(.179, .091, .03), new T.Vector3(.158, .078, .041),
    new T.Vector3(.133, mount, depth),
  ])
  const segments = low ? 16 : 32
  const sides = low ? 8 : 12
  const tube = new T.TubeGeometry(path, segments, .005, sides)
  const p = tube.attributes.position
  // Flare each foot and fit its end to the sloping outside of the bowl.
  for (const row of [0, segments]) {
    const centre = path.getPointAt(row / segments)
    for (let j = 0; j <= sides; j++) {
      const i = row * (sides + 1) + j
      const y = centre.y + 1.45 * (p.getY(i) - centre.y)
      const z = centre.z + 1.45 * (p.getZ(i) - centre.z)
      const r = radius(Math.sqrt(y / .084)) + .0002
      p.setXYZ(i, Math.sqrt(r * r - z * z), y, z)
    }
  }
  tube.computeVertexNormals()
  return tube
}

function rivet() {
  // Dome facing the centre. Follow the inner wall around the base.
  const head = new T.LatheGeometry([
    new T.Vector2(.0056, 0), new T.Vector2(.0054, .001),
    new T.Vector2(.004, .002), new T.Vector2(0, .0026),
  ], 16).rotateX(-Math.PI / 2)
  const p = head.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = mount + p.getY(i)
    const r = radius(Math.sqrt((y - thickness) / .084)) - thickness
    p.setXYZ(i, p.getX(i), y, Math.sqrt(r * r - p.getX(i) ** 2) + p.getZ(i) - .00075)
  }
  head.computeVertexNormals()
  return head.rotateY(Math.PI / 2 - earAngle)
}

// Follow cooking-things: brown-grey wear under the shovel and dark oil
// up the sides. The bright turned lip is part of the shell.
function seasoning() {
  const paint = (rough: boolean) => canvasMap(512, 512, c => {
    const r = random(771)
    c.translate(256, 256)
    const band = c.createRadialGradient(0, 0, 0, 0, 0, 250)
    for (const [at, colour, roughness] of [
      [0, '#776e62', '#888888'], [.44, '#635448', '#717171'], [.64, '#42342a', '#575757'],
      [.83, '#28231f', '#707070'], [.96, '#392a21', '#979797'], [.975, '#8f8577', '#696969'],
      [1, '#c0b7a3', '#555555'],
    ] as const) band.addColorStop(at, rough ? roughness : colour)
    c.fillStyle = band
    c.fillRect(-256, -256, 512, 512)
    for (let i = 0; i < 6800; i++) {
      const a = r() * Math.PI * 2, d = 241 * Math.sqrt(r())
      const size = .3 + 3.1 * r() ** 6
      c.beginPath()
      c.arc(d * Math.cos(a), d * Math.sin(a), size, 0, Math.PI * 2)
      c.fillStyle = rough ? '#29292945' : i % 3 ? '#160e082a' : '#bb6a2924'
      c.fill()
    }
    for (let i = 0; i < 950; i++) {
      const a = r() * Math.PI * 2
      c.beginPath()
      c.arc(70 * r() - 35, 55 * r() - 30, 20 + r() * 158, a, a + .06 + r() ** 3)
      c.strokeStyle = rough ? '#e3e3e34a' : i % 4 ? '#e2d6bf2c' : '#1c191639'
      c.lineWidth = .3 + .7 * r()
      c.stroke()
    }
  })
  const map = paint(false), roughnessMap = paint(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map, roughnessMap, roughness: 1, metalness: .38, vertexColors: true, bumpMap: map, bumpScale: .00009,
  })
}
