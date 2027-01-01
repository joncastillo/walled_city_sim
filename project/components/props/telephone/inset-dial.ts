import * as T from 'three'

let edge: T.MeshStandardMaterial

// In the tilted dial frame. Heights are measured from the collar centre plane in metres.
export function fitDial(face: T.Group, card: T.Material, chrome: T.Material, body: T.Material, clear: T.Material) {
  const add = (geometry: T.BufferGeometry, material: T.Material, y: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    face.add(mesh)
  }
  // Radius and height pairs in mm. The outer lip clears the steel stop at radius 70.8.
  const turned = (section: number[][]) => {
    const points = section.map(([radius, height]) => new T.Vector2(radius / 1000, height / 1000))
    add(new T.LatheGeometry(points, 80), chrome, 0)
  }
  add(new T.CylinderGeometry(.0705, .07, .0049, 80), body, .00355)
  turned([[70.5, 6.1], [70.4, 7], [69.8, 8], [69, 8.5], [68, 8.5], [67, 7.8], [66.6, 6.1]])
  add(new T.RingGeometry(.0328, .0664, 80).rotateX(-Math.PI / 2), card, .0062)
  turned([[32.6, 6.1], [32.6, 13.8], [32.3, 14.6], [31.7, 15], [30.3, 15],
    [29.6, 14.6], [29.2, 13.9], [29.2, 11.8], [28.7, 11.6], [0, 11.6]])
  // Keep the centre slip at the same printed scale as the outer figures.
  const slip = new T.CircleGeometry(.029, 80).rotateX(-Math.PI / 2)
  const uv = slip.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, .5 + (uv.getX(i) - .5) * .029 / .0664, .5 + (uv.getY(i) - .5) * .029 / .0664)
  }
  add(slip, card, .012)
  const lens = new T.SphereGeometry(.12, 64, 8, 0, Math.PI * 2, 0, Math.asin(.0291 / .12))
  add(lens, clear, .0137 - Math.sqrt(.12 ** 2 - .0291 ** 2))
  return edge ??= new T.MeshStandardMaterial({
    color: '#998966', roughness: .23, transparent: true, opacity: .68, depthWrite: false, side: T.DoubleSide,
  })
}
