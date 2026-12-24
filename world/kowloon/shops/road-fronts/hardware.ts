import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { pail } from '../../../../components/household/pail'
import { kettle } from '../../../../components/props/kettle'
import { cleaver } from '../../../../components/props/pork/cuts'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { weather } from '../../north-block/road-grime'
import { basins, blind, board, floor, kit, lettered, tone, type Kit } from './parts'

// A hardware shop's front; City of Darkness p. 82 records brooms. Name, layout and the rest of the stock are invented.

const lathe = (points: number[][], sides = 28) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)

function galvanised() {
  return new T.MeshStandardMaterial({ roughness: .48, metalness: .3, side: T.DoubleSide, map: canvasMap(256, 128, c => {
    const r = random(64)
    c.fillStyle = '#b9beb9'; c.fillRect(0, 0, 256, 128)
    // Zinc spangle.
    for (let i = 0; i < 420; i++) { c.fillStyle = r() < .5 ? 'rgba(232,238,232,.22)' : 'rgba(70,78,80,.18)'; c.beginPath(); c.moveTo(r() * 256, r() * 128); for (let k = 0; k < 3; k++) c.lineTo(r() * 256 * .08 + (i * 37) % 250, r() * 16 + (i * 53) % 112); c.fill() }
    weather(c, 256, 128, 64, .18)
  }) })
}

const flat = (shape: T.Shape, depth = .006) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 1 })

// Tools on nails on a tarred plank board.
function toolBoard(k: Kit, x0: number, x1: number) {
  const mid = (x0 + x1) / 2, long = x1 - x0, r = random(88)
  // Boards limewashed pale green, so dark iron stands out against them.
  const paint = [tone('#96a68c', .9, 3), tone('#8b9c84', .9, 3)]
  for (let x = x0, i = 0; x < x1 - .02; x += long / 8, i++) k.box(paint[i % 2], x + long / 16, floor + 1.45, .035, long / 8 - .006, 1.1, .02)
  for (const y of [.95, 1.95]) k.box(reclaimed(0), mid, floor + y, .052, long + .04, .045, .016)
  const steel = new T.MeshStandardMaterial({ color: '#878a88', roughness: .34, metalness: .85 })
  const dark = new T.MeshStandardMaterial({ color: '#3e3c38', roughness: .5, metalness: .7 }), grip = tone('#8a5a2a', .55, 2), red = tone('#a02a1c', .45)
  const nail = (x: number, y: number) => k.tube(dark, x, floor + y, .065, .005, .005, .03).rotation.x = Math.PI / 2
  // Handsaws, hung by the hole in the grip.
  const blade = new T.Shape()
  blade.moveTo(-.075, 0); blade.lineTo(.065, 0); blade.lineTo(.028, -.42)
  for (let i = 0; i < 40; i++) { const t = i / 40, x = .028 + (-.075 - .028) * t, y = -.42 + .42 * t; blade.lineTo(x - .009, y - .004); blade.lineTo(x - .00258, y + .0105) }
  const handle = new T.Shape()
  handle.moveTo(-.085, -.01); handle.lineTo(.075, -.01); handle.quadraticCurveTo(.1, .09, .04, .11); handle.lineTo(-.03, .105); handle.quadraticCurveTo(-.1, .09, -.085, -.01)
  handle.holes.push(new T.Path().absellipse(0, .055, .038, .024, 0, Math.PI * 2, true))
  for (const [i, x] of [x0 + .12, x0 + .3].entries()) {
    k.add(flat(blade, .002), steel, x, floor + 1.72 - i * .05, .056)
    k.add(flat(handle, .018), grip, x, floor + 1.72 - i * .05, .05)
    nail(x, 1.81 - i * .05)
  }
  // Claw hammers.
  for (let i = 0; i < 3; i++) {
    const x = x0 + .48 + i * .1, y = 1.82 - (i % 2) * .03
    k.tube(grip, x, floor + y - .15, .068, .012, .016, .28)
    k.box(dark, x, floor + y, .068, .085, .032, .032)
    k.tube(dark, x + .05, floor + y, .068, .015, .015, .022).rotation.z = Math.PI / 2
    const claw = k.add(new T.TorusGeometry(.03, .008, 6, 10, Math.PI * .55), dark, x - .04, floor + y - .028, .068)
    claw.rotation.z = Math.PI * .5
    for (const s of [-1, 1]) nail(x + s * .03, y - .028)
  }
  // Spanners in order of size.
  for (let i = 0; i < 7; i++) {
    const x = x0 + .82 + i * .055, long = .26 - i * .022, y = floor + 1.86
    k.box(steel, x, y - long / 2, .062, .012, long - .03, .006)
    for (const [at, size, turn] of [[y, .019, -.9], [y - long, .016, 2.2]] as const) k.add(new T.TorusGeometry(size * (1 - i * .06), .006, 6, 16, Math.PI * 1.55), steel, x, at, .062).rotation.z = turn + 1.57
    nail(x, 1.875)
  }
  // Cleavers edge down.
  for (let i = 0; i < 2; i++) {
    const tool = cleaver()
    tool.position.set(x1 - .2 + i * .015, floor + 1.74 - i * .24, .062)
    tool.rotation.x = Math.PI / 2
    k.group.add(tool)
    nail(tool.position.x + .078, 1.766 - i * .24)
  }
  // Coils of wire and washing line.
  for (const [i, colour] of ['#3a3a36', '#8a8d88', '#2f6a48', '#b0642a'].entries()) {
    const x = x0 + .14 + i * .2, y = 1.14 - (i % 2) * .03
    for (let t = 0; t < 9; t++) {
      const coil = k.add(new T.TorusGeometry(.072 + r() * .012, .0038, 5, 30), tone(colour, .5), x + (r() - .5) * .012, floor + y + (r() - .5) * .012, .058 + t * .003)
      coil.rotation.set((r() - .5) * .12, (r() - .5) * .12, 0)
    }
    k.tube(tone('#d9d0b4', .9), x, floor + y + .076, .072, .016, .016, .016).rotation.x = Math.PI / 2
    nail(x, y + .085)
  }
  // Two woks.
  const beaten = new T.MeshStandardMaterial({ roughness: .38, metalness: .6, map: canvasMap(256, 256, c => {
    const q = random(93)
    c.fillStyle = '#6a6760'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) { c.fillStyle = q() < .5 ? 'rgba(190,188,176,.3)' : 'rgba(28,24,18,.35)'; c.beginPath(); c.arc(q() * 256, q() * 256, 2 + q() * 6, 0, 7); c.fill() }
    weather(c, 256, 256, 93, .3)
  }) })
  for (const [x, y, size] of [[x1 - .46, 1.26, .17], [x1 - .17, 1.14, .14]] as const) {
    // Hung dome out: a shallow bowl of hammered carbon steel with its rolled rim against the boards.
    const pan = k.add(new T.SphereGeometry(size * 1.45, 36, 10, 0, Math.PI * 2, 0, .76).translate(0, -size * 1.45 * Math.cos(.76), 0), beaten, x, floor + y, .062)
    pan.rotation.x = Math.PI / 2
    k.add(new T.TorusGeometry(size, .006, 6, 40), dark, x, floor + y, .064)
    for (const s of [-1, 1]) k.add(new T.TorusGeometry(.028, .007, 6, 12, Math.PI), dark, x, floor + y + s * size * 1.02, .072).rotation.z = s > 0 ? 0 : Math.PI
    nail(x, y + size + .02)
  }
  // A card of padlocks.
  const card = lettered(192, 128, '#d8cba4', '#8a2216', [['\u{9396}\u{982d}  $8', 34, 96, 26]], 44, undefined, .15)
  k.box(card, mid + .1, floor + 1.4, .056, .28, .19, .004)
  const brass = new T.MeshStandardMaterial({ color: '#b08e42', roughness: .34, metalness: .8 })
  for (let i = 0; i < 4; i++) {
    const x = mid + .001 + i * .067
    k.box(brass, x, floor + 1.352, .072, .042, .038, .018)
    k.add(new T.TorusGeometry(.015, .0042, 6, 14, Math.PI), steel, x, floor + 1.372, .072)
  }
}

// A cabinet of little drawers for nails and screws, each with its sample nailed up and a written size.
function drawers(k: Kit, x0: number, x1: number) {
  const mid = (x0 + x1) / 2, long = x1 - x0, wood = reclaimed(2), dark = reclaimed(3), r = random(29)
  k.box(dark, mid, floor + .42, .2, long, .84, .34)
  k.box(wood, mid, floor + .855, .21, long + .06, .034, .39)
  const sizes = ['\u{4e00}\u{540b}', '\u{5169}\u{540b}', '\u{4e09}\u{540b}', '\u{87ba}\u{7d72}', '\u{91d8}', '\u{92ea}\u{9801}']
  const tags = sizes.map((s, i) => lettered(96, 48, '#e3d9b8', '#2a1a10', [[s, 26, 48, 25]], 70 + i, undefined, .25))
  const brass = tone('#8a7040', .4), wide = (long - .04) / 6
  for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) {
    const x = x0 + .02 + wide * (i + .5), y = floor + .1 + row * .158, out = r() < .08 ? .05 : 0
    k.box(wood, x, y, .375 + out, wide - .012, .142, .02)
    k.box(tags[(i + row * 5) % 6], x, y + .028, .387 + out, .085, .042, .002)
    k.add(new T.TorusGeometry(.017, .0045, 6, 14, Math.PI), brass, x, y - .022, .39 + out).rotation.z = Math.PI
  }
}

export function hardware(k: Kit, w: number) {
  board(k, w, '#21498f', '#f2ede0', '\u{5229}\u{6c11}\u{4e94}\u{91d1}', 'LEE MAN HARDWARE', 51)
  blind(k, w, '#2c5a44', '#2c5a44', '\u{4e94}\u{91d1}\u{96fb}\u{5668}')
  // The board stands on two battens just clear of the opening behind it.
  const stand = new T.Group()
  stand.position.z = .12
  k.group.add(stand)
  toolBoard(kit(stand), -.82, .82)
  for (const x of [-.85, .85]) k.box(reclaimed(0), x, floor + 1.0, .165, .045, 2.0, .045)
  drawers(k, -.8, .48)
  for (const [i, x] of [-.62, -.3].entries()) {
    const pot = kettle(i ? '#b9b6aa' : '#c4c1b6')
    pot.scale.setScalar(.85 - i * .08)
    pot.position.set(x, floor + .872, .29)
    pot.rotation.y = .5 + i * 2.4
    k.group.add(pot)
  }
  // Nested aluminium pots with their lids beside them.
  const alu = tone('#b6b9b2', .28)
  for (const [x, size] of [[.02, .1], [.27, .08]] as const) {
    k.add(lathe([[0, 0], [size * .94, 0], [size, .012], [size, .1], [size * 1.07, .108], [size * .96, .106], [size * .94, .016], [0, .014]]), alu, x, floor + .872, .28)
    k.add(lathe([[size * 1.04, 0], [size * .75, .022], [size * .2, .036], [0, .036]]), alu, x, floor + .974, .28)
    k.add(new T.SphereGeometry(.018, 10, 8), tone('#1c1a18', .4), x, floor + 1.02, .28)
  }

  // Brooms stood head up in a cut drum, so the straw does not wear on the ground.
  const tin = galvanised()
  k.tube(tin, -w / 2 + .37, floor + .27, .46, .23, .2, .54, true)
  for (const y of [.03, .28, .535]) k.add(new T.TorusGeometry(y > .5 ? .231 : y > .2 ? .217 : .203, .009, 6, 32).rotateX(Math.PI / 2), tin, -w / 2 + .37, floor + y, .46)
  const kinds: BroomKind[] = ['grass', 'grass', 'twig', 'plastic', 'grass', 'twig', 'plastic']
  for (const [i, kind] of kinds.entries()) {
    const a = i * .9, out = i ? .11 : 0, stand = new T.Group(), head = broom(31 + i * 6, kind)
    head.rotation.z = Math.PI
    head.position.y = 1.415
    stand.add(head)
    stand.position.set(-w / 2 + .37 + Math.cos(a) * out * .5, floor + .06 + (i % 3) * .05, .46 + Math.sin(a) * out * .4)
    stand.rotation.set(Math.sin(a) * out * .9, a, -Math.cos(a) * out * 1.3, 'ZXY')
    k.group.add(stand)
  }

  // Plastic pails nested in stacks, and galvanised buckets hung from the blind's rail.
  for (const [x, z, colour, count] of [[-w / 2 + .84, .8, '#b3382a', 5], [-w / 2 + 1.2, .88, '#2f5f9f', 4], [-w / 2 + 1.02, .5, '#3f7a52', 6]] as const) {
    for (let i = 0; i < count; i++) {
      const bucket = pail(colour, .15, .27)
      bucket.position.set(x, floor + i * .058, z)
      bucket.rotation.y = .5 + i * .07
      k.group.add(bucket)
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = -w / 2 + .72 + i * .29, y = 1.8 - (i % 2) * .07, z = 1.22, size = .11 - i * .008
    k.add(lathe([[0, 0], [size * .76, 0], [size, .18], [size * 1.06, .186], [size * .97, .184], [size * .73, .008], [0, .008]]), tin, x, y, z)
    k.add(new T.TorusGeometry(size, .0035, 5, 20, Math.PI), tin, x, y + .175, z)
    wire(k.group, [[x, y + .175 + size, z], [x, 2.06, z]], .0025, tone('#6a6a62', .5))
  }

  // Hemp rope in coils: two twisted strands show in the lay.
  const hemp = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(256, 32, c => {
    c.fillStyle = '#b39a68'; c.fillRect(0, 0, 256, 32)
    c.strokeStyle = 'rgba(70,50,22,.65)'; c.lineWidth = 4
    for (let x = -32; x < 288; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 24, 32); c.stroke() }
    c.strokeStyle = 'rgba(232,212,160,.5)'; c.lineWidth = 2
    for (let x = -26; x < 288; x += 12) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 24, 32); c.stroke() }
  }) })
  hemp.map!.repeat.set(26, 1)
  const coil = (x: number, z: number, turns: number, radius: number) => {
    const points: T.Vector3[] = []
    for (let i = 0; i <= turns * 16; i++) {
      const t = i / 16, a = t * Math.PI * 2
      points.push(new T.Vector3(x + Math.cos(a) * (radius + Math.sin(t * 2.3) * .008), floor + .022 + t * .034, z + Math.sin(a) * (radius + Math.cos(t * 1.7) * .008)))
    }
    points.push(new T.Vector3(x + radius + .09, floor + .02, z + .07))
    k.add(new T.TubeGeometry(new T.CatmullRomCurve3(points), turns * 90, .019, 8), hemp, 0, 0, 0)
  }
  coil(-.06, .84, 4, .14)
  coil(.27, .66, 6, .11)
  basins(k, .66, .8)
  // Rat traps and a tray of tap washers on an upturned crate.
  k.box(reclaimed(1), .72, floor + .13, .34, .36, .26, .28)
  for (let i = 0; i < 6; i++) {
    const x = .62 + (i % 3) * .1, y = floor + .268 + Math.floor(i / 3) * .026
    k.box(reclaimed(0), x, y, .34, .085, .014, .15)
    for (const s of [-1, 1]) k.box(tone('#8f928c', .3), x + s * .032, y + .012, .34, .004, .004, .13)
    k.box(tone('#8f928c', .3), x, y + .012, .34 + .064, .068, .004, .004)
  }
  for (const [x, z, a, b] of [[-w / 2 + .37, .46, .65, .65], [-w / 2 + 1.02, .72, .85, .75], [-.16, .2, 1.45, .6], [-.02, .84, .45, .45], [.27, .66, .38, .38], [.66, .8, .62, .5]] as const) {
    const shade = contactShadow(a, b, floor + .003)
    shade.position.x = x; shade.position.z = z
    k.group.add(shade)
  }
}
