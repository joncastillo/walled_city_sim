import * as T from 'three'
import { checkWebGL } from './webgl-context'
import { shaderWords } from './shader-words'
import { allShaders, shadersOf, standIn, type Shader } from './three-internals'

// Builds every shader a scene needs before play, and waits until the graphics card has finished them.
//
// Three's own compileAsync works out the shader of every mesh, though thousands of meshes share a few hundred
// shaders, and while it waits it asks the graphics process about every material every 10 ms. Here one object
// stands for all that are drawn alike, and a shader is asked about only once the shaders made before it are
// ready. That halves the work on the page and gives a count to show.
//
// It does not shorten the wait much. On 2026-12-24 the street had 766 shaders and the graphics driver needed
// about 95 s to build them, whatever the order they were handed over in. A second visit in the same browser
// profile waited as long as the first (101 s after 102 s): the browser keeps none of them. A shorter wait needs
// fewer shaders on the loading screen, for example only those of the area the player starts in: of about 800,
// 177 have a user within 10 m of the opening spot and 403 within 15 m. Of the 228 lit shader bodies only 3 are
// Three's own; the others carry wear, damp, soil and dust code added by the materials.

// What decides an object's shader besides its material: its class (plain, skinned, drawn in many copies),
// the lists of numbers its geometry carries and whether it takes shadows.
export function drawnLike(object: T.Mesh) {
  const { attributes, morphAttributes } = object.geometry
  const lists = Object.keys(attributes).sort().map(name => name + attributes[name].itemSize)
  const shapes = Object.entries(morphAttributes).map(([name, list]) => name + (list?.length ?? 0)).sort()
  const copies = object as T.Mesh as T.InstancedMesh
  return [object.type, object.receiveShadow, !!copies.isInstancedMesh, !!copies.instanceColor, !!copies.morphTexture, ...lists, ...shapes].join()
}

// Three.js turns each reflection picture into a blurred one when the first material that wears it is compiled. It
// draws that at once with shaders of its own, which wait behind every shader handed over before: the page
// stood still for 15 s in the street and for 30 s more in the far road (2026-12-25). So hand over one wearer of
// each reflection picture before anything else. 'seen' keeps the pictures that have had theirs.
export function firstToReflect(object: T.Object3D, seen: Set<T.Texture>) {
  let first = false
  for (const material of [(object as T.Mesh).material].flat()) {
    const { envMap } = material as T.MeshStandardMaterial
    if (!envMap || seen.has(envMap)) continue
    seen.add(envMap)
    first = true
  }
  return first
}

// One object for each pair of material and way of drawing it. Those that must go first are at the start.
function oneOfEach(scene: T.Object3D, wanted: (object: T.Object3D) => boolean = () => true) {
  const chosen: T.Object3D[] = [], first: T.Object3D[] = [], seen = new Set<string>(), reflections = new Set<T.Texture>()
  scene.traverse(object => {
    const drawn = object as T.Mesh
    if (!drawn.material || !drawn.geometry || !wanted(object)) return
    const like = drawnLike(drawn)
    let fresh = false
    for (const material of [drawn.material].flat()) {
      const pair = material.uuid + like
      if (seen.has(pair)) continue
      seen.add(pair)
      fresh = true
    }
    // Three would go on into the object's children, and count a lamp among them twice.
    if (fresh) (firstToReflect(object, reflections) ? first : chosen).push(standIn(object))
  })
  return [...first, ...chosen]
}

// 'target' is what the scene is drawn into, as a shader depends on it. 'told' hears how many shaders are
// ready and what the next one is for, for a loading screen. Resolves with the number of shaders.
// 'wanted' says which objects count, where not all have to be ready (a phone builds four or five shaders a second).
export async function shadersReady(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera,
  target: T.WebGLRenderTarget | null = null, told?: (ready: number, of: number, what: string) => void,
  wanted?: (object: T.Object3D) => boolean, pause?: () => Promise<void>) {
  // A list for Three to walk. The objects stay where they are in the scene.
  checkWebGL(renderer)
  const kinds = new T.Group()
  const chosen = oneOfEach(scene, wanted)
  function compile(group: T.Object3D[]) {
    kinds.children = group
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    try { renderer.compile(kinds, camera, scene) } finally { renderer.setRenderTarget(before) }
  }
  if (pause) {
    for (let offset = 0; offset < chosen.length; offset += 6) {
      await pause()
      checkWebGL(renderer)
      compile(chosen.slice(offset, offset + 6))
    }
  } else compile(chosen)
  checkWebGL(renderer)
  // The card builds them side by side, roughly in the order they were made.
  // Those of objects that arrive meanwhile (engine/arrivals.ts) come after these and are not waited for.
  const shaders = [...allShaders(renderer)]
  const words = new Map<unknown, string>()
  if (told) for (const object of chosen) for (const material of [(object as T.Mesh).material].flat()) {
    for (const shader of shadersOf(renderer, material)) if (!words.has(shader)) words.set(shader, shaderWords(object, material))
  }
  let ready = 0
  for (;;) {
    checkWebGL(renderer)
    // One that nothing uses any more has been thrown away, and would never be ready.
    while (ready < shaders.length && (!shaders[ready].usedTimes || shaders[ready].isReady())) ready++
    told?.(ready, shaders.length, words.get(shaders[Math.min(ready, shaders.length - 1)]) ?? '')
    if (ready === shaders.length) break
    await new Promise(resolve => setTimeout(resolve, 30))
  }
  await readSettings(shaders, 12, renderer)
  return ready
}

// The page reads a shader's settings from the card at its first use. In play each question waits behind what the card is
// drawing: at the alley corner 60 of them held one frame on Mid for 1.9 of its 2.5 s (2026-12-27). Now the card is idle.
export async function readSettings(shaders: Iterable<Shader>, sliceMs = 12, renderer?: T.WebGLRenderer) {
  let from = performance.now()
  for (const shader of shaders) {
    if (renderer) checkWebGL(renderer)
    if (!shader.usedTimes) continue
    shader.getUniforms()
    if (performance.now() - from < sliceMs) continue
    await new Promise(resolve => setTimeout(resolve))
    from = performance.now()
  }
}
