// A rice merchant's wall calendar for December 1989. The picture is painted on the owner's PC from this file's guide.
import * as T from 'three'
import { add, bar, finish } from '../flat-kit'
import picture from './assets/calendar.webp?url'

let paper: T.MeshStandardMaterial | undefined
export function calendar(w: T.Object3D, x: number, y: number) {
  if (!paper) {
    const map = new T.TextureLoader().load(picture)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    paper = new T.MeshStandardMaterial({ map, roughness: .85, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
  }
  const wide = .36, tall = .56, shape = new T.PlaneGeometry(wide, tall, 6, 16), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    // The sheet bellies a little and its foot curls off the wall.
    const down = .5 - at.getY(i) / tall
    at.setZ(i, .006 * Math.sin(down * Math.PI) + .03 * Math.max(0, down - .8) ** 2 * 25 * (.6 + at.getX(i) / wide))
  }
  shape.computeVertexNormals()
  add(w, shape, paper, [x, y, .005])
  // The tin strip that binds its head, its loop and the nail.
  const tin = finish('#9a968a', .35, .8)
  bar(w, [x - wide / 2, y + tall / 2, .009], [x + wide / 2, y + tall / 2, .009], .005, tin)
  for (const s of [-1, 1]) bar(w, [x + s * .06, y + tall / 2, .01], [x, y + tall / 2 + .045, .01], .0012, tin, 4)
  bar(w, [x, y + tall / 2 + .045, 0], [x, y + tall / 2 + .045, .018], .0035, finish('#37312b', .5, .6))
}
