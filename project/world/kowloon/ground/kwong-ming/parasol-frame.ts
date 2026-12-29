import * as T from 'three'
import { bake, mottled, stick, vec } from './roof-kit'
import { contact } from '../../../../components/props/rubbish/contact'

// Open sections in metres, from bottom to top. Adjacent finishes share only the last ring.
function turn(group: T.Group, finish: T.Material, section: number[][]) {
  const profile = section.map(([r, y]) => new T.Vector2(r, y))
  const geometry = new T.LatheGeometry(profile, 40)
  group.add(new T.Mesh(geometry, finish))
  return geometry
}

function ballast(foot: T.Group, rust: T.Material) {
  const rubber = mottled(577, '#2c2b29', '#100f0f', '#57554f', { size: 128, roughness: .94 })
  const cement = mottled(58, '#918b80', '#48443c', '#cec7b8', { size: 128 })
  // Flattened sidewall, worn shoulders and three recessed grooves round the tread.
  const tyre = [[.132, .002], [.155, .001], [.176, .003], [.18, .005], [.183, .003], [.207, .008],
    [.229, .015], [.244, .024], [.251, .034]]
  for (const y of [.05, .07, .09]) {
    tyre.push([.253, y - .004], [.248, y - .002], [.248, y + .002], [.253, y + .004])
  }
  turn(foot, rubber, [...tyre, [.251, .106], [.245, .116], [.233, .124], [.219, .128], [.217, .131],
    [.214, .131], [.212, .129], [.185, .135], [.165, .133], [.161, .135], [.157, .134], [.154, .13],
    [.141, .125], [.135, .118], [.134, .113]])
  turn(foot, cement, [[.134, .113], [.128, .111], [.092, .112], [.061, .114], [.054, .116]])
  turn(foot, rust, [[.054, .116], [.054, .122], [.05, .126], [.04, .126], [.034, .132], [.03, .218],
    [.034, .222], [.034, .235], [.031, .238], [.022, .238]])
}

// The lower tube stands upright under the tilt joint. The two tubes end at the ball's surface.
export function stand(all: T.Group, top: T.Group, rise: number, ribs: T.Vector3[][]) {
  const steel = mottled(575, '#9a9c98', '#5a3c28', '#d0d2ce', { size: 128, roughness: .4, metalness: .65 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const wood = mottled(576, '#8a6038', '#3c2412', '#bc9060', { size: 64, roughness: .5 })
  const foot = new T.Group(), frame = new T.Group()
  const joint = top.position.clone().add(vec(0, -.36, 0).applyEuler(top.rotation))
  ballast(foot, rust)
  turn(foot, steel, [[.022, .238], [.022, joint.y - .057], [.026, joint.y - .052], [.026, joint.y - .031]])
  // Bend the joint ring by ring to meet the tilted tube without burying either tube in the casting.
  const ball = turn(foot, rust, [[.026, -.031], [.035, -.02], [.04, -.008], [.04, .006], [.036, .019], [.025, .032]])
  const positions = ball.getAttribute('position')
  const rotation = new T.Quaternion()
  for (let i = 0; i < positions.count; i++) {
    const p = new T.Vector3().fromBufferAttribute(positions, i)
    rotation.identity().slerp(top.quaternion, T.MathUtils.clamp((p.y + .031) / .063, 0, 1))
    p.applyQuaternion(rotation)
    positions.setXYZ(i, p.x, p.y + joint.y, p.z)
  }
  ball.computeVertexNormals()
  const base = bake(foot)
  base.position.set(joint.x, 0, joint.z)
  all.add(base)
  contact(all, .78, .78).position.set(joint.x, .0005, joint.z)

  turn(frame, steel, [[.025, -.328], [.025, -.307], [.018, -.303], [.018, -.072]])
  turn(frame, rust, [[.018, -.072], [.029, -.072], [.029, -.048], [.038, -.044], [.038, -.021],
    [.031, -.017], [.031, -.012], [.018, -.012]])
  turn(frame, steel, [[.018, -.012], [.018, rise - .048]])
  turn(frame, rust, [[.018, rise - .048], [.032, rise - .048], [.04, rise - .041], [.04, rise - .0015],
    [.042, rise + .005], [.04, rise + .011], [.018, rise + .037]])
  turn(frame, wood, [[.018, rise + .037], [.026, rise + .047], [.025, rise + .064], [.017, rise + .073], [0, rise + .077]])

  for (const points of ribs) {
    const curve = new T.CatmullRomCurve3(points)
    frame.add(new T.Mesh(new T.TubeGeometry(curve, 16, .005, 6), steel))
    const pin = points[5].clone()
    const dir = vec(pin.x, 0, pin.z).normalize()
    const start = dir.clone().multiplyScalar(.0405)
    start.y = -.033
    pin.y -= .0105
    stick(frame, start, pin, .004, rust, 6)
    const tip = points[points.length - 1]
    stick(frame, tip, tip.clone().addScaledVector(curve.getTangent(1), .031), .006, wood, 8)
  }
  top.add(bake(frame))
}
