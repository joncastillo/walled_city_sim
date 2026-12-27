import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

// The picture tube seen from behind: flared funnel in black graphite, rim band, yoke, neck and base.
// Origin at the middle of the face; the neck runs toward +Z.
export function pictureTube() {
  const g = new T.Group()
  const graphite = new T.MeshStandardMaterial({ color: '#6a6864', roughness: .36, metalness: .2, side: T.DoubleSide })
  const band = new T.MeshStandardMaterial({ color: '#77746a', roughness: .45, metalness: .8 })
  // A squarish funnel: each ring blends from the rounded rectangle of the face to the round neck.
  const rings = [[0, .152, .128, .16], [.035, .15, .126, .2], [.07, .116, .098, .34], [.108, .062, .056, .65], [.14, .028, .028, 1]]
  const sides = 40, points: number[] = [], index: number[] = []
  for (const [z, w, h, roundness] of rings) for (let i = 0; i <= sides; i++) {
    const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), power = 2 / (2 + (1 - roundness) * 8)
    const shape = power + (1 - power) * Math.max(0, roundness - .65) * 2.8
    points.push(Math.sign(c) * Math.abs(c) ** shape * w, Math.sign(s) * Math.abs(s) ** shape * h, z)
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
    const at = j * (sides + 1) + i, next = at + sides + 1
    index.push(at, at + 1, next, at + 1, next + 1, next)
  }
  const funnel = new T.BufferGeometry()
  funnel.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  funnel.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  funnel.setIndex(index)
  funnel.computeVertexNormals()
  g.add(new T.Mesh(funnel, graphite))
  // Steel tension band with its earth braid and four fixing ears.
  for (const s of [-1, 1]) {
    box(g, [0, s * .128, .014], [.3, .006, .022], band)
    box(g, [s * .153, 0, .014], [.006, .25, .022], band)
    for (const t of [-1, 1]) {
      box(g, [s * .155, t * .128, .012], [.028, .028, .004], band)
      rod(g, [s * .158, t * .132, .012], [s * .158, t * .132, .02], .006, '#3a352c', 8)
    }
  }
  wire(g, [[-.153, .12, .03], [-.09, .07, .085], [-.02, .05, .11], [.09, -.02, .08], [.153, -.11, .03]], .0024, '#8a7a5a')
  // Yoke: a black former carrying two copper saddle coils, clamped on the neck.
  const copper = new T.MeshStandardMaterial({ color: '#b8692e', roughness: .32, metalness: .65, emissive: '#100602' })
  rod(g, [0, 0, .122], [0, 0, .134], .05, '#1c1a18', 24)
  for (let i = 0; i < 7; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.066 - i * .0046, .0048, 6, 32), copper)
    ring.position.z = .137 + i * .0045
    g.add(ring)
  }
  for (const x of [-.06, 0, .06]) rod(g, [x, x ? .018 : .064, .128], [x * .5, x ? .012 : .028, .17], .004, '#2a2622', 8)
  rod(g, [0, 0, .168], [0, 0, .178], .026, '#3a3630', 24)
  rod(g, [.026, .02, .173], [.026, .038, .173], .003, band, 8)
  // Glass neck with the electron gun showing inside, then the base and its socket.
  const neck = new T.Mesh(new T.CylinderGeometry(.017, .017, .075, 20, 1, true),
    new T.MeshPhongMaterial({ color: '#bcd4d0', transparent: true, opacity: .28, depthWrite: false, shininess: 120, specular: '#ffffff' }))
  neck.rotation.x = Math.PI / 2
  neck.position.z = .212
  g.add(neck)
  for (let i = 0; i < 5; i++) rod(g, [0, 0, .19 + i * .012], [0, 0, .197 + i * .012], .0095 - i % 2 * .002, band, 12)
  rod(g, [0, 0, .249], [0, 0, .266], .022, '#4a2f1c', 18)
  for (let i = 0; i < 5; i++) {
    const x = Math.cos(i * 1.4) * .014, y = Math.sin(i * 1.4) * .014
    wire(g, [[x, y, .265], [x * 1.6, y - .03, .266], [x, -.075 - i * .004, .23]], .0018, ['#b3271e', '#2c4a7a', '#d0a02c', '#2a6a46', '#d8d2c0'][i])
  }
  return g
}
