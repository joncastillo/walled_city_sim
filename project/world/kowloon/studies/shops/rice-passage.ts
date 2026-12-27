// The passage that runs on behind the rice store, after P39: wet floor, two doors in the right wall, two
// more at the far end, hanging scrolls, service pipes and a tube lamp. Door joinery, couplet wording,
// wall wear, the litter, the block of wall round the nearer far door and the meter are inferred.
import { T, box, rod, plaster, place, random, canvasMap, light, glow, wire } from './kit'
import { limewash } from './rice-room'
import { tag } from '../../../../../engine/tag'
import { concreteFloor } from '../../../../materials/concrete'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { inkSlip } from '../../../../components/household/wall-papers'

// Old oil paint on a plank leaf: grain showing through, chips, hand grime by the latch and a kicked foot.
function paintwork(tone: string, seed: number) {
  const map = canvasMap(256, 512, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#00000022' : '#d8d0b814'
      c.fillRect(r() * 256, r() * 512, .7 + r() * 1.5, 14 + r() * 90)
    }
    for (let x = 51; x < 256; x += 51) {
      c.fillStyle = '#0c0a0690'
      c.fillRect(x, 0, 2, 512)
    }
    for (let i = 0; i < 170; i++) {
      const x = r() * 256, y = 512 - r() ** 2.4 * 512, size = 1 + r() ** 3 * 11
      c.fillStyle = i % 3 ? '#8a6a44' : '#2a1c10'
      for (let j = 0; j < 4; j++) c.fillRect(x + (r() - .5) * size, y + (r() - .5) * size * 2, size * r(), size * (.5 + r()))
    }
    const hand = c.createRadialGradient(212, 250, 4, 212, 250, 70)
    hand.addColorStop(0, '#120c0690')
    hand.addColorStop(1, '#120c0600')
    c.fillStyle = hand
    c.fillRect(130, 170, 126, 160)
    const foot = c.createLinearGradient(0, 400, 0, 512)
    foot.addColorStop(0, '#0e0a0600')
    foot.addColorStop(1, '#0e0a06d0')
    c.fillStyle = foot
    c.fillRect(0, 400, 256, 112)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .62 })
}

// A lunar new year paper, a year faded and torn, brushed downwards or across.
function couplet(text: string, width: number, height: number, seed: number) {
  const W = Math.round(width * 1200), H = Math.round(height * 1200), down = H > W
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = '#a5382a'
    c.fillRect(0, 0, W, H)
    const chars = [...text], step = (down ? H : W) / (chars.length + .3)
    c.fillStyle = '#17100a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold ' + Math.min(step, down ? W : H) * .82 + 'px "KaiTi","DFKai-SB",serif'
    chars.forEach((ch, i) => c.fillText(ch, down ? W / 2 : step * (i + .65), down ? step * (i + .65) : H / 2))
    for (let i = 0; i < W * H / 40; i++) {
      c.fillStyle = i % 3 ? '#e8c8a030' : '#3a140c38'
      c.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 2)
    }
    // Torn corners and nibbled edges.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 34; i++) {
      const edge = i % 4
      c.beginPath()
      c.arc(edge < 2 ? edge * W : r() * W, edge < 2 ? r() * H : (edge - 2) * H, 1 + r() ** 3 * 9, 0, Math.PI * 2)
      c.fill()
    }
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, transparent: true, alphaTest: .5, roughness: .85 }))
}

// A panelled leaf in its frame, base at the origin, facing +Z: hinges, lock, hasp and a sill.
// framed: false gives the leaf alone, to be hung open in a frame of the caller's.
export function door(width: number, height: number, tone: string, seed: number, framed = true) {
  const g = new T.Group(), leaf = paintwork(tone, seed), frame = paintwork('#4a463a', seed + 1)
  const iron = aged('#3a342a'), brass = glossy({ color: '#8a7038' }, .45)
  box(g, [0, height / 2, 0], [width, height, .024], leaf)
  if (framed) {
    for (const e of [-1, 1]) box(g, [e * (width / 2 + .022), (height + .045) / 2, .012], [.044, height + .045, .05], frame)
    box(g, [0, height + .022, .012], [width + .088, .044, .054], frame)
    box(g, [0, .012, .022], [width, .024, .05], plaster('#4c483e', 26, 2))
  }
  // Raised mouldings round two tall panels and a small top one.
  for (const [y, tall] of [[height * .23, height * .3], [height * .6, height * .34], [height * .88, height * .12]]) {
    const wide = width * .7
    for (const e of [-1, 1]) {
      box(g, [0, y + e * tall / 2, .017], [wide + .016, .016, .012], leaf)
      box(g, [e * wide / 2, y, .017], [.016, tall - .016, .012], leaf)
    }
  }
  for (const y of [height * .16, height * .5, height * .84]) {
    rod(g, [-width / 2, y - .035, .02], [-width / 2, y + .035, .02], .008, iron, 8)
    box(g, [-width / 2 + .02, y, .0135], [.03, .06, .003], iron)
  }
  const lx = width / 2 - .045, ly = height * .5
  box(g, [lx, ly, .016], [.035, .11, .008], iron)
  rod(g, [lx, ly + .025, .018], [lx, ly + .025, .045], .006, brass, 8)
  place(g, new T.Mesh(new T.SphereGeometry(.015, 12, 8), brass), lx, ly + .025, .052)
  // Hasp and padlock.
  box(g, [lx + .012, ly + .1, .018], [.075, .022, .006], iron)
  place(g, new T.Mesh(new T.TorusGeometry(.012, .0035, 6, 16), iron), lx + .012, ly + .082, .027)
  box(g, [lx + .012, ly + .056, .027], [.032, .032, .014], brass)
  return g
}

// In the dim passage a flake reads as darker bared render with only a low, dull edge.
const dimFlake = { lip: '#8c877570', rise: '#b4b4b4', core: '#4a4539' }

// Sodden paper trodden into the floor: torn, uneven outlines with a corner or two lifting out of the wet.
function litter(g: T.Object3D, back: number) {
  const skins = ['#6e6a5c', '#3c3b32', '#948e7a'].map(color => new T.MeshStandardMaterial({ color, roughness: .55, side: T.DoubleSide }))
  const q = random(2400)
  for (let i = 0; i < 46; i++) {
    const shape = new T.CircleGeometry(1, 7), at = shape.attributes.position
    const tears = Array.from({ length: 7 }, () => [.55 + q() * .75, q() ** 3 * .002])
    for (let j = 1; j < at.count; j++) {
      // The last rim point repeats the first, so it takes the same tear.
      const [reach, lift] = tears[(j - 1) % 7]
      at.setXYZ(j, at.getX(j) * reach, at.getY(j) * reach, lift)
    }
    const wide = .01 + q() * .032, deep = .008 + q() * .02
    shape.scale(wide, deep, 1).rotateX(-Math.PI / 2)
    shape.computeVertexNormals()
    place(g, new T.Mesh(shape, skins[i % 3]), -.86 + q() * .72, .0035 + i * .00002, back + .25 - q() * 1.55, q() * 6.3)
  }
}

export function passage(g: T.Group, back: number) {
  const end = back - 1.7, r = random(23), long = back - end
  const floor = concreteFloor()
  floor.color.set('#2c2a24')
  floor.roughness = .2
  box(g, [-.5, -.04, (back + end) / 2], [.9, .08, long], floor)
  for (const [i, x] of [-1.01, .01].entries()) box(g, [x, 1.05, (back + end) / 2 - .06], [.12, 2.1, long - .12], limewash(long, '#6c685a', 23 + i, 2.1, dimFlake))
  box(g, [-.5, 2.16, (back + end) / 2 - .06], [1.14, .12, long - .12], plaster('#24221c', 24, 2))
  box(g, [-.5, 1.05, end - .06], [1.14, 2.1, .12], limewash(1.14, '#77725f', 29, 2.1, dimFlake))
  // The nearer far door is set in a block of wall that steps out from the end of the passage.
  // Its face sits just behind the door frame.
  const jut = end + .283
  box(g, [-.734, 1.05, (end + .002 + jut) / 2], [.428, 2.096, jut - end - .002], limewash(.428, '#77725f', 31, 2.1, dimFlake))

  for (const [i, z] of [back - .45, back - 1.15].entries())
    place(g, door(.44, 1.8, i ? '#66685a' : '#3e3c30', 61 + i * 5), -.075, 0, z, -Math.PI / 2)
  // Two doors face down the passage, the nearer one in the wall that steps out, with a lit lintel.
  for (const [i, [x, z, h, tone]] of ([[-.731, end + .3, 1.72, '#59564a'], [-.3, end + .02, 1.62, '#2c2a22']] as const).entries()) {
    const made = place(g, door(.34, h, tone, 71 + i * 5), x, 0, z)
    for (const [k, e] of [-1, 1].entries()) place(made, couplet(['出入平安', '一帆風順'][(k + i) % 2], .046, .56, 80 + i * 2 + k), e * .192, h * .6, .039)
    // The head paper is pasted flat on the wall above the frame.
    place(made, couplet('合家安康', .24, .066, 90 + i), 0, h + .085, (i ? end : jut) - z + .002)
    const luck = place(made, couplet('福', .095, .095, 95 + i), 0, h * .735, .026)
    luck.rotation.z = Math.PI / 4
  }
  box(g, [-.734, 1.97, jut + .011], [.41, .06, .018], '#8a877a')
  box(g, [-.734, 1.97, jut + .0435], [.38, .045, .045], glow('#eef0e0', 2.2))
  light(g, [-.7, 1.82, end + .55], '#dce4cc', 2.8, 2.6)
  light(g, [-.5, 1.55, back - .15], '#cdd8c8', .9, 1.8)
  // A tube along the right wall lights the doors down the passage, and the wet floor throws it back.
  box(g, [-.1, 1.98, back - .8], [.03, .035, 1.1], glow('#eef0e0', 2))
  for (const e of [-.57, .57]) box(g, [-.085, 1.98, back - .8 + e], [.07, .05, .035], '#8a877a')

  const sheen = canvasMap(128, 512, c => {
    const s = random(61)
    // Long soft smears running away from the eye, as a wet floor draws out a lamp.
    for (let i = 0; i < 70; i++) {
      const x = 64 + (s() - .5) * s() * 110, y = s() * 512, w = 2 + s() * 9, tall = 24 + s() * 90
      const smear = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      smear.addColorStop(0, `rgba(214,224,214,${.06 + s() ** 2 * .22})`)
      smear.addColorStop(1, 'rgba(214,224,214,0)')
      c.save()
      c.translate(x, y)
      c.scale(w, tall)
      c.fillStyle = smear
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Grit and ridges in the concrete break the streaks up.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(0,0,0,${.2 + s() * .6})`
      c.fillRect(s() * 128, s() * 512, 1 + s() * 7, 1 + s() * 2.5)
    }
    // The water gives out before the walls and both ends, so the sheet has no edge of its own.
    for (const [x0, y0, x1, y1] of [[0, 0, 36, 0], [128, 0, 92, 0], [0, 0, 0, 120], [0, 512, 0, 390]]) {
      const edge = c.createLinearGradient(x0, y0, x1, y1)
      edge.addColorStop(0, '#000f')
      edge.addColorStop(1, '#0000')
      c.fillStyle = edge
      c.fillRect(0, 0, 128, 512)
    }
  })
  const wet = place(g, new T.Mesh(new T.PlaneGeometry(.82, long + .1), new T.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3 })), -.5, .006, (back + end) / 2)
  wet.rotation.x = -Math.PI / 2
  for (let i = 0; i < 60; i++) {
    const x = -.9 + r() * .8, z = back + .1 - r() * 1.5, w = .02 + r() * .05
    place(g, new T.Mesh(new T.DodecahedronGeometry(w * .35), new T.MeshStandardMaterial({ color: ['#3a362c', '#5a5446', '#8a826c'][i % 3], roughness: .35 })), x, .004, z, r() * 3).scale.y = .25
  }
  // Water lies in shallow pools with ragged edges.
  const water = new T.MeshStandardMaterial({ color: '#0d0d0b', roughness: .04, metalness: .2, transparent: true, opacity: .5, depthWrite: false })
  for (let i = 0; i < 10; i++) {
    const pool = new T.CircleGeometry(.05 + r() * .09, 28), at = pool.attributes.position
    for (let j = 1; j < at.count; j++) {
      const a = Math.atan2(at.getY(j), at.getX(j)), k = 1 + .25 * Math.sin(a * 3 + i) + .14 * Math.sin(a * 7 + i * 2)
      at.setXY(j, at.getX(j) * k, at.getY(j) * k)
    }
    place(g, new T.Mesh(pool, water), -.75 + r() * .48, .0022 + i * .0001, back - .05 - r() * 1.15).rotation.x = -Math.PI / 2
  }
  litter(g, back)

  // Red-ink paper slips on the wall between the doors, with wooden rods at head and foot, on a nail and twine.
  for (const [n, z, y] of [[0, back - .09, 1.36], [1, back - .8, 1.2], [2, back - 1.56, 1.42]] as const)
    tag(place(g, inkSlip(n), -.05, y, z, -Math.PI / 2), 'shop-rice-sign')

  // Bamboo poles stood against the left wall.
  const cane = new T.MeshStandardMaterial({ color: '#6a5a34', roughness: .55 })
  // Their heads rest just clear of the wall pipes, short of the far door.
  for (const [x, z] of [[-.899, -.86], [-.897, -.98]]) {
    const from = new T.Vector3(-.84, .004, back + z), to = new T.Vector3(x, 1.62 + z * .2, back + z - .3)
    rod(g, from.toArray(), to.toArray(), .018, cane, 12)
    for (let k = 1; k < 5; k++) {
      const node = place(g, new T.Mesh(new T.TorusGeometry(.0185, .0035, 6, 14), cane), 0, 0, 0)
      node.position.lerpVectors(from, to, k / 5)
      node.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), to.clone().sub(from).normalize())
    }
  }
  // Cables and pipes come out of the wall at the mouth and run on, held by saddles.
  const pipe = aged('#3a352a'), saddle = aged('#5a5648')
  const run = (y0: number, y1: number, radius: number) => {
    // They turn back into the wall short of the far door frame.
    const z0 = back - .08, z1 = jut + .09
    rod(g, [-.928, y0, z0], [-.928, y1, z1], radius, pipe, 9)
    rod(g, [-.928, y0, z0], [-.956, y0, z0 + .03], radius, pipe, 9)
    rod(g, [-.928, y1, z1], [-.956, y1, z1], radius, pipe, 9)
    for (const t of [.12, .5, .88]) box(g, [-.938, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t], [.03, radius * 2 + .012, .016], saddle)
  }
  for (let i = 0; i < 4; i++) run(1.2 + i * .06, 1.5 + i * .07, .008)
  for (let i = 0; i < 3; i++) run(2.04 - i * .05, 2 - i * .05, .016 - i * .003)

  // An electricity meter: black case, round glass, dial and terminal cover.
  const z = back - .55, case_ = new T.MeshStandardMaterial({ color: '#1c1a15', roughness: .38 })
  box(g, [-.943, 1.45, z], [.012, .3, .22], '#4a3826')
  box(g, [-.91, 1.47, z], [.056, .2, .16], case_)
  box(g, [-.908, 1.345, z], [.05, .055, .14], '#4c4a40')
  rod(g, [-.882, 1.5, z], [-.868, 1.5, z], .058, glossy({ color: '#6a726c' }, .35), 24)
  box(g, [-.867, 1.51, z], [.002, .03, .07], '#e0dccb')
  for (let i = 0; i < 5; i++) box(g, [-.8655, 1.51, z - .028 + i * .014], [.001, .016, .007], '#1a1814')
  box(g, [-.867, 1.475, z], [.002, .006, .08], '#8a2418')
  wire(g, [[-.91, 1.57, z], [-.91, 1.85, z - .15], [-.93, 2.04, z - .35]], .006, '#15130f')
  for (const e of [-.04, .04]) wire(g, [[-.91, 1.32, z + e], [-.915, 1.16, z + e * 2], [-.93, 1.06, z + e * .7]], .005, '#15130f')
  // Both tails go into a porcelain fuse box.
  box(g, [-.928, 1.03, z], [.044, .09, .11], '#b8b4a4')
  box(g, [-.904, 1.03, z], [.006, .05, .07], '#3a3830')
}
