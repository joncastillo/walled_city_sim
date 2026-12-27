import * as T from 'three'
import { screwdriver } from '../../../../components/props/screwdriver'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'

// The repairer's screwdrivers, stall frame: eight hung by size through the drilled top rail of a small wooden
// rack at the right of the bench (one hole empty), three left lying where they were last used, and the long
// nosed pliers and cutters beside the rack.
export function driverRack(g: T.Group) {
  const r = random(3011), wood = reclaimed(3), top = .845
  const cx = 4.215, cz = -4.71, pitch = .031, foot = top + .022, rail = top + .128
  const shade = contactShadow(.5, .11, .001)
  shade.position.set(cx, top, cz)
  g.add(shade)

  // Base block with its top arrises eased, two round-headed cheeks and the drilled rail between them.
  const base = timber(outline([[-.032, 0], [.032, 0], [.032, .018], [.028, .022], [-.028, .022], [-.032, .018]]), .304, true)
  put(g, base.rotateY(Math.PI / 2), wood, cx, top, cz)
  const end = outline([[-.028, 0], [.028, 0], [.028, .102]])
  end.quadraticCurveTo(.027, .12, 0, .121)
  end.quadraticCurveTo(-.027, .12, -.028, .102)
  const cheek = timber(end, .012, true).rotateY(Math.PI / 2)
  for (const s of [-1, 1]) put(g, cheek.clone(), wood, cx + s * .146, foot, cz)
  const plank = outline([[-.141, -.023], [.141, -.023], [.141, .023], [-.141, .023]])
  const holes = Array.from({ length: 9 }, (_, i) => (i - 4) * pitch)
  for (const x of holes) plank.holes.push(new T.Path().absarc(x, 0, .005, 0, Math.PI * 2, true))
  put(g, timber(plank, .012, false).rotateX(-Math.PI / 2), wood, cx, rail - .012, cz)

  // Slotted screws through the cheeks into rail and base, gone brown, no two slots turned alike.
  const head = new T.MeshStandardMaterial({ color: '#6b5a48', roughness: .55, metalness: .65 })
  for (const s of [-1, 1]) for (const y of [top + .011, rail - .006]) {
    const face = cx + s * .152
    rod(g, [face - s * .001, y, cz], [face + s * .0016, y, cz], .0042, head, 12)
    box(g, [face + s * .0017, y, cz], [.0005, .0011, .0076], '#17110b').rotation.x = r() * 3
  }

  // Wear: oil gone black round each hole and dripped on the base under each tip.
  const xs = holes.map(x => .5 + x / .282)
  put(g, new T.PlaneGeometry(.282, .046).rotateX(-Math.PI / 2), film('rail', xs), cx, rail + .0003, cz)
  put(g, new T.PlaneGeometry(.282, .054).rotateX(-Math.PI / 2), film('base', xs), cx, foot + .0003, cz)

  const tones = ['#b3271e', '#c8961c', '#b3271e', '#1f5c44', '#c8961c', '#284a82', '#8a5a2c', '#b3271e']
  for (const [i, color] of tones.entries()) {
    const size = 1 - i / 14, long = .056 + size * .038 + r() * .006
    const tool = screwdriver({ long, grip: .0075 + size * .0055, color, cross: i % 3 === 2, worn: .5 + r() * .5 })
    // The ferrule rests on the rail and the tool leans a little in its loose hole.
    const hung = new T.Group()
    tool.position.y = .002 - long
    tool.rotation.y = r() * 3
    hung.position.set(cx + holes[i], rail, cz)
    hung.rotation.set((r() - .5) * .07, 0, (r() - .5) * .04)
    hung.add(tool)
    g.add(hung)
  }
  // Put down where they were last wanted.
  for (const [x, z, turn, color, long] of [[2.82, -4.665, .25, '#b3271e', .085], [3.56, -4.675, -2.8, '#c8961c', .1], [3.93, -4.652, 3.05, '#1f5c44', .06]] as const) {
    const grip = .0105, lying = new T.Group(), tool = screwdriver({ long, grip, color, cross: turn < 0, worn: .8 })
    // It rests on the swell of the handle and the point, so the shank slopes down to the wood.
    const swell = long + .009 + grip * 6.6 * .74, length = long + .009 + grip * 6.6
    tool.rotation.z = -Math.PI / 2 + Math.asin((grip - .001) / swell)
    const under = contactShadow(length * 1.3, .036, -.001)
    under.position.x = length * .55
    lying.add(tool, under)
    lying.position.set(x, top + .0018, z)
    lying.rotation.y = turn
    g.add(lying)
  }
  pliers(g, 4.245, top + .005, -4.652, 3.12, '#a32c1e', .05)
  pliers(g, 2.66, top + .005, -4.685, .28, '#1f1d1a', .022)
}

function put(g: T.Group, geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  g.add(mesh)
}

const outline = (points: [number, number][]) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))

// A sawn and planed piece of the given outline and thickness, centred on its thickness, with a small arris all
// round. `upright` turns the grain to run through the thickness on the edges and up the broad faces.
function timber(shape: T.Shape, thick: number, upright: boolean) {
  const arris = .001
  const geo = new T.ExtrudeGeometry(shape, { depth: thick - arris * 2, curveSegments: 10, bevelEnabled: true,
    bevelSize: arris, bevelThickness: arris, bevelOffset: -arris, bevelSegments: 1 })
  // Extruding leaves the UVs in metres: scale them to the plank picture.
  const uv = geo.attributes.uv, tile = reclaimed(3).userData.grain
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i) / tile, v = uv.getY(i) / tile
    uv.setXY(i, (upright ? v : u) + .31, (upright ? u : v) + .57)
  }
  geo.clearGroups()
  // The rail keeps its bottom at zero; profiles extruded sideways are centred.
  return upright ? geo.translate(0, 0, arris - thick / 2) : geo.translate(0, 0, arris)
}

// Painted grime laid on the wood. `holes` are the hole centres as fractions of the width.
const films = new Map<string, T.Material>()
function film(part: 'rail' | 'base', holes: number[]) {
  const found = films.get(part)
  if (found) return found
  const r = random(part === 'rail' ? 911 : 577)
  const map = canvasMap(1024, 192, c => {
    const blot = (x: number, y: number, inner: number, outer: number, tone: string) => {
      const fade = c.createRadialGradient(x, y, inner, x, y, outer)
      fade.addColorStop(0, `rgba(${tone})`); fade.addColorStop(1, 'rgba(20,13,7,0)')
      c.fillStyle = fade
      c.beginPath(); c.arc(x, y, outer, 0, 7); c.arc(x, y, inner, 0, 7, true); c.fill()
    }
    for (const [i, at] of holes.entries()) {
      const x = at * 1024
      // The last hole has stood empty more than the others and is only lightly marked.
      if (part === 'rail') blot(x, 96, 19, 34 + r() * 16, i === 8 ? '24,15,8,.4' : '24,15,8,.85')
      else for (let k = 0; k < 4; k++) blot(x + (r() - .5) * 34, 96 + (r() - .5) * 40, 0, 6 + r() * (k ? 9 : 22), '18,12,6,.6')
    }
    // Iron filings, flux crumbs and nicks from points that missed the hole.
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 4 ? 'rgba(22,15,9,.55)' : 'rgba(214,190,150,.4)'
      c.lineWidth = 1 + r() * 2
      const x = r() * 1024, y = r() * 192
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 24, y + (r() - .5) * 8); c.stroke()
    }
  })
  const made = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .42, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  films.set(part, made)
  return made
}

// Pliers lying open a little: jaws of the given length, a boxed pivot and two dipped handles.
function pliers(g: T.Group, x: number, y: number, z: number, turn: number, dip: string, jaw: number) {
  const tool = new T.Group(), iron = new T.MeshStandardMaterial({ color: '#77786f', roughness: .36, metalness: .85 })
  for (const s of [-1, 1]) {
    rod(tool, [0, 0, s * .004], [jaw, 0, s * .0022], jaw > .03 ? .0028 : .0042, iron, 8)
    wire(tool, [[0, 0, s * .005], [-.028, 0, s * .011], [-.05, 0, s * .0145]], .0033, iron)
    wire(tool, [[-.042, 0, s * .0135], [-.07, 0, s * .018], [-.105, 0, s * .0165]], .0048, dip)
  }
  box(tool, [-.001, 0, 0], [.018, .008, .016], iron)
  rod(tool, [-.001, .004, 0], [-.001, .0055, 0], .0036, '#3a3832', 10)
  const under = contactShadow((jaw + .105) * 1.3, .07, .0008 - .005)
  under.position.x = (jaw - .105) / 2
  tool.add(under)
  tool.position.set(x, y, z)
  tool.rotation.y = turn
  g.add(tool)
}
