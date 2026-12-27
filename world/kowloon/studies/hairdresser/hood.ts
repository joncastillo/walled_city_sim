import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { nickel } from './chair'
import { paintedMap } from '../../../../materials/painted'

function joint(g: T.Group, at: [number, number, number], r: number) {
  const ball = new T.Mesh(new T.SphereGeometry(r, 16, 12), nickel)
  ball.position.set(...at)
  g.add(ball)
}

// The wind-up timer's face: minutes round the rim, yellowed, with a thumbed patch under the knob.
let timer: T.Material | undefined
const dial = () => timer ??= new T.MeshStandardMaterial({ roughness: .35, map: canvasMap(128, 128, c => {
  c.fillStyle = '#d8ceb0'; c.fillRect(0, 0, 128, 128)
  const g = c.createRadialGradient(64, 64, 6, 64, 64, 44); g.addColorStop(0, 'rgba(100,72,40,.55)'); g.addColorStop(1, 'rgba(100,72,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  c.strokeStyle = c.fillStyle = '#2a221a'; c.font = 'bold 13px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'
  for (let i = 0; i <= 24; i++) {
    const a = i / 30 * Math.PI * 2 - Math.PI / 2, long = i % 4 ? 5 : 10
    c.lineWidth = i % 4 ? 1.5 : 3; c.beginPath(); c.moveTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); c.lineTo(64 + Math.cos(a) * (60 - long), 64 + Math.sin(a) * (60 - long)); c.stroke()
    if (i % 4 === 0) c.fillText(String(i * 2.5), 64 + Math.cos(a) * 39, 64 + Math.sin(a) * 39)
  }
}) })

// The motor cap behind the crown with its air slots, the timer on the side the barber works from, the maker's
// plate and the padded lip round the mouth.
function fittings(head: T.Group, enamel: T.Material) {
  const cap = new T.Mesh(new T.LatheGeometry([[0, -.318], [.048, -.316], [.082, -.305], [.092, -.285], [.092, -.255]].map(([r, y]) => new T.Vector2(r, y)), 28), enamel)
  head.add(cap)
  const collar = new T.Mesh(new T.TorusGeometry(.093, .004, 6, 28).rotateX(Math.PI / 2), nickel)
  collar.position.y = -.262; head.add(collar)
  for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2, slot = box(head, [Math.cos(a) * .0915, -.284, Math.sin(a) * .0915], [.004, .032, .011], '#17120d')
    slot.rotation.y = -a
  }
  rod(head, [0, -.33, 0], [0, -.317, 0], .012, nickel, 10)
  for (const s of [-1, 1]) {
    // Domed screws round the rim, either side of the pivot.
    for (const a of [.6, 1.25, 1.9, 2.55]) { const x = Math.cos(a) * .22, z = s * Math.sin(a) * .22; rod(head, [x * .99, .055, z * .99], [x * 1.022, .055, z * 1.022], .007, nickel, 8) }
  }
  // The timer: a chrome bezel, its printed face and a ribbed bakelite knob with a white pointer.
  const out = new T.Vector3(.5, 0, -.866), at = (d: number) => out.clone().multiplyScalar(d).setY(-.095)
  const put = (a: number, b: number, radius: number, m: T.Material | string) => rod(head, at(a).toArray(), at(b).toArray(), radius, m, 24)
  put(.2, .226, .052, nickel)
  const face = new T.Mesh(new T.CircleGeometry(.046, 24), dial())
  face.position.copy(at(.2268)); head.add(face)
  // Figures upright once the hood is tipped on its arm: the head's -x is then uppermost.
  const up = new T.Vector3(-1, 0, 0).addScaledVector(out, out.x).normalize()
  face.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(out), up, out))
  put(.226, .25, .019, '#1d1612')
  const pointer = box(head, at(.252).toArray(), [.005, .002, .03], '#d8ceb0')
  pointer.quaternion.copy(face.quaternion); pointer.rotateX(Math.PI / 2)
  // Maker's plate riveted below the dial.
  const plate = new T.Group(); plate.position.set(out.x * .2195, -.008, out.z * .2195); plate.rotation.y = Math.atan2(out.x, out.z); head.add(plate)
  box(plate, [0, 0, .002], [.07, .026, .003], nickel)
  box(plate, [0, 0, .0038], [.056, .014, .001], '#3a2018')
  for (const x of [-.031, .031]) rod(plate, [x, 0, .003], [x, 0, .0055], .0028, nickel, 6)
  // A vinyl pad round the mouth, split and browned where heads have brushed it.
  const pad = new T.Mesh(new T.TorusGeometry(.228, .011, 10, 48).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#4a3426', roughness: .55 }))
  pad.position.y = .312; head.add(pad)
}

// A wall bracket, a two part swing arm with knuckles, and a fork that holds the hood at its side pivots.
function arm(g: T.Group, at: number, enamel: T.Material) {
  const wall = -2.155, shoulder: [number, number, number] = [-2.1, 2.4, at], elbow: [number, number, number] = [-1.84, 2.47, at], wrist: [number, number, number] = [-1.7, 2.43, at]
  rod(g, [wall, 2.4, at], [-2.1, 2.4, at], .062, enamel, 20)
  rod(g, [wall, 2.4, at - .09], [wall, 2.4, at + .09], .03, nickel, 12)
  // The back plate, screwed to the wall at its four corners, and the rust that has crept down from it.
  box(g, [wall + .006, 2.4, at], [.012, .2, .24], enamel)
  for (const y of [-.075, .075]) for (const z of [-.095, .095]) rod(g, [wall + .01, 2.4 + y, at + z], [wall + .019, 2.4 + y, at + z], .009, '#5a4434', 8)
  for (const [z, long] of [[-.095, .11], [.095, .17], [.02, .07]]) box(g, [wall + .002, 2.3 - long / 2, at + z], [.002, long, .007], '#5a3a24')
  rod(g, shoulder, elbow, .026, enamel, 14)
  rod(g, elbow, wrist, .022, enamel, 14)
  for (const p of [shoulder, elbow, wrist]) joint(g, p, .04)
  rod(g, [wrist[0], wrist[1], at - .232], [wrist[0], wrist[1], at + .232], .02, nickel, 10)
  for (const s of [-1, 1]) rod(g, [wrist[0], wrist[1], at + s * .232], [-1.66, 2.05, at + s * .232], .014, nickel, 8)
  wire(g, [[-2.14, 2.37, at + .05], [-1.95, 2.32, at + .1], [-1.7, 2.1, at + .21]], .007, '#1c1a17')
}

export function dryer(g: T.Group, at: number) {
  const head = new T.Group()
  // Pulled out on its arms behind the customer's chair.
  head.position.set(-1.66, 2.05, at)
  head.rotation.z = -1.75
  g.add(head)
  function shell(profile: number[][], material: T.Material) {
    const section = profile.map(([r, y]) => new T.Vector2(r, y))
    head.add(new T.Mesh(new T.LatheGeometry(section, 36), material))
  }
  // Cream stoved enamel: glossy clearcoat over a worn base, with the gate scan's roughness and relief for chips and pitting.
  const wear = paintedMap('gate', 'rough'), pits = paintedMap('gate', 'normal')
  for (const t of [wear, pits]) { t.wrapS = t.wrapT = T.RepeatWrapping }
  const enamel = new T.MeshPhysicalMaterial({
    color: '#d3c19c', roughness: .75, roughnessMap: wear, normalMap: pits, normalScale: new T.Vector2(.25, .25),
    metalness: .05, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .6,
  })
  const smoked = new T.MeshPhongMaterial({
    color: '#2f2118', transparent: true, opacity: .93, depthWrite: false,
    side: T.DoubleSide, specular: 0x999184, shininess: 78,
  })
  shell([[0,-.265],[.11,-.257],[.176,-.228],[.206,-.17],[.219,-.07],[.219,0],[.221,.08],[.217,.101],[.195,.101],[.193,.055],[0,.055]], enamel)
  shell([[.211,.1],[.216,.142],[.231,.25],[.235,.292],[.232,.306],[.224,.306]], smoked)
  for (const [y,r] of [[.094,.218],[.303,.23],[.013,.221]]) {
    const trim = new T.Mesh(new T.TorusGeometry(r,.005,6,36), nickel)
    trim.rotation.x = Math.PI / 2
    trim.position.y = y
    head.add(trim)
  }
  // The chrome rail slung under the hood and the strut along each side (P16).
  wire(head, [[.2,-.05,0],[.265,-.01,0],[.285,.08,0],[.285,.24,0],[.228,.29,0]], .011, nickel)
  for (const s of [-1,1]) rod(head,[-.04,0,s*.245],[-.075,.29,s*.232],.011,nickel,8)
  rod(head,[0,.055,0],[0,.062,0],.193,'#271f1a',36)
  for (let i = -6; i <= 6; i++) {
    const z = i * .027
    const w = Math.sqrt(.188 ** 2 - z*z)
    rod(head,[-w,.067,z],[w,.067,z],.004,'#786d5c',6)
  }
  for (const s of [-1,1]) {
    rod(head,[0,0,s*.207],[0,0,s*.247],.037,nickel,20)
    rod(head,[0,0,s*.247],[0,0,s*.254],.02,'#3f3930',16)
  }
  fittings(head, enamel)
  arm(g, at, enamel)
}
