import * as T from 'three'
import { checkWebGL } from './webgl-context'

// Sends a scene to the graphics card ahead of play: its pictures, its meshes and its shaders.
// Left alone, each goes the first time it comes into view, and that frame of play waits for it. On a walk
// down the lane and up one flight of stairs that was 192 MB of pictures, 187 MB of mesh numbers and over a
// hundred shaders (2026-12-24).
//
// Meant for the loading screen of a computer with a strong card, as the scene then sits in card memory at
// once. It draws frames the way the game draws, each with one more group of objects left in whatever the
// view, so the card gets exactly what play will ask of it. The objects nearest 'near' go first. When
// 'forMs' milliseconds have passed the rest is left for play to send, as before: a card that is busy with
// other work would otherwise keep the loading screen up for minutes.
//
// Build the shaders first (engine/shaders-ready.ts), or the first frame here waits for each in turn.
// 'draw' draws one frame as the game does. While scene.userData.nothingHidden is set, code that hides
// meshes for a view must leave them all in (engine/batch-visibility.ts).

// Objects sent with each frame.
const aGroup = 400

export async function sendToCard(renderer: T.WebGLRenderer, scene: T.Scene, near: T.Vector3, forMs: number,
  draw: (scene: T.Scene) => void, told?: (sent: number, of: number) => void) {
  checkWebGL(renderer)
  const began = performance.now(), { memory, programs } = renderer.info
  const had = { pictures: memory.textures, meshes: memory.geometries, shaders: programs?.length ?? 0 }
  // Three leaves out what lies outside the view. One group at a time is kept in for a frame.
  const waiting: { object: T.Object3D, away: number }[] = [], place = new T.Vector3()
  scene.traverse(object => { if (object.frustumCulled) waiting.push({ object, away: placeOf(object, place).distanceToSquared(near) }) })
  waiting.sort((a, b) => a.away - b.away)
  let sent = 0
  scene.userData.nothingHidden = true
  try {
    const stopAt = performance.now() + forMs
    while (sent < waiting.length && performance.now() < stopAt) {
      checkWebGL(renderer)
      const group = waiting.slice(sent, sent + aGroup)
      for (const { object } of group) object.frustumCulled = false
      try { draw(scene) } finally { for (const { object } of group) object.frustumCulled = true }
      sent += group.length
      told?.(sent, waiting.length)
      // The card works after the frame is handed over. Waiting for the next frame lets the clock see it.
      await new Promise(resolve => requestAnimationFrame(resolve))
    }
  } finally {
    scene.userData.nothingHidden = false
  }
  return { objects: sent, ofObjects: waiting.length, pictures: memory.textures - had.pictures, meshes: memory.geometries - had.meshes,
    shaders: (programs?.length ?? 0) - had.shaders, ms: Math.round(performance.now() - began) }
}

// Where an object is: the middle of its mesh when it has one, as a merged mesh has its own origin far away.
function placeOf(object: T.Object3D, into: T.Vector3) {
  const geometry = (object as T.Mesh).geometry as T.BufferGeometry | undefined
  if (geometry && !geometry.boundingSphere) geometry.computeBoundingSphere()
  return geometry?.boundingSphere
    ? into.copy(geometry.boundingSphere.center).applyMatrix4(object.matrixWorld)
    : into.setFromMatrixPosition(object.matrixWorld)
}
