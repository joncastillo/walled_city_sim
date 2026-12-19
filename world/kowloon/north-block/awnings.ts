import { random } from '../../../engine/objects'
import { alleyBMetres, alleyWidth } from './plan'

// Tin and board sheets over alley B. Position, length along the lane, tilt and height, so the build and the clearance
// checks read the same data. The 3.0 to 4.2 m height sits inside the headroom of the 2.9 m gallery (route evidence in
// docs/map-block.md).
export const awnings = (() => {
  const ar = random(66), alley = alleyBMetres, out: { x: number, z: number, y: number, depth: number, yaw: number, tilt: number, color: number }[] = []
  for (let i = 0; i < 9; i++) {
    const k = Math.floor(ar() * (alley.length - 1)), t = ar()
    const [ax, az] = alley[k], [bx, bz] = alley[k + 1]
    const depth = 1.2 + ar() * 1.4, tilt = (ar() - .5) * .12, y = 3.0 + ar() * 1.2
    out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y, depth, yaw: Math.atan2(bx - ax, bz - az), tilt, color: i % 4 })
  }
  return out
})()
export const awningWidth = alleyWidth + .5
