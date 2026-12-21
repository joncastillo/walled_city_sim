import * as T from 'three'
import { rod, wire } from '../../../../engine/objects'
import { nickel } from './chair'
import { paintedMap } from '../../../../materials/painted'

function joint(g: T.Group, at: [number, number, number], r: number) {
  const ball = new T.Mesh(new T.SphereGeometry(r, 16, 12), nickel)
  ball.position.set(...at)
  g.add(ball)
}

// A wall bracket, a two part swing arm with knuckles, and a fork that holds the hood at its side pivots.
function arm(g: T.Group, at: number, enamel: T.Material) {
  const wall = -2.155, shoulder: [number, number, number] = [-2.1, 2.4, at], elbow: [number, number, number] = [-1.84, 2.47, at], wrist: [number, number, number] = [-1.7, 2.43, at]
  rod(g, [wall, 2.4, at], [-2.1, 2.4, at], .062, enamel, 20)
  rod(g, [wall, 2.4, at - .09], [wall, 2.4, at + .09], .03, nickel, 12)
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
  arm(g, at, enamel)
}
