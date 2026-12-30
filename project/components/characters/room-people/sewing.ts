// A stitch runs from the approach to the return. Leave time at both ends of each
// sewing beat for the arm to move between the recorded pose and the work.
import * as T from 'three'
import type { Clip } from '../people/clip'
import { soft } from './hands'

export function stitchTiming(clip: Clip) {
  let count = 0
  const runs = clip.beats.map(beat => {
    const first = count
    const cycles = beat.name.startsWith('sew') ? Math.floor(beat.hold / 1.5) : 0
    const stitches = cycles - Math.floor(cycles / 5)
    count += stitches
    return { first, cycles, stitches }
  })
  // The first sewing beat follows sew4 across the loop boundary. Start the
  // fresh row only when she takes up the work after smoothing it.
  const pickup = clip.beats.findIndex(beat => beat.name === 'sew4')
  if (pickup >= 0) {
    const carried = count - runs[pickup].first
    runs.forEach((run, i) => { run.first += i < pickup ? carried : carried - count })
  }
  function at(index: number, held: number) {
    const { first, cycles, stitches } = runs[index]
    const hold = clip.beats[index].hold
    const progress = cycles * T.MathUtils.clamp((held - .45) / (hold - .9), 0, 1)
    const cycle = Math.floor(progress), u = progress - cycle
    const pause = cycle % 5 === 4 || cycle === cycles
    const done = first + cycle - Math.floor(cycle / 5)
    const weight = cycles ? soft(held / .45) * soft((hold - held) / .45) : 0
    const draw = pause ? 0 : soft((u - .26) / .4) - soft((u - .66) / .34)
    const advance = pause ? 0 : soft((u - .55) / .38)
    const lift = pause ? 1 : 1 - soft(u / .18) + soft((u - .26) / .18)
    const last = Math.max(0, first + stitches - 1)
    return {
      weight, draw, lift, phase: progress,
      threadEnd: Math.max(0, done - 1 + (pause ? 0 : soft((u - .26) / .16))),
      mark: Math.min(last, done + advance),
      sewn: done + Number(!pause && u >= .55),
      sweep: pause ? .035 * Math.sin(Math.PI * u) ** 2 : 0,
    }
  }
  return { count, at }
}

// A single curved strand. Keep the rings joined as the loose loop straightens.
// The ends and the control point are in the seamstress group's space, in metres.
export function strand(material: T.Material) {
  const rings = 12, sides = 5
  const geometry = new T.CylinderGeometry(1, 1, 1, sides, rings, true)
  geometry.userData.live = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  const curve = new T.QuadraticBezierCurve3()
  const xEdge = new T.Vector3(), point = new T.Vector3(), tangent = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3()
  function drape(eye: T.Vector3, end: T.Vector3, draw: number) {
    curve.v0.copy(eye)
    curve.v2.copy(end)
    // Let the loop fall on the near side of the hem, clear of the pinching fingers.
    curve.v1.lerpVectors(eye, end, .5)
    curve.v1.y -= .025 * (1 - draw)
    curve.v1.z -= .055 * (1 - draw) + .012
    const positions = mesh.geometry.getAttribute('position')
    const normals = mesh.geometry.getAttribute('normal')
    for (let i = 0; i <= rings; i++) {
      curve.getPoint(i / rings, point)
      // The tangent is the difference between the two interpolated control edges.
      tangent.lerpVectors(curve.v1, end, i / rings).sub(xEdge.lerpVectors(eye, curve.v1, i / rings)).normalize()
      if (!i) x.set(1, 0, 0)
      if (Math.abs(x.dot(tangent)) > .99) x.set(0, 0, 1)
      y.crossVectors(x, tangent).normalize()
      x.crossVectors(tangent, y).normalize()
      for (let j = 0; j <= sides; j++) {
        const angle = 2 * Math.PI * j / sides
        const n = i * (sides + 1) + j
        const a = Math.cos(angle), b = Math.sin(angle)
        const nx = a * x.x + b * y.x, ny = a * x.y + b * y.y, nz = a * x.z + b * y.z
        normals.setXYZ(n, nx, ny, nz)
        positions.setXYZ(n, point.x + .00045 * nx, point.y + .00045 * ny, point.z + .00045 * nz)
      }
    }
    positions.needsUpdate = normals.needsUpdate = true
  }
  return { mesh, drape }
}
