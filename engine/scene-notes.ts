import type * as T from 'three'
import type { Occlusion } from './occlusion-cull'

// Everything the engine keeps in scene.userData, with its type. Files that never import one another talk
// through these notes, so this list is the one place that shows who tells whom what.
//
// A note that is not listed here does not compile. To add one, add a line here, or for a note that only the
// game knows, in engine/scene-notes.ts. Say who writes it and who reads it.
//
// Nothing imports this file, and it holds no code that runs. The type checker reads it because it lies in the
// engine folder. Notes on other objects (a mesh, a group, a geometry) are not typed and not listed here.
export interface SceneNotes {
  // The brightness of the picture. The game sets it from the player's place and the time of day. lens.ts reads
  // it and uses 1.5 when it is not set.
  exposure?: number
  // The game sets its player here. Actor shadows keep the body in first-person views.
  walker?: T.Object3D

  // The app sets this when the scene came as finished pieces (ready-made/).
  readyMade?: boolean
  // explore.ts gives preload-draws.ts the first walkable stretch, in metres at foot level.
  preloadRoute?: { x: number, y?: number, z: number }[]
  // main.ts sets the pause and recovery flag for explore.ts before each desktop update.
  arrivalRest?: number
  streamRecovery?: boolean

  // hide-covered.ts writes what it did in the last view, for tests and measuring tools. They set 'showCovered':
  // true draws everything, false never lets the check rest.
  coveredInfo?: { pieces: number, judged: number, hidden: number, covers: number, ms: number }
  showCovered?: boolean

  // main.ts: whether a phone draws at least two points for each of the page's. The app reads it to judge the phone's strength.
  sharpView?: boolean

  // phone-start.ts: how many meshes still wait to be sent to the graphics card, and how many it has let go of
  // again. load-zones.ts and the app read the first, to hold back other work while meshes are waiting.
  waitingMeshes?: number
  heldMeshes?: number

  // webgpu-arrivals.ts: whether a part of an object was just left out of the picture, as its shader is not built yet.
  waits?: (object: T.Object3D) => boolean

  // send-all.ts sets this for the one frame that sends every mesh to the graphics card. batch-visibility.ts
  // then leaves nothing out.
  nothingHidden?: boolean

  // batch-visibility.ts writes which of its objects cannot show in the view being drawn: marks[i] is 1 for
  // batches[i]. still-scene.ts reads it when it lists what to draw.
  leftOut?: { marks: Uint8Array, batches: T.Object3D[] }
  // still-scene.ts sets this when it hands Three.js flat lists. batch-visibility.ts then only marks an object
  // and does not switch it off. A test sets it to false to compare with the whole tree.
  flatLists?: boolean

  // For tests and measuring tools. They set the first three, batch-visibility.ts reads them:
  // do not ask the graphics card; hear of each object the card's answer leaves out, and why; hear of everything
  // a view leaves out.
  noWalls?: boolean
  onWalled?: (camera: T.Camera, mesh: T.Mesh, why: number) => void
  onHidden?: (camera: T.Camera, hidden: T.Mesh[]) => void
  // batch-visibility.ts writes these, tests and tools read them: how many objects the card's answer left out of
  // the player's view, the wet ground's strips, the card's own counts, the meshes used as cover for a camera,
  // and the box last tested for a mesh.
  walled?: number
  wallGround?: () => { readers: number, lookers: number, strips: number[][] }
  wallInfo?: Occlusion['info']
  wallCover?: Occlusion['sources']
  wallBox?: (mesh: T.Mesh) => T.Box3 | null
  // still-scene.ts writes this, tests and tools read it: counts of resting parts and listed objects.
  restInfo?: () => Record<string, number>
}

declare module 'three' {
  interface Scene { userData: SceneNotes }
}
