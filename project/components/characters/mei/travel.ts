import * as T from 'three'

// Move along the requested line. A sharp reversal spends its first few
// frames turning in place. Releasing the controls or opening a card stops
// translation immediately, so no momentum carries Mei through a doorway.
export function travel(model: T.Object3D) {
  const step = new T.Vector3(), start = new T.Vector3(), actual = new T.Vector3()
  let speed = 0, requested = 0
  return (direction: T.Vector3, dt: number, running: boolean, climbing: boolean) => {
    const amount = direction.length()
    if (!amount || dt <= 0) {
      speed = requested = 0
      return step.set(0, 0, 0)
    }
    // The collision pass can remove one or both components of the step.
    // Face along a wall while sliding past it and accelerate afresh after a stop.
    actual.subVectors(model.position, start).setY(0)
    const distance = actual.length()
    if (requested && distance < 1e-6) speed = 0
    const slide = distance < requested * .999 && actual.dot(direction) > .3 * distance * amount
    const facing = slide ? actual : direction
    const target = Math.atan2(-facing.x, -facing.z)
    start.copy(model.position)
    const delta = target - model.rotation.y
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    const limit = (running ? 11 : 13) * dt
    model.rotation.y += T.MathUtils.clamp(turn * (1 - Math.exp(-dt * 19)), -limit, limit)
    const pace = climbing ? 1.04 : running ? 3.367 : 1.35
    const alignment = T.MathUtils.smoothstep(Math.cos(target - model.rotation.y), .14, .94)
    const wanted = amount * pace
    speed += T.MathUtils.clamp(wanted - speed, -12 * dt, (running ? 9 : 7) * dt)
    speed = Math.min(speed, (climbing ? wanted : 3.367) * alignment)
    requested = dt * speed
    return step.copy(direction).multiplyScalar(requested / amount)
  }
}
