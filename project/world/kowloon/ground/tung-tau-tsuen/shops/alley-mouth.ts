import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../../../engine/objects'
import { stoneFinish, wornSill } from '../../../../../components/props/worn-stone'
import { canvasMap } from '../../../../../materials/canvas-map'
import { gateHalfWidth as half } from './plan'

// Where the passage opens on the road: a gully across the step, a guard stone at each corner against
// handcarts, house numbers, pasted bills and a lamp on a bracket. The wording is invented; the unit numbers
// either side of the mouth, 5 and 4, are the resident plan's.
// The frontage is z = 0 and the road lies toward -z.
const iron = new T.MeshStandardMaterial({ color: '#4a4640', roughness: .48, metalness: .65 })
const dark = new T.MeshStandardMaterial({ color: '#0e0c0a', roughness: .5 })

function paper(w: number, h: number, ground: string, ink: string, lines: [string, number, number][], seed: number, torn = true) {
  const map = canvasMap(Math.round(w * 900), Math.round(h * 900), c => {
    const r = random(seed), W = c.canvas.width, H = c.canvas.height
    c.fillStyle = ground; c.fillRect(0, 0, W, H)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [text, at, size] of lines) { c.font = `bold ${size * W}px "KaiTi","Noto Serif CJK TC",serif`; c.fillText(text, W / 2, at * H, W * .92) }
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(60,42,22,' + r() * .25 + ')'; c.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * r() * 14) }
    if (torn) {
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 60; i++) { const side = r() < .5; c.beginPath(); c.arc(side ? r() * W : r() < .5 ? 0 : W, side ? (r() < .5 ? 0 : H) : r() * H, r() * r() * W * .12, 0, 7); c.fill() }
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .8, alphaTest: .5 }))
}

export function alleyMouth(g: T.Group) {
  const granite = stoneFinish('#8d877a', .7), r = random(1131)
  // The gully: a slotted iron strip in a granite surround.
  const lip = wornSill(half * 2 - .04, .045, .1, 61, granite)
  lip.position.set(0, -.012, -.21)
  g.add(lip)
  box(g, [0, .002, -.11], [half * 2 - .08, .006, .11], dark)
  for (let x = -half + .08; x < half - .06; x += .045) box(g, [x, .009, -.11], [.014, .008, .1], iron)
  for (const z of [-.163, -.057]) box(g, [0, .009, z], [half * 2 - .084, .01, .014], iron)
  for (const s of [-1, 1]) {
    // A rounded guard stone, scarred by wheel hubs.
    const profile = [[0, 0], [.135, 0], [.13, .05], [.105, .09], [.096, .34], [.082, .42], [.05, .475], [0, .49]]
    const stone = new T.Mesh(new T.LatheGeometry(profile.map(([a, y]) => new T.Vector2(a, y)), 20), granite)
    stone.position.set(s * (half + .02), 0, -.12)
    g.add(stone)
    for (let i = 0; i < 9; i++) box(g, [s * (half + .02 - .09) + r() * .03, .14 + r() * .2, -.14 - r() * .06], [.008, .006 + r() * .03, .012], '#5a544a')
    // Number plate and bills on the two faces of the corner, seen from the road.
    const plate = paper(.16, .11, '#23456e', '#f2efe2', [[s < 0 ? '5' : '4', .46, .52], ['\u{6771}\u{982d}\u{6751}\u{9053}', .83, .14]], 40 + s, false)
    plate.position.set(s * (half + .13), 2.03, -.028)
    plate.rotation.y = Math.PI
    g.add(plate)
    box(g, [s * (half + .13), 2.03, -.019], [.172, .122, .014], iron)
    const bills: [string, string, string, string][] = s < 0
      ? [['#d8c9a0', '#8e2318', '\u{62db}\u{79df}', '\u{5e8a}\u{4f4d}\u{51fa}\u{79df}'], ['#c23b2c', '#f6e7b8', '\u{901a}\u{6e20}', '\u{5feb}\u{6377}']]
      : [['#e4dcc4', '#1e1a14', '\u{8dcc}\u{6253}', '\u{99c1}\u{9aa8}'], ['#d9bd55', '#2a2016', '\u{88dc}\u{7fd2}', '\u{5c0f}\u{5b78}\u{82f1}\u{6578}']]
    for (const [i, [ground, ink, head, line]] of bills.entries()) {
      const bill = paper(.15, .24, ground, ink, [[head, .34, .36], [line, .66, .2], ['3-82' + (1940 + i * 771 + s * 13), .87, .11]], 50 + i + s * 3)
      bill.position.set(s * (half + .1 + i * .035), 1.56 - i * .29, -.022 - i * .002)
      bill.rotation.set(0, Math.PI, (r() - .5) * .16)
      g.add(bill)
    }
  }
  // An iron bracket carries an enamelled shade and bulb out over the corner.
  const x = half + .07, y = 2.62
  box(g, [x, y, -.02], [.07, .16, .03], iron)
  rod(g, [x, y + .05, -.03], [x, y + .08, -.36], .012, iron, 8)
  wire(g, [[x, y - .06, -.03], [x, y - .02, -.18], [x, y + .075, -.3]], .007, '#3a342c')
  wire(g, [[x, y + .12, -.02], [x + .03, y + .2, -.14], [x, y + .09, -.34]], .004, '#161310')
  const shade = new T.Mesh(new T.LatheGeometry([[.025, .06], [.06, .045], [.15, -.005], [.156, -.016], [.146, -.014], [.055, .032], [.024, .046]].map(([a, b]) => new T.Vector2(a, b)), 24),
    new T.MeshStandardMaterial({ color: '#2f4d3e', roughness: .3, metalness: .4, side: T.DoubleSide }))
  shade.position.set(x, y, -.36)
  g.add(shade)
  const bulb = new T.Mesh(new T.SphereGeometry(.04, 12, 10), glow('#ffdc9a', 1.7))
  bulb.position.set(x, y - .012, -.36)
  g.add(bulb)
}
