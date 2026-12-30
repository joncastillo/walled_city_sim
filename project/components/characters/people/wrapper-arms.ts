import * as T from 'three'
import { handTone } from './finish'
import type { Joint } from './skeleton'

// The cast draws a separate strip of sleeve on the limb atlas, right to
// the wrist. Keep all of the hand, including the outer row of the palm.
export function bareArms(mesh: T.SkinnedMesh, material: T.MeshPhysicalMaterial) {
  const map = material.map!
  const { geometry } = mesh, { position, uv } = geometry.attributes
  const names = mesh.skeleton.bones.map(bone => bone.name as Joint)
  const tone = handTone(geometry, map, names) ?? new T.Color('#b98d77')
  const canvas = document.createElement('canvas'), image = map.image as HTMLImageElement
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(image, 0, 0)
  ctx.fillStyle = '#' + tone.getHexString()
  for (const u of [0, .654]) ctx.fillRect(u * image.width, .28 * image.height, .346 * image.width, .215 * image.height)
  // Fade out the old cuff shadow before the palm meets the bare arm.
  for (const side of [-1, 1]) {
    const start = (side < 0 ? .888 : .112) * canvas.width
    const end = start + side * .044 * canvas.width
    const paint = ctx.createLinearGradient(start, 0, end, 0)
    paint.addColorStop(0, '#' + tone.getHexString() + '00')
    paint.addColorStop(1, '#' + tone.getHexString())
    ctx.fillStyle = paint
    ctx.fillRect(start, 0, side * .072 * canvas.width, .25 * canvas.height)
  }
  const skin = map.clone()
  skin.source = new T.Source(canvas)
  skin.needsUpdate = true
  material.map = skin
  material.normalScale.setScalar(.27)
  const index = geometry.index!.array, triangles: number[] = []
  const along = (i: number) => Math.min(uv.getX(i), 1 - uv.getX(i))
  const cut = (i: number) => position.getY(i) > .6 && uv.getY(i) > .27 && along(i) > .017 && along(i) < .044
  for (let i = 0; i < index.length; i += 3)
    if (!cut(index[i]) && !cut(index[i + 1]) && !cut(index[i + 2])) triangles.push(index[i], index[i + 1], index[i + 2])

  // Both rings have a split at the same point. Join 20 edges at the wrist
  // to 18 higher on the arm. Their joint weights already match the hand.
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  const centre = new T.Vector3(), normal = new T.Vector3()
  function join(i: number, j: number, k: number) {
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(position, j).sub(a)
    c.fromBufferAttribute(position, k).sub(a)
    if (b.cross(c).dot(normal.subVectors(a, centre)) > 0) triangles.push(i, j, k)
    else triangles.push(i, k, j)
  }
  for (const side of [-1, 1]) {
    const wrist: number[] = [], arm: number[] = []
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < .6 || uv.getY(i) < .27 || position.getX(i) * side < 0) continue
      if (along(i) < .017) wrist.push(i)
      if (along(i) > .044 && along(i) < .05) arm.push(i)
    }
    const byAngle = (i: number, j: number) => uv.getY(i) - uv.getY(j)
    wrist.sort(byAngle)
    arm.sort(byAngle)
    if (wrist.length !== 21 || arm.length !== 19) throw Error('Check the sleeve edges on the child cast')
    // The old folded cuff points inward at its lip. Orient the new strip out from the wrist axis.
    centre.set(0, 0, 0)
    for (const point of wrist) centre.add(a.fromBufferAttribute(position, point))
    centre.multiplyScalar(1 / wrist.length)
    let i = 0, j = 0
    while (i + 1 < wrist.length || j + 1 < arm.length) {
      if (j + 1 === arm.length || (i + 1 < wrist.length && uv.getY(wrist[i + 1]) < uv.getY(arm[j + 1]))) {
        join(wrist[i], arm[j], wrist[i + 1])
        i++
      } else {
        join(arm[j], wrist[i], arm[j + 1])
        j++
      }
    }
  }
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  // The map splits the wrist and palm. Share a normal at each coincident
  // pair so bending the hand does not leave a dark line around the wrist.
  const directions = geometry.attributes.normal
  for (let i = 0; i < position.count; i++) {
    if (uv.getY(i) < .27 || along(i) >= .017 || position.getY(i) < .6) continue
    a.fromBufferAttribute(position, i)
    for (let j = 0; j < position.count; j++) {
      if (uv.getY(j) > .27 || !a.equals(b.fromBufferAttribute(position, j))) continue
      normal.fromBufferAttribute(directions, i).add(c.fromBufferAttribute(directions, j)).normalize()
      for (const k of [i, j]) directions.setXYZ(k, normal.x, normal.y, normal.z)
      break
    }
  }
  return tone
}
