import { profile } from './profile'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire, type XYZ } from '../../../engine/objects'

const skin = '#c68a67',
  hair = '#211b1b',
  red = '#9d3a32',
  blue = '#303d48',
  canvas = '#90623c'
function joint(parent: T.Group, ...pos: XYZ) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(...pos)
  return g
}
function oval(g: T.Group, pos: XYZ, size: XYZ, color: string) {
  const m = new T.Mesh(new T.SphereGeometry(1, 20, 16), paint(color))
  m.position.set(...pos)
  m.scale.set(...size)
  g.add(m)
  return m
}
function rounded(g: T.Group, pos: XYZ, size: XYZ, r: number, color: string) {
  const m = new T.Mesh(new RoundedBoxGeometry(...size, 3, r), paint(color))
  g.add(m)
  m.position.set(...pos)
  return m
}

function headOf(body: T.Group) {
  const head = joint(body, 0, 0.538, 0)
  head.scale.set(.71, .74, .74)
  profile(head, skin, [
    [.142, .018, .01], [.07, .125, .121, -.017], [.008, .133, .137, -.012],
    [-.05, .12, .122, -.018], [-.112, .084, .082, -.046], [-.144, .039, .033, -.072],
    [-.147, 0, 0, -.074],
  ])
  profile(head, hair, [
    [.201, 0, 0], [.193, .059, .061], [.161, .111, .12], [.105, .144, .147],
    [.05, .15, .155, .007], [-.005, .143, .132, .033], [-.065, .118, .079, .078],
    [-.108, .078, .048, .077], [-.118, 0, 0, .07],
  ], .022, 44)
  oval(head, [0, -0.03, 0.074], [0.14, 0.13, 0.097], hair)
  oval(head, [0, -0.028, -0.145], [0.016, 0.014, 0.012], skin)
  wire(
    head,
    [
      [-0.021, -0.067, -0.132],
      [0, -0.071, -0.133],
      [0.021, -0.067, -0.132],
    ],
    0.003,
    '#823f31',
  )
  const eyes = [],
    tails = []
  for (const s of [-1, 1]) {
    oval(head, [s * 0.13, -0.022, 0], [0.021, 0.034, 0.02], skin)
    eyes.push(oval(head, [s * 0.052, -0.006, -0.137], [0.015, 0.009, 0.007], hair))
    oval(head, [s * 0.052, 0.025, -0.137], [0.025, 0.004, 0.005], hair)
    for (let i = 0; i < 6; i++) {
      const strand = joint(head, s * (.01 + i * .018), .118, -.106 + i * .006)
      strand.rotation.z = .16 + s * .04 * i
      profile(strand, hair, [
        [.025, 0, 0], [0, .029, .028], [-.052, .027, .028, -.021],
        [-.079 - i * .002, .016, .018, -.032], [-.091 - i * .002, 0, 0, -.041],
      ], .02, 9)
    }
    const tail = joint(head, s * 0.124, -0.037, 0.087)
    oval(tail, [0, 0, 0], [0.036, 0.032, 0.034], red)
    tail.rotation.z = s * .23
    profile(tail, hair, [
      [0, .019, .019], [-.045, .033, .034, .01], [-.137, .041, .039, .044],
      [-.198, .028, .024, .027], [-.239, .006, .009, .006], [-.25, 0, 0, 0],
    ], .11)
    for (let k = 0; k < 3; k++) {
      wire(tail, [[0, 0, 0], [s * .028, -.085, .046 + k * .007], [s * .022, -.161, .064 - k * .01],
      [s * .03, -.227 + k * .017, .017]], .0025, '#392921')
    }
    tails.push(tail)
  }
  return { head, eyes, tails }
}
function bag(g: T.Group) {
  const binding = '#67422c'
  wire(g, [[-.127, .265, .211], [-.121, .235, .211], [0, .23, .211], [.121, .235, .211], [.127, .265, .211]], .004, binding)
  wire(g, [[-.11, .17, .221], [-.097, .195, .221], [0, .2, .221], [.097, .195, .221], [.11, .17, .221]], .003, binding)
  rounded(g, [0, 0.232, 0.121], [0.284, 0.31, 0.139], 0.048, canvas)
  rounded(g, [0, 0.16, 0.194], [0.244, 0.127, 0.059], 0.024, '#855535')
  rounded(g, [0, 0.297, 0.191], [0.277, 0.145, 0.042], 0.019, '#b18653')
  wire(
    g,
    [
      [-0.055, 0.37, 0.11],
      [-0.04, 0.42, 0.098],
      [0.04, 0.42, 0.098],
      [0.055, 0.37, 0.11],
    ],
    0.013,
    '#603620',
  )
  for (const s of [-1, 1]) {
    wire(
      g,
      [
        [s * 0.12, 0.095, 0.08],
        [s * 0.126, 0.21, -0.078],
        [s * 0.112, 0.385, -0.043],
        [s * 0.104, 0.4, 0.08],
      ],
      0.018,
      '#61351c',
    )
    box(g, [s * 0.084, 0.209, 0.221], [0.032, 0.136, 0.014], '#69381d')
    box(g, [s * 0.084, 0.21, 0.231], [0.04, 0.022, 0.008], '#e6bc75')
  }
  box(g, [0, 0.31, 0.214], [0.078, 0.038, 0.006], '#eee1bb')
  for (let i = -1; i < 2; i++) box(g, [i * 0.018, 0.31, 0.218], [0.011, 0.015, 0.002], '#594f45')
}

// Local forward is -Z. Pivots are in metres relative to the hips.
export function mei({ shirt = red, shorts = blue, schoolbag = true, pigtails = true } = {}) {
  const model = new T.Group(),
    body = joint(model, 0, 0.642, 0)
  const { head, eyes, tails } = headOf(body)
  rod(body, [0, 0.35, 0], [0, 0.49, 0], 0.045, skin)
  profile(body, shirt, [
    [.394, .052, .054], [.378, .118, .066], [.352, .151, .078], [.274, .143, .091],
    [.177, .131, .088], [.132, .137, .089], [.119, .13, .082], [.107, .143, .094],
    [.043, .16, .115], [.036, .159, .115], [.033, .119, .086],
  ], .05)
  profile(body, '#73392d', [[.398, .05, .05], [.4, .059, .058], [.389, .075, .061]], .01)
  rounded(body, [0, -0.013, 0], [0.274, 0.134, 0.176], 0.065, shorts)
  if (schoolbag) {
    const satchel = joint(body, 0, 0, .012)
    satchel.scale.set(.91, .96, .92)
    bag(satchel)
  }
  if (!pigtails) tails.forEach(t => t.visible = false)
  const limbs = [-1, 1].map((s) => {
    const arm = joint(body, s * 0.147, 0.338, 0)
    arm.rotation.z = s * 0.105
    profile(arm, shirt, [
      [.031, 0, 0], [.015, .042, .054], [-.028, .056, .063], [-.124, .061, .06],
      [-.133, .062, .059], [-.138, .032, .037],
    ], .054)
    rod(arm, [0, -.116, 0], [0, -.201, 0], .034, skin)
    const elbow = joint(arm, 0, -.196, 0)
    profile(elbow, skin, [[.028, .018, .018], [0, .033, .034], [-.043, .034, .034],
    [-.155, .022, .024], [-.18, .022, .023]])
    oval(elbow, [0, -.202, -.008], [.024, .047, .033], skin)
    oval(elbow, [-s * .014, -.196, -.034], [.012, .028, .013], skin)
    const hip = joint(body, s * .075, 0, 0)
    profile(hip, shorts, [[.048, .061, .068], [0, .079, .095], [-.066, .076, .088],
    [-.149, .068, .076], [-.162, .071, .077], [-.167, .048, .052]], .04)
    profile(hip, skin, [[-.134, .054, .054], [-.196, .051, .054], [-.273, .041, .045]])
    const knee = joint(hip, 0, -.284, 0)
    oval(knee, [0, 0, 0], [.044, .047, .046], skin)
    profile(knee, skin, [[.037, .034, .039], [0, .044, .048], [-.043, .04, .042],
    [-.099, .042, .047, .01], [-.214, .03, .03]])
    profile(knee, '#d5cbad', [[-.178, .034, .037], [-.182, .039, .04], [-.195, .038, .038],
    [-.218, .033, .033], [-.293, .03, .033]], .028)
    const ankle = joint(knee, 0, -.296, 0)
    rounded(ankle, [0, -.006, -.033], [.092, .084, .189], .037, red)
    for (const z of [-.052, -.072, -.092])
      rod(ankle, [-.025, .034, z], [.025, .034, z + .005], .003, '#c7b294', 6)
    rounded(ankle, [0, -.052, -.033], [.096, .025, .196], .011, '#b7ac95')
    return { s, arm, elbow, hip, knee, ankle }
  })
  let phase = 0,
    run = 0,
    weight = 0
  function animate(time: number, dt: number, speed: number) {
    weight = T.MathUtils.damp(weight, Math.min(1, speed), 14, dt)
    run = T.MathUtils.damp(run, T.MathUtils.smoothstep(speed, 1.85, 3.3), 10, dt)
    const reach = .24 + .095 * run
    phase += speed * dt * Math.PI / (2 * reach)
    // Linear stance keeps the planted shoe stationary relative to the ground.
    const arc = Math.asin(Math.sin(phase)) * 2 / Math.PI
    const swing = arc * (1.5 - .5 * arc * arc)
    const hips = .065 + Math.sqrt(.577 ** 2 - (reach * arc * weight) ** 2)
    body.position.y = hips
    body.position.x = .017 * Math.cos(phase) * weight
    body.rotation.y = .075 * swing * weight
    head.rotation.y = .08 * Math.sin(time * 1.4) - body.rotation.y * .7
    eyes.forEach(e => e.scale.y = time % 3.6 < .106 ? .001 : .009)
    tails.forEach(t => t.rotation.x = .19 * Math.cos(phase * 2) * weight)
    for (const { s, arm, elbow, hip, knee, ankle } of limbs) {
      const stride = s * swing * weight
      const advance = reach * (s * Math.cos(phase) > 0 ? stride : s * arc * weight)
      const lift = Math.max(0, s * Math.cos(phase)) ** 2 * weight
      const height = hips - .065 - (.105 + .124 * run) * lift
      const length = T.MathUtils.clamp(Math.hypot(advance, height), .08, .58)
      const bend = Math.acos(T.MathUtils.clamp((length ** 2 - .284 ** 2 - .296 ** 2) / (2 * .284 * .296), -1, 1))
      hip.rotation.x = Math.atan2(advance, height) + Math.atan2(.296 * Math.sin(bend), .284 + .296 * Math.cos(bend))
      knee.rotation.x = -bend
      ankle.rotation.x = bend - hip.rotation.x - .37 * lift
      arm.rotation.x = -(.45 + .24 * run) * stride - .12 - .3 * run
      elbow.rotation.x = .21 + .8 * run + .12 * weight * (1 - stride)
    }
  }
  return { model, animate }
}
