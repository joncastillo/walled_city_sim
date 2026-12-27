import * as T from 'three'

// A white moulded coat hanger. The origin is the inside of the hook, where it takes the weight; faces +z.
const plastic = new T.MeshStandardMaterial({ color: '#d6d3c6', roughness: .38 })

export function coatHanger(width = .34) {
  const g = new T.Group(), w = width / 2
  const tube = (points: [number, number][], radius: number, closed = false) => {
    const path = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)), closed, 'centripetal')
    const mesh = new T.Mesh(new T.TubeGeometry(path, points.length * 10, radius, 8, closed), plastic)
    g.add(mesh)
    return mesh
  }
  const end = (x: number, y: number, radius: number) => {
    const cap = new T.Mesh(new T.SphereGeometry(radius, 8, 6), plastic)
    cap.position.set(x, y, 0)
    g.add(cap)
  }
  tube([[-.022, -.018], [-.016, .003], [0, .006], [.018, -.004], [.016, -.026], [0, -.042], [0, -.062]], .0042)
  end(-.022, -.018, .0042)
  // Shoulders that droop to rounded tips, with the trouser bar straight across.
  tube([[-w, -.138], [-w * .72, -.112], [-w * .3, -.082], [0, -.064], [w * .3, -.082], [w * .72, -.112], [w, -.138]], .0075)
  tube([[-w, -.138], [-w * .93, -.152], [-w * .5, -.154], [0, -.154], [w * .5, -.154], [w * .93, -.152], [w, -.138]], .0055)
  end(-w, -.138, .0075); end(w, -.138, .0075)
  const collar = new T.Mesh(new T.CylinderGeometry(.009, .012, .016, 12), plastic)
  collar.position.y = -.062
  g.add(collar)
  return g
}
