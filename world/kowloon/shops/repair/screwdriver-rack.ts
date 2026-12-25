import * as T from 'three'
import { screwdriver } from '../../../../components/props/screwdriver'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'

// The repairer's screwdrivers, stall frame: eight stood by size in a drilled wooden rack at the right of the
// bench, three left lying where they were last used, and the long nosed pliers and cutters beside the rack.
export function driverRack(g: T.Group) {
  const r = random(3011), wood = reclaimed(3), top = .845
  // cx keeps the block a finger's width clear of the test meter.
  const cx = 4.22, cz = -4.71, holes = .036
  const drilled = Array.from({ length: 8 }, (_, i) => (i - 3.5) * holes)
  const shade = blockShade(.31, .064)
  // The bench lamp stands to the left and behind, so the shade shows more to the right and front.
  shade.position.set(cx + .004, top + .001, cz + .004)
  g.add(shade)
  // A drilled foot block and a thin guide rail, eased on every arris. The tips pass through to the bench.
  slab(g, [cx, top, cz], [.31, .018, .064], wood, drilled, .0052)
  slab(g, [cx, top + .066, cz], [.292, .012, .05], wood, drilled, .0055)
  for (const [width, depth, y] of [[.306, .06, .018], [.284, .046, .078]]) {
    const film = handling(width, depth, drilled)
    film.position.set(cx, top + y + .0002, cz)
    g.add(film)
  }
  const iron = new T.MeshStandardMaterial({ color: '#6d665a', roughness: .5, metalness: .75 })
  for (const s of [-1, 1]) {
    slab(g, [cx + s * .149, top + .018, cz], [.012, .064, .054], wood)
    // Slotted screws through the end boards, no two driven home at the same angle.
    for (const y of [top + .009, top + .072]) {
      rod(g, [cx + s * .1545, y, cz], [cx + s * .1565, y, cz], .0042, iron, 12)
      box(g, [cx + s * .1566, y, cz], [.0004, .0011, .0068], '#16110b').rotation.x = r() * 3
    }
  }
  const tones = ['#b3271e', '#c8961c', '#b3271e', '#1f5c44', '#c8961c', '#284a82', '#8a5a2c', '#b3271e']
  for (const [i, color] of tones.entries()) {
    const size = 1 - i / 14
    const tool = screwdriver({ long: .066 + size * .05 + r() * .008, grip: .0075 + size * .0055, color, cross: i % 3 === 2 })
    tool.position.set(cx + drilled[i], top + .002, cz)
    // Each leans a hair in its hole.
    tool.rotation.set((r() - .5) * .024, r() * 3, (r() - .5) * .024)
    g.add(tool)
  }
  // Put down where they were last wanted, each resting on its tip and the swell of its handle.
  for (const [x, z, turn, color, long] of [[2.82, -4.665, .25, '#b3271e', .085], [3.56, -4.675, -2.8, '#c8961c', .1], [3.93, -4.652, 3.05, '#1f5c44', .06]] as const) {
    const grip = .0105, lying = new T.Group(), roll = new T.Group(), tool = screwdriver({ long, grip, color, cross: turn < 0 })
    // A crest of the fluting, not a groove, is underneath.
    tool.rotation.y = Math.PI / 6
    roll.add(tool)
    roll.rotation.z = -Math.PI / 2 + Math.asin((grip * 1.02 - .0014) / (long + .06))
    lying.add(roll)
    lying.position.set(x, top + .002, z)
    lying.rotation.y = turn
    g.add(lying)
    const under = contactShadow(long + .11, .034, .001), middle = (long + .08) / 2
    under.position.set(x + Math.cos(turn) * middle, top + .0008, z - Math.sin(turn) * middle)
    under.rotation.z = turn
    g.add(under)
  }
  pliers(g, 4.245, top + .005, -4.652, 3.12, '#a32c1e', .05)
  pliers(g, 2.66, top + .005, -4.685, .28, '#1f1d1a', .022)
}

// A board of the given size standing on `at`, its arrises eased, with round holes bored down it at the given
// offsets along x.
function slab(g: T.Group, [x, y, z]: [number, number, number], [wide, tall, deep]: [number, number, number], wood: T.Material, holes: number[] = [], bore = 0) {
  const ease = .0014, w = wide / 2, d = deep / 2
  const shape = new T.Shape([new T.Vector2(-w, -d), new T.Vector2(w, -d), new T.Vector2(w, d), new T.Vector2(-w, d)])
  for (const at of holes) shape.holes.push(new T.Path().absarc(at, 0, bore, 0, Math.PI * 2, true))
  const geo = new T.ExtrudeGeometry(shape, { depth: tall - ease * 2, bevelThickness: ease, bevelSize: ease, bevelOffset: -ease, bevelSegments: 2, curveSegments: 10 })
  geo.rotateX(-Math.PI / 2).translate(0, ease, 0)
  // Extruded faces carry metres as their coordinates; lay the planks at the same scale as on the boxes.
  const uv = geo.attributes.uv, tile = wood.userData.grain
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile + x * 7, uv.getY(i) / tile + y * 13)
  const mesh = new T.Mesh(geo, wood)
  mesh.position.set(x, y, z)
  g.add(mesh)
}

// Years of greasy fingers on a drilled face: a black ring round each hole, oil, nicks and a rubbed front edge.
function handling(width: number, depth: number, holes: number[]) {
  const px = 2000, W = Math.round(width * px), H = Math.round(depth * px), r = random(Math.round(width * 9000))
  const map = canvasMap(W, H, c => {
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(22,13,6,${.05 + r() * .14})`
      c.beginPath(); c.ellipse(r() * W, r() * H, 5 + r() * 30, 3 + r() * 14, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = r() * H, a = (r() - .5) * 1.6, long = 3 + r() * 18
      c.strokeStyle = r() < .5 ? `rgba(214,178,128,${.2 + r() * .3})` : `rgba(16,9,3,${.3 + r() * .3})`
      c.lineWidth = .8 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(206,168,116,${.12 + r() * .25})`
      c.fillRect(r() * W, H - 1 - r() * r() * 9, 4 + r() * 24, 1 + r() * 3)
    }
    for (const at of holes) {
      const x = (at + width / 2) * px, ring = c.createRadialGradient(x, H / 2, 11, x, H / 2, 24 + r() * 8)
      ring.addColorStop(0, 'rgba(14,9,4,.8)')
      ring.addColorStop(1, 'rgba(14,9,4,0)')
      c.fillStyle = ring
      c.fillRect(x - 34, 0, 68, H)
    }
    // Nothing is painted over the open holes.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (const at of holes) { c.beginPath(); c.arc((at + width / 2) * px, H / 2, 13, 0, 7); c.fill() }
  })
  return new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .48, polygonOffset: true, polygonOffsetFactor: -2 }))
}

// The shade under the block, fitted to its footprint: dark along the foot and gone within 25 mm.
function blockShade(wide: number, deep: number) {
  const px = 1000, spread = .026, W = Math.round((wide + spread * 2) * px), H = Math.round((deep + spread * 2) * px)
  const map = canvasMap(W, H, c => {
    const around = (out: number, alpha: number) => {
      c.fillStyle = `rgba(8,6,4,${alpha})`
      c.beginPath(); c.roundRect(spread * px - out, spread * px - out, wide * px + out * 2, deep * px + out * 2, out + 1); c.fill()
    }
    for (let out = 24; out > 0; out -= 2) around(out, .075)
    around(2, .45)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(W / px, H / px).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  mesh.userData.contact = true
  return mesh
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
  tool.position.set(x, y, z)
  tool.rotation.y = turn
  g.add(tool)
}
