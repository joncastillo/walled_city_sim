import * as T from 'three'
import { boardFrame, type BoardStyle } from '../../../components/signs/shop-board'
import { batch } from '../../../engine/objects'

// Moulded frames, screw heads, rain hoods and straps for the road boards. One group holds them all so that they
// merge by material. Wear and make are inferred: no close photograph of these boards is available.
export function boardFrames() {
  const group = new T.Group()
  let n = 0
  // Dresses the face of a board w by h whose lettering stands at (x, y, z) and looks along yaw (0 is +Z).
  const add = (w: number, h: number, x: number, y: number, z: number, yaw: number) => {
    const style: BoardStyle = { kind: (['enamel', 'tin', 'plank'] as const)[n % 3], seed: n % 4, frame: ['#57503f', '#3f4a42', '#5a3a2a'][n % 3] }
    n++
    const frame = new T.Group()
    boardFrame(frame, w - .03, h - .03, style)
    // The lettering sits at z .028 in the frame's own space.
    frame.position.set(x - Math.sin(yaw) * .026, y, z - Math.cos(yaw) * .026)
    frame.rotation.y = yaw
    group.add(frame)
  }
  return { add, done: () => { batch(group, true); return group } }
}
