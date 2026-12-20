import * as T from 'three'
import { box, glow, random, rod } from '../../../../engine/objects'
import { about, tag } from '../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { bays, corridor, door, floors, floorY, lot, middle, shell, stair, top, wet, type Kind } from './plan'
import { solids } from './walk'

const ids: Record<Kind, string> = {
  spinning: 'home-trade-spinning', metal: 'wing-metal', store: 'wing-store', hanging: 'wing-hanging', sewing: 'wing-sewing',
  desks: 'home-trade-desks', hair: 'home-trade-hair', flat: 'wing-flat', family: 'wing-family', lounge: 'wing-lounge',
  office: 'wing-office', empty: 'wing-empty', packing: 'wing-packing', dorm: 'home-trade-dorm',
}
const cloth = ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52', '#8a6f8a', '#b08d57', '#3f5a78']

export function wingOn(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const concrete = wallFinish('cement', 33, '#8f8c84', .9)
  const outer = wallFinish('plaster', 41, '#a7a294', 1.1)
  const inner = wallFinish('plaster', 58, '#b9b3a0', .7)
  const tiles = wallFinish('tile', 71, '#b9c2bb', .5)
  const wood = aged('#7a5d42'), iron = aged('#55514a'), rail = aged('#6b5142')
  const tube = glow('#e4f4e0', 1.1), glass = new T.MeshLambertMaterial({ color: '#202b30' })
  const tv = glow('#7f98a6', .7)

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material | string) {
    return box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }

  // A wall running along z, broken by doorways [middle, half width].
  function wallZ(x: number, from: number, to: number, y: number, h: number, t: number,
    finish: T.Material, doors: [number, number][] = [], head = 2.05) {
    let at = from
    for (const [mid, half] of [...doors].sort((a, b) => a[0] - b[0])) {
      span(x - t / 2, x + t / 2, at, mid - half, y, y + h, finish)
      span(x - t / 2, x + t / 2, mid - half, mid + half, y + head, y + h, finish)
      for (const s of [-1, 1]) span(x - t / 2 - .02, x + t / 2 + .02, mid + s * half - .025, mid + s * half + .025, y, y + head, wood)
      at = mid + half
    }
    span(x - t / 2, x + t / 2, at, to, y, y + h, finish)
  }

  // The lane face: a window to each bay, with bars.
  function front(y: number, h: number, n: number) {
    const x = lot.east + shell / 2, a = lot.east + .006, b = lot.east + shell - .006
    const openings: [number, number][] = bays.map((_, b) => [middle(b), .62])
    openings.push([(stair.inner + lot.south) / 2, .45])
    let at = lot.north
    for (const [mid, half] of openings) {
      span(a, b, at, mid - half, y, y + h, outer)
      span(a, b, mid - half, mid + half, y, y + .9, outer)
      span(a, b, mid - half, mid + half, y + 2.05, y + h, outer)
      for (let z = mid - half + .1; z < mid + half - .02; z += .17) rod(g, [x, y + .9, z], [x, y + 2.05, z], .011, iron, 6)
      span(x + shell / 2, x + shell / 2 + .07, mid - half - .06, mid + half + .06, y + .84, y + .9, concrete)
      // Washing and pots hung out, different on every floor.
      const r = random(n * 31 + Math.round(mid * 7))
      if (r() < .7) {
        const out = lot.east + shell + .22
        rod(g, [out, y + .86, mid - half], [out, y + .86, mid + half], .012, rail, 6)
        for (let z = mid - half + .12; z < mid + half - .2; z += .3)
          span(out - .006, out + .006, z, z + .22, y + .86 - .3 - r() * .2, y + .85, cloth[Math.floor(r() * cloth.length)])
      }
      at = mid + half
    }
    span(a, b, at, lot.south, y, y + h, outer)
  }

  // Faces that back onto other buildings keep their painted windows where they show above them.
  function panes(n: number, y: number) {
    const r = random(900 + n)
    for (const [b] of bays.entries()) if (r() < .8) {
      const z = middle(b) + (r() - .5) * .5
      span(lot.west - shell - .012, lot.west - shell, z - .4, z + .4, y + .95, y + 1.95, glass)
      for (const dz of [-.2, .2]) span(lot.west - shell - .025, lot.west - shell - .012, z + dz - .012, z + dz + .012, y + .95, y + 1.95, iron)
    }
    for (const x of [-6.6, -3.8]) if (r() < .8)
      span(x - .42, x + .42, lot.north - shell - .012, lot.north - shell, y + .95, y + 1.95, glass)
  }

  function flights(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
    for (let i = 0; i < 8; i++) {
      const a = stair.landing - (i + 1) * stair.tread
      span(a, a + stair.tread, stair.divide + .05, lot.south, low + (i + 1) * rise - .22, low + (i + 1) * rise, concrete)
      const b = stair.turn + i * stair.tread
      const at = low + h / 2 + (i + 1) * rise
      span(b, b + stair.tread, stair.inner + .06, stair.divide - .05, at - .22, at, concrete)
    }
    span(stair.west, stair.turn, stair.inner + .06, lot.south, low + h / 2 - .2, low + h / 2, concrete)
    about(g, 'wing-stair', () => {
      rod(g, [stair.landing, low + .9, stair.divide + .1], [stair.turn, low + h / 2 + .9, stair.divide + .1], .026, rail, 8)
      rod(g, [stair.turn, low + h / 2 + .9, stair.divide - .1], [stair.landing, low + h + .9, stair.divide - .1], .026, rail, 8)
      rod(g, [stair.turn, low + h / 2, stair.divide], [stair.turn, low + h / 2 + .95, stair.divide], .03, rail, 8)
    })
  }

  // Furniture: every piece that stands on the floor also records its footprint.
  function solid(n: number, a: number, b: number, c: number, d: number) { solids[n].push([a, b, c, d]) }
  function table(n: number, x: number, z: number, y: number, w: number, d: number) {
    span(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + .72, y + .76, wood)
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      rod(g, [x + sx * (w / 2 - .05), y, z + sz * (d / 2 - .05)], [x + sx * (w / 2 - .05), y + .72, z + sz * (d / 2 - .05)], .018, iron, 6)
    solid(n, x - w / 2, x + w / 2, z - d / 2, z + d / 2)
  }
  function stool(x: number, z: number, y: number) {
    span(x - .14, x + .14, z - .14, z + .14, y + .42, y + .46, wood)
    for (const sx of [-.1, .1]) for (const sz of [-.1, .1]) rod(g, [x + sx, y, z + sz], [x + sx, y + .42, z + sz], .015, iron, 6)
  }
  function bunk(n: number, x0: number, x1: number, z0: number, z1: number, y: number, tiers: number, seed: number) {
    for (let k = 0; k < tiers; k++) {
      const at = y + .34 + k * 1.02
      span(x0, x1, z0, z1, at, at + .06, wood)
      span(x0 + .03, x1 - .03, z0 + .02, z1 - .02, at + .06, at + .16, '#cbbfa5')
      span(x0 + .08, x0 + .4, z0 + .08, z1 - .08, at + .16, at + .25, '#e4d6ba')
      span(x0 + .55, x1 - .05, z0 + .015, z1 - .015, at + .16, at + .21, cloth[(seed + k) % cloth.length])
    }
    for (const x of [x0 + .03, x1 - .03]) for (const z of [z0 + .03, z1 - .03])
      rod(g, [x, y, z], [x, y + (tiers > 1 ? 1.75 : .7), z], .022, iron, 6)
    solid(n, x0, x1, z0, z1)
  }
  function shelves(x0: number, x1: number, wall: number, side: number, y: number, seed: number) {
    const r = random(seed)
    for (const h of [1.55, 1.95]) {
      span(x0, x1, Math.min(wall, wall + side * .26), Math.max(wall, wall + side * .26), y + h, y + h + .03, wood)
      for (let x = x0 + .08; x < x1 - .18; x += .2 + r() * .08) {
        const w = .07 + r() * .09, t = .1 + r() * .2, z = wall + side * .13
        if (r() < .5) span(x, x + w, z - .07, z + .07, y + h + .03, y + h + .03 + t, cloth[Math.floor(r() * cloth.length)])
        else rod(g, [x + w / 2, y + h + .03, z], [x + w / 2, y + h + .03 + t, z], w / 2, ['#b8b2a0', '#7b8f86', '#a9745a'][Math.floor(r() * 3)], 8)
      }
    }
  }
  function cupboard(n: number, x0: number, x1: number, z0: number, z1: number, y: number, h: number, colour: string) {
    span(x0, x1, z0, z1, y, y + h, colour)
    solid(n, x0, x1, z0, z1)
    // Door seam and knobs on the face turned to the room.
    for (const face of [z0 - .012, z1]) {
      span((x0 + x1) / 2 - .008, (x0 + x1) / 2 + .008, face, face + .012, y + .06, y + h - .06, '#3a2f24')
      for (const s of [-.05, .05]) span((x0 + x1) / 2 + s - .012, (x0 + x1) / 2 + s + .012, face, face + .012, y + h * .55, y + h * .55 + .06, '#b59a5c')
    }
  }
  function washing(x0: number, x1: number, z: number, y: number, seed: number) {
    const r = random(seed)
    rod(g, [x0, y + 2.1, z], [x1, y + 2.1, z], .008, iron, 6)
    for (let x = x0 + .05; x < x1 - .25; x += .3)
      span(x, x + .24, z - .006, z + .006, y + 2.1 - .35 - r() * .3, y + 2.09, cloth[Math.floor(r() * cloth.length)])
  }
  function fan(x: number, z: number, ceiling: number) {
    rod(g, [x, ceiling - .22, z], [x, ceiling, z], .016, iron, 6)
    rod(g, [x, ceiling - .28, z], [x, ceiling - .22, z], .09, '#8b8d80', 12)
    for (let k = 0; k < 3; k++) {
      const a = k * Math.PI * 2 / 3 + .4
      const blade = box(g, [x + Math.cos(a) * .36, ceiling - .25, z + Math.sin(a) * .36], [.52, .012, .12], '#b9b4a2')
      blade.rotation.y = -a
    }
  }
  function television(x: number, z: number, y: number) {
    span(x - .24, x + .24, z - .19, z + .19, y, y + .38, '#4c4a44')
    span(x + .24, x + .252, z - .14, z + .1, y + .07, y + .31, tv)
    for (const s of [-1, 1]) rod(g, [x, y + .38, z], [x - .05, y + .72, z + s * .24], .005, iron, 5)
  }

  // Each unit fills x from the corridor to the wet cubicle, with a clear aisle from the door down the middle.
  function furnish(n: number, kind: Kind, bay: number, y: number, ceiling: number) {
    const [n0, s0] = bays[bay], z = middle(bay), north = n0 + .07, south = s0 - .07, seed = n * 13 + bay * 7
    const r = random(seed + 5)
    fan(-5, z, ceiling)
    if (kind === 'flat' || kind === 'family') {
      bunk(n, -7.0, -5.15, north, north + .82, y, kind === 'family' ? 2 : 1 + seed % 2, seed)
      cupboard(n, -4.9, -4.0, north, north + .42, y, 1.5, ['#7a5d42', '#6f7f73', '#8c6d55'][seed % 3])
      television(-4.45, north + .22, y + 1.5)
      table(n, -5.9, south - .38, y, .8, .62)
      stool(-6.6, south - .3, y); stool(-5.2, south - .3, y)
      for (const x of [-5.75, -6.05]) rod(g, [x, y + .76, south - .4], [x, y + .82, south - .4], .06, '#d8d4c4', 10)
      if (kind === 'family') bunk(n, -4.9, -3.3, south - .72, south, y, 2, seed + 3)
      else cupboard(n, -4.4, -3.7, south - .4, south, y, .9, '#8a8578')
      shelves(-7.0, -5.0, south, -1, y, seed)
      washing(-5.0, -3.3, north + .55, y, seed + 9)
    } else if (kind === 'lounge') {
      span(-6.6, -4.9, north, north + .62, y + .1, y + .46, cloth[seed % cloth.length])
      span(-6.6, -4.9, north, north + .18, y + .46, y + .9, cloth[seed % cloth.length])
      for (const x of [-6.6, -5.0]) span(x, x + .1, north + .18, north + .62, y + .46, y + .64, wood)
      solid(n, -6.6, -4.9, north, north + .62)
      cupboard(n, -4.5, -3.35, north, north + .5, y, 2.0, '#6b4a34')
      table(n, -5.8, south - .4, y, .9, .55)
      cupboard(n, -4.6, -3.6, south - .42, south, y, .75, '#7a5d42')
      television(-4.1, south - .22, y + .75)
      shelves(-7.0, -4.8, south, -1, y, seed)
    } else if (kind === 'office') {
      table(n, -5.6, north + .45, y, 1.1, .65); stool(-5.6, north + 1.0, y)
      span(-5.85, -5.45, north + .25, north + .55, y + .76, y + .8, '#e6e0cc')
      cupboard(n, -4.5, -3.5, north, north + .42, y, 1.7, '#77817c')
      cupboard(n, -7.0, -6.2, south - .42, south, y, 1.3, '#77817c')
      shelves(-6.0, -3.4, south, -1, y, seed)
    } else if (kind === 'store' || kind === 'packing' || kind === 'hanging') {
      for (const [x, at] of [[-6.95, north], [-5.95, north], [-4.95, north], [-6.95, south - .6], [-5.95, south - .6]]) {
        const h = 1 + Math.floor(r() * 3)
        for (let k = 0; k < h; k++) span(x, x + .8, at, at + .6, y + k * .42, y + k * .42 + .4, ['#a88a5e', '#9a7c52', '#b89c70'][Math.floor(r() * 3)])
        solid(n, x, x + .8, at, at + .6)
      }
      if (kind === 'packing') { table(n, -4.1, south - .4, y, 1.2, .7); span(-4.5, -4.0, south - .6, south - .2, y + .76, y + 1.05, '#b89c70') }
      else if (kind === 'hanging') {
        for (const at of [z - .75, z + .75]) {
          rod(g, [-6.9, y + 2.2, at], [-3.3, y + 2.2, at], .012, iron, 6)
          for (let x = -6.7; x < -3.4; x += .22) rod(g, [x, y + 1.5 + r() * .25, at], [x, y + 2.2, at], .04 + r() * .025, cloth[Math.floor(r() * cloth.length)], 8)
        }
        for (const x of [-4.4, -3.7]) rod(g, [x, y, south - .35], [x, y + .42, south - .35], .27, '#8d7048', 12)
        solid(n, -4.7, -3.4, south - .62, south - .08)
      } else shelves(-4.6, -3.2, south, -1, y, seed)
    } else if (kind === 'spinning' || kind === 'sewing') {
      for (const at of [north, south - .6]) for (const x of [-6.9, -5.0]) {
        table(n, x + .65, at + .3, y, 1.3, .6)
        if (kind === 'spinning') for (let k = 0; k < 8; k++)
          rod(g, [x + .15 + k * .14, y + .76, at + .3], [x + .15 + k * .14, y + .95, at + .3], .035, cloth[(seed + k) % cloth.length], 8)
        else {
          span(x + .4, x + .72, at + .15, at + .35, y + .76, y + .84, '#2f332f')
          span(x + .72, x + .85, at + .15, at + .35, y + .76, y + 1.06, '#2f332f')
          span(x + .4, x + .72, at + .2, at + .3, y + .98, y + 1.06, '#2f332f')
          span(x + .9, x + 1.2, at + .1, at + .5, y + .76, y + .8, cloth[(seed + Math.round(-x)) % cloth.length])
          stool(x + .65, at + (at === north ? .8 : -.2), y)
        }
      }
      if (kind === 'spinning') {
        const wheel = new T.Mesh(new T.TorusGeometry(.4, .03, 6, 24), iron)
        wheel.position.set(-3.7, y + 1.75, north + .08)
        g.add(wheel)
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 4, dx = Math.cos(a) * .4, dy = Math.sin(a) * .4
          rod(g, [-3.7 - dx, y + 1.75 - dy, north + .08], [-3.7 + dx, y + 1.75 + dy, north + .08], .012, iron, 6)
        }
      }
      washing(-6.8, -3.4, z + .02, y + .25, seed)
    } else if (kind === 'metal') {
      table(n, -6.2, north + .4, y, 1.4, .7)
      rod(g, [-5.9, y + .9, north + .3], [-5.9, y + .9, north + .5], .14, '#6c6a64', 14)
      for (let k = 0; k < 5; k++) span(-4.9 + k * .05, -4.0 + k * .05, north + .02 + k * .06, north + .05 + k * .06, y, y + 1.5 - k * .1, iron)
      solid(n, -4.9, -3.7, north, north + .36)
      for (let k = 0; k < 14; k++) rod(g, [-6.9, y + .06 + (k % 3) * .06, south - .1 - (k % 5) * .09], [-4.6, y + .06 + (k % 3) * .06, south - .1 - (k % 5) * .09], .022, iron, 6)
      solid(n, -6.9, -4.6, south - .52, south)
      table(n, -4.0, south - .35, y, .9, .55)
    } else if (kind === 'desks') {
      for (const x of [-6.4, -5.2, -4.0]) for (const at of [north + .4, south - .4]) {
        table(n, x, at, y, .7, .5)
        stool(x - .52, at, y)
        span(x - .15, x + .15, at - .1, at + .1, y + .76, y + .775, '#e6e0cc')
      }
      if (bay === 0) { span(-6.6, -4.0, n0 + .07, n0 + .09, y + 1.0, y + 2.0, '#33463c'); span(-6.65, -3.95, n0 + .09, n0 + .16, y + .96, y + 1.0, wood) }
      else shelves(-7.0, -3.4, north, 1, y, seed)
    } else if (kind === 'hair') {
      for (const x of [-6.4, -5.2, -4.0]) {
        span(x - .3, x + .3, north, north + .03, y + 1.0, y + 1.9, '#5f7178')
        span(x - .36, x + .36, north + .03, north + .2, y + .86, y + .9, wood)
        rod(g, [x, y, north + .7], [x, y + .5, north + .7], .06, iron, 8)
        span(x - .24, x + .24, north + .48, north + .9, y + .5, y + .6, '#8c2f2a')
        span(x - .24, x + .24, north + .9, north + .98, y + .5, y + 1.1, '#8c2f2a')
        for (const s of [-.22, .22]) rod(g, [x + s, y + .72, north + .5], [x + s, y + .72, north + .92], .02, iron, 6)
        solid(n, x - .3, x + .3, north + .4, north + 1.0)
      }
      for (const x of [-6.4, -4.0]) {
        rod(g, [x + .4, y, north + .9], [x + .4, y + 1.6, north + .9], .02, iron, 6)
        const hood = new T.Mesh(new T.SphereGeometry(.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), tiles)
        hood.position.set(x, y + 1.42, north + .85)
        rod(g, [x, y + 1.6, north + .85], [x + .4, y + 1.6, north + .9], .014, iron, 6)
        g.add(hood)
      }
      span(-5.8, -4.2, south - .42, south, y + .4, y + .48, wood)
      solid(n, -5.8, -4.2, south - .42, south)
      washing(-6.9, -3.4, south - .2, y, seed)
      cupboard(n, -7.0, -6.3, south - .45, south, y, 1.2, '#8a8578')
    } else if (kind === 'empty') {
      // Waiting for new tenants: bare patched walls, sacks and a ladder.
      for (const [x, at, s] of [[-6.6, north + .3, .28], [-6.0, north + .25, .22], [-4.2, south - .3, .25]]) {
        rod(g, [x, y, at], [x, y + s * 1.6, at], s, '#a79a7c', 10)
        solid(n, x - s, x + s, at - s, at + s)
      }
      for (const dx of [0, .42]) rod(g, [-5.2 + dx, y, south - .7], [-5.2 + dx, y + 2.1, south - .05], .025, wood, 6)
      for (let h = .3; h < 2; h += .32) rod(g, [-5.2, y + h, south - .7 + h * .31], [-4.78, y + h, south - .7 + h * .31], .015, wood, 6)
      solid(n, -5.25, -4.7, south - .72, south)
      span(-6.9, -5.4, south - .012, south, y + .4, y + 1.7, '#8f8a7c')
    } else if (kind === 'dorm') {
      const board = '#a58a62'
      for (const [at, side] of [[north, 1], [south, -1]] as const) for (const x of [-6.95, -5.0]) {
        const a = Math.min(at, at + side * .85), b = Math.max(at, at + side * .85)
        bunk(n, x, x + 1.75, a, b, y, 2, seed + Math.round(-x))
        span(x - .04, x - .01, a, b, y, y + 2.05, board)
      }
      span(-3.2, -3.17, north, north + .85, y, y + 2.05, board)
    }
  }

  // The wet cubicle behind each bay: cooking at one end, a squat pan at the other.
  function cubicle(n: number, bay: number, y: number) {
    const [n0, s0] = bays[bay], north = n0 + .07, south = s0 - .07
    about(g, 'wing-kitchen', () => {
      span(lot.west, lot.west + .02, north, south, y, y + 1.55, tiles)
      span(lot.west + .06, lot.west + .66, north + .04, north + .5, y + .74, y + .84, concrete)
      span(lot.west + .1, lot.west + .6, north + .08, north + .46, y, y + .74, '#6d6a62')
      for (const x of [lot.west + .24, lot.west + .48]) {
        rod(g, [x, y + .84, north + .27], [x, y + .87, north + .27], .09, iron, 12)
        rod(g, [x, y + .87, north + .27], [x, y + .99, north + .27], .11, '#4b4a46', 12)
      }
      rod(g, [wet - .35, y, north + .3], [wet - .35, y + .62, north + .3], .15, '#a9443a', 12)
      solid(n, lot.west, lot.west + .7, north, north + .55)
      solid(n, wet - .52, wet - .18, north + .1, north + .48)
    })
    about(g, 'wing-toilet', () => {
      span(lot.west + .08, lot.west + .66, south - .5, south - .06, y, y + .12, '#dcd8ca')
      span(lot.west + .2, lot.west + .54, south - .38, south - .18, y + .12, y + .13, '#2a2926')
      span(lot.west + .05, lot.west + .3, south - .3, south - .06, y + 1.7, y + 1.98, '#dcd8ca')
      rod(g, [lot.west + .12, y + .12, south - .12], [lot.west + .12, y + 1.7, south - .12], .018, iron, 6)
      rod(g, [wet - .35, y, south - .3], [wet - .35, y + .26, south - .3], .16, '#3f6c9a', 12)
      solid(n, wet - .52, wet - .18, south - .48, south - .12)
    })
  }

  for (let n = 0; n <= top; n++) {
    const y = floorY(n), h = n < top ? floorY(n + 1) - y : 1.1
    solids[n].length = 0
    // The floor slab, open over the stair.
    if (n) about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      span(lot.west, corridor, lot.north, stair.inner, y - .2, y, concrete)
      span(corridor, lot.east, lot.north, lot.south, y - .2, y, concrete)
      span(lot.west, stair.west, stair.inner, lot.south, y - .2, y, concrete)
    })
    // The shell: north, west and south walls, one storey at a time.
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      const low = n ? y - .2 : 0, high = n === top ? y + h : floorY(n + 1) - .2
      span(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, low, high, outer)
      span(lot.west - shell, lot.east + shell, lot.south, lot.south + shell - .004, low, high, outer)
      span(lot.west - shell, lot.west, lot.north, lot.south, low, high, outer)
      if (n && n < top) { front(low, high - low, n); panes(n, y) }
      if (n === top) span(lot.east + .006, lot.east + shell - .006, lot.north, lot.south, low, high, outer)
    })
    if (n === top) break
    const ceiling = floorY(n + 1) - .2
    // The stair and its shaft.
    about(g, 'wing-stair', () => flights(n))
    about(g, 'wing-walls', () => {
      span(stair.west - .06, stair.west, stair.inner + .06, lot.south, y, ceiling, inner)
      span(stair.west - .06, corridor, stair.inner - .06, stair.inner + .06, y, ceiling, inner)
    })
    const label = enamel(n ? n + ' / F' : 'G / F', .44, .2, '#d2c4a2', '#34413d', .54)
    label.position.set(corridor + .6, y + 1.75, lot.south - .012)
    label.rotation.y = Math.PI
    g.add(tag(label, 'wing-floor-' + n))
    // Corridor wall with a door to each unit, then each unit's own walls.
    about(g, 'wing-walls', () => {
      wallZ(corridor, lot.north, stair.inner - .06, y, ceiling - y, .1, inner, floors[n].map(([, from]) => [middle(from), .45]))
      for (const [, from, to] of floors[n]) {
        wallZ(wet, bays[from][0] + (from ? .05 : 0), bays[to][1] - (to === 2 ? .06 : .05), y, ceiling - y, .06, inner,
          bays.slice(from, to + 1).map((_, k) => [middle(from + k), .36]), 1.95)
        if (to < 2) span(lot.west, corridor - .05, bays[to][1] - .05, bays[to][1] + .05, y, ceiling, inner)
        for (let b = from; b < to; b++) span(lot.west, wet - .03, bays[b][1] - .04, bays[b][1] + .04, y, ceiling, inner)
      }
    })
    about(g, 'wing-walls', () => {
      const dado = ['#6f7f73', '#7d8a94', '#8c7a63', '#73806a'][n % 4]
      for (const [, from, to] of floors[n]) {
        span(wet + .03, corridor - .05, bays[from][0] + (from ? .05 : 0), bays[from][0] + (from ? .062 : .012), y, y + 1.15, dado)
        span(wet + .03, corridor - .05, bays[to][1] - (to === 2 ? .072 : .062), bays[to][1] - (to === 2 ? .06 : .05), y, y + 1.15, dado)
      }
    })
    for (const [kind, from, to] of floors[n]) about(g, ids[kind], () => {
      for (let b = from; b <= to; b++) furnish(n, kind, b, y, ceiling)
    })
    for (let b = 0; b < bays.length; b++) cubicle(n, b, y)
    about(g, 'wing-lamp', () => {
      for (let b = 0; b < bays.length; b++) span(-5.4, -4.6, middle(b) - .035, middle(b) + .035, ceiling - .05, ceiling - .01, tube)
      for (const z of [-15, -10.6, -7.4]) span(-2.4, -2.32, z - .35, z + .35, ceiling - .06, ceiling - .02, tube)
    })
  }

  // The roof: a rail round the stair, a brick hut for the water tank and lines of washing.
  const roof = floorY(top)
  about(g, 'wing-roof', () => {
    rod(g, [stair.turn, roof + .95, stair.divide], [stair.landing - .05, roof + .95, stair.divide], .025, rail, 8)
    rod(g, [stair.west, roof + .95, stair.inner], [stair.landing - .05, roof + .95, stair.inner], .025, rail, 8)
    for (const x of [stair.west, stair.turn, stair.landing - .05]) rod(g, [x, roof, stair.inner], [x, roof + .95, stair.inner], .022, rail, 8)
    span(-8.3, -6.8, -17.3, -15.6, roof, roof + 1.7, wallFinish('cement', 90, '#9c6a52', .4))
    for (const z of [-13.6, -11.4]) {
      for (const x of [-7.8, -2.4]) rod(g, [x, roof, z], [x, roof + 2.3, z], .03, iron, 8)
      washing(-7.8, -2.4, z, roof + .15, Math.round(-z * 10))
    }
  })
  solids[top].push([-8.3, -6.8, -17.3, -15.6])
  about(g, 'home-aerials', () => {
    for (let i = 0; i < 9; i++) {
      const x = -8.2 + (i % 3) * .5, z = -15.2 + i * .4, h = 1.6 + (i * 37 % 10) / 8
      rod(g, [x, roof + 1.1, z], [x, roof + 1.1 + h, z], .012, iron, 5)
      for (let k = 0; k < 4; k++) rod(g, [x - .22, roof + 1.1 + h - k * .14, z], [x + .22, roof + 1.1 + h - k * .14, z], .007, iron, 4)
    }
  })

  // The street door the plan shows, at the south end of the frontage.
  about(g, 'wing-street-door', () => {
    for (const z of [door.from - .03, door.to - .03]) span(-1.72, -1.47, z, z + .06, 0, 2.2, wood)
    span(-1.72, -1.47, door.from + .03, door.to - .03, 2.14, 2.2, wood)
    const sign = enamel('\u5149\u69ae\u6a13', .5, .2, '#f5f0dc', '#304638', .5)
    sign.position.set(-1.488, 2.42, (door.from + door.to) / 2)
    sign.rotation.y = Math.PI / 2
    g.add(sign)
  })
  for (const part of g.children) part.userData.doc ??= 'wing-walls'
  return g
}
