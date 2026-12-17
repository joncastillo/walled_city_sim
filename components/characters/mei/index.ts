import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, paint, rod, wire, type XYZ } from '../../../engine/objects'

const skin = '#db9160',
  hair = '#211b1b',
  red = '#bf3022',
  blue = '#303d48',
  canvas = '#d5912d'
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
  const head = joint(body, 0, 0.535, 0)
  oval(head, [0, 0, -0.013], [0.135, 0.158, 0.134], skin)
  oval(head, [0, 0.04, 0.018], [0.15, 0.166, 0.153], hair)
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
    eyes.push(oval(head, [s * 0.052, -0.006, -0.137], [0.012, 0.014, 0.007], hair))
    oval(head, [s * 0.052, 0.025, -0.137], [0.025, 0.004, 0.005], hair)
    oval(head, [s * 0.058, 0.103, -0.096], [0.088, 0.061, 0.061], hair).rotation.z = s * 0.35
    const tail = joint(head, s * 0.124, -0.037, 0.087)
    oval(tail, [0, 0, 0], [0.036, 0.032, 0.034], red)
    oval(tail, [s * 0.032, -0.072, 0.017], [0.043, 0.086, 0.04], hair).rotation.z = s * 0.38
    tails.push(tail)
  }
  return { head, eyes, tails }
}
function bag(g: T.Group) {
  rounded(g, [0, 0.232, 0.121], [0.284, 0.31, 0.139], 0.048, canvas)
  rounded(g, [0, 0.16, 0.194], [0.244, 0.127, 0.059], 0.024, '#a45822')
  rounded(g, [0, 0.297, 0.191], [0.277, 0.145, 0.042], 0.019, '#efb444')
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
export function mei({shirt = red, shorts = blue, schoolbag = true, pigtails = true} = {}) {
  const model = new T.Group(),
    body = joint(model, 0, 0.62, 0)
  const { head, eyes, tails } = headOf(body)
  rod(body, [0, 0.35, 0], [0, 0.46, 0], 0.056, skin)
  rounded(body, [0, 0.19, 0], [0.3, 0.394, 0.19], 0.087, shirt)
  rounded(body, [0, 0.012, 0], [0.29, 0.155, 0.2], 0.065, shorts)
  if (schoolbag) bag(body)
  if (!pigtails) tails.forEach(t => t.visible = false)
  const limbs = [-1, 1].map((s) => {
    const arm = joint(body, s * 0.162, 0.324, 0)
    arm.rotation.z = s * 0.105
    oval(arm, [0, -0.058, 0], [0.067, 0.107, 0.075], shirt)
    rod(arm, [0, -0.12, 0], [0, -0.335, -0.035], 0.039, skin)
    oval(arm, [0, -0.351, -0.044], [0.043, 0.065, 0.039], skin)
    const hip = joint(body, s * 0.084, 0, 0)
    rod(hip, [0, 0, 0], [0, -0.188, 0], 0.081, shorts, 18)
    rod(hip, [0, -0.185, 0], [0, -0.273, 0], 0.054, skin)
    const knee = joint(hip, 0, -0.266, 0)
    oval(knee, [0, -0.026, 0], [0.054, 0.075, 0.054], skin)
    rod(knee, [0, -0.016, 0], [0, -0.245, 0], 0.044, skin)
    rod(knee, [0, -0.18, 0], [0, -0.286, 0], 0.047, '#eee1bb')
    rounded(knee, [0, -0.286, -0.033], [0.116, 0.093, 0.205], 0.04, red)
    rounded(knee, [0, -0.333, -0.033], [0.12, 0.032, 0.21], 0.014, '#d3c6a3')
    return { s, arm, hip, knee }
  })
  let phase = 0,
    run = 0,
    weight = 0
  function animate(time: number, dt: number, speed: number) {
    weight = T.MathUtils.damp(weight, Math.min(1, speed), 14, dt)
    run = T.MathUtils.damp(run, T.MathUtils.smoothstep(speed, 1.85, 3.3), 10, dt)
    phase += speed * dt * (6 - 2.2 * run)
    body.rotation.x = -.13 * run
    body.position.y = 0.62 + (0.026 + .032 * run) * Math.abs(Math.sin(phase)) * weight + 0.003 * Math.sin(time * 3)
    head.rotation.y = 0.1 * Math.sin(time * 1.4)
    eyes.forEach((e) => (e.scale.y = time % 3.6 < 0.106 ? 0.002 : 0.014))
    tails.forEach((t) => (t.rotation.x = 0.27 * Math.cos(phase * 2) * weight))
    for (const { s, arm, hip, knee } of limbs) {
      const stride = s * Math.sin(phase) * weight
      hip.rotation.x = (0.59 + .2 * run) * stride + 0.1 * weight + .16 * run
      knee.rotation.x = -(0.78 + .52 * run) * Math.max(0, s * Math.cos(phase)) * weight - 0.06
      arm.rotation.x = -(0.52 + .24 * run) * stride + 0.04
    }
  }
  return { model, animate }
}
