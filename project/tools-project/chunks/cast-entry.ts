// Runs in the game's page while it plays. Records people where they stand, moving as the game moves them, one GLB each.
// For clients that cannot run the game's own movement code. See cast.mjs.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { asText, writable } from './people-file'

export type Box = { min: number[], max: number[] }

// Everyone whose middle is in the box, in metres, but not the player. A person inside another, such as a child who is
// carried, comes with the other.
function everyone(scene: T.Object3D, { min, max }: Box) {
  const found: T.Object3D[] = [], room = new T.Box3(new T.Vector3(...min), new T.Vector3(...max)), middle = new T.Vector3()
  const look = (node: T.Object3D) => {
    if (!node.visible) return
    if (node.userData.entity?.kind !== 'person') return node.children.forEach(look)
    if (room.containsPoint(new T.Box3().setFromObject(node).getCenter(middle))) found.push(node)
  }
  look(scene)
  return found
}

export async function recordCast(scene: T.Scene, box: Box, player: number[] | undefined, seconds: number) {
  scene.updateMatrixWorld(true)
  // The player is the Mei who stands at the start.
  const [px, pz] = player ?? [Infinity, Infinity]
  const close = (node: T.Object3D) => Math.hypot(node.matrixWorld.elements[12] - px, node.matrixWorld.elements[14] - pz) < .3
  const named = new Map<string, number>()
  const people = everyone(scene, box).filter(node => !(node.userData.entity.name === 'mei' && close(node))).map(node => {
    const name = node.userData.entity.name as string, count = (named.get(name) ?? 0) + 1
    named.set(name, count)
    const parts: T.Object3D[] = []
    node.traverse(part => { if (part instanceof T.Bone) parts.push(part) })
    return { file: name + (count > 1 ? '-' + count : ''), node, parts, rows: parts.map(() => ({ p: [] as number[], q: [] as number[] })) }
  })
  const times: number[] = [], began = performance.now()
  await new Promise<void>(done => {
    const sample = () => {
      const now = (performance.now() - began) / 1000
      if (!times.length || now - times[times.length - 1] > 1 / 31) {
        times.push(now)
        for (const { parts, rows } of people) parts.forEach((part, i) => {
          rows[i].p.push(...part.position.toArray())
          rows[i].q.push(...part.quaternion.toArray())
        })
      }
      if (now < seconds) requestAnimationFrame(sample)
      else done()
    }
    requestAnimationFrame(sample)
  })
  const files = []
  for (const { file, node, parts, rows } of people) {
    const tracks = parts.flatMap((part, i) => [
      new T.VectorKeyframeTrack(part.uuid + '.position', times, rows[i].p),
      new T.QuaternionKeyframeTrack(part.uuid + '.quaternion', times, rows[i].q),
    ])
    // Lifted out of the scene for the writing, so that the file holds the place in the world too.
    const home = node.parent!, stage = new T.Scene()
    stage.attach(node)
    const dropped = await writable(node)
    const animations = [new T.AnimationClip('Work', -1, tracks)]
    const made = await new GLTFExporter().parseAsync(stage, { binary: true, animations }) as ArrayBuffer
    home.attach(node)
    files.push({ file, dropped, bones: parts.length, data: await asText(made) })
  }
  return { samples: times.length, files }
}
