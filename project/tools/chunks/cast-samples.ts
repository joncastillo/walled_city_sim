import type { Object3D } from 'three'

type Rig = { parts: Object3D[], rows: { p: number[], q: number[], s: number[] }[] }
type Step = (time: number, dt: number) => void

const rate = 30

// The first pose is already set by the scene. Take the last pose at exactly the clip duration.
// Running the update here also makes any actor error stop the export before a single file is written.
export async function sampleCast(people: Rig[], seconds: number, step: Step) {
  const times: number[] = []
  for (let frame = 0; frame <= Math.round(seconds * rate); frame++) {
    const time = frame / rate
    if (frame) step(time, 1 / rate)
    times.push(time)
    for (const { parts, rows } of people) parts.forEach((part, i) => {
      rows[i].p.push(...part.position.toArray())
      rows[i].q.push(...part.quaternion.toArray())
      rows[i].s.push(...part.scale.toArray())
    })
    if (frame % 15 === 14) await new Promise(done => setTimeout(done, 0))
  }
  return times
}

function changes(values: number[], width: number) {
  return values.some((value, i) => i >= width && Math.abs(value - values[i % width]) > 1e-5)
}

export function moved({ rows }: Rig) {
  return rows.some(({ p, q, s }) => changes(p, 3) || changes(q, 4) || changes(s, 3))
}
