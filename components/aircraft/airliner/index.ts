import * as T from 'three'
import { box, rod } from '../../../engine/objects'

// Local forward is +X. The fuselage profile runs from tail to nose.
export function airliner() {
  const jet = new T.Group()
  const paint = '#e3dfcd',
    blue = '#22414c'
  const profile = [
    [-21, 0.09],
    [-19, 0.66],
    [-13, 1.69],
    [-9, 1.96],
    [13, 1.96],
    [16, 1.8],
    [18, 1.41],
    [19, 0.95],
    [20, 0.49],
    [20.3, 0.01],
  ]
  const hull = new T.LatheGeometry(
    profile.map(([x, r]) => new T.Vector2(r, x)),
    24,
  )
  const body = new T.Mesh(hull, new T.MeshLambertMaterial({ color: paint }))
  body.rotation.z = -Math.PI / 2
  jet.add(body)
  function foil(points: number[][], depth: number, color: string) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const part = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }),
      new T.MeshLambertMaterial({ color }),
    )
    jet.add(part)
    return part
  }
  foil(
    [
      [-20, 0],
      [-21, 7],
      [-19, 7],
      [-11, 0],
    ],
    0.35,
    blue,
  ).position.z = -0.175
  for (const s of [-1, 1]) {
    const wing = foil(
      [
        [4, 0],
        [-5, 17 * s],
        [-6.42, 17 * s],
        [-3.5, 0],
      ],
      0.35,
      '#bdbfb9',
    )
    wing.rotation.x = Math.PI / 2
    wing.position.y = -0.62
    const tail = foil(
      [
        [-13, 0],
        [-19, 6 * s],
        [-20.3, 6 * s],
        [-17, 0],
      ],
      0.19,
      paint,
    )
    tail.rotation.x = Math.PI / 2
    box(jet, [1, -1.25, s * 5.5], [3, 1.52, 0.36], blue)
    rod(jet, [-0.9, -2.22, 5.5 * s], [3.38, -2.22, 5.5 * s], 1.23, blue, 22)
    rod(jet, [3.38, -2.22, 5.5 * s], [3.46, -2.22, 5.5 * s], 1.07, '#161c21', 22)
    rod(jet, [-2, -0.9, 2.58 * s], [-2, -3.3, 2.58 * s], 0.12, blue)
    for (const x of [-2.39, -1.61])
      rod(jet, [x, -3.35, 2.58 * s - 0.47], [x, -3.35, 2.58 * s + 0.47], 0.51, '#1e2223')
    for (let j = -10; j < 15; j++) box(jet, [j, 0.37, 1.91 * s], [0.37, 0.43, 0.1], blue)
    box(jet, [17.17, 0.75, s * 1.34], [1.48, 0.47, 0.17], blue).rotation.y = s * 0.3
  }
  rod(jet, [13, -1, 0], [13, -3.35, 0], 0.115, blue)
  rod(jet, [13, -3.32, -0.35], [13, -3.32, 0.35], 0.39, '#202323')
  // Wing-tip fences, navigation lights, blade aerials, a tail-cone light and a band on the fin.
  for (const s of [-1, 1]) {
    box(jet, [-5.7, -0.25, s * 17.1], [1.5, 1.1, 0.12], blue)
    rod(jet, [-5.1, -0.62, s * 17.15], [-4.7, -0.62, s * 17.15], 0.16, s < 0 ? '#c8382a' : '#2f9a5c', 8)
  }
  for (const [x, y] of [[6, 2.2], [-4, -2.2]]) box(jet, [x, y, 0], [0.5, 0.55, 0.08], '#bdbfb9')
  rod(jet, [-21.3, 0, 0], [-20.9, 0, 0], 0.11, '#d8d6c8', 8)
  box(jet, [-18.4, 4.4, 0], [1.9, 0.55, 0.4], '#a8402c')
  return jet
}
