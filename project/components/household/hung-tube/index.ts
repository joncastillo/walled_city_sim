import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A bare fluorescent batten hung on two wires: a folded steel channel, two lampholders, a tube blackened at its ends,
// a starter, flex and a dangling switch cord. Long axis along Z, centre at the origin, tube below the channel.
// Metres. glow 0 is off; up to about .4 is a weak flicker of light.
let maps: { enamel: T.Texture, glass: T.Texture } | undefined, web: T.Material | undefined
function painted() {
  const r = random(131)
  const enamel = canvasMap(512, 64, c => {
    c.fillStyle = '#b9bbae'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(62,52,36,.3)', 'rgba(126,72,34,.35)', 'rgba(232,230,214,.3)'][i % 3]
      c.fillRect(r() * 512, r() * 64, 1 + r() * r() * 9, 1 + r() * 3)
    }
  })
  // The cylinder's V runs along the tube: soot gathers at both ends, fly specks everywhere.
  const glass = canvasMap(256, 1024, c => {
    c.fillStyle = '#e4e2d4'; c.fillRect(0, 0, 256, 1024)
    const ends = c.createLinearGradient(0, 0, 0, 1024)
    for (const [at, a] of [[0, .95], [.06, .75], [.17, 0], [.83, 0], [.94, .75], [1, .95]]) ends.addColorStop(at, `rgba(52,42,30,${a})`)
    c.fillStyle = ends; c.fillRect(0, 0, 256, 1024)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 7 ? 'rgba(96,82,52,.2)' : 'rgba(34,26,16,.45)'; c.fillRect(r() * 256, r() * 1024, 1 + r(), 1 + r() * 2) }
    // The maker's print near one end.
    c.save(); c.translate(128, 800); c.rotate(Math.PI / 2); c.fillStyle = 'rgba(58,62,96,.55)'; c.font = '20px Arial'; c.fillText('FL40D  40W', 0, 0); c.restore()
  })
  return { enamel, glass }
}

// Painted steel, soot, holders and brass are alike on every fitting.
let parts: Record<'steel' | 'grime' | 'holder' | 'brass', T.MeshStandardMaterial> | undefined
function finishes() {
  maps ??= painted()
  return parts ??= {
    steel: new T.MeshStandardMaterial({ map: maps.enamel, roughness: .5, metalness: .35 }),
    grime: new T.MeshStandardMaterial({ color: '#3d3a33', roughness: .8, metalness: .1 }),
    holder: new T.MeshStandardMaterial({ color: '#cbc4ac', roughness: .45 }),
    brass: new T.MeshStandardMaterial({ color: '#8d7446', roughness: .4, metalness: .8 }),
  }
}

// The enamel of a channel whose own tube is alight: what spills round it keeps the steel from reading black against
// a dark ceiling. It counts as part of the lamp, so it goes dull with the glass in daylight.
let spilled: T.MeshStandardMaterial | undefined
const litSteel = () => spilled ??= new T.MeshStandardMaterial({ map: maps!.enamel, roughness: .5, metalness: .35,
  emissive: '#e4dcb4', emissiveMap: maps!.enamel, emissiveIntensity: .3, userData: { lamp: true } })

// The fitting alone, to screw to a wall, arm or ceiling: the channel's back is at y .02 and the tube's axis at y -.038.
// 'spill' lights the channel from its own tube.
export function batten(length = 1.2, glow = 0, tint = '#dfe8d8', spill = false) {
  const g = new T.Group()
  const { steel: dull, grime, holder, brass } = finishes()
  const steel = spill ? litSteel() : dull
  const tube = new T.MeshStandardMaterial({ map: maps!.glass, roughness: .25, emissive: tint, emissiveMap: maps!.glass, emissiveIntensity: glow,
    userData: { lamp: true } })
  box(g, [0, .004, 0], [.05, .028, length], steel)
  // Folded lips run down both sides of the channel.
  for (const s of [-1, 1]) box(g, [s * .03, -.012, 0], [.012, .006, length - .002], steel)
  box(g, [0, .0195, 0], [.044, .003, length - .02], grime)
  rod(g, [0, -.038, -length / 2 + .03], [0, -.038, length / 2 - .03], .0185, tube, 16)
  for (const s of [-1, 1]) {
    const end = s * (length / 2 - .017)
    const socket = new T.Mesh(new RoundedBoxGeometry(.046, .06, .03, 2, .008), holder)
    socket.position.set(0, -.033, end)
    g.add(socket)
    rod(g, [0, -.038, s * (length / 2 - .048)], [0, -.038, s * (length / 2 - .03)], .0196, brass, 14)
    rod(g, [.025, .004, s * length * .46], [.028, .004, s * length * .46], .006, brass, 8)
  }
  // The starter pokes from the side.
  rod(g, [.025, .002, -length * .28], [.052, .002, -length * .28], .011, holder, 12)
  return g
}

// 'paper' is the end the flypaper hangs from: -1 or 1 along Z.
export function hungTube(length = 1.2, glow = 0, drop = .35, { spill = false, paper: end = -1 } = {}) {
  const g = batten(length, glow, undefined, spill)
  const { grime, holder, brass } = finishes()
  // Two wires to the ceiling, and the flex leaves one end for the wall.
  for (const s of [-1, 1]) {
    rod(g, [0, .0175, s * length * .36], [s * .012, drop, s * length * .36 + s * .02], .0016, grime, 4)
    rod(g, [0, .018, s * length * .36], [0, .028, s * length * .36], .006, brass, 8)
  }
  wire(g, [[0, .012, -length / 2], [.01, .03, -length / 2 - .03], [.012, drop * .5 + .02, -length / 2 + .015], [.008, drop, -length / 2 + .05]], .004, grime)
  rod(g, [.02, -.012, length * .3], [.03, -.2, length * .3], .0014, grime, 5)
  const pull = new T.Mesh(new T.SphereGeometry(.009, 10, 8), holder)
  pull.scale.y = 1.5
  pull.position.set(.03, -.21, length * .3)
  g.add(pull)
  // A curl of old flypaper hangs from one end of the channel, black with what it caught.
  const paper = canvasMap(32, 256, c => {
    const r = random(137)
    c.fillStyle = '#a98a36'; c.fillRect(0, 0, 32, 256)
    for (let i = 0; i < 150; i++) { c.fillStyle = 'rgba(20,14,8,.85)'; c.beginPath(); c.ellipse(r() * 32, r() * 256, 1 + r() * 2, .8 + r() * 1.4, r() * 3, 0, 7); c.fill() }
  })
  const curl = new T.PlaneGeometry(.028, .27, 1, 24), at = curl.attributes.position
  for (let i = 0; i < at.count; i++) {
    const down = .5 - at.getY(i) / .27, turn = down * 7, x = at.getX(i)
    at.setXYZ(i, x * Math.cos(turn), at.getY(i), x * Math.sin(turn))
  }
  curl.computeVertexNormals()
  const fly = new T.Mesh(curl, new T.MeshStandardMaterial({ map: paper, roughness: .2, side: T.DoubleSide }))
  fly.position.set(-.034, -.155, end * length * .4)
  g.add(fly)
  // Old cobweb strung between the hanging wires and the channel.
  web ??= new T.MeshLambertMaterial({ color: '#8d8a80', transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, map: canvasMap(128, 128, c => {
    c.strokeStyle = '#fff'; c.lineWidth = 1
    const spoke = (i: number) => [Math.cos(i / 6 * Math.PI / 2), Math.sin(i / 6 * Math.PI / 2)]
    for (let i = 0; i <= 6; i++) { const [x, y] = spoke(i); c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 122, y * 122); c.stroke() }
    for (let ring = 20; ring < 118; ring += 13) for (let i = 0; i < 6; i++) {
      const [x, y] = spoke(i), [u, v] = spoke(i + 1)
      c.beginPath(); c.moveTo(x * ring, y * ring); c.quadraticCurveTo((x + u) * ring * .42, (y + v) * ring * .42, u * ring, v * ring); c.stroke()
    }
  }) })
  const reach = Math.min(.15, drop * .6)
  for (const s of [-1, 1]) {
    const net = new T.Mesh(new T.PlaneGeometry(reach, reach), web)
    net.position.set(.002, .018 + reach / 2, s * (length * .36 - reach / 2))
    net.rotation.y = s * Math.PI / 2
    g.add(net)
  }
  return g
}
