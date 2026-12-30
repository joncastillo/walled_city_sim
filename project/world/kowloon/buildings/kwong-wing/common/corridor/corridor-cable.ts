import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { jackets } from '../../../../../../components/electrical/cable-kit'
import { canvasMap } from '../../../../../../materials/canvas-map'

// One turn around the insulation by 32 cm along it. Wrap the scuffs at
// both edges so neither the highlight nor the dirt breaks at the seam.
function skin(jacket: number) {
  const roll = random(805 + jacket)
  const map = canvasMap(128, 1024, c => {
    c.fillStyle = '#aeaca6'
    c.fillRect(0, 0, 128, 1024)
    for (let i = 0; i < 6200; i++) {
      const x = roll() * 128, y = roll() * 1024
      const length = i < 280 ? 6 + roll() ** 3 * 93 : 1 + roll() * 3
      c.fillStyle = roll() < .56 ? 'rgba(47,40,32,.23)' : 'rgba(255,242,211,.39)'
      for (const u of [x, x - 128]) {
        for (const v of [y, y - 1024]) c.fillRect(u, v, 1.6, length)
      }
    }
  })
  const rubber = jackets[jacket].clone()
  rubber.color.multiplyScalar(2.3)
  rubber.vertexColors = true
  rubber.map = rubber.bumpMap = rubber.roughnessMap = map
  rubber.roughness = .94
  rubber.bumpScale = .13
  return rubber
}

// Inferred returns into the plaster. The outer cable takes the longer
// bend past the inner one. Both drop below the lowest overhead pipe.
function turn(x: number, rest: number, z: number, direction: number) {
  const bend = x - .022
  const points = []
  for (let i = 1; i <= 14; i++) {
    const a = i * Math.PI / 28
    points.push(new T.Vector3(.022 + bend * Math.cos(a), rest - .009 * Math.sin(a) ** 2,
      z + direction * bend * Math.sin(a)))
  }
  points.push(new T.Vector3(.0005, rest - .009, z + direction * bend))
  return points
}

// Heights and offsets in metres in the rear wall frame.
export function cable(stations: number[], seat: number, x: number, radius: number, jacket: number, slack: number) {
  const roll = random(312 + jacket)
  const rest = seat + .0005 + radius
  const rings = turn(x, rest, stations[0] - .019, -1).reverse()
  for (const [i, z] of stations.entries()) {
    rings.push(new T.Vector3(x, rest, z - .019), new T.Vector3(x, rest, z + .019))
    if (i === stations.length - 1) break
    const length = stations[i + 1] - z - .038
    const sag = length * slack * (.8 + .4 * roll())
    const drift = (roll() - .5) * .012
    // Ease the first few centimetres over the lip of each seat.
    const ease = (d: number) => d < .065 ? d * d / .13 : d - .0325
    for (let j = 1; j < 32; j++) {
      const t = .5 - .5 * Math.cos(Math.PI * j / 32)
      const u = ease(length * Math.min(t, 1 - t)) / (length - .065)
      const bow = 4 * u * (1 - u)
      rings.push(new T.Vector3(x + drift * bow, rest - sag * bow, z + .019 + length * t))
    }
  }
  rings.push(...turn(x, rest, stations[stations.length - 1] + .019, 1))
  return sweep(rings, radius, jacket, stations)
}

function sweep(rings: T.Vector3[], radius: number, jacket: number, stations: number[]) {
  const sides = 16
  const geometry = new T.CylinderGeometry(radius, radius, 1, sides, rings.length - 1)
  const { position, normal, uv } = geometry.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const up = new T.Vector3(0, 1, 0)
  const last = rings.length - 1
  let distance = 0
  for (const [row, p] of rings.entries()) {
    const before = rings[Math.max(0, row - 1)]
    const after = rings[Math.min(last, row + 1)]
    distance += p.distanceTo(before)
    const tangent = after.clone().sub(before).normalize()
    const across = up.clone().cross(tangent).normalize()
    const crown = tangent.clone().cross(across)
    const gap = Math.min(...stations.map(z => Math.abs(p.z - z)))
    const contact = T.MathUtils.smoothstep(gap, .015, .048)
    for (let j = 0; j <= sides; j++) {
      const i = row * (sides + 1) + j
      const a = j * 2 * Math.PI / sides
      const n = crown.clone().multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
      position.setXYZ(i, p.x + radius * n.x, p.y + radius * n.y, p.z + radius * n.z)
      normal.setXYZ(i, n.x, n.y, n.z)
      uv.setXY(i, j / sides, distance / .32)
      const dust = Math.max(0, n.y) ** 2 * (.65 + .24 * Math.sin(distance * 19))
      const shade = 1 + dust + Math.min(0, n.y) * (1 - contact) * .55
      colors.setXYZ(i, shade, shade - dust * .12, shade - dust * .29)
    }
  }
  // CylinderGeometry duplicates the perimeter and centre for each cap.
  for (let i = rings.length * (sides + 1); i < position.count; i++) {
    const start = position.getY(i) > 0
    const p = rings[start ? 0 : last]
    position.setXYZ(i, p.x, p.y + position.getZ(i), p.z + (start ? -1 : 1) * position.getX(i))
    normal.setXYZ(i, -1, 0, 0)
    colors.setXYZ(i, .35, .35, .35)
  }
  geometry.setAttribute('color', colors)
  return new T.Mesh(geometry, skin(jacket))
}
