import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { tier } from '../../../../../engine/quality'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { stain } from '../../../../materials/stains'
import { corrugatedSheet } from '../../../../components/architecture/corrugated-sheet'
import { hangingCloth } from '../../../../components/household/clothesline'
import { doorUnit } from '../../../../components/household/window-aircon'
import { laneFinish } from './lane-finish'
import { floorPlan, windowsOn } from './layout'
import { floorY, lot, stack, toilets, top } from './plan'

// The outside of the south wall from 1 / F to the roof: slab edges, sills, window cages and lips, toilet louvres,
// water pipes, cables and the marks of water. Everything here is inferred; no record of this face is held.
// The ground floor is left alone: walls close it off from the lane. Added after the floors were baked, so lit live.
const face = lot.south
// The drain stack passes through the slab edges. The gap in them is this far to each side of it.
const stackGap = .1
type Hole = { from: number, to: number, sill: number, head: number }
type Kit = 'cage' | 'awning' | 'pole' | 'aircon' | 'plain'
// What each window has, floor by floor from 1 / F, west window first.
const kits: Kit[][] = [
  ['cage', 'awning'], ['pole', 'cage'], ['awning', 'aircon'], ['cage', 'pole'], ['cage', 'cage'],
  ['plain', 'awning'], ['aircon', 'cage'], ['cage', 'plain'], ['awning', 'pole'], ['awning', 'cage'],
]

export function southFace(parent: T.Group) {
  const concrete = withRelief(laneFinish(wallFinish('cement', 87, '#99948a', .85)))
  const render = laneFinish(wallFinish('bare', 88, '#aaa08b', .9))
  const iron = aged('#4b4a45'), rust = aged('#6e4630'), zinc = aged('#8a8d86'), wood = aged('#6b5142')
  const paints = [aged('#4f6f62'), aged('#8c8a7c'), aged('#6e4a38')]
  const tins = [aged('#7d7a70'), aged('#75604f')]
  const hole = new T.MeshStandardMaterial({ color: '#2b221b', roughness: 1 })
  const slat = new T.MeshStandardMaterial({ color: '#9fb0a8', roughness: .35, transparent: true, opacity: .8 })
  const clay = new T.MeshStandardMaterial({ color: '#8a4f36', roughness: .9 })
  const leaf = new T.MeshStandardMaterial({ color: '#46552f', roughness: .85, flatShading: true })
  const enamel = new T.MeshStandardMaterial({ color: '#c9c4b0', roughness: .4 })

  const added: T.Group[] = []
  const group = (storey?: number) => {
    const g = new T.Group()
    if (storey !== undefined) g.userData.storey = storey
    added.push(g)
    parent.add(g)
    return g
  }
  const span = (g: T.Group, a: number, b: number, low: number, high: number, near: number, far: number, finish: T.Material) =>
    box(g, [(a + b) / 2, (low + high) / 2, face + (near + far) / 2], [b - a, high - low, far - near], finish)
  // A point out from the face.
  const at = (x: number, y: number, out: number): XYZ => [x, y, face + out]
  // A flat ragged shape lying just off the face.
  function ragged(g: T.Group, x: number, y: number, wide: number, high: number, out: number, finish: T.Material, rng: () => number) {
    const outline = Array.from({ length: 13 }, (_, i) => {
      const a = i / 13 * Math.PI * 2, far = .65 + rng() * .35
      return new T.Vector2(Math.cos(a) * wide / 2 * far, Math.sin(a) * high / 2 * far)
    })
    const mesh = new T.Mesh(new T.ShapeGeometry(new T.Shape(outline)), finish)
    mesh.position.set(x, y, face + out)
    g.add(mesh)
  }

  // The edge of each floor slab stands proud of the wall in short uneven pours, burst here and there to the bars.
  function slabEdge(g: T.Group, y: number, rng: () => number, east: number) {
    const runs = [[lot.west, stack.x - stackGap], [stack.x + stackGap, east]]
    for (const [start, end] of runs) for (let a = start; a < end - .01;) {
      let b = a + 1 + rng() * .8
      if (b > end - .4) b = end
      const out = .032 + rng() * .018, drop = .17 + rng() * .03
      span(g, a, b - .008, y - drop, y - .012, 0, out, concrete)
      // The narrow drip under the edge.
      span(g, a + .01, b - .018, y - drop - .012, y - drop, out - .014, out, concrete)
      if (rng() < .3 && b - a > .7) {
        const x = a + .3 + rng() * (b - a - .6), wide = .18 + rng() * .24
        ragged(g, x, y - drop / 2 - .01, wide, .11, out + .001, hole, rng)
        for (const h of [-.022, .024]) rod(g, at(x - wide * .42, y - drop / 2 + h, out + .004), at(x + wide * .4, y - drop / 2 + h + .006, out + .004), .0055, rust, 5)
        stain(g, 'run', [x, y - drop - .17, face + .003], [wide * .7, .32], 'z+', '#5a3018', .55)
      }
      a = b
    }
  }

  // A thin frame at the outer face, a sill that throws water clear, and the dirt that runs off both its ends.
  function surround(g: T.Group, { from, to, sill, head }: Hole, y: number, finish: T.Material) {
    // The wall owns the opening faces. The trim starts at the outside face.
    for (const [a, b] of [[from - .035, from], [to, to + .035]]) span(g, a, b, y + sill, y + head, 0, .014, finish)
    span(g, from - .035, to + .035, y + head, y + head + .045, 0, .018, finish)
    span(g, from - .06, to + .06, y + sill - .055, y + sill, 0, .075, concrete)
    span(g, from - .05, to + .05, y + sill - .07, y + sill - .055, .058, .072, concrete)
    const long = Math.min(.85, sill)
    for (const x of [from, to]) stain(g, 'run', [x, y + sill - .07 - long / 2, face + .002], [.19, long], 'z+', '#2d2a20', .58)
  }

  // A welded cage hung out past the sill, with a board floor and whatever the household stands on it.
  function cage(g: T.Group, { from, to, sill, head }: Hole, y: number, seed: number) {
    const rng = random(seed * 131 + 7), a = from - .08, b = to + .08, low = y + sill - .13, high = y + head + .06
    const deep = .32 + rng() * .08, bar = paints[seed % paints.length]
    for (const x of [a, b]) {
      for (const out of [.012, deep]) rod(g, at(x, low, out), at(x, high, out), .012, bar, 6)
      for (let out = .1; out < deep - .04; out += .1) rod(g, at(x, low, out), at(x, high, out), .006, bar, 5)
      // The stay back to the wall under it.
      rod(g, at(x, low, deep - .02), at(x, low - .3, .004), .011, rust, 6)
      box(g, at(x, low - .3, .006), [.05, .07, .012], rust)
      stain(g, 'run', [x, low - .55, face + .0025], [.07, .46], 'z+', '#6a3414', .6)
      for (const h of [low, (low + high) / 2, high]) rod(g, at(x, h, 0), at(x, h, deep), .009, bar, 5)
    }
    for (const h of [low, low + .34, high - .2, high]) rod(g, at(a, h, deep), at(b, h, deep), .009, bar, 6)
    const count = Math.round((b - a) / .12)
    for (let i = 1; i < count; i++) {
      // Here and there a bar has been bent aside.
      const x = a + (b - a) * i / count, bend = rng() < .12 ? (rng() - .5) * .08 : 0
      wire(g, [at(x, low, deep), at(x + bend, (low + high) / 2, deep), at(x, high, deep)], .0055, bar)
    }
    for (let out = .08; out < deep; out += .085) span(g, a, b, low + .002, low + .016 + rng() * .004, out, out + .07, wood)
    // Pots, a tin and an enamel basin on the boards.
    for (let x = a + .14; x < b - .12; x += .22 + rng() * .16) {
      const out = deep - .13, pick = rng()
      if (pick < .5) {
        const tall = .09 + rng() * .06
        const pot = new T.Mesh(new T.CylinderGeometry(.065, .045, tall, 10), clay)
        pot.position.set(x, low + .02 + tall / 2, face + out)
        g.add(pot)
        if (tier !== 'low') for (let k = 0; k < 7; k++) {
          const sprig = new T.Mesh(new T.IcosahedronGeometry(.025 + rng() * .022, 0), leaf)
          sprig.position.set(x + (rng() - .5) * .11, low + .04 + tall + rng() * .1, face + out + (rng() - .5) * .09)
          sprig.scale.y = .55
          sprig.rotation.set(rng() * 3, rng() * 3, rng() * 3)
          g.add(sprig)
        }
      } else if (pick < .72) rod(g, at(x, low + .016, out), at(x, low + .17, out), .055, tins[0], 12)
      else if (pick < .86) rod(g, at(x, low + .016, out), at(x, low + .065, out), .085, enamel, 16)
    }
    if (seed % 2) g.add(corrugatedSheet(a - .03, b + .03, high + .05, face, face + deep + .07, .04, tins[1], { seed }))
  }

  // A corrugated lip on two stays to keep the rain out of an open window.
  function awning(g: T.Group, { from, to, head }: Hole, y: number, seed: number) {
    const back = y + head + .17
    g.add(corrugatedSheet(from - .12, to + .12, back, face, face + .38, .13, tins[seed % 2], { seed: seed + 3 }))
    span(g, from - .12, to + .12, back - .03, back - .006, 0, .02, wood)
    for (const x of [from - .08, to + .08]) {
      rod(g, at(x, back - .34, .006), at(x, back - .13, .34), .008, rust, 6)
      rod(g, at(x, back - .02, .008), at(x, back - .14, .36), .008, rust, 6)
    }
  }

  // A bamboo pole on two brackets under the sill, with cloths hung to dry.
  function pole(g: T.Group, { from, to, sill }: Hole, y: number, seed: number) {
    const h = y + sill - .12, out = .3
    for (const x of [from + .06, to - .06]) {
      rod(g, at(x, h - .012, 0), at(x, h - .012, out + .025), .008, iron, 6)
      rod(g, at(x, h - .24, .004), at(x, h - .02, out - .04), .007, iron, 6)
    }
    rod(g, at(from - .1, h + .008, out), at(to + .12, h + .012, out), .018, aged('#8d7a45'), 8)
    const rng = random(seed * 71 + 5), colours = ['#b9b4a4', '#596b78', '#9a6258', '#7b8266', '#c5b28c']
    for (let x = from + .18; x < to - .1; x += .34 + rng() * .08) about(g, 'home-window-laundry', () => {
      hangingCloth(g, x, () => h + .026, face + out, .24 + rng() * .09, .36 + rng() * .2,
        colours[Math.floor(rng() * colours.length)], '#d0c5a8', rng() < .3)
    })
  }

  // The toilet vents: a small frame with tilted glass louvres, and the green run of damp below.
  function louvres(g: T.Group, y: number) {
    for (const { vent: { from, to } } of toilets) {
      surround(g, { from, to, sill: 1.7, head: 2.05 }, y, zinc)
      for (let i = 0; i < 4; i++) {
        const pane = box(g, at((from + to) / 2, y + 1.74 + i * .087, -.012), [to - from, .007, .095], slat)
        pane.rotation.x = .62
      }
      stain(g, 'run', [(from + to) / 2 + .03, y + 1.12, face + .003], [.38, 1.02], 'z+', '#263020', .65)
    }
  }

  for (let n = 1; n <= top; n++) {
    const y = floorY(n), rng = random(n * 409 + 17), g = group(n)
    // The first floor's edge stops short of the lane wall's return, which stands higher than it.
    about(g, 'home-walls', () => slabEdge(g, y, rng, n === 1 ? -1.72 : lot.east))
    // Where the stack passes, its joint weeps.
    about(g, 'shop-drainpipe', () => {
      rod(g, [stack.x, y - .13, stack.z], [stack.x, y - .06, stack.z], .083, rust, 14)
      span(g, stack.x - .11, stack.x + .11, y - .115, y - .085, 0, .05, rust)
      stain(g, 'run', [stack.x + .02, y - .62, face + .0035], [.42, .95], 'z+', '#2b2a18', .7)
    })
    if (n === top) break
    const holes = windowsOn('south', floorPlan(n))
    about(g, 'home-window-flat', () => {
      holes.forEach((w, i) => {
        const kit = kits[n - 1][i % 2], seed = n * 7 + i
        // The small high windows of 10 / F take only a lip.
        const small = w.head - w.sill < .8
        surround(g, w, y, paints[(seed + 1) % paints.length])
        if (small) awning(g, w, y, seed)
        else if (kit === 'cage') cage(g, w, y, seed)
        else if (kit === 'awning') awning(g, w, y, seed)
        else if (kit === 'pole') pole(g, w, y, seed)
        else if (kit === 'aircon') {
          const unit = doorUnit(seed)
          unit.position.set((w.from + w.to) / 2 + .2, y + w.sill - .34, face)
          g.add(unit)
          stain(g, 'run', [unit.position.x - .2, y + w.sill - .83, face + .004], [.16, .62], 'z+', '#1f261c', .7)
        }
      })
    })
    about(g, 'shop-washroom', () => louvres(g, y))
    // Patches of newer render over old breaks, clear of every window.
    if (n < 10) about(g, 'home-walls', () => {
      for (const [a, b] of [[lot.west + .08, -7.72], [-4.84, -4.52], [-2.34, -1.76]]) if (rng() < .5) {
        const wide = (b - a) * (.7 + rng() * .3), high = .35 + rng() * .75, x = (a + b) / 2, h = y + .45 + rng() * 1.3
        ragged(g, x, h, wide, high, .0045, render, rng)
        stain(g, 'smudge', [x, h - high * .4, face + .006], [wide, high * .7], 'z+', '#3a342a', .4)
      }
    })
  }

  // The roof's scuppers spout through the foot of the parapet.
  const roof = group(top), deck = floorY(top)
  about(roof, 'home-roof-parapet', () => {
    for (const x of [-7.95, -2.15]) {
      rod(roof, at(x, deck + .05, -.02), at(x, deck + .02, .15), .034, zinc, 10)
      rod(roof, at(x, deck + .02, .148), at(x, deck + .02, .152), .025, hole, 10)
      stain(roof, 'run', [x, deck - .62, face + .004], [.3, 1.1], 'z+', '#242a1c', .7)
    }
    for (let x = lot.west + .35; x < lot.east - .2; x += .66)
      stain(roof, 'run', [x, deck + .66, face + .002], [.3 + Math.sin(x * 7) * .1, .68], 'z+', '#2a261e', .45)
  })

  // One thin supply pipe to each floor, side by side between the west vent and the stack. The higher a pipe
  // goes the further east it stands, so no branch crosses another pipe.
  const services = group()
  about(services, 'pipe', () => {
    const vent = toilets[0].vent.from - .11
    const column = (n: number) => toilets[0].vent.to + .09 + (n - 1) * .037
    // They stand off far enough to pass in front of the toilets' waste branches.
    const off = .14
    for (let n = 1; n < top; n++) {
      const x = column(n), y = floorY(n) + .46, finish = n % 3 ? zinc : rust
      rod(services, at(x, 0, off), at(x, y, off), .0115, finish, 6)
      rod(services, at(x, y, off), at(vent, y, off), .0115, finish, 6)
      rod(services, at(vent, y, off), at(vent, y, -.02), .0115, finish, 6)
      // The union at the bend and a stopcock on the branch.
      rod(services, at(x, y - .03, off), at(x, y + .014, off), .017, iron, 8)
      rod(services, at(vent + .09, y, off), at(vent + .13, y, off), .019, iron, 8)
      rod(services, at(vent + .11, y, off), at(vent + .11, y + .05, off), .006, iron, 5)
      // A strap holds the pipes still climbing past this floor, on a lug back to the wall at each end.
      if (n === top - 1) continue
      const west = column(n + 1) - .02, east = column(top - 1) + .02, high = floorY(n) + 1.45
      span(services, west, east, high, high + .025, off - .02, off + .016, iron)
      for (const end of [west, east - .02]) span(services, end, end + .02, high, high + .025, 0, off - .02, iron)
    }
  })
  // Cables strung across the face, out past the cages and lips.
  about(services, 'wires', () => {
    // Each run leaves its hook steeply, so it is clear of the cages before it reaches them.
    const run = (a: [number, number], b: [number, number], sag: number, radius: number) => {
      const along = (t: number, out: number) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), out)
      wire(services, [along(0, .006), along(.07, .44), along(.3, .47), along(.5, .47), along(.7, .47), along(.93, .44), along(1, .006)], radius)
      for (const [x, y] of [a, b]) box(services, at(x, y, .012), [.05, .05, .024], iron)
    }
    run([-8.3, floorY(9) + .3], [-1.65, floorY(7) + .5], .5, .007)
    run([-8.2, floorY(6) - .35], [-4.7, floorY(5) + .35], .34, .006)
    run([-4.7, floorY(5) + .35], [-1.65, floorY(4) - .3], .28, .006)
    run([-8.35, floorY(3) + .4], [-1.7, floorY(3) + .15], .4, .009)
    // The drop from the roof down the east corner.
    wire(services, [at(-1.62, deck + .4, .03), at(-1.66, floorY(8), .055), at(-1.6, floorY(5), .03), at(-1.65, floorY(2), .05), at(-1.63, floorY(1) + .7, .02)], .011)
  })
  // Added after the light was baked, and the bake reads this flag mesh by mesh.
  for (const g of added) g.traverse(o => { o.userData.excludeFromBake = true })
}
