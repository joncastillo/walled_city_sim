import * as T from 'three'
import { rod, wire, random, type XYZ } from '../../../../engine/objects'
import { chipped, plain, softBox } from '../worn-kit'
import { canvasMap } from '../../../materials/canvas-map'
import { bowlShape, china, turned } from './tableware'

// The round folding table of the homes, laid for tea: a lacquered board in an aluminium edge on two crossed tube
// frames, with a pot, three bowls, chopsticks and a dish of melon seeds. 64 cm across, its top at 0.695 m.
const top = .695

function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const ring = (g: T.Object3D, r: number, thick: number, material: T.Material, at: XYZ) =>
  add(g, new T.TorusGeometry(r, thick, 8, Math.ceil(r * 200) + 16).rotateX(Math.PI / 2), material, at)

// Red-brown lacquer after years of meals: mottled, browned where arms rest, rubbed through to the wood in front of
// the seat, ringed faintly by hot bowls and cut here and there.
let lacquered: T.MeshStandardMaterial | undefined
function surface() {
  return lacquered ??= new T.MeshStandardMaterial({ roughness: .42, envMapIntensity: .25, map: canvasMap(1024, 1024, c => {
    const r = random(509)
    c.fillStyle = '#6e2a1b'
    c.fillRect(0, 0, 1024, 1024)
    const cloud = (x: number, y: number, size: number, ink: string) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, ink)
      fade.addColorStop(1, ink.replace(/[\d.]+\)$/, '0)'))
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 260; i++) cloud(r() * 1024, r() * 1024, 20 + r() * 110, ['rgba(40,10,6,.24)', 'rgba(150,62,34,.2)', 'rgba(70,34,16,.22)'][i % 3])
    // The wood's figure showing through the lacquer.
    for (let y = 0; y < 1024; y += 5 + r() * 9) {
      c.strokeStyle = `rgba(36,8,4,${.08 + r() * .16})`
      c.lineWidth = .8 + r() * 2.4
      c.beginPath()
      c.moveTo(0, y)
      c.bezierCurveTo(300, y + r() * 26 - 13, 700, y + r() * 26 - 13, 1024, y + r() * 14 - 7)
      c.stroke()
    }
    // Rubbed through near the seat, and along the edge.
    for (let i = 0; i < 90; i++) cloud(512 + (r() - .5) * 420, 900 + (r() - .5) * 130, 6 + r() * 34, 'rgba(172,126,80,.3)')
    for (let i = 0; i < 500; i++) {
      const a = r() * 7, out = 488 + r() * 22
      c.fillStyle = i % 3 ? `rgba(166,122,78,${.25 + r() * .4})` : 'rgba(30,14,8,.6)'
      c.beginPath()
      c.ellipse(512 + Math.cos(a) * out, 512 + Math.sin(a) * out, 1.5 + r() * 9, 1 + r() * 3, a + 1.57, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 1500; i++) {
      c.strokeStyle = i % 3 ? 'rgba(232,180,148,.13)' : 'rgba(24,6,2,.24)'
      c.lineWidth = .5 + r()
      const x = r() * 1024, y = r() * 1024, a = r() * 7, long = 4 + r() * r() * 70
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long)
      c.stroke()
    }
    for (const [x, y, size] of [[350, 640, 62], [700, 300, 74], [610, 690, 54], [300, 330, 70]]) for (let k = 0; k < 9; k++) {
      const from = r() * 7
      c.strokeStyle = `rgba(214,170,140,${.04 + r() * .07})`
      c.lineWidth = 2 + r() * 5
      c.beginPath()
      c.arc(x + r() * 6, y + r() * 6, size + r() * 4, from, from + .5 + r() * 1.6)
      c.stroke()
    }
  }) })
}

function board(g: T.Object3D) {
  add(g, new T.CylinderGeometry(.307, .307, .02, 72), surface(), [0, top - .01, 0])
  // The edge strip, rolled over, with its two pressed ribs and the screws that hold it.
  const alloy = chipped('#a4a49a')
  add(g, turned([[.305, -.026], [.316, -.025], [.321, -.019], [.319, -.015], [.322, -.011], [.321, -.005], [.315, -.0018], [.3062, -.0016]], 72), alloy, [0, top, 0])
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2 + .2
    add(g, new T.SphereGeometry(.0032, 8, 6), chipped('#5a564c'), [Math.cos(a) * .3215, top - .0125, Math.sin(a) * .3215])
  }
  // Underneath, two battens across the boards.
  const deal = plain('#6a4a2c', .85)
  for (const z of [-.19, .19]) softBox(g, [0, top - .0275, z], [.46, .018, .05], deal, .003)
}

// Two frames of tube, one inside the other, each with a bar on the floor and one under the board.
function legs(g: T.Object3D) {
  const paint = chipped('#3e403a'), rust = chipped('#6a4a30'), rubber = plain('#1c1a18', .92), bright = chipped('#8a867a')
  const under = top - .045, foot = .019
  for (const [half, lean] of [[.215, 1], [.19, -1]]) {
    const low = -.205 * lean, high = .185 * lean
    const z = (y: number) => low + (high - low) * (y - foot) / (under - foot)
    for (const x of [-half, half]) {
      wire(g, [[x, foot, low], [x, .09, z(.09)], [x, under, high]], .0115, paint)
      rod(g, [x, foot + .012, z(foot + .012)], [x, .085, z(.085)], .0122, rust, 12)
      for (const y of [foot, under]) add(g, new T.SphereGeometry(.0125, 12, 8), paint, [x, y, z(y)])
    }
    rod(g, [-half, foot, low], [half, foot, low], .0115, paint, 12)
    rod(g, [-half, under, high], [half, under, high], .0095, paint, 12)
    for (const x of [-half + .006, half - .006]) rod(g, [x - .019, foot, low], [x + .019, foot, low], .019, rubber, 14)
    // Clips that hold the upper bar to its batten.
    for (const x of [-.13, .13]) softBox(g, [x, under + .007, high], [.028, .024, .03], bright, .006)
  }
  // The rivets where the frames cross.
  const cross = foot + (under - foot) * .205 / .39
  for (const s of [-1, 1]) {
    rod(g, [s * .178, cross, 0], [s * .229, cross, 0], .0042, bright, 8)
    for (const x of [.178, .229]) add(g, new T.SphereGeometry(.0075, 10, 8), bright, [s * x, cross, 0])
  }
}

// A round-bellied pot with a lid, a spout and a cane handle over the top.
function pot(g: T.Object3D, [x, y, z]: XYZ) {
  const blue = plain('#2c4f86', .2), cane = plain('#a98448', .6), bind = plain('#5a3c20', .7)
  add(g, turned([[0, 0], [.036, 0], [.038, .006], [.058, .022], [.063, .046], [.054, .07], [.032, .083], [.028, .084], [.03, .088], [.022, .095], [0, .097]], 40), china(), [x, y, z])
  ring(g, .0285, .002, blue, [x, y + .085, z])
  add(g, new T.SphereGeometry(.009, 14, 10), blue, [x, y + .103, z])
  wire(g, [[x + .052, y + .032, z], [x + .078, y + .05, z], [x + .092, y + .08, z]], .0085, china())
  add(g, new T.CircleGeometry(.006, 12).rotateX(-Math.PI / 2), plain('#2a1808', .2), [x + .0932, y + .0835, z])
  wire(g, [[x - .048, y + .066, z], [x - .047, y + .122, z], [x - .022, y + .146, z], [x + .022, y + .146, z], [x + .047, y + .122, z], [x + .048, y + .066, z]], .0046, cane)
  for (const s of [-1, 1]) {
    softBox(g, [x + s * .049, y + .065, z], [.012, .018, .016], blue, .004)
    for (const up of [.09, .098, .106]) ring(g, .0054, .0015, bind, [x + s * .048, y + up, z])
  }
}

function teaThings(g: T.Object3D) {
  const tea = new T.MeshStandardMaterial({ color: '#5a2a06', roughness: .18, envMapIntensity: .2, transparent: true, opacity: .94 })
  pot(g, [-.08, top, .05])
  for (const [i, [x, z]] of [[.12, .07], [.05, -.13], [-.15, -.09]].entries()) {
    add(g, bowlShape(), china(), [x, top, z]).scale.setScalar(.74)
    // Drunk to different depths.
    const depth = [.029, .022, .033][i]
    add(g, new T.CircleGeometry([.0362, .0325, .039][i], 32).rotateX(-Math.PI / 2), tea, [x, top + depth, z])
  }
  // Bamboo chopsticks, one lying a little across the other, their held ends lacquered.
  const bamboo = plain('#b08850', .45), lacquer = plain('#7a1f18', .3)
  for (const [from, to] of [[[.17, .12], [.148, -.085]], [[.186, .116], [.152, -.086]]] as const) {
    const a = new T.Vector3(from[0], top + .0036, from[1]), b = new T.Vector3(to[0], top + .0024, to[1])
    const stick = add(g, new T.CylinderGeometry(.002, .0034, a.distanceTo(b), 10), bamboo, a.clone().add(b).multiplyScalar(.5).toArray())
    stick.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
    const held = a.clone().lerp(b, .14)
    rod(g, a.toArray(), held.toArray(), .0036, lacquer, 10)
  }
  // A dish of red melon seeds and the husks already spat beside it.
  const dish: XYZ = [-.21, top, .095]
  add(g, turned([[0, .003], [.032, .003], [.034, 0], [.04, 0], [.058, .013], [.055, .0155], [.038, .006], [0, .006]], 36), china(), dish)
  const r = random(83), seed = new T.SphereGeometry(1, 8, 6), red = plain('#7c2418', .35), husk = plain('#c4ae84', .8)
  for (let i = 0; i < 70; i++) {
    const a = r() * 7, out = Math.sqrt(r()) * .033
    const one = add(g, seed, red, [dish[0] + Math.cos(a) * out, top + .0085 + (.033 - out) * .28 * r(), dish[2] + Math.sin(a) * out])
    one.scale.set(.0058, .0017, .0038)
    one.rotation.set((r() - .5) * .6, r() * 3, (r() - .5) * .6)
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * 7, out = Math.sqrt(r()) * .045
    const one = add(g, seed, husk, [-.215 + Math.cos(a) * out, top + .001, .018 + Math.sin(a) * out * .7])
    one.scale.set(.0055, .0008, .0028)
    one.rotation.y = r() * 3
  }
}

export function teaTable() {
  const g = new T.Group()
  board(g)
  legs(g)
  teaThings(g)
  return g
}
