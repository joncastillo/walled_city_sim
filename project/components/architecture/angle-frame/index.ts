import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// An angle iron frame screwed over the edges of a door opening: a face flange and a leg that turns into the
// opening, painted once, chipped since, and eaten at the feet where the step is washed down.
// Origin: middle of the opening, at floor height 0, on the back of the flange. Faces +Z. All wear is invented.

const flange = .046, thick = .006, legDeep = .03, legThick = .005
const density = 1400

// Paint for one strip of iron, `long` metres with its foot at the left of the picture. `foot` says whether
// water stands there.
function paint(long: number, seed: number, screws: number[], foot: boolean) {
  const w = Math.min(2048, Math.round(long * density)), h = 64, scale = w / long
  const map = canvasMap(w, h, c => {
    const r = random(seed)
    const blob = (x: number, y: number, size: number, colour: string) => {
      c.fillStyle = colour; c.beginPath()
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2, far = size * (.45 + r() * .8)
        c.lineTo(x + Math.cos(a) * far * 1.5, y + Math.sin(a) * far)
      }
      c.fill()
    }
    c.fillStyle = '#56605a'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < w / 5; i++) blob(r() * w, r() * h, 3 + r() * 14, i % 2 ? 'rgba(122,132,120,.16)' : 'rgba(22,24,20,.2)')
    // Chips, mostly along the two edges where it is knocked: a pale lifted rim, then rust.
    for (let i = 0; i < w / 16; i++) {
      const x = r() * w, y = i % 3 ? (i % 2 ? r() * r() * 10 : h - r() * r() * 10) : r() * h, size = 1 + r() * r() * 7
      blob(x, y, size + 1.3, 'rgba(176,170,150,.6)')
      blob(x, y, size, ['#5a2f1a', '#74421f', '#3a2016'][i % 3])
    }
    // Rust bleeds from each screw, down the iron (toward the foot).
    for (const at of screws) {
      const x = at * scale, run = c.createLinearGradient(x, 0, x - .13 * scale, 0)
      run.addColorStop(0, 'rgba(112,56,22,.85)'); run.addColorStop(1, 'rgba(112,56,22,0)')
      c.fillStyle = run
      for (let k = 0; k < 4; k++) c.fillRect(x - (.03 + r() * .1) * scale, h * (.3 + r() * .35), (.03 + r() * .1) * scale, 2 + r() * 5)
      blob(x, h / 2, 13, 'rgba(84,42,18,.75)')
    }
    if (foot) {
      // Solid rust at the very bottom, breaking up into islands as it climbs.
      for (let i = 0; i < 520; i++) {
        const up = r() ** 2.2 * .34
        blob(up * scale, r() * h, 2 + (1 - up / .34) * r() * 15, ['#4a2413', '#6e3818', '#8a5126', '#2e1a10'][i % 4])
      }
    }
    for (let i = 0; i < w * 2.5; i++) {
      c.fillStyle = i % 3 ? 'rgba(16,10,6,.4)' : 'rgba(196,150,100,.22)'
      c.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .58, metalness: .25 })
}

// The face flange as a flat bar with thickness, lying along +x from 0 to `long`, centred on y. A foot that has
// rotted has a ragged end and bites out of its edges.
function bar(long: number, material: T.Material, seed: number, rotted: boolean) {
  const r = random(seed), half = flange / 2
  const points: T.Vector2[] = []
  const add = (x: number, y: number) => points.push(new T.Vector2(x, y))
  const eaten = (x: number) => rotted && x < .2 ? r() * r() * .009 * (1 - x / .2) : r() * .0006
  const steps = Math.ceil(long / .014)
  for (let i = 0; i <= steps; i++) { const x = long * i / steps; add(x + (i ? 0 : rotted ? .008 : 0), -half + eaten(x)) }
  for (let i = steps; i >= 0; i--) { const x = long * i / steps; add(x + (i ? 0 : rotted ? .002 : 0), half - eaten(x)) }
  if (rotted) for (const [y, x] of [[.012, .011], [.004, .003], [-.006, .016], [-.015, .005]]) add(x, y)
  const geometry = new T.ExtrudeGeometry(new T.Shape(points), { depth: thick, bevelEnabled: false })
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / long, at.getY(i) / flange + .5)
  return new T.Mesh(geometry, material)
}

// `opening` is the clear width between the two legs, `head` the height of the head's lower edge.
export function angleFrame({ opening, foot, head, seed = 1 }: { opening: number, foot: number, head: number, seed?: number }) {
  const g = new T.Group(), iron = aged('#3f4540'), rust = aged('#5a3a26')
  const leg = opening / 2 + legThick, centre = leg + flange / 2, long = head - foot
  const slot = new T.MeshStandardMaterial({ color: '#140d09', roughness: .9 })
  const screw = (x: number, y: number, turn: number) => {
    rod(g, [x, y, thick - .0005], [x, y, thick + .003], .0085, rust, 10)
    box(g, [x, y, thick + .0034], [.012, .0022, .0006], slot).rotation.z = turn
  }
  const r = random(seed * 31 + 5)
  const at = [.05, .5, .98, 1.46, long - .1]
  for (const side of [-1, 1]) {
    const upright = bar(long, paint(long, seed * 7 + side + 2, at, true), seed + side + 3, true)
    upright.rotation.z = Math.PI / 2
    upright.position.set(side * centre, foot, 0)
    g.add(upright)
    // The leg stops a little short of the foot, where it has rusted off.
    const short = .02 + r() * .025
    box(g, [side * (leg - legThick / 2), (foot + short + head - legThick) / 2, thick - legDeep / 2],
      [legThick, long - short - legThick, legDeep], iron)
    for (const up of at) screw(side * centre, foot + up, r() * 3)
  }
  const wide = 2 * (leg + flange)
  const across = bar(wide, paint(wide, seed * 7 + 9, [], false), seed + 9, false)
  across.position.set(-wide / 2, head + flange / 2, 0)
  g.add(across)
  box(g, [0, head - legThick / 2, thick - legDeep / 2], [2 * leg, legThick, legDeep], iron)
  for (const x of [-.3, 0, .3]) screw(x, head + flange / 2, r() * 3)
  return g
}
