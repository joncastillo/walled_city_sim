import { centerAt, gate, points } from './plan'

export function roadHint(x: number, z: number, yaw: number) {
  if (z <= gate.z || z > points[0].z + 5 || Math.abs(x - centerAt(z)) > 1.36) return ''
  const aim = Math.max(gate.z, z - 4)
  const dx = centerAt(aim) - x
  const dz = aim - z
  const turn = Math.atan2(-dx, -dz) - yaw
  const direction = Math.cos(turn) < -0.5 ? 'Turn around' :
    Math.abs(Math.sin(turn)) < 0.12 ? 'Ahead' : Math.sin(turn) > 0 ? 'Bear left' : 'Bear right'
  let distance = 0
  let from = { x, z }
  for (const point of points) {
    if (point.z >= z) continue
    distance += Math.hypot(point.x - from.x, point.z - from.z)
    from = point
  }
  return 'Tung Tau Tsuen Rd / ~' + Math.ceil(distance) + ' m / ' + direction
}
