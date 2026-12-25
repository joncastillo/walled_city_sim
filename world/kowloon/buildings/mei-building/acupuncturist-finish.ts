// Fixed surfaces and fittings of the acupuncturist's home, its corner behind the stair and its washroom. No photo
// shows this home: floor tiles, painted dado and stained ceiling are analogues of period flats
// (public/references/study-6.jpg, photo U15), and the medicine stock is inferred from the family's trade. The
// skirting, thresholds, fallen ceiling concrete and where the dirt lies are provisional analogues too.
// Every mesh stays out of the floor's light bake, which is matched by mesh count.
import * as T from 'three'
import { sheet } from './rooms/meis-home/surfaces'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { texturise } from '../../../../components/architecture/b1-parts/materials'
import { wallFinish } from './clinic-walls'
import { ceilingWear, floorWear, homeSkirting } from './acupuncturist-wear'
import { ceilingSpall } from '../../../../components/architecture/ceiling-spall'
import { tag } from '../../../../engine/tag'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, flat, grime, jar, printed, slab, turned } from '../../../../components/household/acupuncture-things'
import { bakedMap, pbrFinish } from '../../../../materials/pbr/maps'
import { painted } from '../../../../materials/painted'

const jute = import.meta.glob<string>('../../../../components/props/sack/textures/*.webp', { eager: true, query: '?url', import: 'default' })
const planks = import.meta.glob<string>('../../../../components/retail/plank-shelf/textures/prop-plank-shelf-v1-*.webp', { eager: true, query: '?url', import: 'default' })

// The Blender parts carry colour only. Where the project already has a surface with relief, they take it from there:
// the sacks are the jute of components/props/sack whole, and the rest keep their colour and take its relief.
const reliefs: Record<string, () => [T.Texture, T.Texture, number]> = {
  'acu-trim': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-door-out': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-door': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-wood': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .7],
  'acu-board': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .7],
  'acu-card': () => surface('carton', 1),
  'acu-card-printed': () => surface('carton', 1),
  'acu-paint': () => surface('teal', .8),
  'acu-gate': () => surface('gate', 1),
  'acu-beam': () => surface('plaster', 1),
  'acu-conduit': () => surface('iron', .6),
  'acu-fuse': () => surface('iron', .6),
}
function surface(name: 'carton' | 'teal' | 'gate' | 'plaster' | 'iron', strength: number): [T.Texture, T.Texture, number] {
  const maps = painted(name)
  return [maps.normalMap!, maps.roughnessMap!, strength]
}

const dressed = new Map<T.Material, T.Material>()
function dress(material: T.MeshStandardMaterial) {
  if (material.name === 'acu-sacking') return pbrFinish(jute, 'prop-jute-sack', { color: '#c9b898', normal: 1.3, key: 'stock', envMapIntensity: .15, vertexColors: true })
  if (material.name === 'acu-mortar') return tarnished()
  // Printed slips lie on the card: see through where the picture is clear, and never hide each other.
  if (material.name.startsWith('acu-slips')) Object.assign(material, { transparent: true, depthWrite: false, alphaTest: .05 })
  const relief = reliefs[material.name]
  if (!relief || material.userData.textured) return material
  if (!dressed.has(material)) {
    const made = material.clone(), [normal, rough, strength] = relief()
    Object.assign(made, { normalMap: normal, roughnessMap: rough, roughness: 1, normalScale: new T.Vector2(strength, strength) })
    dressed.set(material, made)
  }
  return dressed.get(material)!
}

// Old brass: brown tarnish in blooms, verdigris in the low places, bright only where hands have been.
function tarnished() {
  return printed('acu-mortar-tarnish', 512, 256, (c, r) => {
    c.fillStyle = '#705428'; c.fillRect(0, 0, 512, 256)
    for (const [color, count, size] of [['rgba(64,42,20,.34)', 90, 34], ['rgba(40,28,16,.4)', 140, 9], ['rgba(74,104,80,.45)', 60, 7], ['rgba(216,178,96,.3)', 40, 18]] as const) {
      c.fillStyle = color
      for (let i = 0; i < count; i++) { c.beginPath(); c.ellipse(r() * 512, r() * 256, size * (.3 + r()), size * (.2 + r() * .6), r() * 3, 0, Math.PI * 2); c.fill() }
    }
    // turning marks left by the lathe
    c.strokeStyle = 'rgba(40,26,12,.3)'
    for (let y = 3; y < 256; y += 5 + r() * 9) { c.lineWidth = .6 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
  }, .42, .35)
}

function part(parent: T.Object3D, name: string, doc: string) {
  const at = parent.children.length
  b1Part(parent, name)
  for (const added of parent.children.slice(at)) tag(added, doc).traverse(o => { if (o instanceof T.Mesh) o.material = dress(o.material as T.MeshStandardMaterial) })
}

type Hole = { from: number, to: number, sill: number, head: number }
export type AcupuncturistShell = {
  // Floor and ceiling heights; the home's inside faces; the corner behind the stair; the washroom's inside faces.
  floor: number, ceiling: number,
  home: { west: number, east: number, north: number, south: number },
  corner: { west: number, east: number, north: number, south: number },
  washroom: { west: number, east: number, north: number, south: number },
  // Along x on the north wall and the washroom, along z on the east wall.
  cornerDoor: { from: number, to: number, head: number }, door: { from: number, to: number, head: number },
  window: Hole, cornerWindow: Hole, washroomDoor: { from: number, to: number },
}

// The home's walls, floor and ceiling (wall-pictures/acupuncturist.ts).
let made: Record<'floor' | 'dado' | 'ceiling', T.MeshStandardMaterial> | undefined
function finishes() {
  if (made) return made
  made = { floor: wallFinish('home-floor'), dado: wallFinish('home-wall'), ceiling: wallFinish('home-ceiling') }
  return made
}

export function acupuncturistSurfaces(parent: T.Object3D, room: AcupuncturistShell) {
  const { floor, ceiling, home, corner, washroom: wc, door, cornerDoor, window: win } = room
  const finish = finishes(), lift = .004, g = new T.Group()
  const ground = sheet(), top = sheet(), dado = sheet()
  // One wall face from a to b, seen from inside the room, with its openings cut out.
  function face(on: ReturnType<typeof sheet>, a: [number, number], b: [number, number], high: number, wide: number, tall: number, holes: Hole[] = []) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    const piece = (from: number, to: number, low: number, up: number) => {
      if (to - from < .001 || up - low < .001) return
      const at = (s: number, y: number): [number, number, number] => [a[0] + dx * s + dz * lift, floor + y, a[1] + dz * s - dx * lift]
      const map = (s: number, y: number): [number, number] => [s / wide, y / tall]
      on.quad([at(to, low), at(from, low), at(from, up), at(to, up)], [map(to, low), map(from, low), map(from, up), map(to, up)])
      // Skirting along every stretch that reaches the floor, so it breaks at the doors and runs under the windows.
      if (low === 0) homeSkirting(g, [at(from, 0), at(to, 0)], [dz, -dx], Math.abs(to - length) < .001 && convex(b))
    }
    let at = 0
    for (const hole of [...holes].sort((p, q) => p.from - q.from)) {
      piece(at, hole.from, 0, high)
      piece(hole.from, hole.to, 0, Math.min(high, hole.sill))
      piece(hole.from, hole.to, hole.head, high)
      at = hole.to
    }
    piece(at, length, 0, high)
  }
  const flatOn = (on: ReturnType<typeof sheet>, [a, b, c, d]: number[], y: number, up: boolean, size: number) => {
    const uv = (x: number, z: number): [number, number] => [x / size, z / size]
    const points: [number, number][] = up ? [[a, d], [b, d], [b, c], [a, c]] : [[a, c], [b, c], [b, d], [a, d]]
    on.quad(points.map(([x, z]): [number, number, number] => [x, y, z]), points.map(([x, z]) => uv(x, z)))
  }
  const wallT = .05, outer = { west: wc.west - wallT, north: wc.north - wallT }
  // The one corner that juts into the room, on the washroom.
  const convex = ([x, z]: [number, number]) => x === outer.west && z === outer.north
  // The home's floor and ceiling go round the washroom (its own finishes are modelled, see build.ts) in its south-east corner.
  for (const rect of [[home.west, outer.west, home.north, home.south], [outer.west, home.east, home.north, outer.north],
    [corner.west, corner.east, corner.north, corner.south]]) {
    flatOn(ground, rect, floor + lift, true, 1.6)
    flatOn(top, rect, ceiling - lift, false, 2.4)
  }

  // Walls run clockwise seen from above, so each face looks into the room; holes are measured from its start.
  // The painted picture covers 3.84 m along and 2.56 m up.
  const h = ceiling - floor, hole = (from: number, to: number, head = 2.05): Hole => ({ from, to, sill: 0, head })
  face(dado, [home.west, home.north], [home.west, home.south], h, 3.84, 2.56)
  face(dado, [home.west, home.south], [outer.west, home.south], h, 3.84, 2.56,
    [{ from: win.from - home.west, to: win.to - home.west, sill: win.sill, head: win.head }])
  face(dado, [outer.west, home.south], [outer.west, outer.north], h, 3.84, 2.56)
  face(dado, [outer.west, outer.north], [home.east, outer.north], h, 3.84, 2.56, [hole(room.washroomDoor.from - outer.west, room.washroomDoor.to - outer.west)])
  face(dado, [home.east, outer.north], [home.east, home.north], h, 3.84, 2.56, [hole(outer.north - door.to, outer.north - door.from)])
  face(dado, [home.east, home.north], [home.west, home.north], h, 3.84, 2.56, [hole(home.east - cornerDoor.to, home.east - cornerDoor.from)])
  // The corner behind the stair, with its window in the north wall and its door in the south.
  const cw0 = room.cornerWindow
  face(dado, [corner.west, corner.north], [corner.west, corner.south], h, 3.84, 2.56)
  face(dado, [corner.west, corner.south], [corner.east, corner.south], h, 3.84, 2.56, [hole(cornerDoor.from - corner.west, cornerDoor.to - corner.west)])
  face(dado, [corner.east, corner.south], [corner.east, corner.north], h, 3.84, 2.56)
  face(dado, [corner.east, corner.north], [corner.west, corner.north], h, 3.84, 2.56,
    [{ from: corner.east - cw0.to, to: corner.east - cw0.from, sill: cw0.sill, head: cw0.head }])
  g.add(ground.mesh(finish.floor), top.mesh(finish.ceiling), dado.mesh(finish.dado))
  thresholds(g, floor, home, corner, door, cornerDoor)
  floorWear(g, floor + lift, home, outer, corner, door)
  ceilingWear(g, ceiling - lift, home, outer, corner)
  // Concrete fallen from the slab where the flat above leaks, clear of the beams and the tube.
  for (const [x, z, w, d, seed] of [[home.west + .66, home.south - .8, .46, .3, 11], [outer.west + .34, outer.north - .34, .3, .22, 23],
    [corner.east - .62, corner.north + .55, .34, .26, 37]]) ceilingSpall(g, [x, ceiling - lift, z], w, d, finish.ceiling, 2.4, seed)

  // The beams and surface wiring, modelled by tools-project/blender/b1/acu-wiring.py.
  part(g, 'acu-wiring', 'wires')
  // The landing and corner doors and the casement windows, modelled by tools-project/blender/b1/acu-openings.py.
  part(g, 'acu-doors', 'home-doorframe')
  part(g, 'acu-windows', 'room-window')
  part(g, 'acu-landing-door', 'home-doorframe')
  kitchenWall(g, floor, home)
  chestWall(g, floor, home)
  northWall(g, floor, home, cornerDoor)
  // The medicine stock in the corner, modelled by tools-project/blender/b1/acu-stock.py.
  const stock = { shelves: 'room-shelving', cartons: 'room-cartons', sacks: 'room-sacks', herbs: 'room-herb-trays', trays: 'room-herb-trays' }
  for (const [name, doc] of Object.entries(stock)) part(g, 'acu-corner-' + name, doc)
  // Waybills, tags, sack marks, cobwebs and what has dropped, laid onto them, by tools-project/blender/b1/acu-stock-bits.py.
  part(g, 'acu-bits-cartons', 'room-cartons')
  part(g, 'acu-bits-herbs', 'room-herb-trays')
  part(g, 'acu-bits-sacks', 'room-sacks')
  part(g, 'acu-bits-scale', 'room-shelving')
  // Tins, flasks, plank and basket above the set, and anything else still plain.
  texturise(g)
  cornerLife(g, floor, ceiling, corner)
  sillLife(g, floor, home, win)
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}

// What the drying and weighing leave behind: crumbs of root and leaf on the tiles, and cobweb up in the corners.
function cornerLife(g: T.Group, floor: number, ceiling: number, corner: AcupuncturistShell['corner']) {
  const r = random(977), flake = new T.CircleGeometry(1, 5), one = new T.Object3D()
  for (const [n, color] of ['#8a6a34', '#6c6a3a', '#b0965c'].entries()) {
    const crumbs = new T.InstancedMesh(flake, new T.MeshStandardMaterial({ color, roughness: 1 }), 46)
    for (let i = 0; i < 46; i++) {
      // Thickest along the walls, where the broom misses.
      const x = corner.west + .06 + r() * r() * (corner.east - corner.west - .2), z = corner.north + .06 + r() * r() * (corner.south - corner.north - .2)
      one.position.set(x, floor + .007 + n * .0004 + r() * .002, z)
      one.rotation.set(-Math.PI / 2 + (r() - .5) * .5, 0, r() * 6)
      one.scale.set(.006 + r() * .016, .003 + r() * .006, 1)
      one.updateMatrix()
      crumbs.setMatrixAt(i, one.matrix)
    }
    g.add(tag(crumbs, 'room-herb-trays'))
  }
  const web = new T.MeshBasicMaterial({ color: '#9a968a', transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide, map: canvasMap(128, 128, c => {
    c.strokeStyle = '#fff'; c.lineWidth = 1
    const spoke = (i: number) => [Math.cos(i / 6 * Math.PI / 2), Math.sin(i / 6 * Math.PI / 2)]
    for (let i = 0; i <= 6; i++) { const [x, y] = spoke(i); c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 122, y * 122); c.stroke() }
    for (let ring = 22; ring < 118; ring += 12) for (let i = 0; i < 6; i++) {
      const [x, y] = spoke(i), [u, v] = spoke(i + 1)
      c.beginPath(); c.moveTo(x * ring, y * ring); c.quadraticCurveTo((x + u) * ring * .42, (y + v) * ring * .42, u * ring, v * ring); c.stroke()
    }
  }) })
  for (const [x, turn] of [[corner.west + .14, Math.PI / 4], [corner.east - .14, -Math.PI / 4]]) {
    const net = new T.Mesh(new T.PlaneGeometry(.34, .34), web)
    net.position.set(x, ceiling - .18, corner.north + .14)
    net.rotation.set(0, turn, x < (corner.west + corner.east) / 2 ? Math.PI : Math.PI / 2, 'YXZ')
    g.add(net)
  }
}

// The window sill: a scallion growing in a tin, the stick that props the casement and the damp run down below.
function sillLife(g: T.Group, floor: number, home: AcupuncturistShell['home'], win: AcupuncturistShell['window']) {
  const y = floor + win.sill, z = home.south - .06, x = win.from + .22
  turned(g, [[0, 0], [.048, 0], [.052, .1], [.046, .1], [.044, .012], [0, .012]], [x, y, z], flat('sill-tin', '#8a8f86', .45, .6))
  const leaf = flat('sill-leaf', '#4e7a34', .8)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, lean = .02 + (i % 3) * .018
    const blade = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(x + Math.cos(a) * .02, y + .07, z + Math.sin(a) * .02),
      new T.Vector3(x + Math.cos(a) * .03, y + .18, z + Math.sin(a) * .03), new T.Vector3(x + Math.cos(a) * (.04 + lean), y + .2 + (i % 4) * .025, z + Math.sin(a) * lean)), 8, .0042, 5)
    g.add(new T.Mesh(blade, leaf))
  }
  const stick = new T.Mesh(new T.CylinderGeometry(.009, .009, .4, 7).rotateZ(Math.PI / 2), flat('stock-wood', '#5a3c22', .75, 0, 2))
  stick.position.set(win.to - .3, y + .012, z)
  stick.rotation.y = .12
  g.add(stick)
  const runs = canvasMap(256, 256, c => {
    const r = random(52)
    for (let i = 0; i < 20; i++) {
      const at = 14 + r() * 228, long = 50 + r() * 200, fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, `rgba(72,52,30,${.3 + r() * .4})`); fade.addColorStop(1, 'rgba(72,52,30,0)')
      c.fillStyle = fade; c.fillRect(at, 0, 2 + r() * 8, long)
    }
  })
  const damp = new T.Mesh(new T.PlaneGeometry(win.to - win.from, .6).rotateY(Math.PI), new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: .7 }))
  damp.position.set((win.from + win.to) / 2, y - .34, home.south - .012)
  g.add(damp)
}

// The boards across the two inside doorways, which the floor tiles stop short of: trodden pale in the middle.
function thresholds(g: T.Group, floor: number, home: AcupuncturistShell['home'], corner: AcupuncturistShell['corner'],
  door: AcupuncturistShell['door'], cornerDoor: AcupuncturistShell['cornerDoor']) {
  const wood = flat('acu-threshold', '#4c301c', .6, 0, 2), worn = flat('acu-threshold-worn', '#83664a', .45)
  const nail = flat('acu-steel', '#77786f', .35, .8), deep = home.north - corner.south
  const wide = door.to - door.from, mid = (door.from + door.to) / 2
  slab(g, [.09, .016, wide], [home.east + .042, floor + .008, mid], wood, .005)
  slab(g, [.06, .002, wide * .52], [home.east + .042, floor + .0165, mid + .04], worn)
  const across = cornerDoor.to - cornerDoor.from, centre = (cornerDoor.from + cornerDoor.to) / 2, z = corner.south + deep / 2
  slab(g, [across, .016, deep], [centre, floor + .008, z], wood, .005)
  slab(g, [across * .55, .002, deep * .7], [centre - .03, floor + .0165, z], worn)
  for (const s of [-1, 1]) {
    for (const [x, at] of [[home.east + .042, mid + s * (wide / 2 - .05)], [centre + s * (across / 2 - .05), z]])
      add(g, new T.CylinderGeometry(.005, .005, .002, 8), nail, [x, floor + .0168, at])
  }
}

// A grocer's wall calendar: a picture head over one month of days, hung from a tin strip.
function calendar(g: T.Group, [x, y, z]: [number, number, number]) {
  const print = printed('acu-calendar-print', 256, 384, (c, r) => {
    c.fillStyle = '#d6ccb0'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#8f2a20'; c.fillRect(8, 8, 240, 150)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#e3b85c' : '#d6765a'
      const fx = 40 + r() * 176, fy = 40 + r() * 80
      for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(fx + Math.cos(k) * 14, fy + Math.sin(k) * 14, 13, 8, k, 0, Math.PI * 2); c.fill() }
    }
    c.fillStyle = '#f0d79a'; c.font = 'bold 30px serif'; c.textAlign = 'center'; c.fillText('恭賀新禧', 128, 146)
    c.fillStyle = '#2c2118'; c.font = 'bold 26px serif'; c.fillText('一九八九年 十二月', 128, 196)
    c.font = '18px serif'
    for (const [i, day] of [...'日一二三四五六'].entries()) c.fillText(day, 26 + i * 34, 228)
    for (let d = 1; d <= 31; d++) {
      // 1 December 1989 was a Friday.
      const at = d + 4
      c.fillStyle = at % 7 ? '#2c2118' : '#8f2a20'
      c.fillText(String(d), 26 + (at % 7) * 34, 258 + Math.floor(at / 7) * 27)
    }
    grime(c, r, 256, 384, 1.2)
  }, .85)
  add(g, new T.PlaneGeometry(.27, .4, 8, 12).rotateY(-Math.PI / 2), print, [x - .004, y, z])
  slab(g, [.008, .012, .28], [x - .006, y + .205, z], flat('acu-steel', '#77786f', .35, .8))
  add(g, new T.TorusGeometry(.012, .0018, 5, 16).rotateY(Math.PI / 2), flat('acu-steel', '#77786f', .35, .8), [x - .006, y + .222, z])
}

// Above the chest on the north wall: the family's photographs, faded to brown, and a crocheted cloth on the chest
// (acu-chest, modelled by tools-project/blender/b1/acu.py, stands .853 high with its top's edge .44 off the wall).
function chestWall(g: T.Group, floor: number, { west, north }: AcupuncturistShell['home']) {
  const x = west + 2.05, frame = flat('acu-photo-frame', '#3a2416', .45), gilt = flat('acu-photo-gilt', '#9a7a3c', .35, .7)
  for (const [i, [dx, y, wide, high, people]] of ([[-.2, 1.5, .21, .27, 1], [.11, 1.46, .3, .22, 3], [-.04, 1.77, .16, .13, 2]] as const).entries()) {
    const print = printed('acu-family-photo-' + i, 256, Math.round(256 * high / wide), (c, r) => {
      const w = 256, h = Math.round(256 * high / wide)
      c.fillStyle = '#d8cbac'; c.fillRect(0, 0, w, h)
      const back = c.createLinearGradient(0, 14, 0, h - 14)
      back.addColorStop(0, '#a89478'); back.addColorStop(1, '#6d5a44')
      c.fillStyle = back; c.fillRect(16, 16, w - 32, h - 32)
      c.save(); c.beginPath(); c.rect(16, 16, w - 32, h - 32); c.clip()
      for (let k = 0; k < people; k++) {
        const u = w * (k + 1) / (people + 1), head = Math.min(w / (people + 1) * .3, h * .15), top = h * (.36 + (k % 2) * .08)
        c.fillStyle = k % 2 ? '#574536' : '#3b2e24'
        c.beginPath(); c.ellipse(u, top + head * 3.6, head * 1.75, head * 2.6, 0, 0, 7); c.fill()
        c.fillStyle = '#c9b596'; c.fillRect(u - head * .3, top + head * .7, head * .6, head * .7)
        c.beginPath(); c.ellipse(u, top, head * .8, head, 0, 0, 7); c.fill()
        c.fillStyle = '#2a201a'; c.beginPath(); c.ellipse(u, top - head * .38, head * .9, head * .72, 0, Math.PI, Math.PI * 2); c.fill()
        for (const e of [-1, 1]) c.fillRect(u + e * head * .3 - 2, top - 2, 4, 3)
        c.fillRect(u - head * .22, top + head * .45, head * .44, 2)
      }
      c.restore()
      grime(c, r, w, h, 1.6)
    }, .25)
    const at = x + dx, up = floor + y, z = north + .014
    add(g, new T.PlaneGeometry(wide, high), print, [at, up, z])
    for (const e of [-1, 1]) {
      slab(g, [wide + .036, .018, .022], [at, up + e * (high / 2 + .009), z], frame, .003)
      slab(g, [.018, high, .022], [at + e * (wide / 2 + .009), up, z], frame, .003)
      slab(g, [wide, .004, .006], [at, up + e * (high / 2 - .002), z + .006], gilt)
      slab(g, [.004, high, .006], [at + e * (wide / 2 - .002), up, z + .006], gilt)
      add(g, new T.CylinderGeometry(.0012, .0012, .09, 4).rotateZ(e * .95), frame, [at + e * .034, up + high / 2 + .042, z - .006])
    }
    add(g, new T.SphereGeometry(.006, 8, 6), gilt, [at, up + high / 2 + .068, z - .006])
  }
  const lace = printed('acu-chest-lace', 512, 192, c => {
    c.strokeStyle = c.fillStyle = '#d9d0b8'
    c.fillRect(0, 0, 512, 10)
    c.lineWidth = 4
    for (let u = 0; u <= 512; u += 32) for (let v = 24; v < 130; v += 28) {
      const shift = (v - 24) % 56 ? 16 : 0
      c.beginPath(); c.arc(u + shift, v, 14, 0, 7); c.stroke()
      c.beginPath(); c.arc(u + shift, v, 3.5, 0, 7); c.fill()
    }
    // the scalloped border
    for (let u = 32; u < 512; u += 64) {
      for (const radius of [30, 20]) { c.beginPath(); c.arc(u, 138, radius, 0, Math.PI); c.stroke() }
      for (let k = 0; k <= 6; k++) { c.beginPath(); c.arc(u + Math.cos(k * Math.PI / 6) * 37, 138 + Math.sin(k * Math.PI / 6) * 37, 5, 0, 7); c.fill() }
    }
  }, .95)
  Object.assign(lace, { alphaTest: .3, side: T.DoubleSide })
  add(g, new T.PlaneGeometry(.5, .12), lace, [x + .02, floor + .81, north + .444])
}

// The rest of the north wall: where it meets the floor, the corner door's sill and head, the wear round its jambs
// and the shade behind the herb cabinet and the chest (placed by rooms/acupuncturists-home). The crowded panel
// (acu-crowd18) takes the wall east of the door, so what is added there lies flat on the plaster or below it.
function northWall(g: T.Group, floor: number, { west, east, north }: AcupuncturistShell['home'], door: AcupuncturistShell['cornerDoor']) {
  // The door's casing (acu-openings.py) stands this far outside its opening.
  const casing = .07

  // A painted cement skirting, scuffed by brooms and feet, with dust lying along its top.
  for (const [i, [from, to]] of [[west + .004, door.from - casing], [door.to + casing, east - .004]].entries()) {
    const long = to - from, wide = Math.round(long * 600)
    const paint = printed('acu-skirting-' + i, wide, 64, (c, r) => {
      c.fillStyle = '#4c2d22'; c.fillRect(0, 0, wide, 64)
      for (let k = 0; k < wide / 7; k++) {
        const x = r() * wide, y = 64 - r() ** 2 * 60
        c.fillStyle = k % 4 ? 'rgba(150,138,114,.75)' : 'rgba(26,16,10,.6)'
        c.beginPath(); c.ellipse(x, y, 1 + r() ** 3 * 14, 1 + r() * 4, r() - .5, 0, 7); c.fill()
      }
      grime(c, r, wide, 64, 1.5)
      const dust = c.createLinearGradient(0, 0, 0, 20)
      dust.addColorStop(0, 'rgba(170,158,132,.7)'); dust.addColorStop(1, 'rgba(170,158,132,0)')
      c.fillStyle = dust; c.fillRect(0, 0, wide, 20)
    }, .6)
    const [normalMap, roughnessMap] = surface('plaster', 1)
    Object.assign(paint, { normalMap, roughnessMap, roughness: 1 })
    // Its back is inside the wall, so it stands under a centimetre proud and clears the furniture's backs.
    slab(g, [long, .09, .012], [(from + to) / 2, floor + .045, north + .007], paint, .004)
  }

  // A timber sill across the thickness of the wall, its edges rounded and the middle trodden pale.
  const timber = printed('acu-sill-timber', 512, 96, (c, r) => {
    c.fillStyle = '#4b311c'; c.fillRect(0, 0, 512, 96)
    for (let k = 0; k < 90; k++) { c.fillStyle = k % 3 ? 'rgba(28,16,8,.4)' : 'rgba(150,108,66,.28)'; c.fillRect(r() * 512 - 60, r() * 96, 60 + r() * 240, .6 + r() * 1.8) }
    const trodden = c.createRadialGradient(256, 48, 6, 256, 48, 180)
    trodden.addColorStop(0, 'rgba(178,146,104,.65)'); trodden.addColorStop(1, 'rgba(178,146,104,0)')
    c.fillStyle = trodden; c.fillRect(0, 0, 512, 96)
    grime(c, r, 512, 96, 1.3)
  }, .7)
  const [normalMap, roughnessMap] = surface('carton', .5)
  Object.assign(timber, { normalMap, roughnessMap, roughness: .85 })
  const mid = (door.from + door.to) / 2
  slab(g, [door.to - door.from - .026, .018, .14], [mid, floor + .009, north - .05], timber, .006)

  // Marks that are only on the surface: see through, and never hiding one another.
  const decal = (finish: T.MeshStandardMaterial) => Object.assign(finish, { transparent: true, depthWrite: false })

  // Shade gathered where the two pieces stand against the wall and over the floor beneath them.
  const shade = decal(printed('acu-contact-shade', 128, 128, c => {
    c.fillStyle = 'rgba(20,13,7,.055)'
    for (let k = 0; k < 18; k++) c.fillRect(k, k, 128 - k * 2, 128 - k * 2)
  }, 1))
  for (const [x, wide, high, deep] of [[west + .296, .58, 1.62, .46], [west + 2.05, .72, .94, .48]]) {
    add(g, new T.PlaneGeometry(wide, high), shade, [x, floor + high / 2, north + .0055])
    add(g, new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), shade, [x, floor + .0055, north + deep / 2])
  }

  // Hands take the plaster beside the latch jamb as people feel their way through; the hinge side is only dusty.
  const hands = decal(printed('acu-jamb-hands', 128, 384, (c, r) => {
    for (let k = 0; k < 150; k++) {
      const x = 8 + r() ** 2 * 90, y = 192 + (r() - .5) * (r() + .3) * 270, size = 4 + r() * 13
      const smear = c.createRadialGradient(x, y, 0, x, y, size)
      smear.addColorStop(0, 'rgba(58,40,22,.2)'); smear.addColorStop(1, 'rgba(58,40,22,0)')
      c.fillStyle = smear; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  }, .5))
  add(g, new T.PlaneGeometry(.14, .56), hands, [door.to + casing + .07, floor + 1.12, north + .006])
  add(g, new T.PlaneGeometry(.06, .4).rotateZ(Math.PI), hands, [door.from - casing - .03, floor + 1.05, north + .006])

  // Over the door, last New Year's red paper wishing safe going out and coming in, read from the right. It has
  // faded, lost a corner and lifts a little between its two tapes. Ordinary household custom, not a recorded sign.
  const wish = printed('acu-door-head-paper', 512, 160, (c, r) => {
    c.beginPath()
    for (const [x, y] of [[4, 6], [180, 3], [350, 8], [508, 4], [506, 118], [468, 156], [300, 152], [130, 157], [6, 153]]) c.lineTo(x, y)
    c.closePath(); c.clip()
    c.fillStyle = '#a3362a'; c.fillRect(0, 0, 512, 160)
    const sun = c.createLinearGradient(0, 0, 512, 0)
    sun.addColorStop(0, 'rgba(214,150,116,.45)'); sun.addColorStop(.55, 'rgba(214,150,116,0)')
    c.fillStyle = sun; c.fillRect(0, 0, 512, 160)
    c.fillStyle = '#1e130c'; c.font = 'bold 92px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'出入平安'].forEach((ch, i) => c.fillText(ch, 436 - i * 120, 82))
    grime(c, r, 512, 160, 1.4)
  }, .85)
  Object.assign(wish, { alphaTest: .5, side: T.DoubleSide })
  const paper = new T.PlaneGeometry(.44, .137, 24, 6), p = paper.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .22, v = p.getY(i) / .0685
    p.setZ(i, .003 * (1 - u * u) * Math.max(0, -v) + .0012 * Math.sin(u * 7 + v * 2) ** 2)
  }
  paper.computeVertexNormals()
  add(g, paper, wish, [mid, floor + 2.27, north + .007])
  const tape = flat('acu-old-tape', '#a8925e', .35)
  for (const e of [-1, 1]) add(g, new T.PlaneGeometry(.05, .022).rotateZ(e * .7), tape, [mid + e * .212, floor + 2.332, north + .0095])
}

// Above the set: a plank of flasks and tins, a calendar and a round basket on a nail.
function kitchenWall(g: T.Group, floor: number, { east, north }: AcupuncturistShell['home']) {
  const wood = flat('stock-wood', '#5a3c22', .75, 0, 2), z = north + 2.55
  slab(g, [.16, .025, .72], [east - .08, floor + 1.55, z], wood)
  for (const s of [-.3, .3]) slab(g, [.13, .02, .02], [east - .07, floor + 1.525, z + s], flat('acu-steel', '#77786f', .35, .8))
  // Vacuum flasks: a painted tin jacket with its flower, a pressed shoulder, the screwed cup on top and a handle.
  const tin = flat('acu-flask-tin', '#8d8b80', .3, .75)
  for (const [i, [body, bloom]] of ([['#8a2a1e', '#e9c46a'], ['#2f625e', '#e58c74'], ['#b7aa80', '#8f3a2c']] as const).entries()) {
    const at = z - .27 + i * .125, base = floor + 1.563, x = east - .09
    const jacket = printed('acu-flask-jacket-' + i, 512, 256, (c, r) => {
      c.fillStyle = body; c.fillRect(0, 0, 512, 256)
      for (const y of [14, 30, 222, 240]) { c.fillStyle = bloom; c.fillRect(0, y, 512, 5) }
      // the printed sprig faces the room (the far quarter of the wrap), with a second behind
      for (const u of [128, 384]) {
        c.strokeStyle = '#3d5a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(u - 30, 196); c.quadraticCurveTo(u - 4, 150, u + 12, 96); c.stroke()
        for (const [dx, dy, size] of [[14, 92, 30], [-24, 132, 22], [30, 158, 17]] as const) {
          c.fillStyle = bloom
          for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(u + dx + Math.cos(k * 1.047) * size * .55, dy + Math.sin(k * 1.047) * size * .55, size * .5, size * .3, k * 1.047, 0, 7); c.fill() }
          c.fillStyle = '#5a2a14'; c.beginPath(); c.arc(u + dx, dy, size * .22, 0, 7); c.fill()
        }
      }
      grime(c, r, 512, 256, .8)
    }, .34, .3)
    add(g, new T.CylinderGeometry(.05, .05, .185, 28, 1, true).rotateY(Math.PI), jacket, [x, base + .11, at])
    turned(g, [[0, 0], [.053, 0], [.054, .012], [.049, .018]], [x, base, at], tin)
    turned(g, [[.051, .2], [.052, .208], [.046, .222], [.03, .24], [.028, .252]], [x, base, at], tin)
    turned(g, [[.034, .25], [.033, .296], [.028, .3], [0, .3]], [x, base, at], flat('acu-flask-cup-' + i, body, .28, .3))
    add(g, new T.TorusGeometry(.058, .0065, 8, 24, Math.PI).rotateZ(Math.PI / 2), tin, [x - .047, base + .125, at])
  }
  jar(g, [east - .09, floor + 1.563, z + .14], .13, 4)
  slab(g, [.11, .09, .14], [east - .09, floor + 1.61, z + .28], flat('biscuit-tin', '#7d2a20', .4, .4), .01)
  calendar(g, [east - .012, floor + 1.99, z - .2])
  // A flat bamboo sieve hung by its loop: over-and-under weave inside a bound rim.
  const weave = printed('acu-sieve-weave', 256, 256, (c, r) => {
    c.fillStyle = '#4a3618'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const across = (Math.floor(i / 2) + j) % 2 === 0, shade = 118 + Math.floor(r() * 52)
      c.fillStyle = `rgb(${shade + 40},${shade + 4},${Math.floor(shade * .52)})`
      c.fillRect(i * 16 + (across ? 0 : 2), j * 16 + (across ? 2 : 0), across ? 16 : 12, across ? 12 : 16)
    }
    grime(c, r, 256, 256, 1.4)
  }, .8)
  const rim = flat('stock-rattan', '#8a6c3c', .85, 0, 2), at: [number, number, number] = [east - .035, floor + 1.94, z + .24]
  add(g, new T.CircleGeometry(.135, 40).rotateY(-Math.PI / 2), weave, at)
  add(g, new T.TorusGeometry(.14, .013, 8, 44).rotateY(Math.PI / 2), rim, at)
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * Math.PI * 2
    add(g, new T.TorusGeometry(.015, .0022, 5, 10).rotateX(-a), flat('acu-sieve-binding', '#4d3517', .9), [at[0], at[1] + Math.sin(a) * .14, at[2] + Math.cos(a) * .14])
  }
  add(g, new T.TorusGeometry(.02, .003, 6, 16).rotateY(Math.PI / 2), flat('acu-sieve-binding', '#4d3517', .9), [at[0], at[1] + .168, at[2]])
  // Years of frying: an amber film and soot fanned up the wall behind the stove, with spatters and a few runs.
  const grease = printed('acu-grease', 512, 512, (c, r) => {
    const blot = (x: number, y: number, size: number, ink: string) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, `rgba(${ink})`); fade.addColorStop(1, `rgba(${ink.replace(/[^,]+$/, '0')})`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 70; i++) { const up = r(); blot(256 + (r() - .5) * (170 + up * 150), 430 - up * 300, 40 + r() * 46, i % 4 ? '112,72,22,.34' : '34,24,14,.32') }
    for (let i = 0; i < 520; i++) {
      const x = 256 + (r() - .5) * 420 * r(), y = 470 - r() * r() * 380
      c.fillStyle = `rgba(92,56,18,${.18 + r() * .45})`; c.beginPath(); c.arc(x, y, .6 + r() * r() * 4, 0, 7); c.fill()
    }
    for (let i = 0; i < 11; i++) {
      const x = 130 + r() * 250, y = 180 + r() * 180, long = 30 + r() * 80
      c.fillStyle = 'rgba(104,66,22,.3)'; c.fillRect(x, y, 1.6 + r() * 1.6, long)
      c.beginPath(); c.arc(x + 1.5, y + long, 2.6, 0, 7); c.fill()
    }
  }, .42)
  Object.assign(grease, { transparent: true, depthWrite: false })
  add(g, new T.PlaneGeometry(.92, .9).rotateY(-Math.PI / 2), grease, [east - .006, floor + 1.22, north + 1.62])
}
