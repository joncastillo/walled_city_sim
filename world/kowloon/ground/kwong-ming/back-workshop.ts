import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { person } from '../../../../components/characters/people'
import { runsDay } from '../../studies/shops/actor'

// study-14, places "back workshop": the bright room seen through the doorway left of the gate. Nobody can walk in.
// Positions are in the standpipe's frame (+z away from the lane, +x on the left as Mei faces it). The room's plan
// and sizes are inferred from the print.
// It starts just past the barred slot beside the gate (standpipe-yard.ts).
export const workshopDoor = { from: 1.4, to: 1.93, head: 2.15 }
// The neighbouring house front takes the first 0.4 m east of the neck, so the room widens past it.
const room = { west: .9, neck: 2, east: 2.85, shoulder: 1.56, front: 1.092, back: 2.9, high: 2.62 }

// The room is lit by its own tube, so its surfaces carry that light themselves and need no lamp in the scene.
const skins = new Map<string, T.MeshStandardMaterial>()
function lit(colour: string, shine = .5, map?: T.Texture) {
  const glow = shine * .5
  const key = colour + glow + (map?.uuid ?? '')
  let made = skins.get(key)
  if (!made) skins.set(key, made = new T.MeshStandardMaterial({ color: new T.Color(map ? '#ffffff' : colour).multiplyScalar(.7), map: map ?? null,
    emissive: new T.Color(map ? '#ffffff' : colour), emissiveMap: map ?? null, emissiveIntensity: glow, roughness: .82 }))
  return made
}

// Old whitewash: grimy above the floor and round the ceiling, with runs and hand marks.
// `tube`, on the back wall only, is where the lamp hangs on the canvas: bright round it, falling off to the corners.
function limewash(seed: number, tone: string, tube?: [number, number]) {
  return canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = i % 3 ? 512 - r() * r() * 260 : r() * 512, R = 6 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(112,96,66,.12)'); g.addColorStop(1, 'rgba(112,96,66,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(88,76,54,.1)'; c.fillRect(r() * 512, r() * 340, 1 + r() * 2, 20 + r() * 150) }
    const foot = c.createLinearGradient(0, 400, 0, 512)
    foot.addColorStop(0, 'rgba(60,50,34,0)'); foot.addColorStop(1, 'rgba(60,50,34,.55)')
    c.fillStyle = foot; c.fillRect(0, 400, 512, 112)
    // Soot settles under the slab and in the corners.
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 90], [0, 0, 70, 0], [512, 0, 442, 0]]) {
      const dim = c.createLinearGradient(x0, y0, x1, y1)
      dim.addColorStop(0, 'rgba(40,32,18,.5)'); dim.addColorStop(1, 'rgba(40,32,18,0)')
      c.fillStyle = dim; c.fillRect(0, 0, 512, 512)
    }
    if (!tube) return
    const [x, y] = tube, fall = c.createRadialGradient(x, y, 20, x, y, 430)
    fall.addColorStop(0, 'rgba(255,255,244,.35)'); fall.addColorStop(.3, 'rgba(255,255,244,0)'); fall.addColorStop(1, 'rgba(38,32,20,.55)')
    c.fillStyle = fall; c.fillRect(0, 0, 512, 512)
  })
}

// A printed sheet: a red notice, or a calendar with a picture over the days. Marks only, as unreadable as in the print.
function print(kind: 'notice' | 'calendar' | 'slip') {
  return canvasMap(128, 176, c => {
    const r = random(kind.length * 97)
    c.fillStyle = kind === 'calendar' ? '#d9c9a8' : kind === 'slip' ? '#d96a2c' : '#a82a22'
    c.fillRect(0, 0, 128, 176)
    if (kind === 'calendar') {
      const sky = c.createLinearGradient(0, 8, 0, 104)
      sky.addColorStop(0, '#e59a62'); sky.addColorStop(1, '#b4503a')
      c.fillStyle = sky; c.fillRect(8, 8, 112, 96)
      c.fillStyle = '#e8c58c'; c.beginPath(); c.arc(84, 44, 17, 0, 7); c.fill()
      c.fillStyle = '#5c3a30'; c.beginPath(); c.moveTo(8, 104); c.lineTo(46, 58); c.lineTo(74, 88); c.lineTo(96, 70); c.lineTo(120, 104); c.fill()
      c.fillStyle = '#4a3c30'
      for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) c.fillRect(12 + col * 16, 118 + row * 13, 7, 6)
    } else {
      c.fillStyle = kind === 'slip' ? '#4a2414' : '#ead9b4'
      for (let col = 0; col < 3; col++) for (let row = 0; row < 6; row++) {
        const x = 24 + col * 32, y = 18 + row * 24
        for (let k = 0; k < 5; k++) c.fillRect(x + r() * 16, y + r() * 14, 3 + r() * 12 * (k % 2), 3 + r() * 10 * (1 - k % 2))
      }
    }
  })
}

function sheet(g: T.Group, kind: Parameters<typeof print>[0], x: number, y: number, z: number, w: number, h: number) {
  const made = new T.Mesh(new T.PlaneGeometry(w, h), lit('#ffffff', .34, print(kind)))
  made.position.set(x, y, z)
  made.rotation.y = Math.PI
  g.add(made)
}

// An open lattice crate in red polythene, floor origin.
function crate(g: T.Group, x: number, y: number, z: number, turn: number) {
  const c = new T.Group(), red = lit('#b4261c', .22), w = .34, d = .27, h = .19
  c.position.set(x, y, z)
  c.rotation.y = turn
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(c, [sx * (w / 2 - .012), h / 2, sz * (d / 2 - .012)], [.024, h, .024], red)
  for (const up of [.012, h / 2, h - .012]) {
    for (const sz of [-1, 1]) box(c, [0, up, sz * (d / 2 - .012)], [w - .05, .022, .018], red)
    for (const sx of [-1, 1]) box(c, [sx * (w / 2 - .012), up, 0], [.018, .022, d - .05], red)
  }
  for (let i = 1; i < 6; i++) {
    const at = -w / 2 + i * w / 6
    for (const sz of [-1, 1]) box(c, [at, h / 2, sz * (d / 2 - .012)], [.01, h - .03, .01], red)
  }
  box(c, [0, .006, 0], [w - .03, .008, d - .03], red)
  g.add(c)
}

// A young worker in a white shirt, bent over the table. They breathe and work their hands a little.
function worker(g: T.Group, x: number, z: number) {
  const who = person('porter', { top: '#e8e6dc', bottom: '#35373f' }), { model, bones } = who
  model.position.set(x, 0, z)
  // Facing -x, along the table, and a little toward the doorway.
  model.rotation.y = Math.PI / 2 - .4
  model.scale.setScalar(.95)
  g.add(model)
  // The tube is not a scene lamp, so the figure carries its light as the room does.
  model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial)) return
    part.material.emissive.copy(part.material.color)
    part.material.emissiveMap = part.material.map
    part.material.emissiveIntensity = .28
  })
  const left = new T.Vector3(), right = new T.Vector3()
  function update(time: number, dt: number) {
    bones.torso.rotation.x = -.3 + Math.sin(time * 1.4) * .012
    bones.head.rotation.x = -.2
    model.updateMatrixWorld(true)
    const work = Math.sin(time * 2.3) * .035
    who.reach('L', model.localToWorld(left.set(-.13, .84 + work * .4, -.4)))
    who.reach('R', model.localToWorld(right.set(.14 + work, .84, -.42)))
    who.close('L', .5); who.close('R', .5)
    who.update(time, dt)
  }
  // Posed here for the first frame, before the matrices above this figure are final.
  update(0, .1)
  runsDay(model, { duration: 1, seek: () => 'work', update: (time, dt) => update(time, dt) })
}

export function backWorkshop(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const { west, neck, east, shoulder, front, back, high } = room, wide = east - west, deep = back - front, mid = (west + east) / 2, centre = (front + back) / 2
  const white = lit('#c9c8bc', .42, limewash(141, '#c2c1b2', [512 * (east - 2.18) / wide, 512 * (1 - 2.39 / high)])), side = lit('#b9b8ac', .34, limewash(142, '#a29f90'))
  const floor = lit('#585348', .14), ceiling = lit('#a9a79a', .3)
  box(g, [mid, high / 2, back + .04], [wide, high, .08], white)
  box(g, [west - .032, high / 2, centre], [.06, high, deep], side)
  box(g, [neck + .032, high / 2, (front + shoulder) / 2], [.06, high, shoulder - front], side)
  box(g, [(neck + .064 + east) / 2, high / 2, shoulder - .03], [east - neck - .064, high, .056], side)
  box(g, [east + .032, high / 2, (shoulder + back) / 2], [.06, high, back - shoulder], side)
  for (const [y, finish] of [[-.03, floor], [high + .032, ceiling]] as const) {
    box(g, [(west + neck) / 2, y, (front + shoulder) / 2 + .002], [neck - west, .06, shoulder - front], finish)
    box(g, [mid, y, (shoulder + back) / 2], [wide, .06, back - shoulder - .004], finish)
  }
  // The floor runs through the doorway to the lane side of the wall.
  box(g, [(workshopDoor.from + workshopDoor.to) / 2, -.026, .992], [workshopDoor.to - workshopDoor.from, .056, .196], lit('#6f6a5e', .1))
  const face = back - .003
  // The ledge along the back wall, and the railed grille above it.
  box(g, [2.04, 1.86, back - .045], [1.58, .03, .086], lit('#b5b4a8', .3))
  const steel = lit('#77787a', .2)
  for (const y of [1.93, 2.06]) rod(g, [1.6, y, back - .035], [2.6, y, back - .035], .008, steel, 6)
  for (let x = 1.62; x < 2.6; x += .075) rod(g, [x, 1.92, back - .027], [x, 2.07, back - .027], .005, steel, 5)
  // Fluorescent tube near the ceiling, in its tin trough.
  box(g, [2.18, 2.43, back - .05], [1.14, .06, .096], lit('#c8c8be', .35))
  rod(g, [1.64, 2.385, back - .07], [2.72, 2.385, back - .07], .022, new T.MeshBasicMaterial({ color: '#f2fbee' }), 10)
  for (const x of [1.63, 2.73]) rod(g, [x - .012, 2.385, back - .07], [x + .012, 2.385, back - .07], .028, lit('#8d8d86', .2), 8)
  // A ceiling fan on its drop rod, hanging under the tube.
  const dark = lit('#2a2b2a', .12), hub: [number, number, number] = [2.12, 2.27, 2.4]
  rod(g, [hub[0], high, hub[2]], [hub[0], hub[1] + .03, hub[2]], .012, dark, 8)
  rod(g, [hub[0], hub[1] - .035, hub[2]], [hub[0], hub[1] + .035, hub[2]], .07, dark, 20)
  for (let i = 0; i < 3; i++) {
    const arm = new T.Group()
    arm.position.set(...hub)
    arm.rotation.y = i * Math.PI * 2 / 3 + .25
    const blade = new T.Mesh(new RoundedBoxGeometry(.27, .006, .085, 2, .003), dark)
    blade.position.x = .2
    blade.rotation.x = .12
    arm.add(blade)
    g.add(arm)
  }
  sheet(g, 'notice', 2.52, 1.66, face, .13, .19)
  sheet(g, 'calendar', 2.24, 1.62, face, .22, .3)
  // The grey cabinet by the door, with its black motor and a small porcelain jar on top.
  const cabinet = new T.Mesh(new RoundedBoxGeometry(.42, 1.56, .34, 3, .012), lit('#8f928e', .26))
  cabinet.position.set(1.66, .782, 1.78)
  g.add(cabinet)
  for (const y of [.55, 1.3]) box(g, [1.8, y, 1.607], [.016, .1, .008], dark)
  // A black cabinet-top machine: a squat case with a slotted face, two knobs and a carrying strap.
  const machine = new T.Mesh(new RoundedBoxGeometry(.2, .12, .15, 3, .02), dark)
  machine.position.set(1.6, 1.623, 1.77)
  g.add(machine)
  const dull = lit('#55564f', .14)
  for (let i = 0; i < 5; i++) box(g, [1.575, 1.599 + i * .012, 1.6915], [.09, .004, .005], dull)
  for (const y of [1.606, 1.643]) rod(g, [1.665, y, 1.696], [1.665, y, 1.684], .012, dull, 10)
  const strap = new T.Mesh(new T.TorusGeometry(.055, .007, 6, 18, Math.PI), dark)
  strap.position.set(1.6, 1.681, 1.77)
  strap.scale.y = .55
  g.add(strap)
  rod(g, [1.79, 1.564, 1.7], [1.79, 1.645, 1.7], .03, lit('#cfccc0', .3), 14)
  rod(g, [1.79, 1.645, 1.7], [1.79, 1.66, 1.7], .018, lit('#77736a', .2), 10)
  // A red-brown panelled door at the back, with the orange slip pasted on it.
  const timber = lit('#5a2f22', .24)
  box(g, [2.66, .93, back - .022], [.34, 1.34, .04], timber)
  for (const y of [.55, 1.3]) box(g, [2.66, y, back - .046], [.26, .5, .006], lit('#6b3a2a', .24))
  sheet(g, 'slip', 2.63, 1.34, back - .052, .07, .13)
  // The dark iron rack behind the hoses.
  const iron = lit('#232422', .08)
  for (const x of [2.8, 2.54]) for (const z of [2.62, 2.86]) rod(g, [x, 0, z], [x, 1.72, z], .012, iron, 6)
  for (const y of [.42, .86, 1.28, 1.68]) box(g, [2.67, y, 2.74], [.26, .016, .26], iron)
  for (const [x, y, w, h, tone] of [[2.62, 1.34, .1, .11, '#8d8a78'], [2.74, 1.343, .08, .12, '#5c6a70'], [2.66, .91, .15, .09, '#7a6248']] as const)
    box(g, [x, y, 2.73], [w, h, .12], lit(tone, .22))
  // White work table on thin legs, with bowls, a tray and the pink packets on it.
  const top = lit('#d9d7cc', .38), leg = lit('#8a8b86', .2), deskY = .82
  box(g, [2.14, deskY, 2.28], [.56, .034, .42], top)
  for (const x of [1.89, 2.39]) for (const z of [2.1, 2.46]) rod(g, [x, 0, z], [x, deskY - .017, z], .014, leg, 8)
  const china = lit('#e4e1d6', .4)
  for (const [x, z, s] of [[1.97, 2.17, 1], [2.07, 2.36, .82], [2.13, 2.15, .9]] as const) {
    const bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [.03, 0], [.052, .022], [.064, .052], [.058, .052], [.03, .012], [0, .012]]
      .map(([px, y]) => new T.Vector2(px * s, y * s)), 24), china)
    bowl.position.set(x, deskY + .018, z)
    g.add(bowl)
  }
  // A tin tray with a raised rim, and a heap of the pink packets.
  box(g, [2.3, deskY + .022, 2.2], [.2, .008, .24], lit('#9a9c96', .3))
  for (const [x, y, z, turn] of [[2.27, .045, 2.14, .2], [2.33, .045, 2.26, -.25], [2.25, .045, 2.27, .5], [2.3, .087, 2.19, -.1], [2.29, .129, 2.22, .35]] as const) {
    const packet = new T.Mesh(new RoundedBoxGeometry(.1, .04, .085, 2, .012), lit(z > 2.2 ? '#cc4664' : '#e27c80', .5))
    packet.position.set(x, deskY + y, z)
    packet.rotation.y = turn
    g.add(packet)
  }
  // Soft shade on the floor under the furniture, so none of it floats.
  const soft = canvasMap(64, 64, c => {
    const s = c.createRadialGradient(32, 32, 6, 32, 32, 32)
    s.addColorStop(0, 'rgba(0,0,0,.7)'); s.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = s; c.fillRect(0, 0, 64, 64)
  })
  const shade = new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false })
  // Each a little above the last: two of them lap.
  for (const [i, [x, z, w, d]] of [[1.66, 1.75, .56, .46], [2.14, 2.28, .72, .56], [2.67, 2.74, .36, .36], [2.14, 2.7, .84, .38]].entries()) {
    const blob = new T.Mesh(new T.PlaneGeometry(w, d), shade)
    blob.position.set(x, .002 + i * .002, z)
    blob.rotation.x = -Math.PI / 2
    g.add(blob)
  }
  // Red crates along the back wall, three high where the door shows them.
  crate(g, 1.96, 0, 2.68, .06)
  crate(g, 2.32, 0, 2.7, -.05)
  crate(g, 1.98, .192, 2.68, -.09)
  crate(g, 2.35, .192, 2.7, .04)
  crate(g, 2.34, .384, 2.69, -.07)
  wire(g, [[2.72, 2.39, back - .03], [2.79, 2.2, back - .02], [2.78, 1.5, back - .02]], .004, '#2a2926')
  worker(g, 2.52, 2.3)
  return g
}

// The back wall with the doorway left out of it. It keeps the box's measures, which the wall wear reads.
export function cutDoorway(width: number, height: number, depth: number) {
  const { from, to, head } = workshopDoor, foot = -height / 2, top = head - height / 2
  const part = (a: number, b: number, low: number, high: number) =>
    new T.BoxGeometry(b - a, high - low, depth).translate((a + b) / 2, (low + high) / 2, 0)
  const made = mergeGeometries([part(-width / 2, from, foot, -foot), part(to, width / 2, foot, -foot), part(from, to, top, -foot)])
  return Object.assign(made, { parameters: { width, height, depth } })
}

// The door frame on the lane face of the back wall: painted jambs and head, scuffed to bare wood at hip height.
export function workshopFrame(g: T.Group) {
  const { from, to, head } = workshopDoor
  const paint = lit('#6d6e66', .08), worn = lit('#8a7458', .08)
  for (const x of [from + .018, to - .018]) {
    box(g, [x, head / 2 - .002, .965], [.032, head - .004, .28], paint)
    box(g, [x, .94, .821], [.022, .3, .004], worn)
  }
  box(g, [(from + to) / 2, head - .019, .965], [to - from - .07, .034, .28], paint)
}
