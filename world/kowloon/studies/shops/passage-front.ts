// The mouth of the packing bay as city2 shows it: the grey cement wall the bench stands against, the rough pier
// and dark jamb opposite with the things hung and leant there, the open carton, and at the far end the lit wall
// under a stair beside the door. Placed inside the P36 bay; the tenancy is inferred.
import { T, box, rod, place, random, canvasMap, wire, plaster } from './kit'
import { artMaterial } from './art'
import { alleySigns } from './passage-signs'
import { RIGHT, LEFT, FAR } from './packing-room'
import { shirtShape } from '../../../../components/household/crowded-wall'
import { hungRags } from '../../../../components/household/hung-rags'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

const matte = (color: string, roughness = .9) => new T.MeshStandardMaterial({ color, roughness })

// Cement render: mottled, damp streaks running down, black mould above and grime rising from the floor.
function cement(tone: string, seed: number, wet = 1) {
  const map = canvasMap(768, 1024, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 768, 1024)
    const blot = (x: number, y: number, reach: number, colour: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, reach)
      g.addColorStop(0, colour)
      g.addColorStop(1, colour.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 260; i++) blot(r() * 768, r() * 1024, 8 + r() ** 2 * 120, r() < .65 ? '#38342c2c' : '#d8d4c824')
    // Each run is a bundle of thin wandering threads that fade out at their own lengths.
    for (let i = 0; i < 46 * wet; i++) {
      const x = r() * 768, y = r() * 600, long = 80 + r() * 420, wide = 3 + r() ** 2 * 22
      for (let k = 0; k < 7; k++) {
        const from = x + (r() - .5) * wide, end = y + long * (.4 + r() * .6), g = c.createLinearGradient(0, y, 0, end)
        g.addColorStop(0, '#1e1c1800')
        g.addColorStop(.15, '#1e1c1830')
        g.addColorStop(1, '#1e1c1800')
        c.strokeStyle = g
        c.lineWidth = 1 + r() * 4
        c.beginPath()
        c.moveTo(from, y)
        for (let at = y + 30, drift = from; at < end; at += 30) c.lineTo(drift += (r() - .5) * 7, at)
        c.stroke()
      }
    }
    // Mould in clusters of specks, thickest at the head and foot.
    for (let i = 0; i < 90; i++) {
      const x = r() * 768, y = r() < .5 ? r() ** 2 * 200 : 1024 - r() ** 2 * 320
      blot(x, y, 12 + r() * 34, '#14140f55')
      for (let k = 0; k < 40; k++) { c.fillStyle = '#10100c90'; c.fillRect(x + (r() - .5) * 60, y + (r() - .5) * 60, 1 + r() * 3, 1 + r() * 3) }
    }
    const foot = c.createLinearGradient(0, 700, 0, 1024)
    foot.addColorStop(0, '#201a1400')
    foot.addColorStop(1, '#201a14c0')
    c.fillStyle = foot
    c.fillRect(0, 700, 768, 324)
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#fff8e018' : '#10100c28'; c.fillRect(r() * 768, r() * 1024, 1 + r() * 2, 1 + r() * 2) }
    // Hair cracks.
    c.strokeStyle = '#201e1858'
    c.lineWidth = 1
    for (let i = 0; i < 9; i++) {
      let x = r() * 768, y = r() * 1024
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 14; k++) c.lineTo(x += (r() - .5) * 34, y += r() * 24)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .88 })
}

// The pale wall on the right, bellied a little at its foot, with the road name, the street plate and the small
// framed pane high up.
function greyWall(g: T.Group) {
  const long = 1.82, tall = 2.585, shape = new T.PlaneGeometry(long, tall, 60, 80), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i) + tall / 2
    const belly = y < .62 ? .03 * Math.sin(Math.PI * Math.min(1, y / .62) * .9 + .25) : 0
    at.setZ(i, belly + .0022 * Math.sin(x * 23 + y * 7) * Math.sin(y * 17 - x * 5))
  }
  shape.computeVertexNormals()
  const z = .7 - long / 2
  place(g, new T.Mesh(shape, cement('#a09e94', 511)), RIGHT - .004, tall / 2, z, -Math.PI / 2)
  // The render ripples by 2 mm about its plane: what is fixed to it stands clear of the crests.
  alleySigns(g, RIGHT - .009)
  // The corner where the render stops, chipped.
  const r = random(52)
  for (let y = .65; y < 2.55; y += .1) box(g, [RIGHT - .008, y + .05, .7 - long + .004], [.008 + r() * .006, .098, .012 + r() * .01], matte('#6c6a62'))

  const frame = paint('#1c1e1a'), x = RIGHT - .022, at0 = -.72
  for (const y of [2.04, 2.42]) box(g, [x, y, at0], [.034, .034, .34], frame)
  for (const e of [-.153, 0, .153]) box(g, [x, 2.23, at0 + e], [.03, .346, .028], frame)
  box(g, [RIGHT - .011, 2.23, at0], [.006, .35, .3], new T.MeshStandardMaterial({ color: '#3d5a4c', roughness: .12, metalness: .3 }))
}
const paint = (tone: string) => glossy({ color: tone }, .2)

// Grey-green paint on the slab above the right-hand side, cracked.
function ceiling(g: T.Group) {
  const skin = cement('#69756a', 88, .3)
  const sheet = place(g, new T.Mesh(new T.PlaneGeometry(.76, 1.66), skin), .3, 2.586, -.13)
  sheet.rotation.x = Math.PI / 2
}

// The rough pier at the left, the dark timber jamb beside it, a pipe across and thin cables down.
function pier(g: T.Group) {
  const x = LEFT + .165, lower = cement('#66625f', 613), upper = cement('#5a5258', 614, 1.6)
  const block = (y: number, tall: number, skin: T.Material) => {
    const shape = new T.BoxGeometry(.33, tall, .26, 16, Math.ceil(tall * 24), 10), at = shape.attributes.position
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i) + y, pz = at.getZ(i)
      const lump = .008 * Math.sin(py * 19 + px * 31) * Math.sin(py * 7 - pz * 23) + .004 * Math.sin(py * 53 + px * 47 + pz * 41)
      at.setXYZ(i, px * (1 + lump * 5), at.getY(i), pz * (1 + lump * 6))
    }
    shape.computeVertexNormals()
    place(g, new T.Mesh(shape, skin), x, y, .5)
  }
  block(.925, 1.85, lower)
  block(2.22, .74, upper)
  const steel = aged('#1c2230')
  rod(g, [LEFT, 1.86, .682], [LEFT + .36, 1.855, .682], .036, steel, 16)
  for (const at of [LEFT + .08, LEFT + .28]) box(g, [at, 1.857, .665], [.026, .1, .05], steel)
  for (let i = 0; i < 5; i++) {
    const at = LEFT + .05 + i * .034, tone = i % 2 ? '#56564e' : '#191816'
    wire(g, [[at, 2.585, .655], [at + .014, 2.3, .662 + (i % 3) * .006], [at - .006, 2.08, .656], [at + .03, 1.91, .73]], .0046, tone)
  }
  for (const y of [2.04, 2.36]) box(g, [LEFT + .12, y, .652], [.2, .014, .02], aged('#3a342c'))

  const jamb = reclaimed(5).clone(), dark = jamb as T.MeshStandardMaterial
  dark.color.multiplyScalar(.35)
  box(g, [LEFT + .385, 1.06, .52], [.075, 2.12, .11], dark)
  for (const y of [.55, 1.14, 1.62, 2.12]) box(g, [LEFT + .392, y, .525], [.11, .028, .13], dark)
  // A purplish cord looped down the jamb.
  const cord = matte('#4a2c52', .8)
  for (const [dx, drop] of [[0, .62], [.014, .5], [-.012, .4]]) {
    const top = 1.93, at = LEFT + .43 + dx
    wire(g, [[at, top, .59], [at + .02, top - drop * .5, .6], [at + .008, top - drop, .592], [at - .014, top - drop * .55, .598], [at - .006, top - .03, .59]], .0035, cord)
  }
  rod(g, [LEFT + .42, 1.93, .55], [LEFT + .43, 1.94, .6], .006, aged('#4a3a2c'), 8)
}

// Dark working clothes hung high from a rail, and the long black coat on the jamb side.
function clothes(g: T.Group) {
  const cloth = (tone: string) => new T.MeshStandardMaterial({ color: tone, roughness: .97 })
  const rail = aged('#2c261e')
  rod(g, [LEFT, 2.36, .2], [LEFT + .62, 2.36, .2], .012, rail, 10)
  const jacket = (x: number, z: number, tone: string, size: number, turn: number) => {
    const made = place(g, new T.Group(), x, 2.3, z, turn)
    const shape = shirtShape(.04)
    shape.translate(0, 0, -.01)
    const at = shape.attributes.position
    // Folds in the back and front so it does not read as a flat cut-out.
    for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) * (1 - at.getY(i) * 1.8) + .012 * Math.sin(at.getX(i) * 70 + at.getY(i) * 9) * Math.min(1, -at.getY(i) * 6))
    shape.computeVertexNormals()
    const body = new T.Mesh(shape, cloth(tone))
    body.scale.set(size, size * 1.45, size * 1.4)
    made.add(body)
    wire(made, [[0, 0, 0], [0, .03, 0], [.016, .05, 0], [0, .064, 0]], .004, rail)
  }
  jacket(LEFT + .17, .2, '#1b1714', 1.35, .25)
  jacket(LEFT + .42, .19, '#2c2018', 1.15, -.35)
  hungRags(g, [{ x: LEFT + .24, y: 1.86, z: .29, wide: .3, tall: .6, tone: '#241d18', phase: 1.3 }], 731)
  // A black bag bulging from its handle.
  const bag = new T.SphereGeometry(.11, 24, 18), at = bag.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = 1 + .13 * Math.sin(x * 60 + y * 23) * Math.sin(z * 47)
    at.setXYZ(i, x * k * (1 - Math.max(0, y) * 4), y * 1.15 * k, z * k * .8)
  }
  bag.computeVertexNormals()
  place(g, new T.Mesh(bag, glossy({ color: '#14110f' }, .25)), LEFT + .56, 2.05, .2)
  wire(g, [[LEFT + .56, 2.16, .2], [LEFT + .555, 2.36, .2]], .004, rail)

  // The coat behind the man: a long black fall with horn buttons.
  hungRags(g, [
    { x: LEFT + .22, y: 1.3, z: .05, wide: .38, tall: 1.02, tone: '#15130f', phase: 2.4 },
    { x: LEFT + .34, y: 1.42, z: -.02, wide: .24, tall: .8, tone: '#1c1a17', phase: .6 },
  ], 905)
  rod(g, [LEFT, 1.83, .05], [LEFT + .25, 1.83, .05], .008, rail, 8)
  for (let i = 0; i < 4; i++) place(g, new T.Mesh(new T.TorusGeometry(.014, .0045, 6, 14), glossy({ color: '#3a342a' }, .4)), LEFT + .27, 1.62 - i * .16, .089)
}

// A long bamboo pole leaning on the jamb, iron bands at its foot and a bound brush head on the floor.
function pole(g: T.Group) {
  const bamboo = glossy({ color: '#9a7832' }, .3), node = glossy({ color: '#4e3814' }, .2), band = new T.MeshStandardMaterial({ color: '#a8a89c', roughness: .3, metalness: .8 })
  const foot = new T.Vector3(LEFT + .47, .07, .68), top = new T.Vector3(LEFT + .4, 1.83, .6)
  const at = (t: number) => foot.clone().lerp(top, t).toArray() as [number, number, number]
  rod(g, at(0), at(1), .016, bamboo, 14)
  for (let t = .11; t < 1; t += .17) rod(g, at(t), at(t + .008), .0185, node, 14)
  for (const t of [.03, .12]) rod(g, at(t), at(t + .022), .02, band, 14)
  const head = place(g, new T.Group(), LEFT + .47, 0, .69, .5)
  box(head, [0, .058, 0], [.17, .042, .066], reclaimed(1))
  for (const x of [-.055, .055]) box(head, [x, .058, 0], [.018, .048, .072], band)
  const r = random(17), straw = matte('#4a3018', .9)
  for (let i = 0; i < 150; i++) {
    const x = -.078 + r() * .156, z = -.028 + r() * .056
    rod(head, [x, .04, z], [x * 1.18 + (r() - .5) * .012, .001, z * 1.3 + (r() - .5) * .012], .0016, straw, 4)
  }
}

// The open carton with its print, standing on a flat white box.
function carton(g: T.Group) {
  const at = place(g, new T.Group(), -.19, 0, -.8, .42)
  const w = .4, d = .3, h = .3, t = .007, lift = .19, card = matte('#8a7048'), print = artMaterial('passage-carton')
  // Each wall of print stands on the floor of card and stops short of its neighbour.
  for (const [x, z, yaw, wide] of [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]] as const) {
    const side = place(at, new T.Group(), x, lift + h / 2 + .006, z, yaw)
    box(side, [0, 0, -t / 2 - .001], [wide - 2 * t - .004, h, t], card)
    side.add(new T.Mesh(new T.PlaneGeometry(wide - .004, h), print))
    box(side, [0, h / 2 + .003, -.003], [wide - .02, .005, .01], card)
  }
  box(at, [0, lift + .003, 0], [w - .006, .006, d - .006], card)
  const r = random(61)
  for (let i = 0; i < 70; i++) {
    const bit = box(at, [(r() - .5) * .33, lift + .02 + r() * .13, (r() - .5) * .23], [.05, .004, .034], matte(i % 3 ? '#cfc4b4' : '#8c3a62', .5))
    bit.rotation.set(r() - .5, r() * 6, r() - .5)
  }
  box(at, [.01, lift / 2, .004], [.36, lift - .004, .27], matte('#c9c6ba', .7))
  for (const [x, y] of [[-.1, .11], [.06, .07], [.11, .13]]) box(at, [x, y, .14], [.04, .012, .002], matte('#7c241c'))
}

// The far end: a door with its number, conduit and pasted slip, and beside it the yellow wall under the stair.
function alcove(g: T.Group) {
  const lit = (m: T.MeshStandardMaterial, glow: string) => { m.emissive.set(glow); m.emissiveMap = m.map; return m }
  const yellow = lit(plaster('#c8a552', 77, 1.2).clone(), '#4a3410')
  const wall = FAR + .004, wide = RIGHT + .02
  place(g, new T.Mesh(new T.PlaneGeometry(wide - .01, 2.3), yellow), wide / 2 - .005, 1.15, wall)
  const mark = new T.MeshStandardMaterial({ map: (artMaterial('passage-yuan') as T.MeshStandardMaterial).map, alphaTest: .35, roughness: .6 })
  lit(mark, '#402008')
  place(g, new T.Mesh(new T.PlaneGeometry(.34, .34), mark), .43, 1.44, wall + .004)
  box(g, [.5, 1.74, wall + .004], [.05, .05, .003], matte('#c4501c'))

  // The narrow pier beside the opening, its characters, and the bracket above the bulb.
  box(g, [.025, 1.15, FAR + .05], [.09, 2.3, .09], lit(plaster('#a89c84', 78, 1.6).clone(), '#1c1408'))
  const words = canvasMap(64, 256, c => {
    const r = random(9)
    c.clearRect(0, 0, 64, 256)
    c.fillStyle = '#7c2a18'
    c.font = 'bold 52px "KaiTi","Noto Serif CJK HK",serif'
    c.textAlign = 'center'
    for (const [i, ch] of Array.from('\u{5149}\u{660e}\u{884c}\u{8a18}').entries()) c.fillText(ch, 32, 52 + i * 60)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 500; i++) c.fillRect(r() * 64, r() * 256, 1 + r() * 3, 1 + r() * 4)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.07, .28), new T.MeshStandardMaterial({ map: words, alphaTest: .4, roughness: .9 })), .025, 1.55, FAR + .097)
  const rust = aged('#5a2c20')
  box(g, [.025, 2.0, FAR + .103], [.05, .15, .012], rust)
  rod(g, [.025, 2.02, FAR + .1], [.025, 2.04, FAR + .2], .009, rust, 8)
  rod(g, [.025, 2.0, FAR + .2], [.025, 2.06, FAR + .2], .022, glossy({ color: '#2a1810' }, .3), 12)

  // The underside of the stair crossing overhead, with a deep edge.
  const run = .84, rise = .42, slope = place(g, new T.Group(), wide / 2 - .005, 2.07 + rise / 2, FAR + run / 2 + .02)
  slope.rotation.x = -Math.atan2(rise, run)
  const concrete = lit(plaster('#b98c3c', 79, 1.3).clone(), '#4c2c08')
  box(slope, [0, .05, 0], [wide - .02, .1, Math.hypot(run, rise)], concrete)
  box(slope, [-wide / 2 - .02, .075, 0], [.05, .16, Math.hypot(run, rise) - .01], concrete)
  // Dark box at the head of the bulb's flex and a slack wire along the wall.
  box(g, [.05, 2.57, -3.55], [.075, .036, .075], glossy({ color: '#17130f' }, .2))
  wire(g, [[.07, 2.56, -3.57], [.28, 2.4, -3.7], [.52, 2.47, -3.76], [RIGHT - .006, 2.42, -3.8]], .0032, '#17130e')

  // The door beyond: its number chalked above, the conduit over the frame and the paper slip beside it.
  const number = canvasMap(128, 96, c => {
    c.clearRect(0, 0, 128, 96)
    c.fillStyle = '#e4e0d0'
    c.font = 'bold 76px "Comic Sans MS","Noto Sans CJK HK",cursive'
    c.textAlign = 'center'
    c.fillText('12', 64, 74)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.15, .11), new T.MeshStandardMaterial({ map: number, alphaTest: .4, roughness: .9, emissive: '#2a2822', emissiveMap: number })), -.5, 1.98, FAR + .004)
  const pipe = paint('#14130f')
  rod(g, [-.25, 1.87, FAR + .03], [-.25, 2.585, FAR + .03], .016, pipe, 12)
  for (const y of [1.98, 2.38]) box(g, [-.25, y, FAR + .016], [.06, .022, .03], aged('#4a4036'))
  const slip = artMaterial('passage-couplet')
  place(g, new T.Mesh(new T.PlaneGeometry(.13, .9), slip), -.9, 1.42, FAR + .004)
}

export function passageFront(g: T.Group) {
  greyWall(g)
  ceiling(g)
  pier(g)
  clothes(g)
  pole(g)
  carton(g)
  alcove(g)
}
