import type * as T from 'three'

// Draws each mirror just before the view that shows it, rather than in the middle of that view.
//
// Three.js draws a mirror when it comes to it, halfway through the view. The mirror's picture then has its own list
// of lights, and Three.js checks every material again in both, in every frame. What is hidden is worked out again
// too. On 2026-12-26 the salon mirror cost the alley a fifth of each frame in this way.
//
// Nothing is known of a view before it starts, so a mirror that a view showed is drawn ahead of the next one. In the
// first frame that shows it, it is drawn halfway, as Three.js does. The picture is the same either way.
type Mirror = T.Mesh
type Draw = (renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) => void

const draws = new WeakMap<Mirror, Draw>()
// The mirrors that a camera's last view showed, and those already drawn for the view it is drawing now.
const shown = new Map<Mirror, T.Camera>(), ready = new Map<Mirror, T.Camera>()

// Call it once the mirror's own onBeforeRender is final. That step draws the reflection.
// batchVisibility does so for every mirror pane, so a new mirror needs nothing of its own.
export function drawAhead(mirror: Mirror) {
  if (draws.has(mirror)) return
  const reflect = mirror.onBeforeRender
  const draw: Draw = (renderer, scene, camera) => {
    // The view has just placed every object. Do not walk the whole scene a second time.
    const placing = scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate = false
    try {
      reflect.call(mirror, renderer, scene, camera, mirror.geometry, mirror.material as T.Material, null as unknown as T.Group)
    } finally { scene.matrixWorldAutoUpdate = placing }
  }
  draws.set(mirror, draw)
  mirror.onBeforeRender = (renderer, scene, camera) => {
    if (ready.get(mirror) !== camera) draw(renderer, scene as T.Scene, camera)
    ready.delete(mirror)
    shown.set(mirror, camera)
  }
}

// The step before each view. Set it up once for a scene, before batchVisibility (README.md, Draw hooks).
export function mirrorsAhead(scene: T.Scene) {
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    const [renderer, , camera] = args
    // A picture drawn for this camera's last view is old, even when that view did not come to show it.
    for (const [mirror, by] of ready) if (by === camera) ready.delete(mirror)
    for (const [mirror, by] of [...shown]) {
      if (by !== camera) continue
      shown.delete(mirror)
      if (!inPlace(mirror, scene)) continue
      draws.get(mirror)!(renderer, scene, camera)
      ready.set(mirror, camera)
    }
    before.apply(this, args)
  }
}

function inPlace(mirror: Mirror, scene: T.Scene) {
  let part: T.Object3D | null = mirror
  while (part && part !== scene && part.visible) part = part.parent
  return part === scene
}
