import * as T from 'three'
import { rod } from '../../../../../../../engine/objects'
import { metal, turned } from '../../../../../../../components/household/fittings'

// U17 shows a T handle on a rounded brass valve. The dimensions and
// wall connection are inferred for the small basin on Kwong Wing 1/F.
export function basinTap(g: T.Group, wall: number, y: number, z: number, bay: number) {
  const brass = metal(['#9f7e46', '#8a673a', '#82765b'][bay])
  const neck = wall - .065
  const flange = turned(g, 'Basin escutcheon', [wall, y, z], [
    [0, 0], [.032, 0], [.033, .002], [.032, .004], [.029, .005],
    [.027, .008], [.023, .01], [.016, .011], [.015, .015], [0, .015],
  ], brass, 36)
  flange.rotation.z = Math.PI / 2
  rod(g, [wall - .012, y, z], [neck, y, z], .012, brass, 24)
  turned(g, 'Valve body', [neck, y, z], [
    [0, -.018], [.01, -.017], [.016, -.013], [.019, -.007], [.02, 0],
    [.019, .007], [.016, .014], [.013, .018], [.013, .022], [0, .022],
  ], brass, 32)
  rod(g, [neck, y + .022, z], [neck, y + .031, z], .015, brass, 6)
  rod(g, [neck, y + .031, z], [neck, y + .05, z], .006, brass, 18)
  const handle = turned(g, 'Cross handle', [neck, y + .05, z - .036], [
    [0, 0], [.004, .001], [.006, .004], [.006, .008], [.005, .016],
    [.005, .027], [.008, .033], [.008, .039], [.005, .045],
    [.005, .056], [.006, .064], [.006, .068], [.004, .071], [0, .072],
  ], brass, 18)
  handle.rotation.x = Math.PI / 2
  const path = new T.CubicBezierCurve3(
    new T.Vector3(neck, y, z), new T.Vector3(wall - .13, y, z),
    new T.Vector3(wall - .14, y - .004, z), new T.Vector3(wall - .14, y - .05, z),
  )
  const spout = new T.Mesh(new T.TubeGeometry(path, 24, .012, 20), brass)
  spout.name = 'Basin bib tap'
  g.add(spout)
}
