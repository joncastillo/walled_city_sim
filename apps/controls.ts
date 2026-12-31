import * as T from 'three'

export function controls(canvas: HTMLCanvasElement, initialYaw = 0, initialPitch = .21, firstPerson = () => false) {
  const held = new Set<string>()
  const stick = new T.Vector2()
  let yaw = initialYaw,
    pitch = initialPitch
  let turn = yaw, tilt = pitch, wasFirst = firstPerson()
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Delete' || e.code === 'PageDown') {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      e.preventDefault()
    }
    held.add(e.code)
  })
  window.addEventListener('keyup', (e) => held.delete(e.code))
  window.addEventListener('blur', () => {
    held.clear()
    stick.set(0, 0)
  })
  const pad = document.querySelector<HTMLElement>('#pad')!
  function drag(e: PointerEvent) {
    const b = pad.getBoundingClientRect()
    stick
      .set(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2)
      .divideScalar(b.width / 2)
      .clampLength(0, 1)
    pad.style.setProperty('--x', stick.x * 30 + 'px')
    pad.style.setProperty('--y', stick.y * 30 + 'px')
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    drag(e)
  }
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) drag(e)
  }
  pad.onlostpointercapture = () => {
    stick.set(0, 0)
    pad.removeAttribute('style')
  }
  // Use CSS coordinates. Some touch browsers report zero movementX/Y.
  const view = { sensitivity: 1 }
  let lookId = -1, lastX = 0, lastY = 0
  canvas.onpointerdown = (e) => {
    if (canvas.hasAttribute('data-orbit')) return
    canvas.setPointerCapture(e.pointerId)
    lookId = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== lookId || canvas.hasAttribute('data-orbit') || !canvas.hasPointerCapture(e.pointerId)) return
    yaw -= (e.clientX - lastX) * .012 * view.sensitivity
    pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * .008 * view.sensitivity, -1.18, firstPerson() ? 1.35 : .49)
    lastX = e.clientX
    lastY = e.clientY
  }
  const pressed = (...keys: string[]) => Number(keys.some((k) => held.has(k)))
  const read = (dt: number) => {
    yaw += dt * 3.7 * (pressed('KeyQ', 'Delete') - pressed('KeyE', 'PageDown'))
    // Pointer events and frames arrive at different rates.
    const first = firstPerson()
    if (wasFirst && !first) tilt = pitch = Math.min(pitch, .49)
    wasFirst = first
    turn = T.MathUtils.damp(turn, yaw, 26, dt)
    tilt = T.MathUtils.damp(tilt, pitch, 26, dt)
    const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
    const z = pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp')
    const direction = new T.Vector3(x + stick.x, 0, z + stick.y)
    direction.clampLength(0, 1).applyAxisAngle(new T.Vector3(0, 1, 0), turn)
    const running = stick.lengthSq() >= .9 ** 2 || !!pressed('ShiftLeft', 'ShiftRight')
    return { direction, yaw: turn, pitch: tilt, running }
  }
  // Faces a new way at once, for a jump to another place.
  return Object.assign(read, { view, face(toYaw: number, toPitch = .21) {
    yaw = turn = toYaw
    pitch = tilt = toPitch
  } })
}
