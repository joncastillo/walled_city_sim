import * as T from 'three'

// Flip the finished salon left to right, so its doorway can sit on the other side of the front.
// Parts marked userData.lettering are flipped back so their writing still reads.
export function mirrorSalon(room: T.Object3D) {
  room.scale.z = -1
  room.traverse(part => { if (part.userData.lettering) part.scale.x *= -1 })
}
