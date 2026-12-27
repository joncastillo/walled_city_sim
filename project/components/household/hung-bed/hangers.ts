import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { chipped } from '../worn-kit'

// One steel hanger: a threaded rod through the side rail, nutted under it, to a plate and eye in the ceiling.
export function hanger(g: T.Group, x: number, z: number, rise: number) {
  const steel = chipped('#5a564c'), bright = chipped('#8a867a')
  rod(g, [x, -.006, z], [x, rise - .055, z], .007, steel, 10)
  // Washer and nut under the rail, and again on top of it.
  for (const y of [-.002, .104]) {
    rod(g, [x, y - .002, z], [x, y + .002, z], .018, bright, 16)
    rod(g, [x, y + (y < 0 ? -.01 : .002), z], [x, y + (y < 0 ? -.002 : .013), z], .012, steel, 6)
  }
  // A turnbuckle part way up, then the hook through the ceiling eye.
  const mid = rise * .62
  rod(g, [x, mid - .035, z], [x, mid + .035, z], .012, bright, 6)
  const eye = new T.Mesh(new T.TorusGeometry(.017, .005, 8, 18), steel)
  eye.position.set(x, rise - .038, z)
  g.add(eye)
  const hook = new T.Mesh(new T.TorusGeometry(.012, .0045, 8, 14, Math.PI * 1.6), steel)
  hook.position.set(x, rise - .055, z)
  hook.rotation.y = Math.PI / 2
  g.add(hook)
  rod(g, [x, rise - .012, z], [x, rise, z], .03, steel, 14)
}
