import * as T from 'three'

// How to stay on the floor: whether a spot is open, and how high the floor is there for someone coming from a height.
export type Ground = { open: (x: number, z: number, y: number) => boolean, height: (x: number, z: number, y: number) => number }

// Looks round with the mouse after a click and walks with WASD, rises and sinks with E and Q, and hurries with Shift.
// With a ground she keeps to it, stairs too, with her eyes 'eyes' metres above her feet.
// Returns a function to call each frame with the seconds that passed.
export function walkWithKeys(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, ground?: Ground, eyes = 1.4) {
  camera.rotation.order = 'YXZ'
  const held = new Set<string>()
  addEventListener('keydown', event => held.add(event.code))
  addEventListener('keyup', event => held.delete(event.code))
  canvas.addEventListener('click', () => canvas.requestPointerLock())
  addEventListener('mousemove', event => {
    if (document.pointerLockElement !== canvas) return
    camera.rotation.y -= event.movementX * .002
    camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - event.movementY * .002, -1.5, 1.5)
  })
  const push = (forward: string, back: string) => Number(held.has(forward)) - Number(held.has(back))
  return (seconds: number) => {
    const speed = held.has('ShiftLeft') ? ground ? 4 : 9 : ground ? 1.6 : 2.5, at = camera.position
    const step = new T.Vector3(push('KeyD', 'KeyA'), 0, push('KeyS', 'KeyW')).applyEuler(new T.Euler(0, camera.rotation.y, 0))
    if (!ground) return void at.addScaledVector(step.setY(push('KeyE', 'KeyQ')), speed * seconds)
    // One direction at a time, so that she slides along a wall and does not stick to it.
    const feet = at.y - eyes, x = at.x + step.x * speed * seconds, z = at.z + step.z * speed * seconds
    if (ground.open(x, at.z, feet)) at.x = x
    if (ground.open(at.x, z, feet)) at.z = z
    // Eased, or each step of a stair would jolt.
    at.y += (ground.height(at.x, at.z, feet) - feet) * Math.min(1, seconds * 12)
  }
}

// Keeps the picture as large as its place on the page.
export function fitCanvas(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, setSize: (width: number, height: number) => void) {
  if (canvas.width === canvas.clientWidth && canvas.height === canvas.clientHeight) return
  setSize(canvas.clientWidth, canvas.clientHeight)
  camera.aspect = canvas.clientWidth / canvas.clientHeight
  camera.updateProjectionMatrix()
}
