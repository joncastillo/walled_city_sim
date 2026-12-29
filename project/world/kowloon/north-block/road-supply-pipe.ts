import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pipePaint } from '../../../materials/service-finishes'
import type { Parts } from './road-roof-kit'

const doc = 'road-drainpipe'

// Short wall branches in metres. Keep the valve body between the two
// lengths of tube and the backs of the clips clear of the render.
export function supplyPipe(kit: Parts, x: number, y: number, z: number, turn: number,
  down: number, reach: number, tone: string, low: boolean) {
  const sides = low ? 8 : 16
  const at = (along: number, drop = 0, out = .06) => new T.Vector3(x + turn * along, y - drop, z - out)
  const inlet = new T.CurvePath<T.Vector3>()
  inlet.add(new T.LineCurve3(at(-reach, 0, .016), at(-reach, 0, .024)))
  inlet.add(new T.QuadraticBezierCurve3(at(-reach, 0, .024), at(-reach), at(.036 - reach)))
  inlet.add(new T.LineCurve3(at(.036 - reach), at(-.035)))
  const outlet = new T.CurvePath<T.Vector3>()
  outlet.add(new T.LineCurve3(at(.035), at(.16)))
  outlet.add(new T.QuadraticBezierCurve3(at(.16), at(.22), at(.22, .06)))
  outlet.add(new T.LineCurve3(at(.22, .06), at(.22, down)))

  const tube = (path: T.CurvePath<T.Vector3>) => {
    const length = path.getLength()
    const mesh = new T.TubeGeometry(path, Math.ceil(length / (low ? .032 : .015)), .016, sides)
    const uv = mesh.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, x + uv.getX(i) * length / .6)
    return mesh
  }
  const end = at(.22, down)
  const rim = new T.RingGeometry(.012, .016, sides).rotateX(Math.PI / 2).translate(end.x, end.y, end.z)
  const bore = new T.CylinderGeometry(.012, .012, .075, sides, 1, true).scale(-1, 1, 1)
  bore.computeVertexNormals()
  bore.translate(end.x, end.y + .0375, end.z)
  const geometry = mergeGeometries([tube(inlet), tube(outlet), rim, bore])!
  const colours = new Float32Array(geometry.attributes.position.count * 3).fill(1)
  colours.fill(.18, colours.length - bore.attributes.position.count * 3)
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3))
  const pipe = new T.Mesh(geometry, pipePaint(tone))
  pipe.userData.doc = doc

  const entry = x - turn * reach
  kit.rod(doc, [entry, y, z - .005], [entry, y, z - .015], .034, '#51463b', 'drum')
  kit.rod(doc, [x - .034, y, z - .06], [x + .034, y, z - .06], .027, '#834b30', 'drum')
  kit.rod(doc, [x, y + .028, z - .06], [x, y + .059, z - .06], .008, '#66503a', 'drum')
  kit.solid('cube', doc, [x, y + .066, z - .06], [.094, .012, .018], '#923827')
  for (const t of [.3, .75]) {
    const cx = end.x, cy = y - down * t
    kit.solid('cube', doc, [cx, cy, z - .024], [.066, .023, .038], '#44382e')
    // Fold a retaining strap around the outside of the tube.
    for (const side of [-1, 1]) {
      kit.solid('cube', doc, [cx + side * .02, cy, z - .061], [.005, .018, .034], '#76533b')
    }
    kit.solid('cube', doc, [cx, cy, z - .081], [.046, .018, .004], '#614330')
  }
  return pipe
}
