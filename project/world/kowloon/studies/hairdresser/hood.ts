import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { nickel } from './chair'
import { tier } from '../../../../../engine/quality'
import { hoodFinishes } from './hood-paint'

// Round parts get fewer sides on phones.
const round = () => tier === 'low' ? 32 : 64

// A turned part: a section of [radius, height] points swept round the y axis.
function turned(section: number[][], material: T.Material, sides = round()) {
  const points = section.map(([r, y]) => new T.Vector2(r, y))
  const geometry = new T.LatheGeometry(points, sides)
  // Space the paint by distance along the shell, including the long straight lip.
  const length = [0]
  for (let i = 1; i < points.length; i++) length.push(length[i - 1] + points[i].distanceTo(points[i - 1]))
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setY(i, length[i % points.length] / length[length.length - 1])
  return new T.Mesh(geometry, material)
}

// A hinge in the swing arm: a drum across the arm, a bolt through it and a three lobed hand knob that locks it.
function knuckle(g: T.Group, [x, y, z]: [number, number, number]) {
  const { bakelite } = hoodFinishes()
  rod(g, [x, y, z - .034], [x, y, z + .034], .036, nickel, 20)
  rod(g, [x, y, z - .0355], [x, y, z + .0355], .004, bakelite, 8)
  for (const s of [-1, 1]) rod(g, [x, y, z + s * .034], [x, y, z + s * .041], .016, nickel, 6)
  rod(g, [x, y, z + .041], [x, y, z + .056], .014, bakelite, 16)
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + .5
    rod(g, [x + Math.cos(a) * .015, y + Math.sin(a) * .015, z + .045], [x + Math.cos(a) * .015, y + Math.sin(a) * .015, z + .055], .009, bakelite, 12)
  }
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
  head.add(turned([[.014, -.318], [.048, -.316], [.07, -.311], [.082, -.305], [.089, -.296], [.092, -.285], [.092, -.255]], enamel))
  const collar = new T.Mesh(new T.TorusGeometry(.093, .004, 8, round()).rotateX(Math.PI / 2), nickel)
  collar.position.y = -.262; head.add(collar)
  for (let k = 0; k < 20; k++) {
    const a = k / 20 * Math.PI * 2, slot = box(head, [Math.cos(a) * .0912, -.28, Math.sin(a) * .0912], [.0024, .022, .0055], '#2c261d')
    slot.rotation.y = -a
  }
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
  put(.226, .25, .019, hoodFinishes().bakelite)
  // Grip ribs round the knob.
  const across = new T.Vector3().crossVectors(out, new T.Vector3(0, 1, 0)).normalize()
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2, off = across.clone().multiplyScalar(Math.cos(a) * .019).add(new T.Vector3(0, Math.sin(a) * .019, 0))
    rod(head, at(.228).add(off).toArray(), at(.249).add(off).toArray(), .0022, hoodFinishes().bakelite, 6)
  }
  const pointer = box(head, at(.252).toArray(), [.005, .002, .03], '#d8ceb0')
  pointer.quaternion.copy(face.quaternion); pointer.rotateX(Math.PI / 2)
  // Maker's plate riveted below the dial.
  const plate = new T.Group(); plate.position.set(out.x * .2195, -.008, out.z * .2195); plate.rotation.y = Math.atan2(out.x, out.z); head.add(plate)
  box(plate, [0, 0, .002], [.07, .026, .003], nickel)
  box(plate, [0, 0, .0038], [.056, .014, .001], '#3a2018')
  for (const x of [-.031, .031]) rod(plate, [x, 0, .003], [x, 0, .0055], .0028, nickel, 6)
  // A vinyl pad round the mouth, split and browned where heads have brushed it, with its welted seam.
  const { vinyl } = hoodFinishes()
  for (const [r, thick, y] of [[.228, .011, .312], [.2385, .0022, .312]]) {
    const pad = new T.Mesh(new T.TorusGeometry(r, thick, 10, round()).rotateX(Math.PI / 2), vinyl)
    pad.position.y = y; head.add(pad)
  }
}

// A wall bracket, a two part swing arm with knuckles, and a fork that holds the hood at its side pivots.
function arm(g: T.Group, head: T.Group, at: number, enamel: T.Material) {
  const wall = -2.155, shoulder: [number, number, number] = [-2.1, 2.4, at], elbow: [number, number, number] = [-1.84, 2.47, at], wrist: [number, number, number] = [-1.7, 2.43, at]
  rod(g, [wall, 2.4, at], [-2.1, 2.4, at], .062, enamel, 20)
  rod(g, [wall, 2.4, at - .09], [wall, 2.4, at + .09], .03, nickel, 12)
  // The back plate, screwed to the wall at its four corners, and the rust that has crept down from it.
  box(g, [wall + .006, 2.4, at], [.012, .2, .24], enamel)
  for (const y of [-.075, .075]) for (const z of [-.095, .095]) rod(g, [wall + .01, 2.4 + y, at + z], [wall + .019, 2.4 + y, at + z], .009, '#5a4434', 8)
  const { runs } = hoodFinishes()
  const stain = new T.Mesh(new T.PlaneGeometry(.24, .25), runs)
  stain.rotation.y = Math.PI / 2
  stain.position.set(wall + .0025, 2.175, at)
  g.add(stain)
  rod(g, shoulder, elbow, .024, enamel, 20)
  rod(g, elbow, wrist, .02, enamel, 20)
  for (const p of [shoulder, elbow, wrist]) knuckle(g, p)
  // The fork: a cross bar through the wrist and two legs down to the hood's pivots, rounded at the corners.
  rod(g, [wrist[0], wrist[1], at - .232], [wrist[0], wrist[1], at + .232], .016, nickel, 16)
  for (const s of [-1, 1]) {
    rod(g, [wrist[0], wrist[1], at + s * .232], [-1.66, 2.05, at + s * .232], .012, nickel, 14)
    const corner = new T.Mesh(new T.SphereGeometry(.017, 16, 12), nickel)
    corner.position.set(wrist[0], wrist[1], at + s * .232); g.add(corner)
  }
  flex(g, head, at, wall + .012)
}

// Both fittings end at the edge of the braid. The motor sleeve follows the head tilt.
function flex(g: T.Group, head: T.Group, at: number, plateX: number) {
  const { braid, bakelite } = hoodFinishes()
  const radius = .0055, tip = -.36
  // Keep the bore inside the flats of the eight-sided phone mesh.
  const bore = radius * .9
  const sleeve = [[bore, tip], [.007, tip], [.008, tip + .002]]
  for (let i = 0; i < 4; i++) {
    const y = tip + .003 + i * .007, r = .008 + i * .0006
    sleeve.push([r, y], [r + .0015, y + .001], [r + .0015, y + .003], [r, y + .004])
  }
  sleeve.push([.01, -.329], [.013, -.328], [.014, -.326], [.014, -.318])
  head.add(turned(sleeve, bakelite))

  const socket = turned([[.014, .0004], [.014, .006], [.011, .008], [.009, .019], [.008, .021], [bore, .021]], bakelite)
  socket.rotation.z = -Math.PI / 2
  socket.position.set(plateX, 2.327, at + .069)
  g.add(socket)

  const exit = (y: number) => new T.Vector3(0, y, 0).applyQuaternion(head.quaternion).add(head.position)
  const entry = (x: number) => socket.position.clone().add(new T.Vector3(x, 0, 0))
  const path = new T.CatmullRomCurve3([
    exit(tip), exit(tip - .032), new T.Vector3(-2.072, 2.105, at + .012),
    new T.Vector3(-2.095, 2.082, at + .041), new T.Vector3(-2.121, 2.1, at + .065),
    new T.Vector3(-2.109, 2.2, at + .069), new T.Vector3(-2.06, 2.294, at + .069),
    entry(.052), entry(.021),
  ])
  const tube = new T.TubeGeometry(path, tier === 'low' ? 48 : 112, radius, tier === 'low' ? 8 : 12)
  const repeats = path.getLength() / (2 * Math.PI * radius)
  const uv = tube.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats)
  g.add(new T.Mesh(tube, braid))
}

export function dryer(g: T.Group, at: number) {
  const head = new T.Group()
  // Pulled out on its arms behind the customer's chair.
  head.position.set(-1.66, 2.05, at)
  head.rotation.z = -1.75
  g.add(head)
  const { enamel, visor, diffuser, liner } = hoodFinishes()
  // The domed back as a smooth curve, then the rolled lip at the mouth.
  const dome = new T.SplineCurve([[0, -.265], [.07, -.262], [.128, -.25], [.176, -.227], [.206, -.172], [.217, -.1], [.219, -.03]]
    .map(([r, y]) => new T.Vector2(r, y))).getPoints(30).map(p => [p.x, p.y])
  head.add(turned([...dome, [.219, 0], [.221, .08], [.221, .097], [.219, .1], [.217, .101], [.195, .101]], enamel))
  // Inside: an aluminium throat and the punched plate the hot air comes through.
  head.add(turned([[.195, .101], [.193, .055], [0, .055]], liner))
  const plate = new T.Mesh(new T.CircleGeometry(.19, round()).rotateX(-Math.PI / 2), diffuser)
  plate.position.y = .0565; head.add(plate)
  head.add(turned([[.211, .1015], [.216, .142], [.231, .25], [.235, .292], [.232, .306], [.224, .306]], visor))
  for (const [y,r] of [[.094,.218],[.303,.23],[.013,.221]]) {
    const trim = new T.Mesh(new T.TorusGeometry(r,.005,8,round()), nickel)
    trim.rotation.x = Math.PI / 2
    trim.position.y = y
    head.add(trim)
  }
  // The chrome rail slung under the hood and the strut along each side (P16).
  wire(head, [[.2,-.05,0],[.265,-.01,0],[.285,.08,0],[.285,.24,0],[.228,.29,0]], .011, nickel)
  for (const r of [.219, .2285]) {
    // Round clamps where the rail is fixed, on the shell and under the rim.
    const y = r === .219 ? -.05 : .29
    rod(head, [r - .006, y, 0], [r + .008, y, 0], r === .219 ? .019 : .014, nickel, 16)
  }
  for (const s of [-1,1]) {
    // Each strut bends in at its end and is fixed to the rim band.
    rod(head,[-.04,0,s*.245],[-.075,.29,s*.232],.01,nickel,12)
    rod(head,[-.075,.29,s*.232],[-.072,.303,s*.2185],.009,nickel,10)
    const bend = new T.Mesh(new T.SphereGeometry(.0105, 12, 8), nickel)
    bend.position.set(-.075,.29,s*.232); head.add(bend)
  }
  // A wire guard over the plate, so no hair touches it.
  for (const r of [.062, .122, .172]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, .0028, 6, round()).rotateX(Math.PI / 2), nickel)
    ring.position.y = .072; head.add(ring)
  }
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + .4, x = Math.cos(a), z = Math.sin(a)
    rod(head, [0, .072, 0], [x * .193, .072, z * .193], .0028, nickel, 6)
    rod(head, [x * .128, .057, z * .128], [x * .122, .072, z * .122], .0028, nickel, 6)
  }
  rod(head, [0, .056, 0], [0, .08, 0], .017, nickel, 20)
  for (const s of [-1,1]) {
    rod(head,[0,0,s*.207],[0,0,s*.247],.037,nickel,20)
    // A domed cap screw in the middle of each tilt boss.
    const cap = new T.Mesh(new T.SphereGeometry(.016, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(s * Math.PI / 2), nickel)
    cap.position.z = s * .2472; cap.scale.z = .55; head.add(cap)
  }
  fittings(head, enamel)
  arm(g, head, at, enamel)
}
