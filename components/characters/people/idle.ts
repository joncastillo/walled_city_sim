import type { Bones } from './skeleton'

// Apply before aiming hands or head. Sample from the clock so seeking gives the same pose.
export function idleMotion(bones: Bones, name: string) {
  const seed = [...name].reduce((n, c) => (31 * n + c.charCodeAt(0)) >>> 0, 0)
  const phase = (seed % 997) / 997
  const period = 3.7 + (seed % 13) / 10
  const rest = bones.torso.position.clone()
  return (time: number, freedom = 1) => {
    const cycle = time / period + phase + .055 * Math.sin(time * .41 + phase * 6)
    const breath = .5 - .5 * Math.cos(2 * Math.PI * cycle)
    // A brief shoulder adjustment, alternating sides with long pauses between shifts.
    const beat = time / (7.5 + phase * 3) + phase
    const progress = Math.min(1, (beat % 1) * 4.5)
    const shift = Math.sin(Math.PI * progress) ** 2 * (Math.floor(beat) % 2 ? -1 : 1) * freedom
    bones.torso.position.set(rest.x + .009 * shift, rest.y + .005 * breath, rest.z - .003 * breath)
    bones.neck.rotation.z = .043 * shift
  }
}
