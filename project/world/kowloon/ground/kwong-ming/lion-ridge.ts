import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, hash, mix, smooth } from '../../../../materials/lattice-noise'

// The Lion Rock ridge as the City sees it to the north: a long wooded skyline with tawny winter grass on top
// and, west of the middle of its eastern half, the bare granite head and mane of the lion. Spurs and gullies
// run down from the crest; haze pales the foot. Built about 600 m wide; the placing code shrinks it.

// Skyline traced by eye as height over width, 0..1 each. The head faces west (left): a sheer brow, a broken
// flat crown, a shallow neck notch and the lower, longer mane stepping down behind.
const skyline: [number, number][] = [[0, .46], [.04, .55], [.1, .68], [.14, .71], [.19, .65], [.25, .52], [.31, .49], [.37, .57], [.42, .54], [.48, .43], [.54, .47], [.6, .56], [.645, .6], [.662, .63], [.667, .76], [.671, .775], [.674, .85], [.68, .862], [.684, .915], [.694, .93], [.7, .918], [.709, .925], [.715, .878], [.722, .852], [.727, .857], [.733, .895], [.745, .902], [.752, .884], [.763, .882], [.769, .845], [.782, .836], [.79, .805], [.797, .8], [.806, .72], [.82, .68], [.85, .66], [.9, .52], [.95, .44], [1, .36]]
// The farther range behind: low and gentle, with no crag of its own.
const distant: [number, number][] = [[0, .5], [.12, .66], [.22, .6], [.34, .72], [.47, .58], [.58, .7], [.7, .55], [.82, .68], [.92, .6], [1, .5]]

const trace = (points: [number, number][], u: number) => {
  let i = 1
  while (i < points.length - 1 && points[i][0] < u) i++
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * T.MathUtils.clamp((u - a[0]) / (b[0] - a[0]), 0, 1)
}
// Both ends run down to the ground, so the ridge never stops in a wall.
const taper = (u: number) => .04 + .96 * Math.sqrt(smooth(0, .11, u) * (1 - smooth(.86, 1, u)))
// Where the granite is, seen across the width.
const headSpan = (u: number) => smooth(.655, .668, u) * (1 - smooth(.78, .815, u))
// The crest with its tree crowns breaking the line; bare rock breaks it in blocks instead.
const crest = (u: number) => {
  const rough = (fbm(u, .5, 70, 1, 581, 3) - .5) * .04
  const crowns = (fbm(u, .5, 260, 1, 596, 2) - .5) * .022 * (1 - headSpan(u))
  const blocks = (hash(Math.floor(u * 230 + fbm(u, .5, 90, 1, 597, 2) * 3), 0, 598) - .5) * .012 * headSpan(u)
  return (trace(skyline, u) + rough + crowns + blocks) * taper(u)
}

// Spurs (1) and gullies (0) at width u and height h: they fan downhill, each side its own way.
function spur(u: number, h: number) {
  const bend = (fbm(u, h, 7, 3, 582, 3) - .5) * .09 + h * Math.sin(u * 17) * .045
  const main = 1 - Math.abs(fbm(u + bend, h * .5, 30, 2, 583, 2) * 2 - 1)
  const side = 1 - Math.abs(fbm(u + bend * 1.6 + h * .04, h, 84, 6, 584, 2) * 2 - 1)
  return main * main * .7 + side * .3
}

// Bare granite: the head and mane, ragged at the foot where the wood climbs into its gullies.
function crag(u: number, h: number) {
  const span = headSpan(u)
  return span && span * smooth(.62, .65, h + (fbm(u, h, 60, 14, 585, 3) - .5) * .3 + (fbm(u, h, 190, 5, 599, 2) - .5) * .12 - (u - .72) * .5)
}

// The joints of the granite: tall buttresses that lean a little, cut across by uneven benches.
function joints(u: number, h: number) {
  const lean = u + h * .012 + (fbm(u, h, 40, 8, 589, 3) - .5) * .014
  const column = fbm(lean, h, 120, 4, 590, 3)
  // Benches are short and broken, each only where the rock has parted.
  const bench = h * 10 + fbm(u, h, 90, 9, 591, 3) * 7
  const parted = smooth(.46, .6, fbm(u, h, 75, 22, 615, 3))
  const step = .5 + (bench - Math.floor(bench) - .5) * parted
  return { column, step, crack: (1 - smooth(0, .028, Math.abs(column - .5))) * smooth(.3, .55, fbm(u, h, 40, 20, 616, 2)) }
}

// Follow the same split down from the neck in both the rock surface and its weathering.
function neckSplit(u: number, under: number, column: number) {
  const centre = .722 + under * .05 + (column - .5) * .008
  const distance = Math.abs(u - centre)
  const depth = smooth(.3, .02, under)
  return {
    recess: smooth(.011, 0, distance) * depth,
    shadow: smooth(.005, 0, distance) * depth,
  }
}

const haze = [126, 146, 166]
function paint() {
  const wide = 1536, tall = 384
  const map = canvasMap(wide, tall, c => {
    const image = c.createImageData(wide, tall), data = image.data
    const spurs = new Float32Array(wide + 24)
    const tops = Array.from({ length: wide }, (_, x) => crest(x / wide))
    for (let y = 0; y < tall; y++) {
      const h = 1 - y / tall
      for (let x = 0; x < spurs.length; x += 4) spurs[x] = spur((x - 12) / wide, h)
      for (let x = 0; x < wide; x++) {
        const u = x / wide, top = tops[x], under = top - h, at = (y * wide + x) * 4
        if (under < -.04) { data[at] = 66; data[at + 1] = 78; data[at + 2] = 70; data[at + 3] = 255; continue }
        const k = x >> 2 << 2, part = (x - k) / 4
        const here = spurs[k + 12] + (spurs[k + 16] - spurs[k + 12]) * part
        const light = T.MathUtils.clamp((spurs[k + 20] - spurs[k + 4]) * 1.6, -1, 1)

        // Grass and scrub go tawny towards the top; the gullies keep their wood.
        const grass = smooth(-.07, .07, fbm(u, h, 26, 10, 587) - .5 + (h - .56) * .5 - (.55 - here) * .5 - .02)

        // Tree crowns: the nearest of the jittered centres round this texel, domed, lit from above.
        const px = u * 432 + (fbm(u, h, 200, 50, 586, 2) - .5) * 2.4, py = h * 63
        const ix = Math.floor(px), iy = Math.floor(py)
        let best = 9, dx = 0, dy = 0, id = 0
        for (let j = iy - 1; j <= iy + 1; j++) for (let i = ix - 1; i <= ix + 1; i++) {
          const ox = px - i - hash(i, j, 601), oy = py - j - hash(i, j, 602)
          const d = (ox * ox + oy * oy) / (.35 + hash(i, j, 603) * .55)
          if (d < best) { best = d; dx = ox; dy = oy; id = hash(i, j, 604) }
        }
        const dome = Math.max(0, 1 - best)
        const crown = .62 + dome * .34 + T.MathUtils.clamp(dy * .75 - dx * .15, -.3, .4) * dome + (id - .5) * .4

        let tone = mix(mix([48, 66, 46], [70, 76, 48], smooth(.4, .65, fbm(u, h, 40, 14, 605, 3))),
          mix([128, 112, 72], [104, 98, 64], fbm(u, h, 90, 26, 606, 3)), grass)
        const speck = hash(x, y >> 1, 607) - .5
        const leaf = grass > .5 ? 1 + speck * .22 + (fbm(u, h, 240, 90, 608, 2) - .5) * .35 : crown + speck * .2
        tone = tone.map(t => t * leaf)
        // Scattered shrubs stand dark in the grass.
        if (grass > .5 && id > .86 && dome > .35) tone = [52 + dome * 14, 66 + dome * 16, 44]

        const rock = crag(u, h)
        // Boulders and slabs show through on the upper slopes of the rest of the ridge.
        const outcrop = (under < .22 ? smooth(.64, .68, fbm(u, h, 110, 34, 588, 3)) * smooth(.22, .04, under) : 0)
        const bare = Math.max(rock, outcrop * .85)
        if (bare > 0) {
          const { column, step, crack } = joints(u, h)
          let stone = mix([176, 164, 146], [132, 124, 114], smooth(.4, .62, column))
          stone = mix(stone, [164, 140, 112], smooth(.55, .7, fbm(u, h, 26, 9, 609, 3)) * .6)
          // Weathering: fine grain, lichen patches and black water streaks down the brow.
          const grain = (fbm(u, h, 420, 110, 610, 2) - .5) * 60 + speck * 22
          stone = stone.map(t => t + grain + (fbm(u, h, 130, 30, 617, 3) - .5) * 46)
          const streak = smooth(.54, .7, fbm(u + h * .006, h, 250, 3, 592, 3)) * smooth(.01, .1, under)
          stone = mix(stone, [70, 68, 66], streak * .6)
          // Benches catch the light on their lips and lie in shadow under them; scrub roots along them.
          stone = stone.map(t => t * (1 + smooth(.7, .95, step) * .16 - smooth(.22, 0, step) * .34))
          stone = mix(stone, [50, 48, 48], crack * .65)
          const { recess, shadow } = neckSplit(u, under, column)
          stone = mix(stone, [46, 46, 46], shadow * .55 + recess * .28)
          const scrub = smooth(.53, .6, fbm(u, h, 150, 40, 611, 3)) * smooth(.45, .1, step) * smooth(.015, .05, under)
          stone = mix(stone, [58 * crown, 70 * crown, 46 * crown], scrub)
          tone = mix(tone, stone, bare)
        }
        const shade = 1 + light * .12 * (1 - rock) - smooth(.45, .1, here) * .14 * (1 - rock)
        const veil = .08 + .34 * smooth(.5, 0, h) - .04 * rock
        for (let i = 0; i < 3; i++) data[at + i] = tone[i] * shade * (1 - veil) + haze[i] * veil
        data[at + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
  })
  map.anisotropy = 8
  return map
}

// How far the rock stands out of the slope: the whole head proud of the ridge, its brow turned to the west,
// with buttresses and benches on it for the sun to model.
function rockRelief(u: number, h: number, top: number) {
  const rock = crag(u, h)
  if (!rock) return 0
  const { column, step } = joints(u, h)
  const head = smooth(.66, .682, u) * (1 - smooth(.7, .724, u)), mane = smooth(.72, .74, u) * (1 - smooth(.76, .81, u))
  const { recess } = neckSplit(u, top - h, column)
  return rock * ((head * 9 + mane * 6) * smooth(.6, .75, h) + (column - .5) * 16 + step * 1.8 - recess * 6)
}

// A hillside standing on y = 0, its crest set back 60 and its spurs standing out of the slope.
function hillside(height: (u: number) => number, wide: number, high: number,
  relief = (_u: number, _h: number, _top: number) => 0,
  across = 480, up = 64, extra = 0) {
  const geo = new T.PlaneGeometry(1, 1, across + extra, up), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    // Double the sampling across the crag only, keeping the original grid on either side.
    const x = i % (across + extra + 1)
    const u = (x - T.MathUtils.clamp((x - across * .65) / 2, 0, extra)) / across
    const v = p.getY(i) + .5, top = height(u), h = v * top
    const swell = v * (1 - v) * 4
    // Soften the narrow folds under the canopy without flattening the broad spurs.
    const fold = (spur(u - .003, h) + 2 * spur(u, h) + spur(u + .003, h)) * .25 - .45
    const slope = -v * v * 60 + fold * 11 * swell
    p.setXYZ(i, (u - .5) * wide, h * high, slope + relief(u, h, top))
    uv.setXY(i, u, h)
  }
  geo.computeVertexNormals()
  return geo
}

export const ridgeWide = 600, ridgeHigh = 102

export function ridgeHills() {
  const all = new T.Group()
  // The filmic light on High is much stronger than the plain light below it, and leans blue.
  const skin = new T.MeshStandardMaterial({ map: paint(), color: tier === 'high' ? '#4d4741' : '#aaa7a2', roughness: 1, side: T.DoubleSide })
  all.add(new T.Mesh(hillside(crest, ridgeWide, ridgeHigh, rockRelief, 480, 64, 80), skin))
  // The farther range, blue with distance, its folds only just showing.
  const folds = canvasMap(512, 128, c => {
    const image = c.createImageData(512, 128)
    for (let y = 0; y < 128; y++) for (let x = 0; x < 512; x++) {
      const u = x / 512, h = 1 - y / 128
      const tone = (spur(u + .004, h) - spur(u - .004, h)) * 40 + (fbm(u, h, 90, 24, 612, 3) - .5) * 30
      image.data.set([...mix([94 + tone, 112 + tone, 134 + tone], [146, 164, 182], smooth(.55, .05, h)), 255], (y * 512 + x) * 4)
    }
    c.putImageData(image, 0, 0)
  })
  const far = new T.MeshStandardMaterial({ map: folds, color: tier === 'high' ? '#66676a' : '#bcbcbc', emissive: '#0c121e', roughness: 1, side: T.DoubleSide })
  const back = new T.Mesh(hillside(u => (trace(distant, u) + (fbm(u, .2, 70, 1, 593, 3) - .5) * .03) * taper(u), ridgeWide, ridgeHigh, undefined, 160, 24), far)
  back.position.set(-170, -2, -90)
  back.scale.set(.9, .86, 1)
  all.add(back)
  // A low wooded hill before the western end.
  const r = random(594)
  const wood = canvasMap(512, 256, c => {
    c.fillStyle = '#2c3a2a'; c.fillRect(0, 0, 512, 256)
    // Crown by crown: a shadow below, the dark body, then the lit top.
    for (let i = 0; i < 2400; i++) {
      const x = r() * 512, y = r() * 256, s = 2.5 + r() * 4
      const tone = ['#34482e', '#45553a', '#525c38', '#2e4232', '#605c3c'][Math.floor(r() * 5)]
      for (const [dy, size, colour] of [[s * .5, 1, '#1a241c'], [0, .95, tone], [-s * .35, .45, '#77805470']] as const) {
        c.fillStyle = colour
        c.beginPath(); c.arc(x, y + dy, s * size, 0, 7); c.fill()
      }
    }
  })
  wood.wrapS = wood.wrapT = T.RepeatWrapping
  wood.repeat.set(5, 2)
  const nearTop = (u: number) => Math.sin(u * Math.PI) ** .7 * (.8 + fbm(u, .8, 24, 1, 595, 3) * .4 + (fbm(u, .8, 150, 1, 613, 2) - .5) * .28)
  const near = new T.Mesh(hillside(nearTop, ridgeWide, ridgeHigh, (u, h) => (fbm(u, h, 120, 14, 614, 2) - .5) * 14 * Math.sin(u * Math.PI), 240, 32),
    new T.MeshStandardMaterial({ map: wood, color: tier === 'high' ? '#66605a' : '#c4c4bc', roughness: 1, side: T.DoubleSide }))
  near.position.set(-150, -2, 45)
  near.scale.set(.45, .24, .4)
  all.add(near)
  return { group: all, height: crest }
}
