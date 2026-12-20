import * as T from 'three'

// Only a stationary primary press is a tap. Dragging belongs to the camera.
export function objectTap(canvas: HTMLCanvasElement, camera: T.Camera,
  pick: (ray: T.Raycaster) => (() => void) | undefined) {
  const ray = new T.Raycaster()
  let down: PointerEvent | undefined
  function target(e: PointerEvent) {
    if (canvas.hasAttribute('data-orbit')) return
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(
      2 * (e.clientX - r.left) / r.width - 1,
      1 - 2 * (e.clientY - r.top) / r.height,
    ), camera)
    return pick(ray)
  }
  canvas.addEventListener('pointerdown', e => {
    down = e.isPrimary && e.button === 0 ? e : undefined
  })
  const moved = (e: PointerEvent) => !down || down.pointerId !== e.pointerId ||
    Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > 7
  let hovered = 0
  canvas.addEventListener('pointermove', e => {
    if (moved(e)) down = undefined
    // Picking walks the whole scene, so hovering asks only now and then.
    if (e.timeStamp - hovered < 150) return
    hovered = e.timeStamp
    canvas.style.cursor = !e.buttons && target(e) ? 'pointer' : ''
  })
  canvas.addEventListener('pointercancel', () => { down = undefined })
  canvas.addEventListener('pointerup', e => {
    if (!moved(e)) target(e)?.()
    down = undefined
  })
}
