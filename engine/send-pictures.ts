import * as T from 'three'
import type { Slice } from './shared-shapes'
import { picturesOf, sendShape, sentToCard } from './three-internals'
import { checkWebGL } from './webgl-context'
import { isTiny } from './view-pictures'

// Sends the pictures and shapes near the player to the graphics card before they come into view.
//
// Three.js sends a picture in the frame that first shows it. The first turn on the street met 245 new ones
// at once: that frame took 0.8 s, and the next ones waited up to half a second for the card to catch up
// (2026-12-25). Here they go nearest first and a little a frame, so no single frame pays for many.
// Shared shapes (engine/shared-shapes.ts) go the same way, as climbing a stair brings a whole new floor into view.
//
// Call 'frame' once a frame of play. Call 'now' on the loading screen, after the shaders are built, as only
// then does Three.js know the pictures that a material's own shader code adds.
// 'send' returns how much went, in pixels.
type Waiting = { away: number, send: () => number }

// Milliseconds spent looking for more in one frame.
const lookMs = .5

// 'range' is in metres, and 'pixelsAFrame' is how much may go in one frame.
export function picturesAhead(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera, { range = 40, pixelsAFrame = 1e6 } = {}) {
  const eye = new T.Vector3(), place = new T.Vector3()
  // The walk over the scene: what is still to visit, and what it has found so far.
  const toVisit: T.Object3D[] = [], found = new Map<T.Texture, number>(), looked = new Set<T.Material>()
  let waiting: Waiting[] = [], nextWalk = 0
  // A shape stands for all of its meshes. Its nearest one says how near it is.
  const shapes = new Map<T.BufferGeometry, { mesh: T.Mesh, away: number }>(), shapesSent = new WeakSet<T.BufferGeometry>()

  function look(object: T.Object3D) {
    const { geometry, material } = object as T.Mesh
    if (!geometry || !material) return
    const away = placeOf(object as T.Mesh, place).distanceTo(eye)
    if (away > range) return
    const shape = (object as T.Mesh & { slice?: Slice }).slice?.shape
    if (shape && !shapesSent.has(shape) && away < (shapes.get(shape)?.away ?? Infinity)) shapes.set(shape, { mesh: object as T.Mesh, away })
    for (const one of [material].flat()) {
      if (looked.has(one)) continue
      looked.add(one)
      for (const picture of picturesOf(renderer, one)) if (!found.has(picture) && canSend(renderer, picture)) found.set(picture, away)
    }
  }

  // Goes on with the walk until 'until'. True when the whole scene has been seen.
  function walk(until: number) {
    if (!toVisit.length) {
      eye.setFromMatrixPosition(camera.matrixWorld)
      found.clear()
      looked.clear()
      shapes.clear()
      toVisit.push(scene)
    }
    do {
      const object = toVisit.pop()!
      for (const child of object.children) toVisit.push(child)
      look(object)
    } while (toVisit.length && performance.now() < until)
    if (toVisit.length) return false
    waiting = [
      ...[...found].map(([picture, away]) => ({ away, send: () => canSend(renderer, picture) ? sendPicture(renderer, picture) : 0 })),
      ...[...shapes].map(([shape, { mesh, away }]) => ({ away, send() { shapesSent.add(shape); sendShape(renderer, mesh); return pixelsOf(shape) } })),
    ].sort((a, b) => b.away - a.away)
    return true
  }

  // Sends the nearest ones, until so many pixels have gone.
  function send(pixels: number) {
    while (waiting.length && pixels > 0) pixels -= waiting.pop()!.send()
  }

  return {
    frame(now: number) {
      if (waiting.length) { send(pixelsAFrame); return }
      if (toVisit.length || now >= nextWalk) if (walk(performance.now() + lookMs)) nextWalk = now + 1000
    },
    async now(forMs: number, told?: (sent: number, of: number) => void) {
      const until = performance.now() + forMs
      checkWebGL(renderer)
      walk(Infinity)
      const of = waiting.length
      while (waiting.length && performance.now() < until) {
        checkWebGL(renderer)
        send(16 * pixelsAFrame)
        told?.(of - waiting.length, of)
        // The card works after the call returns. The next frame lets the clock see it.
        await new Promise(resolve => requestAnimationFrame(resolve))
      }
      return { pictures: of - waiting.length, of }
    },
  }
}

// As many bytes as so many pixels of a picture.
const pixelsOf = (shape: T.BufferGeometry) =>
  Object.values(shape.attributes).reduce((sum, list) => sum + list.count * list.itemSize, shape.index!.count / 2)

// Sends one picture and returns its number of pixels.
export function sendPicture(renderer: T.WebGLRenderer, picture: T.Texture) {
  const { width = 1, height = 1 } = picture.image as { width?: number, height?: number }
  renderer.initTexture(picture)
  return width * height
}

// False for a picture the card already has, one that has not arrived, and one the card draws itself.
// A tiny copy is left alone too: sending it would count as seeing it, and fetch the real picture.
export function canSend(renderer: T.WebGLRenderer, picture: T.Texture) {
  const image = picture.image as { width?: number, complete?: boolean } | null
  return picture.version > 0 && !!image?.width && image.complete !== false && !picture.isRenderTargetTexture
    && !(picture as T.VideoTexture).isVideoTexture && !isTiny(picture) && !sentToCard(renderer, picture)
}

// The middle of a mesh, as a merged mesh has its own origin far away.
function placeOf(mesh: T.Mesh, into: T.Vector3) {
  if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
  return into.copy(mesh.geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld)
}
