import * as T from 'three'
import { rod } from '../../../../engine/objects'

// Centre of the stand top in metres. The arrangement is provisional.
export function utensils(parent: T.Group, x: number, y: number, z: number) {
  const tray = new T.Group()
  tray.position.set(x, y, z)
  parent.add(tray)

  const steel = new T.MeshStandardMaterial({ color: '#a09e95', metalness: .68, roughness: .38 })
  const glaze = new T.MeshStandardMaterial({ color: '#e7ddc8', roughness: .23 })
  const rim = new T.MeshStandardMaterial({ color: '#92261d', roughness: .27 })
  const wood = new T.MeshStandardMaterial({ color: '#926341', roughness: .72 })
  function turned(at: number, profile: [number, number][], material: T.Material) {
    const section = profile.map(([radius, height]) => new T.Vector2(radius, height))
    const part = new T.Mesh(new T.LatheGeometry(section, 32), material)
    part.position.x = at
    tray.add(part)
  }

  // A hollow bowl with a foot ring and a narrow coloured lip.
  turned(.128, [
    [0, .005], [.029, .005], [.029, 0], [.034, 0], [.035, .006], [.052, .016],
    [.065, .032], [.073, .052], [.069, .052], [.061, .034], [.048, .019], [.029, .011], [0, .011],
  ], glaze)
  turned(.128, [[.073, .052], [.074, .055], [.073, .056], [.07, .056], [.069, .052]], rim)

  // Rolled edge, shallow crown and grip of a pan lid.
  turned(-.127, [
    [.077, 0], [.079, .002], [.079, .005], [.074, .006], [.068, .012],
    [.045, .021], [.022, .025], [0, .025],
  ], steel)
  turned(-.127, [[0, .0255], [.012, .0255], [.009, .035], [.02, .04], [.019, .048], [0, .049]], wood)

  for (let i = 0; i < 4; i++) {
    const offset = -.04 + .009 * i
    rod(tray, [offset, .003, -.086], [offset + .002 * i, .003, .086], .0028, wood, 8)
  }

  // Cloth bunched between the sticks and the bowl, with both edges resting on the top.
  const rag = new T.PlaneGeometry(.042, .134, 20, 22)
  const points = rag.attributes.position
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i) / .042 + .5, v = points.getY(i)
    const pleat = Math.sin(u * 10 + Math.sin(v * 75) * .6)
    const rise = Math.sin(Math.PI * u) * (.021 + .012 * pleat + .004 * Math.cos(v * 94))
    points.setXYZ(i, .025 + points.getX(i) + .003 * Math.sin(v * 110), .0006 + rise, -v + .004 * pleat)
  }
  rag.computeVertexNormals()
  tray.add(new T.Mesh(rag, new T.MeshStandardMaterial({ color: '#b7ab94', roughness: 1, side: T.DoubleSide })))
}
