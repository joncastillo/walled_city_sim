import * as T from 'three'
import { Bins, rectUV, type Rect, type V3 } from './lot-5-kit'
import { BUS } from './bus-stop-queue-paint'

// The fixed things of the bus stop: the shelter with its bench, the stop pole and the litter bin.
// The stop faces the road (+z). Sizes are typical ones, not measured: no photograph of this stop is in the sources.
const FACE_ROAD: V3 = [0, Math.PI, 0], FACE_WEST: V3 = [0, Math.PI / 2, 0], FACE_EAST: V3 = [0, -Math.PI / 2, 0]

// Where the shelter stands. Three posts along the back of the pavement carry arms that reach out over the queue.
export const SHELTER = { west: -2.6, east: 1.4, posts: [-2.4, -.6, 1.2], back: -1.2, rear: -1.4, front: .45, low: 2.26, rise: .3, seat: .45 }
const fall = SHELTER.rise / (SHELTER.front - SHELTER.rear)
// Height of the top of the arms at a distance z from the back.
const armTop = (z: number) => SHELTER.low + (z - SHELTER.rear) * fall

export function shelter(b: Bins, m: T.Material) {
  const { west, east, posts, back, rear, front } = SHELTER, paint = BUS.paint
  for (const [i, x] of posts.entries()) {
    // Concrete pad, base plate with four holding-down bolts, and rust creeping up the foot of the post.
    b.box(m, [x, .012, back], [.3, .024, .3], BUS.concrete, '#f0efe9')
    b.box(m, [x, .03, back], [.17, .012, .17], BUS.rust, '#b9a595')
    for (const [dx, dz] of [[-.06, -.06], [.06, -.06], [-.06, .06], [.06, .06]]) b.shape(m, new T.CylinderGeometry(.011, .011, .022, 6), BUS.rust, '#8d8078', [x + dx, .045, back + dz])
    b.rod(m, [x, .03, back], [x, armTop(back) - .1, back], .038, paint, i === 1 ? '#f4f4f0' : '#ffffff', 14)
    b.lathe(m, [[.0392, .036], [.0392, .1], [.0386, .16]], BUS.rust, '#a8978a', [x, 0, back], 14)
    // The arm: a channel laid to the fall of the roof, with a strut under it from the post.
    const mid = (rear + front) / 2, long = Math.hypot(front - rear, SHELTER.rise), tilt = -Math.atan(fall)
    b.box(m, [x, armTop(mid) - .045, mid], [.05, .09, long], paint, '#f6f6f2', [tilt, 0, 0])
    b.rod(m, [x, 1.78, back + .03], [x, armTop(-.3) - .09, -.3], .019, paint, '#eef0ea', 8)
    // Gusset plates where the strut meets post and arm.
    b.box(m, [x, 1.82, back + .05], [.008, .16, .11], paint, '#dfe2da')
    b.box(m, [x, armTop(-.3) - .12, -.33], [.008, .08, .14], paint, '#dfe2da', [tilt, 0, 0])
  }
  // Three purlins of steel angle along the roof, on top of the arms.
  for (const z of [rear + .15, -.47, front - .15]) {
    b.box(m, [(west + east) / 2, armTop(z) + .02, z], [east - west, .04, .006], paint, '#e9ece4')
    b.box(m, [(west + east) / 2, armTop(z) + .037, z + .02], [east - west, .006, .04], paint, '#e9ece4')
  }
  roofSheets(b, m)
  // A half-round gutter under the low edge and a downpipe at the east post, its shoe turned out at the foot.
  const gutter = new T.CylinderGeometry(.045, .045, east - west + .06, 10, 1, true, Math.PI / 2, Math.PI).rotateZ(Math.PI / 2)
  b.shape(m, gutter, BUS.galv, '#c9cbc6', [(west + east) / 2, armTop(rear) + .03, rear - .03])
  for (const x of [west - .03, east + .03]) b.shape(m, new T.CircleGeometry(.045, 10, Math.PI, Math.PI).rotateY(Math.PI / 2), BUS.galv, '#b9bbb6', [x, armTop(rear) + .03, rear - .03])
  b.tube(m, [[1.32, armTop(rear) - .012, rear - .03], [1.32, 2.12, rear - .03], [1.3, 2.02, rear + .06], [1.285, 1.9, back - .068], [1.285, 1.2, back - .068], [1.285, .14, back - .068], [1.29, .07, back - .05], [1.33, .04, back + .06]], .026, BUS.galv, '#c2c4be', 8, 40)
  for (const y of [.5, 1.6]) b.lathe(m, [[.03, 0], [.03, .03]], BUS.galv, '#a9aba6', [1.285, y, back - .068], 8)

  // Two rails along the back, and a sheet panel in the east bay that carries the company's notice and stray bills.
  for (const y of [.98, 1.72]) b.rod(m, [posts[0], y, back], [posts[2], y, back], .021, paint, '#f2f3ee', 10)
  b.box(m, [(posts[1] + posts[2]) / 2, 1.35, back - .004], [posts[2] - posts[1] - .1, .7, .004], paint, '#e4e8de')
  noticeCase(b, m, [.75, 1.38, back + .024])
  const bills: [number, number, number, number, number][] = [[0, -.32, 1.5, .15, .03], [1, -.3, 1.3, .14, -.05], [2, -.12, 1.46, .13, .02], [0, -.14, 1.27, .13, -.02], [3, .22, 1.2, .14, .04]]
  for (const [which, x, y, size, lean] of bills) b.card(m, quarter(BUS.bills, which), [x, y, back + .001 + which * .0007], size, size, '#f1ede2', [0, Math.PI, lean])
  // The estate side of the panel collects bills too, older and more faded.
  for (const [which, x, y, size, lean] of [[2, .1, 1.52, .16, -.04], [1, .32, 1.44, .15, .06], [3, .9, 1.25, .14, .02], [0, -.3, 1.2, .15, -.03]]) b.card(m, quarter(BUS.bills, which), [x, y, back - .0065 - which * .0007], size, size, '#d9d3c4', [0, 0, lean])
  // Bills also wrap the middle post.
  for (const [which, y] of [[1, 1.42], [2, 1.2]] as const) wrapped(b, m, quarter(BUS.bills, which), [posts[1], y, back], .0395, .12, .7 + which * .2)

  bench(b, m)
}

// One of the four squares of a 2 x 2 swatch.
function quarter([x, y, w, h]: Rect, i: number): Rect { return [x + (i % 2) * w / 2, y + Math.floor(i / 2) * h / 2, w / 2, h / 2] }

// A paper pasted round a post: part of a cylinder a hair outside it, seen from heading (radians from +z toward +x).
function wrapped(b: Bins, m: T.Material, rect: Rect, at: V3, radius: number, high: number, heading: number) {
  const span = 1.5, geo = new T.CylinderGeometry(radius, radius, high, 8, 1, true, heading - span / 2, span), uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(rect, uv.getX(i), uv.getY(i)))
  b.shape(m, geo, null, '#ebe6d8', at)
}

// Five corrugated sheets, each ten waves wide, hook-bolted to the purlins. Alternate sheets ride a few millimetres
// high, as lapped sheets do. Each has a top skin and an under skin with their own pictures.
function roofSheets(b: Bins, m: T.Material) {
  const { west, rear, front } = SHELTER, wide = .8, waves = 10, steps = 8, cols = waves * steps + 1, rows = 4
  const tints = ['#ffffff', '#ece6dc', '#f6f6f4', '#e2d9cc', '#f3f0ea']
  for (let k = 0; k < 5; k++) {
    for (const under of [false, true]) {
      const pos: number[] = [], uv: number[] = [], index: number[] = [], lift = (k % 2) * .004 - (under ? .003 : 0), flip = k % 2 === 1
      for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
        const u = j / (cols - 1), v = i / (rows - 1), z = rear - .06 + v * (front - rear + .06)
        // A slight sag between purlins and a dent or two keep the edge from being ruler straight.
        const sag = Math.sin(v * Math.PI * 2) * .003 * (k === 3 ? 2.2 : 1)
        pos.push(west - .02 + (k + u) * wide * 1.005, armTop(z) + .062 + lift + sag - Math.cos(u * waves * Math.PI * 2) * .009, z + (k === 1 ? .02 : k === 4 ? -.015 : 0))
        uv.push(...rectUV(under ? BUS.roofUnder : BUS.roofTop, flip ? 1 - u : u, v))
        if (i && j) { const a = (i - 1) * cols + j - 1, c = a + cols; index.push(a, a + 1, c, a + 1, c + 1, c) }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      geo.setIndex(index)
      geo.computeVertexNormals()
      b.put(m, geo, under ? '#e6e6e2' : tints[k])
    }
    // Hook bolts with their washers, on the crests over each purlin.
    for (const z of [rear + .15, -.47, front - .15]) for (const wave of [1, 4, 7]) {
      const x = west - .02 + (k + (wave + .5) / waves) * wide * 1.005
      b.lathe(m, [[.016, 0], [.016, .003], [.007, .004], [.007, .012], [0, .013]], BUS.rust, '#b3a79c', [x, armTop(z) + .071 + (k % 2) * .004, z], 7)
    }
  }
}

// The notice in a shallow steel case with a clouded plastic front, screwed to the back panel. Faces the road.
function noticeCase(b: Bins, m: T.Material, [x, y, z]: V3) {
  const w = .46, h = .46
  b.box(m, [x, y, z - .012], [w + .05, h + .05, .024], BUS.galv, '#9fa39f')
  b.card(m, BUS.notice, [x, y, z + .002], w, h, '#f2efe6', FACE_ROAD)
  // The frame stands proud of the sheet: four strips.
  for (const [dx, dy, sw, sh] of [[0, h / 2 + .012, w + .05, .026], [0, -h / 2 - .012, w + .05, .026], [-w / 2 - .012, 0, .026, h], [w / 2 + .012, 0, .026, h]]) b.box(m, [x + dx, y + dy, z + .006], [sw, sh, .014], BUS.paint, '#cfd4cb')
}

// A bench of three planks on brackets welded to the posts, with a front leg under each.
function bench(b: Bins, m: T.Material) {
  const { posts, back, seat } = SHELTER, from = posts[0] - .12, to = posts[2] + .12, mid = (from + to) / 2
  for (const [i, z] of [-.03, .085, .2].entries()) {
    // Each plank is its own box so its grain and wear differ; edges are eased by a narrower strip on top.
    b.box(m, [mid, seat - .017, back + .2 + z], [to - from, .034, .105], BUS.wood, ['#ffffff', '#efe6da', '#f7f0e6'][i])
    b.box(m, [mid, seat + .002, back + .2 + z], [to - from - .004, .004, .095], BUS.wood, ['#fff8ee', '#f3eadf', '#fbf3e8'][i])
  }
  for (const x of posts) {
    b.box(m, [x, seat - .054, back + .19], [.045, .04, .36], BUS.paint, '#e8ebe3')
    b.rod(m, [x, seat - .07, back + .34], [x, .012, back + .36], .017, BUS.paint, '#eef0ea', 8)
    b.box(m, [x, .008, back + .36], [.09, .012, .09], BUS.rust, '#b9a595')
    // Coach bolts through the planks.
    for (const z of [-.03, .085, .2]) b.lathe(m, [[.011, 0], [.009, .004], [0, .005]], BUS.galv, '#8e908c', [x, seat + .004, back + .2 + z], 8)
  }
}

// The stop pole at the kerb: a galvanised tube with the round flag on top, set across the pavement so drivers and
// people walking up both see a face, four route plates under it, and a pasted bill.
export function stopPole(b: Bins, m: T.Material, [x, , z]: V3) {
  b.lathe(m, [[.14, 0], [.14, .02], [.11, .035]], BUS.concrete, '#ffffff', [x, 0, z], 16)
  b.rod(m, [x, .02, z], [x, 1.5, z], .03, BUS.galv, '#ffffff', 14)
  b.rod(m, [x, 1.5, z], [x, 2.78, z], .03, BUS.galv, '#f3f3f0', 14)
  b.lathe(m, [[.03, 0], [.026, .012], [0, .02]], BUS.galv, '#d8d8d4', [x, 2.78, z], 14)
  b.lathe(m, [[.0306, .03], [.0306, .1], [.0302, .15]], BUS.rust, '#a8978a', [x, 0, z], 14)
  // The flag: a steel disc with a rolled rim, both faces painted, strapped to the pole with two clips.
  const fy = 2.5, fr = .23
  for (const side of [-1, 1]) {
    const face = new T.CircleGeometry(fr, 40), uv = face.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ...rectUV(BUS.flag, uv.getX(i), uv.getY(i)))
    b.shape(m, face, null, side < 0 ? '#f1eee6' : '#ffffff', [x + side * .036, fy, z], [0, side * Math.PI / 2, 0])
    b.shape(m, new T.TorusGeometry(fr, .006, 6, 40), BUS.galv, '#8b2a22', [x + side * .033, fy, z], [0, Math.PI / 2, 0])
  }
  b.shape(m, new T.CylinderGeometry(fr, fr, .066, 40, 1, true).rotateZ(Math.PI / 2), BUS.galv, '#7d7f7b', [x, fy, z])
  for (const y of [fy - .12, fy + .12]) b.lathe(m, [[.034, 0], [.034, .03]], BUS.galv, '#a7a9a4', [x, y - .015, z], 12)
  // Route plates in a flat steel frame on the pavement side of the pole.
  const pw = .34, ph = .085, px = x, pz = z - .03 - pw / 2 - .012
  ROUTES_AT.forEach((y, i) => {
    const [rx, ry] = BUS.plates
    b.plate(m, [rx, ry + i * 64, 256, 64], [px, y, pz], [pw, ph, .004], i % 2 ? '#f3eee2' : '#ffffff', FACE_WEST, true)
  })
  const top = ROUTES_AT[0] + ph / 2 + .01, bottom = ROUTES_AT[3] - ph / 2 - .01
  for (const y of [top, bottom]) b.box(m, [px, y, pz - .003], [.012, .016, pw + .05], BUS.galv, '#a2a49f')
  b.box(m, [px, (top + bottom) / 2, pz - pw / 2 - .02], [.012, top - bottom, .016], BUS.galv, '#a2a49f')
  for (const y of [top - .03, bottom + .03]) b.lathe(m, [[.034, 0], [.034, .025]], BUS.galv, '#a7a9a4', [x, y - .012, z], 12)
  wrapped(b, m, quarter(BUS.bills, 0), [x, 1.36, z], .0308, .11, -2.3)
  wrapped(b, m, quarter(BUS.bills, 3), [x, 1.12, z], .0308, .1, 2.6)
}
const ROUTES_AT = [2.17, 2.075, 1.98, 1.885]

// A squared-off tub: a turned shape whose round section is pulled toward a rounded rectangle.
function tub(profile: [number, number][], wide: number, deep: number, open?: (angle: number, t: number) => boolean) {
  const sides = 28, pos: number[] = [], uv: number[] = [], index: number[] = []
  profile.forEach(([r, y], i) => {
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2, cx = Math.sin(a), cz = Math.cos(a), k = 1 / Math.pow(Math.pow(Math.abs(cx), 5) + Math.pow(Math.abs(cz), 5), 1 / 5)
      pos.push(cx * k * r * wide / 2, y, cz * k * r * deep / 2)
      uv.push(j / sides, i / (profile.length - 1))
      if (i && j && !open?.((j - .5) / sides * Math.PI * 2, (i - .5) / (profile.length - 1))) { const p = (i - 1) * (sides + 1) + j - 1, q = p + sides + 1; index.push(p, p + 1, q, p + 1, q + 1, q) }
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo.toNonIndexed()
}

// An Urban Council litter bin of orange plastic strapped to its own post: a tapered tub with a hood over the top
// and a mouth to the front. The pattern and wording are recalled, not copied from a photograph: provisional.
export function litterBin(b: Bins, m: T.Material, [x, , z]: V3) {
  b.lathe(m, [[.1, 0], [.1, .015], [.07, .025]], BUS.concrete, '#f3f2ec', [x, 0, z - .2], 12)
  b.rod(m, [x, .015, z - .2], [x, 1.18, z - .2], .024, BUS.galv, '#f0f0ec', 12)
  b.lathe(m, [[.024, 0], [.02, .008], [0, .012]], BUS.galv, '#d0d0cc', [x, 1.18, z - .2], 12)
  const y0 = .5, wide = .38, deep = .3
  const body = tub([[.0, 0], [.76, 0], [.8, .004], [.83, .014], [.86, .1], [.9, .25], [.94, .4], [.965, .49], [.99, .5], [1.005, .508], [1.005, .53], [.985, .538]], wide, deep)
  b.shape(m, body, BUS.orange, '#ffffff', [x, y0, z])
  // The hood: a rounded cap closed at the back and sides, with a wide mouth in the front.
  const cap: [number, number][] = [[1.012, .52], [1.012, .6]]
  for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI / 2; cap.push([1.012 * Math.cos(a) ** .55, .6 + .19 * Math.sin(a)]) }
  const mouth = (a: number, t: number) => (a < .72 || a > Math.PI * 2 - .72) && t > .02 && t < .2
  b.shape(m, tub(cap, wide, deep, mouth), BUS.orange, '#f6e9df', [x, y0, z])
  // A thick lip round the mouth, and the dark inside of the hood seen through it.
  for (const [lx, ly, w, h] of [[0, .535, .25, .014], [0, .612, .25, .014], [-.127, .573, .014, .09], [.127, .573, .014, .09]]) b.box(m, [x + lx, y0 + ly, z + deep / 2 * 1.0], [w, h, .016], BUS.orange, '#f1dccd')
  b.shape(m, tub(cap.map(([r, y]) => [r * .95, y - .004] as [number, number]), wide, deep).scale(-1, 1, 1), BUS.rust, '#241a14', [x, y0, z])
  // What is inside: a dark heap of paper just below the rim.
  b.shape(m, new T.CircleGeometry(.13, 12).rotateX(-Math.PI / 2).scale(1.25, 1, .95), BUS.rust, '#3a332c', [x, y0 + .5, z])
  for (const [dx, dz, s, which] of [[-.05, .03, .09, 2], [.06, -.02, .08, 0], [.01, .07, .07, 3]]) b.card(m, quarter(BUS.bills, which), [x + dx, y0 + .505 + which * .004, z + dz], s, s, '#b9b4a6', [-1.2, which, .3])
  b.card(m, BUS.binLabel, [x, y0 + .27, z + deep / 2 * .93 + .004], .2, .2, '#fbf6ee', [-.05, Math.PI, 0])
  // Two steel straps hold it to the post.
  for (const y of [y0 + .12, y0 + .44]) {
    b.box(m, [x, y, z - deep / 2 - .02], [.14, .028, .003], BUS.galv, '#b8bab5')
    b.lathe(m, [[.027, 0], [.027, .028]], BUS.galv, '#b8bab5', [x, y - .014, z - .2], 10)
    b.box(m, [x, y, z - (deep / 2 + .2) / 2 - .02], [.02, .02, .2 - deep / 2 - .02], BUS.galv, '#a6a8a3')
  }
}
