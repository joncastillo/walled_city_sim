import * as T from 'three'
import { exportWorld } from './page.ts'
import { lanePools } from './lane-pools.ts'
import { lightsOf } from './lights.ts'
import { measureTones, tones } from './shader-tone.ts'
import { wingLampList } from './wing-lamps.ts'

export async function lighting() {
  const address = '/engine/lighting/area-light.ts'
  const { allAreaLight } = await import(/* @vite-ignore */ address)
  await allAreaLight(true)
  const root: T.Object3D = (window as Any).sceneEntities('scene').next().value.node
  const { lamps, sun } = lightsOf(root)
  return { lamps: [...lamps, ...wingLampList()], sun }
}

// Runs inside the game page that host.mjs keeps open. export.mjs sends this file there and calls 'run'.
type Request = { cell: number, around?: { x: number, z: number, radius: number }, start: string, saveTo: string }
type Any = Record<string, any>

// How high the ground is under a spot, found by looking down from head height. Zero when nothing is hit.
function groundAt(root: T.Object3D, x: number, z: number) {
  try {
    const down = new T.Raycaster(new T.Vector3(x, 1.7, z), new T.Vector3(0, -1, 0), 0, 6)
    const hit = down.intersectObject(root, true).find(one => (one.object as Any).isMesh)
    return hit ? hit.point.y : 0
  } catch {
    return 0
  }
}

export async function run({ cell, around, start, saveTo }: Request) {
  const page = window as Any, root: T.Object3D = page.sceneEntities('scene').next().value.node
  const notes: string[] = []
  page.__chunkNotes = notes
  const save = async (name: string, bytes: Uint8Array) => {
    const answer = await fetch(saveTo + '?name=' + encodeURIComponent(name), { method: 'POST', body: new Blob([bytes as BlobPart]) })
    if (!answer.ok) throw Error('Could not save ' + name)
  }
  // The game's own list of places to start from. Its address is kept in a variable so the bundler leaves it alone.
  const address = '/world/kowloon/starts.ts', { starts } = await import(/* @vite-ignore */ address)
  const spot = starts[start]
  if (!spot) throw Error('No start called ' + start)
  // Use the game's module instance so the export waits for the maps attached to this scene.
  const lighting = '/engine/lighting/area-light.ts'
  const { allAreaLight } = await import(/* @vite-ignore */ lighting)
  await allAreaLight(true)
  const documentary = '/game/documentary/index.ts'
  const { writtenNarrations } = await import(/* @vite-ignore */ documentary)
  const noise = '/materials/patina.ts', { patina } = await import(/* @vite-ignore */ noise)
  const pools = lanePools(root, patina)
  root.add(pools)
  // Nobody watches this page, and each frame the game draws would take memory that the export needs.
  await page.kowloonView?.renderer?.setAnimationLoop(null)
  await measureTones(root, page.kowloonView?.renderer, line => notes.push(line), around)
  const world = await exportWorld(root, { cell, save, around, read: id => writtenNarrations(id, 'en'), note: line => notes.push(line) })
    .finally(() => root.remove(pools))
  // For a look at what was corrected: the finishes that would have come out furthest from their colour.
  page.__chunkTones = [...tones].map(([m, tone]) => [m.name, ...tone])
  return { ...world, lamps: [...world.lamps, ...wingLampList()], start: { at: [spot.x, groundAt(root, spot.x, spot.z), spot.z], yaw: spot.yaw ?? 0 } }
}
