import { MathUtils } from 'three'

// Keep the camera on the player's side of walls and ease it around corners.
export function cameraBoom(clear: (x: number, z: number) => boolean) {
  let length = -1
  function trace(x: number, z: number, yaw: number, reach: number) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw)
    let near = 0
    while (near < reach) {
      let far = Math.min(reach, near + .06)
      if (!clear(x + dx * far, z + dz * far)) {
        for (let i = 0; i < 6; i++) {
          const mid = (near + far) / 2
          if (clear(x + dx * mid, z + dz * mid)) near = mid
          else far = mid
        }
        return near
      }
      near = far
    }
    return reach
  }
  return (x: number, z: number, yaw: number, reach: number, dt: number) => {
    const limit = trace(x, z, yaw, reach)
    let goal = limit
    // Feel for walls to each side so zooming starts before the view reaches them.
    for (const angle of [-.5, -.36, -.24, -.14, -.06, .06, .14, .24, .36, .5]) {
      const side = trace(x, z, yaw + angle, reach)
      goal = Math.min(goal, MathUtils.lerp(side, limit, Math.abs(angle) / .6))
    }
    if (length < 0) length = goal
    length = Math.min(limit, MathUtils.damp(length, goal, goal < length ? 16 : 2.6, dt))
    return length
  }
}
