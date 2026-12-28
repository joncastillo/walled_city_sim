import * as T from 'three'
import { age, flat, texture } from '../../../../../../../components/props/parts'

// The shared study uses a round cord. Lay a 15 mm tape beyond the bed
// and turn it over the 12 mm round on the front of the table.
export function dressTape(machine: T.Object3D) {
  const tape = machine.children.find(o => o instanceof T.Mesh && o.material === flat('#d9bc52', .6))
  if (!(tape instanceof T.Mesh)) return

  const map = texture(64, 512, 17, (c, random, w, h) => {
    c.fillStyle = '#e3c164'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#52391e'
    for (let i = 0; i < 100; i++) {
      const length = i % 10 === 0 ? 23 : i % 5 === 0 ? 15 : 8
      for (const x of [0, w - length]) c.fillRect(x, i * h / 100, length, 1.6)
    }
    age(c, random, w, h, .5)
  })
  map.wrapT = T.RepeatWrapping
  tape.material = new T.MeshStandardMaterial({ map, roughness: .64, side: T.DoubleSide })

  const points: T.Vector3[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    points.push(new T.Vector3(.15 + .039 * (1 - t) ** 2, .7606, .108 + .1 * t))
  }
  for (let i = 1; i <= 10; i++) {
    const a = i * Math.PI / 20
    points.push(new T.Vector3(.15, .748 + .0126 * Math.cos(a), .208 + .0126 * Math.sin(a)))
  }
  for (let i = 1; i <= 28; i++) {
    const t = i / 28
    points.push(new T.Vector3(.15 - .015 * t * t, .748 - .278 * t, .2206 + .009 * t * Math.sin(t * 4)))
  }
  const strip = new T.PlaneGeometry(1, 1, 1, points.length - 1)
  const { position, uv } = strip.attributes
  let distance = 0
  points.forEach((p, i) => {
    if (i) distance += p.distanceTo(points[i - 1])
    const tangent = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(0, i - 1)])
    const across = new T.Vector3(1, 0, 0).projectOnPlane(tangent.normalize()).normalize()
    for (const side of [0, 1]) {
      const v = p.clone().addScaledVector(across, (side - .5) * .015)
      position.setXYZ(i * 2 + side, v.x, v.y, v.z)
      uv.setXY(i * 2 + side, side, distance / .1)
    }
  })
  strip.computeVertexNormals()
  tape.geometry = strip
}
