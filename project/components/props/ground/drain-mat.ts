import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears, puddle } from './index'
import { drainLitter } from './drain-mat-litter'

// A stamped drain mat (P26): one pressed sheet, pierced by rows of slots whose edges are punched up into
// lips, a domed stud between each pair, a raised stiffening bead and a turned-down edge. Silt lies round
// every raised part and the tops are rubbed bright. Feet have dented it, water stands in many slots and
// litter is caught on top. Metres, centred, floor at y = 0.

// Footprint of a pressing: middle and half sizes.
type Pressing = [number, number, number, number]
type Lip = {
  crown: [number, number][]
  low: [number, number]
  high: [number, number]
  rust: number
  trod: number
}

// Use the actual punch outline for both maps. Dirt stays in the fold, while soles
// scour the high edge clear of silt and polish the metal along the walking line.
function lipFinish(c: CanvasRenderingContext2D, wide: number, long: number, lips: Lip[], roughness: boolean) {
  c.save()
  c.translate(c.canvas.width / 2, c.canvas.height / 2)
  c.scale(c.canvas.width / wide, c.canvas.height / long)
  c.lineJoin = 'round'
  for (const { crown, low, high, rust, trod } of lips) {
    c.beginPath()
    for (const [x, z] of crown) c.lineTo(x, z)
    c.closePath()
    c.globalAlpha = .38
    c.lineWidth = .009
    c.strokeStyle = roughness ? '#cdcdcd' : '#493b2a'
    c.stroke()
    c.globalAlpha = .55 + trod * .3
    c.lineWidth = .0028 + trod * .0014
    const wear = c.createLinearGradient(...low, ...high)
    wear.addColorStop(0, roughness ? '#bcbcbc' : rust ? '#814421' : '#817763')
    wear.addColorStop(.38, roughness ? '#737373' : '#b1afa4')
    wear.addColorStop(.8, roughness ? '#494949' : '#cfcec5')
    c.strokeStyle = wear
    c.stroke()
    // Oxide survives in the crushed fold. Break it up where the high edge is scoured.
    if (rust) {
      const stain = c.createRadialGradient(...low, 0, ...low, .016)
      stain.addColorStop(0, roughness ? '#ededed' : '#5d2d12')
      stain.addColorStop(1, 'transparent')
      c.strokeStyle = stain
      c.lineWidth = .006
      c.stroke()
    }
  }
  c.restore()
}

// The dirt on the sheet, painted to its own layout: silt packed round every pressing, rings left by dried
// water, scuffs from soles, rust, pits and the damp of the low side.
function grime(seed: number, wide: number, long: number, pressed: Pressing[], lips: Lip[]) {
  const W = 1024, H = 640
  return canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = '#c4c1b2'; c.fillRect(0, 0, W, H)
    const blot = (x: number, y: number, far: number, tone: string, a: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    const fleck = (x: number, y: number, far: number, colour: string) => {
      c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, far, far * (.4 + r() * .6), r() * 3.2, 0, Math.PI * 2); c.fill()
    }
    for (let i = 0; i < 70; i++) blot(r() * W, r() * H, 25 + r() * 105, i % 3 ? '78,68,46' : '222,220,206', .18 + r() * .3)
    // Silt lies against the foot of every slot and stud, deeper on one side than another.
    for (const [x, z, hw, hd] of pressed) {
      const heavy = r() * 6.3
      for (let k = 0; k < 22; k++) {
        const a = heavy + (r() - .5) * (k < 14 ? 2.6 : 6.3), far = 1 + r() * .22
        // A point on the rounded square that goes round the pressing.
        const px = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5, pz = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .5
        blot(((x + px * hw * far) / wide + .5) * W, ((z + pz * hd * far) / long + .5) * H, 3 + r() * 7, k % 4 ? '66,54,32' : '112,94,58', .14 + r() * .26)
      }
    }
    // Where water stood and dried: a faint skin with a crusted, broken rim.
    for (let i = 0; i < 11; i++) {
      const x = r() * W, y = r() * H, far = 18 + r() * 55, turn = r() * 6
      const rim = Array.from({ length: 40 }, (_, k) => far * (.8 + .16 * Math.sin(k / 40 * 6.28 * 3 + turn) + r() * .12))
      const at = (k: number) => [x + Math.cos(k / 40 * 6.283) * rim[k % 40] * 1.3, y + Math.sin(k / 40 * 6.283) * rim[k % 40]] as const
      c.beginPath(); for (let k = 0; k < 40; k++) c.lineTo(...at(k)); c.closePath()
      c.fillStyle = `rgba(98,82,52,${.08 + r() * .12})`; c.fill()
      for (let k = 0; k < 40; k++) {
        if (r() < .25) continue
        c.strokeStyle = r() < .3 ? `rgba(222,216,192,${.25 + r() * .3})` : `rgba(66,50,28,${.2 + r() * .35})`
        c.lineWidth = .8 + r() * 2.2; c.beginPath(); c.moveTo(...at(k)); c.lineTo(...at(k + 1)); c.stroke()
      }
    }
    // A few places where the coating has gone, each a clump of pits; the edge between them stays grey.
    for (let i = 0; i < 11; i++) {
      const t = r(), edge = i % 4
      const x = edge < 2 ? t * W : edge === 2 ? 0 : W, y = edge < 2 ? edge * H : t * H
      blot(x, y, 40 + r() * 70, '92,48,20', .55 + r() * .3)
      for (let k = 0; k < 24; k++) blot(x + (r() - .5) * 140, y + (r() - .5) * 100, 3 + r() * 13, k % 3 ? '128,68,24' : '48,26,14', .5 + r() * .45)
      for (let k = 0; k < 90; k++) fleck(x + (r() - .5) * 120, y + (r() - .5) * 90, .5 + r() ** 2 * 2.6, k % 5 ? 'rgba(70,34,14,.7)' : 'rgba(176,104,44,.7)')
    }
    for (let i = 0; i < 70; i++) blot(r() * W, r() * H, 4 + r() * 18, '122,70,28', .45)
    lipFinish(c, wide, long, lips, false)
    // Pits, grit ground in and crumbs of lime, mostly too small to tell apart.
    for (let i = 0; i < 9000; i++) fleck(r() * W, r() * H, .5 + r() ** 5 * 3.2, i % 5 ? `rgba(40,30,16,${.18 + r() * .45})` : `rgba(232,228,210,${.2 + r() * .35})`)
    // Scratches from soles and dragged pails, mostly the way people walk past the tap.
    c.lineCap = 'round'
    for (let i = 0; i < 420; i++) {
      const x = r() * W, y = r() * H, a = .35 + (r() - .5) * (i % 4 ? .7 : 3.1), far = 5 + r() ** 3 * 80
      c.strokeStyle = i % 3 ? `rgba(236,233,220,${.15 + r() * .4})` : `rgba(45,36,22,${.15 + r() * .3})`
      c.lineWidth = .5 + r() * .9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); c.stroke()
    }
    // Damp lies along the low side; `low` is the same slope that shades the raised parts there.
    const gx = -1 / W, gy = .6 / H, on = (low: number) => [W / 2 + gx * low / (gx * gx + gy * gy), H / 2 + gy * low / (gx * gx + gy * gy)] as const
    const wet = c.createLinearGradient(...on(.1), ...on(.62))
    wet.addColorStop(0, 'rgba(34,30,18,0)'); wet.addColorStop(1, 'rgba(34,30,18,.24)')
    c.fillStyle = wet; c.fillRect(0, 0, W, H)
    for (let i = 0; i < 26; i++) blot(r() * W * .4, H * (.6 + r() * .4), 40 + r() * 90, '24,24,18', .25)
    // Fine pitting breaks up reflections as well as the colour. The skin doubles as the bump map.
    const pixels = c.getImageData(0, 0, W, H)
    const rgb = pixels.data
    for (let i = 0; i < rgb.length; i += 4) {
      const oxide = Math.min(1, Math.max(0, (rgb[i] - rgb[i + 2] - 15) / 50))
      const grain = (r() + r() - 1) * (22 + oxide * 30)
      const pit = r() < .016 + oxide * .075 ? 35 + r() * 65 : 0
      for (let k = 0; k < 3; k++) rgb[i + k] += grain - pit
    }
    c.putImageData(pixels, 0, 0)
  })
}

// Silt and grit settled in the hollow under the sheet, seen through the slots.
function sludge(seed: number) {
  return canvasMap(256, 160, c => {
    const r = random(seed + 9)
    c.fillStyle = '#19150d'; c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 17 ? i % 3 ? 'rgba(4,4,2,.6)' : 'rgba(74,60,36,.55)' : 'rgba(150,136,100,.6)'
      c.beginPath(); c.arc(r() * 256, r() * 160, .5 + r() ** 4 * 5, 0, Math.PI * 2); c.fill()
    }
  })
}

// How shiny each part is: wet film gives hard glints, dried silt and lime none. Laid out as the grime is.
function wetness(seed: number, wide: number, long: number, lips: Lip[]) {
  const map = canvasMap(384, 240, c => {
    const r = random(seed + 5)
    const patch = (x: number, y: number, far: number, level: number, a: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${level},${level},${level},${a})`); soft.addColorStop(.6, `rgba(${level},${level},${level},${a * .8})`)
      soft.addColorStop(1, `rgba(${level},${level},${level},0)`)
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    c.fillStyle = 'rgb(120,120,120)'; c.fillRect(0, 0, 384, 240)
    for (let i = 0; i < 70; i++) patch(r() * 384, r() * 240, 8 + r() * 30, 215, .4 + r() * .5)
    for (let i = 0; i < 55; i++) { const x = r() ** 1.6 * 384; patch(x, 240 - r() ** 1.6 * 240, 6 + r() * 34, 28, .7 + r() * .3) }
    lipFinish(c, wide, long, lips, true)
    for (let i = 0; i < 900; i++) patch(r() * 384, r() * 240, 1 + r() * 2.5, i % 3 ? 35 : 230, .8)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

const TOP = .009
// The tone of the flat: dull beside the lips and studs, which soles rub bright.
const FLAT = .66

// Points round a rounded rectangle, anticlockwise seen from above. Every call with the same counts gives
// matching points, so two outlines can be joined into a band.
function outline(cx: number, cz: number, hw: number, hd: number, radius: number, bend: number, along = 1) {
  const points: [number, number][] = []
  const corners = [[1, -1], [-1, -1], [-1, 1], [1, 1]]
  for (let q = 0; q < 4; q++) {
    for (let i = 0; i <= bend; i++) {
      const a = (q + i / bend) * Math.PI / 2
      points.push([cx + corners[q][0] * (hw - radius) + Math.cos(a) * radius, cz + corners[q][1] * (hd - radius) - Math.sin(a) * radius])
    }
    // Extra points on the straight side that follows, so a long edge can bend with the sheet.
    const next = corners[(q + 1) % 4], end = (q + 1) * Math.PI / 2
    const [fx, fz] = points[points.length - 1]
    const tx = cx + next[0] * (hw - radius) + Math.cos(end) * radius, tz = cz + next[1] * (hd - radius) - Math.sin(end) * radius
    for (let i = 1; i < along; i++) points.push([fx + (tx - fx) * i / along, fz + (tz - fz) * i / along])
  }
  return points
}

// Collects the sheet as one indexed surface. The vertex tone darkens silted feet and brightens rubbed tops.
function sheet() {
  const at: number[] = [], tone: number[] = [], index: number[] = []
  const flats: number[] = []
  const add = (points: [number, number][], y: number | ((i: number) => number), shade: number, rust = 0) => points.map(([x, z], i) => {
    at.push(x, typeof y === 'number' ? y : y(i), z)
    tone.push(shade, shade * (.985 - rust * .3), shade * (.955 - rust * .55))
    return at.length / 3 - 1
  })
  // Joins an outer loop to the loop inside it; the face looks up, or into the hole where it goes down.
  const band = (outer: number[], inner: number[]) => outer.forEach((a, i) => {
    const j = (i + 1) % outer.length
    index.push(a, outer[j], inner[i], inner[i], outer[j], inner[j])
  })
  // The flat of the sheet: everything inside the contour except the holes.
  const flat = (contour: [number, number][], holes: [number, number][][]) => {
    const flatten = (loop: [number, number][]) => loop.map(([x, z]) => new T.Vector2(x, -z))
    const faces = T.ShapeUtils.triangulateShape(flatten(contour), holes.map(flatten))
    const ids = add([contour, ...holes].flat(), TOP, FLAT)
    flats.push(...ids)
    for (const [a, b, c] of faces) {
      const [p, q, s] = [a, b, c].map(i => ids[i] * 3)
      const up = (at[q + 2] - at[p + 2]) * (at[s] - at[p]) - (at[q] - at[p]) * (at[s + 2] - at[p + 2])
      index.push(ids[a], ids[up > 0 ? b : c], ids[up > 0 ? c : b])
    }
  }
  return { at, tone, index, flats, add, band, flat }
}

export function drainMat(wide = .9, long = .55, seed = 61) {
  const g = new T.Group(), r = random(seed)
  const cols = Math.round(wide / .068), rows = Math.round(long / .05)
  const cw = (wide - .04) / cols, ch = (long - .036) / rows
  const slot = [cw * .34, ch * .56]
  const skinned = sheet(), holes: [number, number][][] = []
  // Footprints of the raised parts and how high each stands, for what comes to rest on them.
  const raised: [number, number, number, number, number][] = []
  const raise = (ring: number[]) => {
    const xs = ring.map(i => skinned.at[i * 3]), zs = ring.map(i => skinned.at[i * 3 + 2])
    raised.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), Math.max(...ring.map(i => skinned.at[i * 3 + 1]))])
  }
  // Bowed by use, one corner kicked up, trodden into shallow dents and creased across one end. The sheet
  // never dips into the wet gap under it.
  const dents = [[-.14, .04, .075, .0017], [.19, -.09, .05, .0015], [.05, .13, .045, .0011]]
  const dent = (x: number, z: number) => dents.reduce((sum, [px, pz, far, deep]) =>
    sum + deep * Math.exp(-(((x - px * wide / .72) ** 2 + (z - pz * long / .44) ** 2) / far ** 2)), 0)
    + .0012 * Math.exp(-(((x - wide * .28 + z * .5) / .028) ** 2))
  const lift = (x: number, z: number) => Math.max(0, x / wide + z / long - .62) ** 2 * .12
    + Math.sin(x * 9 + 1) * Math.sin(z * 11) * .0012 + .003 - Math.min(.002, dent(x, z))
  // Water left in the slots, more of it on the low side.
  const film = sheet()
  const lips: Lip[] = []
  const throatUV = new Map<number, [number, number]>()
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = -wide / 2 + .02 + i * cw + cw * .12, z = -long / 2 + .018 + j * ch + (ch - slot[1]) / 2
    const mx = x + slot[0] / 2, mz = z + slot[1] / 2
    // Trodden most toward the middle, where the lips are beaten low and rubbed brightest.
    const trod = Math.max(0, 1 - Math.hypot((mx + .08) / wide, mz / long) * 2.4)
    const silted = r() < .09
    const high = .0086 * (1 - trod * .5) * (.7 + r() * .45)
    // One side of a lip is often trodden over or left proud by the punch.
    const lean = r() * Math.PI * 2, bent = .15 + r() * .35
    // A midpoint on each straight lets a flattened side sag between the stiffer corners.
    const loop = (off: number) => outline(mx, mz, slot[0] / 2 + off, slot[1] / 2 + off, .0035 + Math.max(0, off) * .7, 3, 2)
    const foot = loop(.0082)
    // Bend the whole section together. A dent on one side runs from shoulder to throat.
    const crown = loop(.0019)
    const heights = crown.map(([px, pz], k) => {
      const angle = Math.atan2(pz - mz, px - mx) - lean
      const dent = Math.max(0, -Math.cos(angle)) ** 6
      const sag = k % 5 === 4 ? .05 + dent * .18 + trod * .09 : (r() - .5) * .07
      return high * Math.max(.2, 1 + bent * Math.cos(angle) - .16 * dent - sag)
    })
    const crest = (part: number) => (k: number) => TOP + heights[k] * part
    holes.push(foot)
    const rust = r() < .2 ? .5 + r() * .5 : 0
    const lowPoint = crown[heights.indexOf(Math.min(...heights))]
    const highPoint = crown[heights.indexOf(Math.max(...heights))]
    lips.push({ crown, low: lowPoint, high: highPoint, rust, trod })
    const gleam = rust ? 1.28 : 1.44 + trod * .25 + r() * .16
    const rings = [
      skinned.add(foot, TOP, FLAT),
      skinned.add(loop(.0062), crest(.06), .19 + r() * .12),
      skinned.add(loop(.0046), crest(.37), .44),
      skinned.add(loop(.0036), crest(.83), .76, rust * .45),
      skinned.add(loop(.0029), crest(.96), gleam * .9, rust * .35),
      skinned.add(crown, crest(1), gleam, rust * .15),
      skinned.add(loop(.0008), crest(.97), gleam * .94, rust * .35),
      skinned.add(loop(.0001), crest(.81), .52, rust * .5),
      skinned.add(loop(-.0001), crest(.6), .26, rust * .6),
    ]
    if (silted) {
      // Mud and grit pack the slot nearly to the top.
      rings.push(skinned.add(loop(-.0006), TOP - .0006, .2))
      const middle = skinned.add(loop(-.0006).map(() => [mx, mz] as [number, number]), TOP + .0006, .34)
      rings.push(middle)
    } else {
      // The punched wall darkens as it goes down into the hollow.
      rings.push(skinned.add(loop(0), TOP - .003, .2), skinned.add(loop(0), TOP - .0052, .03))
      if (r() < (mx < 0 && mz > 0 ? .75 : .28)) {
        // A shallow meniscus rises against the wall. Keep the middle still and level.
        const level = TOP - .0026 + r() * .0018 + lift(mx, mz)
        // Leave the slot dry if the kicked-up corner lifts its bottom above the water.
        if (loop(0).every(([px, pz]) => TOP - .0052 + lift(px, pz) < level)) {
          const edge = film.add(loop(-.0003), level + .00055, 1)
          const pool = film.add(loop(-.0016), level, 1)
          film.band(edge, pool)
          const centre = film.add([[mx, mz]], level, 1)[0]
          pool.forEach((a, k) => film.index.push(a, pool[(k + 1) % pool.length], centre))
        }
      }
    }
    // Unroll the inside wall into the unused texture inside the hole. Vertical projection
    // alone would drag a single fleck of rust all the way down to the water.
    for (let k = 7; k < rings.length; k++) {
      const scale = [1, .84, .62, .48][k - 7]
      for (const id of rings[k]) {
        const u = mx + (skinned.at[id * 3] - mx) * scale
        const v = mz + (skinned.at[id * 3 + 2] - mz) * scale
        throatUV.set(id, [u / wide + .5, .5 - v / long])
      }
    }
    // The crest is the part that stands up.
    raise([...rings[3], ...rings[5]])
    for (let k = 1; k < rings.length; k++) skinned.band(rings[k - 1], rings[k])

    if (r() < .08) continue
    // Some studs have been stamped flat by years of feet.
    const crushed = r() < .14 ? .3 : 1
    const sx = x + slot[0] + (cw - slot[0]) / 2 + (r() - .5) * .0016, sz = mz + (r() - .5) * .006
    // The cap keeps its foot clear of the slot feet either side: overlapping holes would fold the flat over itself.
    const size = Math.min(.0092, (cw * .33 - .0095) / 1.3, cw * (.095 + r() * .055)), deep = size * (1 + r() * .35), up = (.0035 + r() * .0035) * (1 - trod * .6) * crushed
    const round = (k: number) => outline(sx, sz, size * k, deep * k, size * k * .96, 4)
    const base = round(1.3)
    holes.push(base)
    const boss = [
      skinned.add(base, TOP, FLAT),
      skinned.add(round(1.08), TOP + .0002, .3 + r() * .16),
      skinned.add(round(.9), TOP + up * .55, .86),
      skinned.add(round(.58), TOP + up * .92, 1.1 + trod * .2),
      skinned.add(round(.1), TOP + up, 1.3 + trod * .35),
    ]
    for (let k = 1; k < boss.length; k++) skinned.band(boss[k - 1], boss[k])
    const tip = skinned.add([[sx, sz]], TOP + up, 1.3 + trod * .35)[0]
    boss[4].forEach((a, k) => skinned.index.push(a, boss[4][(k + 1) % boss[4].length], tip))
    raise([...boss[0], tip])
  }
  // Turned-down edge, then the pressed bead that stiffens the sheet.
  const inset = (by: number) => outline(0, 0, wide / 2 - by, long / 2 - by, .032 - by, 5, 14)
  // The hem rests on the floor except at the kicked corner.
  const border = [[0, 0, .19], [.0012, TOP - .0006, .95], [.0028, TOP, 1.18], [.0062, TOP + .0002, .55],
    [.0082, TOP + .0028, 1.02], [.0108, TOP + .0034, 1.3], [.0134, TOP + .0026, .96], [.0156, TOP + .0002, .5], [.0172, TOP, 1]]
    .map(([by, y, shade]) => skinned.add(inset(by), y, by > .017 ? FLAT : shade))
  for (let k = 1; k < border.length; k++) skinned.band(border[k - 1], border[k])
  skinned.flat(inset(.0172), holes)
  // Grit caught on the flat, thickest on the silted side; none of it lies across a slot or a stud.
  const taken = holes.map(loop => {
    const xs = loop.map(p => p[0]), zs = loop.map(p => p[1])
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  })
  for (let i = 0, laid = 0; i < 3000 && laid < 150; i++) {
    const x = (r() - .5) * (wide - .044), z = (r() - .5) * (long - .044), size = .0008 + r() ** 3 * .0028
    if (r() > .25 + .75 * T.MathUtils.smoothstep(-x / wide + z / long * .6, -.3, .4)) continue
    if (taken.some(([x0, x1, z0, z1]) => x > x0 - size && x < x1 + size && z > z0 - size && z < z1 + size)) continue
    const turn = r() * 6, shade = .22 + r() * .5 + (r() < .08 ? 1 : 0)
    const foot = skinned.add([0, 1, 2, 3, 4].map(k => {
      const a = turn + k / 5 * Math.PI * 2, far = size * (.6 + r() * .4)
      return [x + Math.cos(a) * far, z - Math.sin(a) * far] as [number, number]
    }), TOP + .0001, shade * .8, .4)
    const tip = skinned.add([[x, z]], TOP + size * (.45 + r() * .4), shade, .4)[0]
    foot.forEach((a, k) => skinned.index.push(a, foot[(k + 1) % 5], tip))
    raise([...foot, tip])
    laid++
  }

  const all = new T.BufferGeometry(), uv: number[] = []
  const at = skinned.at, tone = skinned.tone
  const flat = new Set(skinned.flats)
  const hem = new Set(border[0])
  for (let i = 0; i < at.length; i += 3) {
    const x = at[i], z = at[i + 2]
    const edge = hem.has(i / 3)
    // Give the vertical return a strip of texture instead of stretching one row down it.
    const inset = edge ? .014 : 0
    const throat = throatUV.get(i / 3)
    if (throat) uv.push(...throat)
    else uv.push(x / wide * (1 - 2 * inset / wide) + .5, .5 - z / long * (1 - 2 * inset / long))
    at[i + 1] += edge ? .00015 + Math.max(0, lift(x, z) - .0042) : lift(x, z)
    // Silt washes toward the low side and dulls whatever stands there.
    const damp = flat.has(i / 3) ? 1 : 1 - .34 * T.MathUtils.smoothstep(-x / wide + z / long * .6 + Math.sin(x * 23 + z * 17) * .09, .18, .6)
    for (let k = 0; k < 3; k++) tone[i + k] *= damp
  }
  all.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  all.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  all.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  all.setIndex(skinned.index)
  all.computeVertexNormals()
  // The flat is cut into long slivers between the holes; give it the true slope of the bow so none shows.
  const normal = all.attributes.normal, up = new T.Vector3()
  for (const i of skinned.flats) {
    const x = at[i * 3], z = at[i * 3 + 2], e = .001
    up.set((lift(x - e, z) - lift(x + e, z)) / (2 * e), 1, (lift(x, z - e) - lift(x, z + e)) / (2 * e)).normalize()
    normal.setXYZ(i, up.x, up.y, up.z)
  }
  const skin = grime(seed, wide, long, holes.map(loop => {
    const xs = loop.map(p => p[0]), zs = loop.map(p => p[1])
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
    return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2]
  }), lips)
  const mat = new T.Mesh(all, new T.MeshStandardMaterial({
    map: skin, vertexColors: true, bumpMap: skin, bumpScale: .64,
    roughness: 1, roughnessMap: wetness(seed, wide, long, lips),
    metalness: .58, envMap: lampSmears(), envMapIntensity: .56,
  }))
  mat.castShadow = mat.receiveShadow = true
  g.add(mat)
  const water = new T.BufferGeometry()
  water.setAttribute('position', new T.Float32BufferAttribute(film.at, 3))
  water.setAttribute('uv', new T.Float32BufferAttribute(new Array(film.at.length / 3 * 2).fill(0), 2))
  water.setIndex(film.index)
  water.computeVertexNormals()
  g.add(new T.Mesh(water, new T.MeshStandardMaterial({ color: '#1b1a12', roughness: .07, metalness: .3, envMap: lampSmears(), envMapIntensity: .9 })))
  g.add(drainLitter(wide, long, seed, (x, z, near) => lift(x, z) + .0004 + raised.reduce((high, [x0, x1, z0, z1, y]) =>
    x > x0 - near && x < x1 + near && z > z0 - near && z < z1 + near ? Math.max(high, y) : high, TOP), Array.from({ length: rows - 1 }, (_, j) => -long / 2 + .018 + (j + 1) * ch)))
  // The sodden gap under it.
  const under = new T.Mesh(new T.PlaneGeometry(wide - .02, long - .02).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: sludge(seed), roughness: .3, metalness: .1, envMap: lampSmears(), envMapIntensity: .2 }))
  under.position.y = .0001
  g.add(under)
  for (const [x, z, w, d] of [[-.34, .5, .3, .18], [.2, .52, .36, .16], [-.52, -.1, .14, .3]]) {
    const pool = puddle(w * wide, d * long * 2, seed + Math.round(x * 90), .5)
    pool.position.set(x * wide, .00005, z * long)
    g.add(pool)
  }
  return g
}
