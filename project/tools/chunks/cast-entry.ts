// Runs in the game's page while it plays. Records people where they stand, moving as the game moves them, one GLB each.
// For clients that cannot run the game's own movement code. See cast.mjs.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { asText, writable } from './people-file'

export type Box = { min: number[], max: number[] }

// Everyone whose middle is in the box, in metres, but not the player. A person inside another, such as a child who is
// carried, comes with the other.
function everyone(scene: T.Object3D, box: Box | null) {
  const found: T.Object3D[] = [], middle = new T.Vector3()
  const room = box && new T.Box3(new T.Vector3(...box.min), new T.Vector3(...box.max))
  const look = (node: T.Object3D) => {
    if (room && !node.visible) return
    if (node.userData.entity?.kind !== 'person') return node.children.forEach(look)
    if (!room || room.containsPoint(new T.Box3().setFromObject(node).getCenter(middle))) found.push(node)
  }
  look(scene)
  return found
}

type Member = { file: string, name: string, at: number[], rotation: number[], scale: number[], bones: number, visible: boolean }
type Saved = Member & { dropped: string[], data: string, samples: number }

// Unreal's glTF asset importer cannot read EXT_mesh_gpu_instancing. Keep those parts as ordinary placed meshes.
function expandInstances(actor: T.Object3D) {
  const meshes: T.InstancedMesh[] = []
  actor.traverse(part => { if (part instanceof T.InstancedMesh) meshes.push(part) })
  const tint = new T.Color(), local = new T.Matrix4()
  for (const original of meshes) {
    const parent = original.parent
    if (!parent) continue
    const group = new T.Group().copy(original, false)
    for (let index = 0; index < original.count; index++) {
      original.getMatrixAt(index, local)
      // A zero-scale instance is hidden in Three. Its matrix has no meaningful rotation to export.
      if (local.getMaxScaleOnAxis() === 0) continue
      let material = original.material
      if (original.instanceColor) {
        original.getColorAt(index, tint)
        const painted = (look: T.Material) => {
          const copy = look.clone()
          if ('color' in copy && copy.color instanceof T.Color) copy.color.multiply(tint)
          return copy
        }
        material = Array.isArray(material) ? material.map(painted) : painted(material)
      }
      const mesh = new T.Mesh(original.geometry, material)
      local.decompose(mesh.position, mesh.quaternion, mesh.scale)
      group.add(mesh)
    }
    for (const child of original.children.slice()) group.add(child)
    parent.add(group)
    original.removeFromParent()
  }
}

export async function recordCast(scene: T.Scene, box: Box | null, player: number[] | undefined, seconds: number,
  local: boolean, save: (member: Saved) => Promise<void>, completed: string[] = []) {
  scene.updateMatrixWorld(true)
  // The player is the Mei who stands at the start.
  const [px, pz] = player ?? [Infinity, Infinity]
  const close = (node: T.Object3D) => Math.hypot(node.matrixWorld.elements[12] - px, node.matrixWorld.elements[14] - pz) < .3
  const named = new Map<string, number>()
  const already = new Set(completed)
  const people = everyone(scene, box).filter(node => !(node.userData.entity.name === 'mei' && close(node))).map(node => {
    const label = node.userData.entity.name as string
    const name = label.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'person'
    let count = (named.get(name) ?? 0) + 1
    let file = name + (count > 1 ? '-' + count : '')
    while (named.has(file) && file !== name) file = name + '-' + ++count
    named.set(name, count)
    named.set(file, named.get(file) ?? 1)
    const parts: T.Object3D[] = []
    node.traverse(part => { if (part instanceof T.Bone) parts.push(part) })
    const at = new T.Vector3(), rotation = new T.Quaternion(), scale = new T.Vector3()
    node.matrixWorld.decompose(at, rotation, scale)
    let visible = true
    for (let parent: T.Object3D | null = node; parent && visible; parent = parent.parent) visible = parent.visible
    return { file, label, node, parts, at, rotation, scale, visible,
      rows: parts.map(() => ({ p: [] as number[], q: [] as number[], s: [] as number[] })) }
  }).filter(member => !already.has(member.file))
  if (!people.length) return { files: [], failed: [] }
  const times: number[] = [], began = performance.now()
  await new Promise<void>(done => {
    const sample = () => {
      const now = (performance.now() - began) / 1000
      const frame = Math.floor(now * 30) / 30
      if (!times.length || frame > times[times.length - 1]) {
        times.push(frame)
        for (const { parts, rows } of people) parts.forEach((part, i) => {
          rows[i].p.push(...part.position.toArray())
          rows[i].q.push(...part.quaternion.toArray())
          rows[i].s.push(...part.scale.toArray())
        })
      }
      if (now < seconds) requestAnimationFrame(sample)
      else done()
    }
    requestAnimationFrame(sample)
  })
  // A broken frame loop can leave the actor rigs in a fixed pose while sampling still runs.
  const animated = people.some(({ rows }) => rows.some(({ p, q, s }) =>
    [p, q, s].some((values, index) => {
      const width = index === 1 ? 4 : 3
      return values.some((value, i) => i >= width && Math.abs(value - values[i % width]) > 1e-5)
    })))
  if (people.some(member => member.parts.length) && !animated)
    throw Error('The cast did not move during pose sampling. Check the page error log before retrying.')
  const files: Member[] = [], failed: { file: string, error: string }[] = []
  for (const { file, label, node, at, rotation, scale, parts, rows, visible } of people) {
    const stage = new T.Scene(), actor = clone(node), bones: T.Bone[] = []
    actor.traverse(part => {
      if (part instanceof T.Bone) bones.push(part)
      if (part instanceof T.Mesh) part.material = Array.isArray(part.material) ? part.material.map(mat => mat.clone()) : part.material.clone()
    })
    node.matrixWorld.decompose(actor.position, actor.quaternion, actor.scale)
    if (local) {
      actor.position.set(0, 0, 0)
      actor.quaternion.identity()
      actor.scale.setScalar(1)
      actor.visible = true
      expandInstances(actor)
    }
    stage.add(actor)
    const tracks = bones.flatMap((part, i) => [
      new T.VectorKeyframeTrack(part.uuid + '.position', times, rows[i].p),
      new T.QuaternionKeyframeTrack(part.uuid + '.quaternion', times, rows[i].q),
      new T.VectorKeyframeTrack(part.uuid + '.scale', times, rows[i].s),
    ])
    const dropped = await writable(actor)
    const animations = tracks.length ? [new T.AnimationClip('Work', -1, tracks)] : []
    const member: Member = { file, name: label, at: at.toArray(), rotation: rotation.toArray(), scale: scale.toArray(), bones: parts.length, visible }
    let made: ArrayBuffer
    try {
      made = await new GLTFExporter().parseAsync(stage, { binary: true, animations }) as ArrayBuffer
    } catch (error) {
      failed.push({ file, error: String(error) })
      continue
    }
    await save({ ...member, dropped, data: await asText(made), samples: times.length })
    files.push(member)
  }
  return { files, failed }
}
