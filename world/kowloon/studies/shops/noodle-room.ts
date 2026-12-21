import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, random, glow, light, wire, place } from './kit'
import { grimy, floured } from './flour-wear'
import { bag } from './crumple'
import { artMaterial } from './art'
import { wallFan } from '../../../../components/household/wall-fan'

// The room of the noodle workshop: floor, walls, stacks and fittings, laid out from P29 (study-8).
type Point = [number, number, number]

// A pixel of the 1020 x 669 photograph, cast from the study camera onto the plane at this depth.
const eye = new T.PerspectiveCamera(57, 1500 / 997)
eye.position.set(.2, 1.3, .25)
eye.rotation.set(-.2, .08, 0, 'YXZ')
eye.updateMatrixWorld()
eye.updateProjectionMatrix()
function at(u: number, v: number, z: number): Point {
  const ray = new T.Vector3(u / 510 - 1, 1 - v / 334.5, .5).unproject(eye).sub(eye.position)
  const p = ray.multiplyScalar((z - eye.position.z) / ray.z).add(eye.position)
  return [p.x, p.y, p.z]
}

// One painted surface from art/, tiled and tinted.
const painted = new Map<string, T.MeshStandardMaterial>()
function art(name: string, tint = '#ffffff', rx = 1, ry = 1, roughness = .8) {
  const key = [name, tint, rx, ry, roughness].join()
  if (!painted.has(key)) {
    const made = artMaterial(name).clone(), map = made.map!.clone()
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(rx, ry)
    map.needsUpdate = true
    made.map = map
    made.color.set(tint)
    made.roughness = roughness
    painted.set(key, made)
  }
  return painted.get(key)!
}

// A slab with four corners (in order round the face) given thickness by the offset.
function slab(g: T.Object3D, corners: Point[], offset: Point, material: T.Material, tile = .6) {
  const top = corners.map(p => new T.Vector3(...p)), low = top.map(p => p.clone().add(new T.Vector3(...offset)))
  const position: number[] = [], uv: number[] = []
  const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
    const along = b.clone().sub(a), normal = along.clone().cross(d.clone().sub(a)).normalize(), across = normal.cross(along.normalize())
    for (const p of [a, b, c, a, c, d]) {
      position.push(p.x, p.y, p.z)
      const q = p.clone().sub(a)
      uv.push(q.dot(along) / tile, q.dot(across) / tile)
    }
  }
  const middle = [...top, ...low].reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(8)
  const out = (q: T.Vector3[]) => {
    const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]))
    const centre = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(.25)
    if (n.dot(centre.sub(middle)) < 0) q.reverse()
    face(q[0], q[1], q[2], q[3])
  }
  out([...top])
  out([...low])
  for (let i = 0; i < 4; i++) out([top[i], top[(i + 1) % 4], low[(i + 1) % 4], low[i]])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex([...Array(position.length / 3).keys()])
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  g.add(mesh)
  return mesh
}

// A square timber running from one point to another.
function beam(g: T.Object3D, a: Point, b: Point, w: number, h: number, material: T.Material) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), length = from.distanceTo(to)
  const mesh = box(g, [0, 0, 0], [w, h, length], material)
  mesh.position.copy(from).add(to).multiplyScalar(.5)
  mesh.lookAt(to.clone().add(g.getWorldPosition(new T.Vector3())))
  return mesh
}

const soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p

// A filled cloth sack lying flat: full in the middle, pinched into a sewn flange at each end, creased.
function sack(g: T.Object3D, w: number, h: number, d: number, seed: number, cloth: T.Material) {
  const r = random(seed * 53 + 3), geo = new T.SphereGeometry(1, 44, 24), p = geo.attributes.position, uv = geo.attributes.uv
  const sag = .012 + r() * .014, lean = r() < .5 ? -1 : 1
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), x = soft(a, .4), end = Math.abs(x)
    const full = 1 - .72 * end ** 5 + .06 * Math.sin(a * 3 + seed), ear = end ** 8 * Math.abs(c) ** 2
    const z = soft(c, .5) * d / 2 * (1 - .16 * end ** 2 + .24 * ear)
    const crease = .009 * Math.sin(x * 19 + z * 23 + seed) * end + .006 * Math.sin(x * 7 - z * 31 + seed * 2) + .004 * Math.sin(x * 41 + seed) * end * end
    const y = soft(b, .55) * h / 2 * full + crease * 1.5 - sag * x * x * (x * lean > 0 ? 1.6 : .5)
    p.setXYZ(i, x * w / 2 * (1 + .09 * ear), y, z)
    uv.setXY(i, x * w * .35 + seed * .37, (y + z) * .45 + seed * .53)
  }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, cloth)
  g.add(mesh)
  for (const s of [-1, 1]) {
    const seam = box(mesh, [s * w * .495, -sag * (s * lean > 0 ? 1.6 : .5) - .004, 0], [.028, .016, d * .74], cloth)
    seam.rotation.set((r() - .5) * .3, (r() - .5) * .12, -s * (.1 + r() * .5))
  }
  return mesh
}

// A carton with taped flaps; a painted print, if any, lies on its front.
function carton(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, card: T.Material, print?: T.Material, yaw = 0) {
  const c = place(g, new T.Group(), x, y, z, yaw)
  box(c, [0, h / 2, 0], [w, h, d], card)
  if (print) place(c, new T.Mesh(new T.PlaneGeometry(w - .012, h - .012), print), 0, h / 2, d / 2 + .002)
  for (const s of [-1, 1]) box(c, [s * w / 4, h + .004, 0], [w / 2 - .008, .008, d + .006], card).rotation.z = s * .025
  box(c, [0, h + .01, 0], [.05, .003, d + .012], art('noodle-kraft', '#b89a68'))
  return c
}

// A sheet of flattened sacking or old cardboard, rumpled and drooping at its edges.
function rag(g: T.Object3D, x: number, y: number, z: number, w: number, d: number, seed: number, material: T.Material) {
  const r = random(seed * 29 + 1), geo = new T.PlaneGeometry(w, d, 10, 7), p = geo.attributes.position
  const droop = .05 + r() * .12, phase = r() * 6
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / w * 2, b = p.getY(i) / d * 2
    p.setXYZ(i, p.getX(i) * (1 + .1 * Math.sin(b * 4 + phase)), -droop * a ** 4 - .04 * b * b + .022 * Math.sin(a * 6 + b * 3 + phase) + .012 * Math.sin(b * 9 - a * 5),
      -p.getY(i) * (1 + .12 * Math.sin(a * 3 + phase)))
  }
  geo.computeVertexNormals()
  const mesh = place(g, new T.Mesh(geo, material), x, y, z, (r() - .5) * .7)
  mesh.rotation.z = (r() - .5) * .35
  return mesh
}

// Many small loose pieces on the floor in one instanced draw.
function litter(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, count: number, seed: number, tones: string[], put: (r: () => number, o: T.Object3D) => void) {
  const r = random(seed), mesh = new T.InstancedMesh(geometry, material, count), o = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    put(r, o)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, tone.set(tones[Math.floor(r() * tones.length)]))
  }
  mesh.userData.live = true
  g.add(mesh)
}

export function room(g: T.Group, W: number, D: number) {
  const r = random(808)
  const said = sections(g)
  const iron = art('noodle-iron', '#6a665c'), wood = art('noodle-iron', '#8a6a48', 1.5, 1), timber = art('noodle-iron', '#4e3d2a', 2, .4)
  const card = grimy('#8c704a', 78, { carton: true, flour: .35, dirt: .9 }), card2 = grimy('#6e5636', 79, { carton: true, flour: .2, dirt: 1 }), dark = art('noodle-iron', '#34322c')
  const cloth = art('noodle-sack', '#dedad2', 1, 1, .92)

  // Dark trodden floor.
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), art('noodle-floor', '#6a5e4a', W / 1.4, D / 1.4, .9)), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
  // Stained plaster: the left wall, and a partition closing the back of the working room.
  place(g, new T.Mesh(new T.PlaneGeometry(D, 2.7), art('noodle-wall', '#b4bca6', 3.6, 1.9, .95)), -W / 2 + .002, 1.35, -D / 2, Math.PI / 2)
  place(g, new T.Mesh(new T.PlaneGeometry(W, 2.7), art('noodle-wall', '#59625a', 2, 1.2, .95)), 0, 1.35, -3.66)

  // The broken raised slab in the aisle, a second broken layer under it, and the rubbish trodden round both.
  const concrete = art('noodle-floor', '#c9c6ba', 1, 1, .95)
  const on = (u: number, v: number, y: number): Point => {
    const far = at(u, v, -2), k = (y - eye.position.y) / (far[1] - eye.position.y)
    return [eye.position.x + (far[0] - eye.position.x) * k, y, eye.position.z + (far[2] - eye.position.z) * k]
  }
  slab(g, [on(266, 535, .085), on(322, 517, .085), on(397, 541, .085), on(335, 571, .085)], [.012, -.045, .006], concrete, .5)
  slab(g, [on(258, 546, .045), on(300, 530, .045), on(382, 556, .045), on(330, 584, .045)], [-.008, -.05, .01], art('noodle-floor', '#8e897c'), .4)
  slab(g, [on(330, 576, .06), on(372, 553, .06), on(392, 561, .06), on(354, 590, .06)], [.006, -.06, 0], concrete, .3)
  const lump = new T.DodecahedronGeometry(1, 0), grit = new T.MeshStandardMaterial({ roughness: 1 })
  const edge = new T.Vector3(...on(315, 565, 0))
  litter(g, lump, grit, 260, 31, ['#8a867a', '#5c574c', '#a8a294', '#4a3c28', '#6a6458'], (s, o) => {
    const a = s() * Math.PI * 2, far = s() * s()
    const size = .006 + s() ** 3 * .032
    o.position.set(edge.x + Math.cos(a) * far * .55, size * .4, edge.z + Math.sin(a) * far * .8 + .05)
    o.scale.set(size, size * (.35 + s() * .4), size * (.6 + s() * .6))
    o.rotation.set(s() * .5, s() * 6, s() * .5)
  })
  litter(g, new T.BoxGeometry(1, 1, 1), grit, 150, 32, ['#b8b2a0', '#8a7a56', '#d0ccc0', '#5a2a22', '#40584c'], (s, o) => {
    o.position.set(-.95 + s() * 1.1, .006 + s() * .004, -1.0 - s() * 2.1)
    o.scale.set(.006 + s() * .035, .002, .004 + s() * .016)
    o.rotation.set((s() - .5) * .3, s() * 6, (s() - .5) * .3)
  })
  said('shop-noodle-workroom')

  // Flour sacks, five high, each placed by its outline in the photograph, on a crate stand.
  const front = -2.85, deep = .46
  for (const [i, [u0, v0, u1, v1, yaw]] of ([[150, 308, 262, 342, .06], [147, 275, 272, 312, -.05], [146, 242, 303, 280, .04], [147, 210, 297, 246, -.03], [140, 173, 290, 213, .02]] as const).entries()) {
    const a = at(u0, v0, front), b = at(u1, v1, front)
    sack(g, b[0] - a[0], (a[1] - b[1]) * 1.1, deep, i + 4, cloth).position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, front - deep * .35)
    g.children[g.children.length - 1].rotation.y = yaw
  }
  const seat = at(150, 340, front)[1]
  box(g, [-1.52, seat - .03, -3.03], [.82, .06, .5], wood)
  for (const x of [-1.86, -1.18]) for (const z of [-3.22, -2.84]) box(g, [x, (seat - .06) / 2, z], [.06, seat - .06, .06], dark)
  carton(g, -1.52, 0, -3.04, .56, seat - .14, .4, card2)
  said('shop-flour-sacks')

  // The floured board tipped on the left, its wooden lip, and the pale sheet leaning on the wall behind it.
  const lip: Point[] = [at(-40, 322, -1.86), at(192, 291, -1.9)], rear: Point[] = [at(136, 240, -2.27), at(-40, 246, -2.22)]
  const dusted = floured(75)
  dusted.color.set('#bcbfb4')
  slab(g, [lip[0], lip[1], rear[0], rear[1]], [0, -.03, 0], dusted, .8)
  beam(g, [lip[0][0], lip[0][1] - .035, lip[0][2] + .01], [lip[1][0], lip[1][1] - .035, lip[1][2] + .01], .03, .075, wood)
  beam(g, lip[1], rear[0], .028, .045, wood)
  for (const p of [lip[1], rear[0]]) box(g, [p[0] - .12, (p[1] - .12) / 2, p[2]], [.06, p[1] - .12, .06], dark)
  box(g, [-1.68, .8, -2.1], [.58, .16, .4], art('noodle-iron', '#55534a'))
  box(g, [-1.68, .36, -2.1], [.5, .72, .34], dark)
  slab(g, [at(68, 262, -2.7), at(150, 292, -2.7), at(153, 204, -2.82), at(82, 180, -2.82)], [0, 0, -.015], art('noodle-sack', '#a9aaa2'), .5)
  said('shop-noodle-workroom')

  // The helper's work bench: an old floury chest with a board on top and a square tin propped behind.
  const chest = art('noodle-iron', '#75705c', 1, 1)
  box(g, [-1.14, .3, -2.43], [.52, .6, .34], chest)
  for (const x of [-1.39, -.89]) box(g, [x, .34, -2.25], [.035, .68, .03], dark)
  box(g, [-1.14, .625, -2.4], [.56, .035, .42], wood)
  slab(g, [[-1.34, .648, -2.22], [-.92, .648, -2.24], [-.95, .648, -2.5], [-1.36, .648, -2.48]], [0, -.008, 0], dusted, .5)
  box(g, [-1.16, .74, -2.6], [.5, .22, .03], chest)
  const lid = at(261, 282, -2.45), tin = place(g, new T.Group(), lid[0], lid[1], lid[2])
  tin.rotation.z = .12
  const pewter = art('noodle-iron', '#a4aa96')
  box(tin, [0, 0, 0], [.19, .2, .07], pewter)
  for (const s of [-1, 1]) {
    box(tin, [0, s * .093, .038], [.19, .014, .012], pewter)
    box(tin, [s * .088, 0, .038], [.014, .2, .012], pewter)
    box(tin, [0, 0, .04], [.012, .22, .008], iron).rotation.z = s * .74
  }
  box(g, [lid[0], (lid[1] - .1) / 2 + .32, -2.5], [.05, lid[1] - .74, .05], dark)
  said('shop-dough-trough')

  // The old yellow cabinet, rusted, on a stand of boxes.
  const yellow = art('noodle-cupboard', '#c2b27a', .5, 1, .7), face = art('noodle-cupboard', '#d8ca94', 1, 1, .6), rim = art('noodle-cupboard', '#8a7640', .2, 1)
  box(g, [-.11, .915, -3.2], [.68, .69, .38], yellow)
  place(g, new T.Mesh(new T.PlaneGeometry(.66, .67), face), -.11, .915, -3.008)
  box(g, [-.11, 1.268, -3.19], [.71, .026, .42], rim)
  for (const x of [-.442, .13, .224]) box(g, [x, .915, -3.004], [.016, .69, .012], rim)
  for (const y of [.585, 1.235]) box(g, [-.11, y, -3.004], [.68, .022, .012], rim)
  for (const y of [.74, 1.1]) rod(g, [-.425, y - .04, -2.996], [-.425, y + .04, -2.996], .008, iron, 8)
  drum(g, -.2, 1.281, -3.12, .035, .09, art('noodle-sack', '#9aa49a'))
  drum(g, -.02, 1.281, -3.16, .045, .065, dark)
  drum(g, .13, 1.281, -3.1, .028, .11, art('noodle-iron', '#a0a09a'))
  bag(g, -.34, 1.281, -3.14, .06, .065, '#b9bcb4', 17)
  carton(g, -.28, 0, -3.2, .42, .55, .36, card2)
  carton(g, .14, 0, -3.22, .34, .55, .34, card)
  said('shop-noodle-stock')

  // The stack of cartons behind the child: two below, a printed one above, a tray lid and bags on top.
  const low = carton(g, -.36, 0, -2.37, .42, .47, .34, card, undefined, .05)
  for (const [x, y] of [[.08, .31], [.14, .2], [-.08, .26]]) place(low, new T.Mesh(new T.CircleGeometry(.012, 8), dark), x, y, .172)
  slab(low, [[-.21, .47, .17], [.02, .47, .17], [.04, .56, .2], [-.2, .57, .21]], [0, 0, -.008], card, .3)
  carton(g, .0, 0, -2.39, .28, .46, .3, card2)
  carton(g, -.205, .475, -2.36, .6, .35, .32, card, art('noodle-carton', '#d6c6a4'))
  box(g, [-.185, .845, -2.35], [.66, .022, .38], dark)
  for (const z of [-2.165, -2.535]) box(g, [-.185, .862, z], [.66, .03, .014], dark)
  bag(g, ...at(421, 329, -2.25), .082, .115, '#d4607a', 7)
  bag(g, ...at(470, 327, -2.34), .09, .075, '#c9cabc', 9)
  bag(g, ...at(509, 322, -2.36), .085, .13, '#dad8cc', 12)
  const gadget = at(470, 310, -2.22)
  box(g, gadget, [.09, .055, .05], new T.MeshStandardMaterial({ color: '#1f5a3c', roughness: .5 })).rotation.z = .2
  for (const [dx, c] of [[-.02, '#c8c4b0'], [.02, '#8a2a20']] as const) box(g, [gadget[0] + dx, gadget[1] + .036, gadget[2]], [.022, .02, .03], new T.MeshStandardMaterial({ color: c }))
  wire(g, [[gadget[0], gadget[1], -2.19], [gadget[0] + .09, gadget[1] + .03, -2.18], [gadget[0] + .11, gadget[1] - .05, -2.17], [gadget[0] + .03, .87, -2.17]], .004, '#0e0d0c')
  said('shop-noodle-cartons')

  // The carton further back and the heap of flattened sacking and cardboard above it.
  const c0 = at(366, 307, -3.2), c1 = at(437, 250, -3.2)
  carton(g, (c0[0] + c1[0]) / 2, c0[1], -3.35, c1[0] - c0[0], c1[1] - c0[1], .3, card, art('noodle-carton', '#8a7a60'))
  carton(g, -.74, 0, -3.36, .46, c0[1], .36, card2)
  carton(g, -1.15, 0, -3.4, .34, .72, .34, card)
  box(g, [-.78, c1[1] + .02, -3.35], [.76, .035, .42], dark)
  const rags = [art('noodle-kraft', '#6a5c46'), art('noodle-iron', '#56503e'), art('noodle-sack', '#5c5a4c'), art('noodle-kraft', '#4a4234')]
  for (let i = 0; i < 15; i++) {
    const t = i / 14
    rag(g, -.76 + (r() - .5) * .2 - t * .12, c1[1] + .05 + t * .36 + r() * .025, -3.34 + (r() - .5) * .12, .74 - t * .34 + r() * .14, .34, i, rags[i % 4])
  }
  said('shop-noodle-cartons')

  // The timber loft over the left: its open edge runs back and to the right, with joists, boards and cartons on it.
  const deck = art('noodle-iron', '#3a2f20', 2, 2)
  const nose: Point = [-.8, 1.98, -1.72], tail: Point = [-.13, 1.98, -3.64]
  slab(g, [[-2, 2.08, -1.72], [nose[0], 2.08, nose[2]], [tail[0], 2.08, tail[2]], [-2, 2.08, -3.64]], [0, .035, 0], deck, .7)
  beam(g, nose, tail, .085, .12, timber)
  beam(g, [nose[0] - .03, 2.1, nose[2]], [tail[0] - .03, 2.1, tail[2]], .05, .05, wood)
  for (const [z, x] of [[-1.78, -.83], [-2.36, -.6], [-2.95, -.4], [-3.55, -.2]]) beam(g, [-2, 2.045, z], [x, 2.045, z], .07, .07, timber)
  beam(g, at(92, 93, -2.95), at(272, 22, -2.2), .08, .075, timber)
  beam(g, at(100, 118, -3.3), at(330, 40, -2.5), .045, .04, wood)
  for (let i = 0; i < 6; i++) rod(g, [-1.95, 2.035, -2.0 - i * .28], [-.8 + i * .11, 2.035, -1.95 - i * .28], .012 + (i % 3) * .004, i % 2 ? '#2a241a' : '#4a3c28', 6)
  rod(g, at(316, 92, -2.6), at(455, 40, -2.3), .01, '#2c1c14', 8)
  carton(g, -.72, 2.11, -2.62, .36, .25, .3, card, art('noodle-carton', '#c9b896'), .28)
  carton(g, -.93, 2.11, -2.2, .34, .18, .3, card2, undefined, .2)
  carton(g, -.5, 2.11, -3.12, .3, .2, .3, card2, art('noodle-carton', '#8a7a60'), .3)
  carton(g, -1.45, 2.115, -2.4, .5, .3, .4, card2, undefined, -.1)
  bag(g, ...at(487, 24, -2.6), .06, .1, '#c8c8bc', 21)
  // Old wiring and torn paper hanging off the edge.
  const edgeAt = (t: number, drop = 0): Point => [nose[0] + (tail[0] - nose[0]) * t + .06, 1.98 - drop, nose[2] + (tail[2] - nose[2]) * t]
  for (const [a, b, sag, c] of [[0, .42, .09, '#8a7a3a'], [.2, .75, .13, '#15120f'], [.4, .97, .08, '#8a7a3a'], [.55, 1, .2, '#15120f'], [.05, .6, .05, '#4a4438']] as const)
    wire(g, [edgeAt(a), edgeAt((a * 2 + b) / 3, sag), edgeAt((a + b * 2) / 3, sag * .8), edgeAt(b, .02)], .004, c)
  for (const [t, s] of [[.3, .02], [.72, .032], [.9, .042]]) {
    const scrap = rag(g, ...edgeAt(t, .05), s * 2, s * 1.6, Math.round(t * 40), art('noodle-sack', '#746c5a'))
    scrap.rotation.z = 1.1
  }
  said('shop-noodle-cartons')

  // The wire wall fan on its post, with its flex.
  const fan = wallFan()
  fan.scale.setScalar(.76)
  const sooty = new T.MeshPhongMaterial({ color: '#45463e', shininess: 30 }), grease = new T.MeshPhongMaterial({ color: '#1c2428', shininess: 17 })
  fan.traverse(o => {
    if (o instanceof T.Mesh) o.material = (o.material as T.MeshPhongMaterial).color?.b > .2 && (o.material as T.MeshPhongMaterial).color.r < .1 ? grease : sooty
  })
  place(g, fan, .08, 1.69 - .095, -3.4 - .21, -.2)
  box(g, [.08, 1.35, -3.64], [.07, 2.7, .04], timber)
  for (const [u, c] of [[497, '#15120f'], [510, '#3a3024']] as const)
    wire(g, [at(u, 60, -3.45), at(u + 6, 150, -3.42), at(u - 4, 215, -3.45), at(u + 2, 262, -3.55)], .006, c)
  // The upright pipe right of the maker, the red paper slip and rags hung on the back wall.
  rod(g, at(820, -20, -2.9), at(818, 270, -2.9), .022, dark, 8)
  const slip = at(598, 148, -3.64)
  box(g, [slip[0], slip[1], -3.652], [.14, .17, .006], new T.MeshStandardMaterial({ color: '#7a241a', roughness: .9 }))
  for (const [u, v, c, s] of [[713, 148, '#2c3a4c', 1], [726, 155, '#8a8a84', .7], [737, 146, '#3c4a5a', .85]] as const)
    rag(g, ...at(u, v, -3.6), .09, .28 * s, u, art('noodle-sack', c)).rotation.x = Math.PI / 2
  for (let i = 0; i < 5; i++) wire(g, [at(560 + i * 60, -30, -3.6), at(600 + i * 52, 60 + (i % 3) * 30, -3.55), at(640 + i * 40, 100 + (i % 2) * 70, -3.62)], .007, i % 2 ? '#1a1612' : '#3a2e1c')
  said('shop-noodle-workroom')

  // The lane stands its mixer and cutter at .9 m behind the table: give them a bench.
  box(g, [1.3, .87, -3.33], [1.2, .05, .46], wood)
  for (const x of [.73, 1.87]) for (const z of [-3.52, -3.14]) box(g, [x, .43, z], [.05, .86, .05], dark)
  carton(g, 1.02, 0, -3.34, .44, .5, .36, card2)
  said('shop-noodle-workroom')

  // The two tubes that show in the top corners.
  const lit = new T.MeshBasicMaterial({ color: '#f6fff0', toneMapped: false })
  for (const [a, b] of [[[-1.98, 1.775, -1.9], [-1.37, 1.6, -1.9]], [[1.39, 1.855, -1.9], [1.8, 2.21, -1.9]]] as [Point, Point][]) {
    rod(g, a, b, .022, lit, 10)
    beam(g, [a[0], a[1] + .045, a[2] - .03], [b[0], b[1] + .045, b[2] - .03], .07, .035, art('noodle-iron', '#8a8c80'))
    for (const p of [a, b]) box(g, p, [.035, .055, .055], dark)
  }
  said('shop-tube-light')
  light(g, [-1.45, 1.6, -1.8], '#d4f0d8', 2.6, 3.4)
  light(g, [.55, 1.72, -1.2], '#ffd39a', 2.9, 3)
  light(g, [-.35, 1.5, -.55], '#ffc590', 2, 2.8)
  light(g, [-.3, 1.8, -2.75], '#d8e0c8', .8, 3)
}

// A small tin or bottle standing at the given base.
function drum(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, material: T.Material) {
  place(g, new T.Mesh(new T.CylinderGeometry(radius, radius, height, 14), material), x, y + height / 2, z)
}
