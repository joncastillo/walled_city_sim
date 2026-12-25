// A casement of reeded wired glass high on the wall, to the stair: a deep painted frame and sill, one leaf shut behind
// a half curtain on a wire, the other swung into the room on its stay with the bars and the dark behind it. Above one
// of them, the shelf of stored dressings. No photo shows this room: the joinery is an analogue of the period's.
// Back on z 0, centred on x, heights above the floor built in.
import * as T from 'three'
import { age, cloth, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { cotton } from './cotton'
import { dull, enamel, glass, label, lifted, porcelain, rust, steel } from './finishes'
import { bottle, gauze } from './instruments'

const low = 1.2, high = 1.88, half = .42

// Old green paint over softwood: brush marks, flakes down to the grey wood and hand grime.
const paint = () => lifted(material('or-joinery', () => {
  const map = texture(256, 512, 103, (c, r, w, h) => {
    c.fillStyle = '#e9ece4'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(40,56,44,${r() * .16})`; c.fillRect(x, 0, 2, h) }
    age(c, r, w, h, .7)
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, size = 2 + r() * r() * 12
      for (const [grow, ink] of [[1.6, 'rgba(250,250,230,.75)'], [0, r() < .5 ? '#8a7a5c' : '#5e503a']] as const) {
        c.fillStyle = ink; c.beginPath(); c.ellipse(x + grow * .6, y + grow * .6, size * .5 + grow * .5, size + grow, r() * .5, 0, 7); c.fill()
      }
    }
  })
  return new T.MeshStandardMaterial({ color: '#7d9a87', map, roughness: .48 })
}), .2)

// Wired glass: upright reeds, the square wire set inside, dirt settled along the foot and, on one pane, a crack held
// with a strip of pasted paper. Lit dimly from the stair side.
const pane = (cracked: boolean) => material('or-pane' + cracked, () => {
  const map = texture(256, 448, cracked ? 91 : 89, (c, r, w, h) => {
    c.fillStyle = '#93a79f'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 13) {
      const reed = c.createLinearGradient(x, 0, x + 13, 0)
      reed.addColorStop(0, 'rgba(18,34,30,.42)'); reed.addColorStop(.4, 'rgba(240,250,236,.42)'); reed.addColorStop(1, 'rgba(18,34,30,.3)')
      c.fillStyle = reed; c.fillRect(x, 0, 13, h)
    }
    c.strokeStyle = 'rgba(30,34,28,.62)'; c.lineWidth = 1.6
    for (let x = 17; x < w; x += 34) { c.beginPath(); c.moveTo(x, 0); for (let y = 0; y <= h; y += 34) c.lineTo(x + r() * 3 - 1.5, y); c.stroke() }
    for (let y = 17; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= w; x += 34) c.lineTo(x, y + r() * 3 - 1.5); c.stroke() }
    const foot = c.createLinearGradient(0, h * .55, 0, h)
    foot.addColorStop(0, 'rgba(84,62,30,0)'); foot.addColorStop(1, 'rgba(66,46,20,.7)')
    c.fillStyle = foot; c.fillRect(0, 0, w, h)
    for (const [x, y] of [[0, h], [w, h], [0, 0], [w, 0]]) {
      const corner = c.createRadialGradient(x, y, 0, x, y, w * .5)
      corner.addColorStop(0, 'rgba(50,36,16,.6)'); corner.addColorStop(1, 'rgba(50,36,16,0)')
      c.fillStyle = corner; c.fillRect(0, 0, w, h)
    }
    age(c, r, w, h, .6)
    if (!cracked) return
    let x = w * .06, y = h * .62
    c.beginPath(); c.moveTo(x, y)
    while (x < w * .95) c.lineTo(x += 12 + r() * 22, y += r() * 26 - 19)
    c.strokeStyle = 'rgba(245,250,240,.8)'; c.lineWidth = 2.4; c.stroke()
    c.save(); c.translate(w * .5, h * .5); c.rotate(-.5)
    c.fillStyle = 'rgba(196,170,112,.93)'; c.fillRect(-w * .34, -15, w * .68, 30)
    c.fillStyle = 'rgba(110,80,36,.35)'; for (let i = 0; i < 90; i++) c.fillRect(-w * .34 + r() * w * .68, -15 + r() * 30, 3, 2)
    c.restore()
  })
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#2b3432', roughness: .16, metalness: .1, side: T.DoubleSide })
})
// The dirty water that has run off the sill down the tiles.
const runs = () => material('or-runs', () => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .6, map: texture(512, 256, 107, (c, r, w, h) => {
  c.clearRect(0, 0, w, h)
  for (let i = 0; i < 34; i++) {
    const x = 12 + r() * (w - 24), long = h * (.15 + r() * r() * .85), g = c.createLinearGradient(0, 0, 0, long)
    g.addColorStop(0, `rgba(84,58,24,${.25 + r() * .3})`); g.addColorStop(1, 'rgba(84,58,24,0)')
    c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 7, long)
  }
}) }))

// One leaf, built from its hinge at x 0 towards -x, then turned into the room about the hinge.
function leaf(p: Parts, wide: number, hinge: XYZ, swing: number, cracked: boolean) {
  const tall = high - low - .034, stile = .036, to = new T.Matrix4().makeRotationY(swing).setPosition(...hinge)
  const put = (m: T.Material, shape: T.BufferGeometry, at: XYZ) => p.add(m, shape.translate(...at).applyMatrix4(to))
  const stick = (m: T.Material, size: XYZ, at: XYZ) => put(m, new T.BoxGeometry(...size), at)
  for (const x of [-stile / 2, -wide + stile / 2]) stick(paint(), [stile, tall, .03], [x, 0, 0])
  for (const [y, deep] of [[tall / 2 - .018, .036], [-tall / 2 + .026, .052], [-.02, .018]]) stick(paint(), [wide - stile * 2, deep, .03], [-wide / 2, y, 0])
  put(pane(cracked), new T.PlaneGeometry(wide - stile * 1.6, tall - .06), [-wide / 2, 0, -.004])
  for (const y of [-.22, .22]) put(dull(), new T.CylinderGeometry(.007, .007, .07, 10), [0, y, .018])
  // The turn button's plate and drop handle by the free edge.
  stick(dull(), [.018, .07, .004], [-wide + stile / 2, -.02, .017])
  put(steel(), new T.TorusGeometry(.017, .0042, 8, 18), [-wide + stile / 2, -.046, .026])
}

export function casement(shelf: boolean) {
  const p = new Parts(), mid = (low + high) / 2, tall = high - low, wide = half - .035

  // Lined frame: jambs, head with a drip bead, mullion and a deep sill on two rusting irons.
  for (const x of [-half, half]) p.box(paint(), [.055, tall + .05, .07], [x, mid, .035], .006)
  p.box(paint(), [half * 2 + .09, .055, .075], [0, high + .005, .0375], .006)
  p.box(paint(), [half * 2 + .12, .018, .095], [0, high + .038, .0475], .005)
  p.box(paint(), [half * 2, .024, .048], [0, low + .006, .024], .004)
  p.box(paint(), [.04, tall - .02, .05], [0, mid, .025], .005)
  p.box(paint(), [half * 2 + .11, .034, .12], [0, low - .022, .06], .009)
  p.box(paint(), [half * 2 + .06, .04, .026], [0, low - .056, .013], .004)
  for (const x of [-.34, .34]) {
    p.bar(dull(), [x, low - .14, .006], [x, low - .04, .095], .006)
    p.ball(rust(), [.016, .016, .012], [x, low - .14, .007], 8)
  }

  // The shut leaf on the left; the right one stands open, the night of the stairwell and its bars behind it.
  leaf(p, wide, [-.02, mid, .03], 0, false)
  p.add(flat('#10150f', 1), new T.PlaneGeometry(wide, tall - .05), [half / 2, mid, .004])
  for (let i = 0; i < 4; i++) p.bar(flat('#4a3626', .7, .5), [.085 + i * .082, low, .014], [.085 + i * .082, high, .014], .0065)
  p.bar(flat('#4a3626', .7, .5), [.02, mid + .1, .016], [half - .02, mid + .1, .016], .0055)
  const swing = .42, hinge: XYZ = [half - .028, mid, .058]
  leaf(p, wide, hinge, swing, true)
  // Its casement stay: a flat bar from the sill to the leaf's foot, pinned on a peg.
  const on = (back: number): XYZ => [hinge[0] - Math.cos(swing) * back, low + .035, hinge[2] + Math.sin(swing) * back]
  p.bar(steel(), [.09, low + .006, .1], on(wide * .75), .0045)
  for (const x of [.09, .16]) p.ball(steel(), [.011, .018, .011], [x, low + .002, .1], 8)

  // A half curtain on a sagging wire, on rings, tied back off the open leaf.
  p.cord(steel(), [[-half - .03, 1.915, .082], [-half / 2, 1.903, .085], [0, 1.908, .085], [half / 2, 1.902, .085], [half + .03, 1.915, .082]], .0028)
  for (const x of [-half - .03, half + .03]) p.ball(dull(), [.016, .016, .02], [x, 1.915, .078], 8)
  p.add(cotton('#7e9a8c'), cloth(.45, .55, 5, .02, u => Math.sin(u * 17) * .012), [-.205, 1.892, .09])
  for (let i = 0; i < 7; i++) p.add(steel(), new T.TorusGeometry(.012, .0022, 5, 14).rotateY(Math.PI / 2), [-.42 + i * .072, 1.898, .086])

  // Left on the sill: an enamel mug, a brown bottle and a saucer of hairpins and ash.
  const sill = low - .005
  p.turned(porcelain(), [[0, 0], [.03, 0], [.033, .006], [.034, .072], [.037, .075], [.031, .075], [.029, .012], [0, .01]], [-.27, sill, .075])
  p.add(enamel(), new T.TorusGeometry(.022, .0055, 8, 18), [-.232, sill + .038, .075])
  p.add(flat('#4a2a10', .15), new T.CircleGeometry(.0298, 24).rotateX(-Math.PI / 2), [-.27, sill + .054, .075])
  p.add(flat('#25406a', .3), new T.TorusGeometry(.0355, .0028, 6, 32).rotateX(Math.PI / 2), [-.27, sill + .074, .075])
  bottle(p, [-.17, sill, .07], '藥水', .02, .1)
  p.turned(porcelain(), [[0, .002], [.028, 0], [.048, .012], [.042, .013], [.025, .006], [0, .006]], [.3, sill, .066])
  for (let i = 0; i < 5; i++) p.bar(dull(), [.28 + i * .007, sill + .009, .052 + i % 2 * .012], [.295 + i * .008, sill + .011, .08 - i % 3 * .006], .0012)

  // Water off the sill, staining what is below.
  p.add(runs(), new T.PlaneGeometry(half * 2, .32), [0, low - .236, .002])

  if (shelf) {
    p.box(flat('#6e4a30', .6), [.98, .025, .22], [0, 2.02, .11])
    for (const x of [-.4, .4]) { p.box(dull(), [.018, .14, .006], [x, 1.945, .004]); p.bar(dull(), [x, 1.89, .006], [x, 2.008, .18], .006) }
    const stack: [number, number, number, number, string][] = [[-.34, .2, .13, .15, '紗布'], [-.12, .18, .17, .14, '脫脂棉'], [-.33, .17, .09, .13, '針筒'], [.14, .26, .09, .18, '繃帶'], [.13, .24, .07, .17, '手套']]
    const under: Record<number, number> = {}
    for (const [x, w, h, d, words] of stack) {
      const column = Math.round(x * 3), y = under[column] ?? 2.0325
      under[column] = y + h
      p.box(flat(words.length > 2 ? '#c9c2a8' : '#b89a6a', .9), [w, h, d], [x, y + h / 2, .11], .006)
      p.add(label(words, '#8e2a20'), new T.PlaneGeometry(w * .7, h * .62), [x, y + h / 2, .11 + d / 2 + .001])
    }
    gauze(p, [.38, 2.033, .11], 8, .15)
    p.add(glass('#b9d8c8', .35), new T.CylinderGeometry(.04, .04, .11, 20), [.32, 2.16, .11])
  }
  return p.group()
}
