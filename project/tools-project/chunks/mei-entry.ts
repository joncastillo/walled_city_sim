// Runs in the game's page. Records Mei's computed idle, walk and run as clips and returns her as one GLB file,
// for clients that cannot run her walking code (the Unreal fork). See mei.mjs.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { loadPeople } from '../../components/characters/people'
import { asText, writable } from './people-file'
import { mei } from '../../components/characters/mei'

const step = 1 / 120, perSample = 4
type Take = { name: string, speed: number, seconds: number }
// Metres a second. A walking take is cut to whole strides so that it repeats without a jump.
const takes: Take[] = [
  { name: 'Idle', speed: 0, seconds: 8 }, { name: 'Walk', speed: 1.3, seconds: 0 }, { name: 'Run', speed: 3.4, seconds: 0 },
]

export async function record() {
  await loadPeople()
  const girl = mei()
  const scene = new T.Scene()
  scene.add(girl.model)
  const bones: T.Bone[] = []
  girl.model.traverse(part => { if (part instanceof T.Bone) bones.push(part) })
  let time = 0
  const advance = (speed: number) => {
    time += step
    girl.model.updateMatrixWorld(true)
    girl.animate(time, step, speed)
  }
  const clips = takes.map(take => {
    for (let i = 0; i < 5 / step; i++) advance(take.speed)
    const strides = take.speed > 0
    // The left heel strikes where the phase falls back to zero.
    let before = girl.gait.pace.phase
    const struck = () => { const now = girl.gait.pace.phase, hit = now < before - .5; before = now; return hit }
    if (strides) for (let i = 0; i < 4 / step && !struck(); i++) advance(take.speed)
    const times: number[] = [], rows = bones.map(() => ({ p: [] as number[], q: [] as number[], s: [] as number[] }))
    const sample = (at: number) => {
      times.push(at)
      bones.forEach((bone, i) => {
        rows[i].p.push(...bone.position.toArray())
        rows[i].q.push(...bone.quaternion.toArray())
        rows[i].s.push(...bone.scale.toArray())
      })
    }
    sample(0)
    let done = false
    for (let n = 1; !done && n < 60 * 30; n++) {
      for (let k = 0; k < perSample; k++) { advance(take.speed); if (strides && struck()) done = true }
      sample(n * step * perSample)
      if (!strides && n * step * perSample >= take.seconds) done = true
    }
    const tracks = bones.flatMap((bone, i) => [
      new T.VectorKeyframeTrack(bone.uuid + '.position', times, rows[i].p),
      new T.QuaternionKeyframeTrack(bone.uuid + '.quaternion', times, rows[i].q),
      new T.VectorKeyframeTrack(bone.uuid + '.scale', times, rows[i].s),
    ])
    return new T.AnimationClip(take.name, -1, tracks)
  })
  const dropped = await writable(girl.model)
  const file = await new GLTFExporter().parseAsync(scene, { binary: true, animations: clips }) as ArrayBuffer
  const lengths = clips.map(clip => clip.name + ' ' + clip.duration.toFixed(2) + ' s')
  return { dropped, file: await asText(file), bones: bones.length, clips: lengths }
}
