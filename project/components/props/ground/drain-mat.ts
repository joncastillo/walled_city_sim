import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears, puddle } from './index'
import { drainLitter } from './drain-mat-litter'

// A stamped drain mat (P26): one pressed sheet, pierced by rows of slots whose edges are punched up into
// lips, a domed stud between each pair, a raised stiffening bead and a turned-down edge. Silt lies round
// every raised part and the tops are rubbed bright. Feet have dented it, water stands in many slots and
// litter is caught on top. Metres, centred, floor at y = 0.

function grime(seed: number) {
  return canvasMap(768, 480, c => {
    const r = random(seed)
    c.fillStyle = '#c3bfae'; c.fillRect(0, 0, 768, 480)
    const blot = (x: number, y: number, far: number, tone: string, a: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 60; i++) blot(r() * 768, r() * 480, 20 + r() * 80, i % 3 ? '70,60,38' : '222,220,206', .2 + r() * .35)
    // Rust creeps in from the cut edges and out of some holes; damp lies along one side.
    for (let i = 0; i < 9; i++) {
      // A few places where the coating has gone, each a clump of pits; the edge between them stays grey.
      const t = r(), edge = i % 4
      const x = edge < 2 ? t * 768 : edge === 2 ? 0 : 768, y = edge < 2 ? edge * 480 : t * 480
      blot(x, y, 30 + r() * 50, '92,48,20', .55 + r() * .3)
      for (let k = 0; k < 14; k++) blot(x + (r() - .5) * 100, y + (r() - .5) * 70, 3 + r() * 11, k % 3 ? '128,68,24' : '48,26,14', .5 + r() * .45)
    }
    for (let i = 0; i < 50; i++) blot(r() * 768, r() * 480, 4 + r() * 16, '122,70,28', .5)
    for (let i = 0; i < 16; i++) blot(r() * 300, 300 + r() * 180, 40 + r() * 70, '24,24,18', .4)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 4 ? `rgba(40,30,16,${.15 + r() * .4})` : 'rgba(240,238,225,.5)'; c.fillRect(r() * 768, r() * 480, 1 + r() ** 3 * 6, 1 + r() ** 3 * 4) }
    c.strokeStyle = 'rgba(230,228,215,.45)'
    for (let i = 0; i < 70; i++) { const x = r() * 768, y = r() * 480; c.lineWidth = .8 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 30); c.stroke() }
  })
}

// How shiny each part is: wet film gives hard glints, dried silt and lime none. Laid out as the grime is.
function wetness(seed: number) {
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
    for (let i = 0; i < 900; i++) patch(r() * 384, r() * 240, 1 + r() * 2.5, i % 3 ? 35 : 230, .8)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

const TOP = .009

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
    const ids = add([contour, ...holes].flat(), TOP, 1)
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
  // Water left in the slots, more of it on the low side.
  const film: number[] = [], filmIndex: number[] = []
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = -wide / 2 + .02 + i * cw + cw * .12, z = -long / 2 + .018 + j * ch + (ch - slot[1]) / 2
    const mx = x + slot[0] / 2, mz = z + slot[1] / 2
    // Trodden most toward the middle, where the lips are beaten low and rubbed brightest.
    const trod = Math.max(0, 1 - Math.hypot((mx + .08) / wide, mz / long) * 2.4)
    const silted = r() < .09
    const high = .007 * (1 - trod * .55) * (.7 + r() * .45)
    // One side of a lip is often trodden over or left proud by the punch.
    const lean = r() * Math.PI * 2, bent = .15 + r() * .35
    const loop = (off: number) => outline(mx, mz, slot[0] / 2 + off, slot[1] / 2 + off, .0035 + Math.max(0, off) * .7, 3)
    const foot = loop(.0082)
    const crest = (part: number) => {
      const torn = foot.map(() => .86 + r() * .28)
      return (k: number) => TOP + high * part * torn[k] * (1 + bent * Math.cos(k / torn.length * Math.PI * 2 - lean))
    }
    holes.push(foot)
    // Most crests are rubbed to bright metal; the rest have rusted where the punch broke the coating.
    const rust = r() < .2 ? .5 + r() * .5 : 0
    const gleam = rust ? 1.05 : 1.65 + trod * .45 + r() * .25
    const rings = [
      skinned.add(foot, TOP, 1),
      skinned.add(loop(.0062), TOP + .0002, .42 + r() * .2),
      skinned.add(loop(.0042), TOP + high * .3, .72),
      skinned.add(loop(.0028), crest(.82), .9, rust),
      skinned.add(loop(.0017), crest(1), gleam, rust),
      skinned.add(loop(.0005), crest(.98), gleam * .9, rust),
      skinned.add(loop(-.0001), crest(.76), .5, rust),
    ]
    if (silted) {
      // Mud and grit pack the slot nearly to the top.
      rings.push(skinned.add(loop(-.0006), TOP - .0006, .2))
      const middle = skinned.add(loop(-.0006).map(() => [mx, mz] as [number, number]), TOP + .0006, .34)
      rings.push(middle)
    } else {
      rings.push(skinned.add(loop(0), TOP - .0052, .1))
      if (r() < (mx < 0 && mz > 0 ? .75 : .28)) {
        const from = film.length / 3, level = TOP - .0026 + r() * .0018, edge = loop(-.0003)
        for (const [px, pz] of [...edge, [mx, mz]]) film.push(px, level, pz)
        edge.forEach((_, k) => filmIndex.push(from + k, from + (k + 1) % edge.length, from + edge.length))
      }
    }
    // The crest is the part that stands up.
    raise([...rings[3], ...rings[4], ...rings[5]])
    for (let k = 1; k < rings.length; k++) skinned.band(rings[k - 1], rings[k])

    if (r() < .08) continue
    // Some studs have been stamped flat by years of feet.
    const crushed = r() < .14 ? .3 : 1
    const sx = x + slot[0] + (cw - slot[0]) / 2 + (r() - .5) * .0016, sz = mz + (r() - .5) * .006
    const size = Math.min(.0092, cw * (.095 + r() * .055)), deep = size * (1 + r() * .35), up = (.0035 + r() * .0035) * (1 - trod * .6) * crushed
    const round = (k: number) => outline(sx, sz, size * k, deep * k, size * k * .96, 4)
    const base = round(1.3)
    holes.push(base)
    const boss = [
      skinned.add(base, TOP, 1),
      skinned.add(round(1.08), TOP + .0002, .46 + r() * .2),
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
  // Its cut edge reaches down to the floor the mat is laid on, 4 mm below the origin's height.
  const border = [[0, -.0053, .45], [.0012, TOP - .0006, .95], [.0028, TOP, 1.18], [.0062, TOP + .0002, .55],
    [.0082, TOP + .0028, 1.02], [.0108, TOP + .0034, 1.3], [.0134, TOP + .0026, .96], [.0156, TOP + .0002, .5], [.0172, TOP, 1]]
    .map(([by, y, shade]) => skinned.add(inset(by), y, shade))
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
  // Bowed by use, one corner kicked up, trodden into shallow dents and creased across one end. The sheet
  // never dips into the wet gap under it.
  const dents = [[-.14, .04, .075, .0017], [.19, -.09, .05, .0015], [.05, .13, .045, .0011]]
  const dent = (x: number, z: number) => dents.reduce((sum, [px, pz, far, deep]) =>
    sum + deep * Math.exp(-(((x - px * wide / .72) ** 2 + (z - pz * long / .44) ** 2) / far ** 2)), 0)
    + .0012 * Math.exp(-(((x - wide * .28 + z * .5) / .028) ** 2))
  const lift = (x: number, z: number) => Math.max(0, x / wide + z / long - .62) ** 2 * .12 + Math.sin(x * 9 + 1) * Math.sin(z * 11) * .0012 + .003 - Math.min(.002, dent(x, z))
  for (let i = 0; i < at.length; i += 3) {
    const x = at[i], z = at[i + 2]
    uv.push(x / wide + .5, .5 - z / long)
    at[i + 1] += lift(x, z)
    // Silt washes toward the low side and dulls whatever stands there.
    const damp = 1 - .34 * T.MathUtils.smoothstep(-x / wide + z / long * .6 + Math.sin(x * 23 + z * 17) * .09, .18, .6)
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
  const skin = grime(seed)
  const mat = new T.Mesh(all, new T.MeshStandardMaterial({ map: skin, vertexColors: true, bumpMap: skin, bumpScale: 1.5, roughness: 1, roughnessMap: wetness(seed), metalness: .35, envMap: lampSmears(), envMapIntensity: .38 }))
  mat.castShadow = mat.receiveShadow = true
  g.add(mat)
  for (let i = 0; i < film.length; i += 3) film[i + 1] += lift(film[i], film[i + 2])
  const water = new T.BufferGeometry()
  water.setAttribute('position', new T.Float32BufferAttribute(film, 3))
  water.setAttribute('uv', new T.Float32BufferAttribute(new Array(film.length / 3 * 2).fill(0), 2))
  water.setIndex(filmIndex)
  water.computeVertexNormals()
  g.add(new T.Mesh(water, new T.MeshStandardMaterial({ color: '#1b1a12', roughness: .07, metalness: .3, envMap: lampSmears(), envMapIntensity: .9 })))
  g.add(drainLitter(wide, long, seed, (x, z, near) => lift(x, z) + .0004 + raised.reduce((high, [x0, x1, z0, z1, y]) =>
    x > x0 - near && x < x1 + near && z > z0 - near && z < z1 + near ? Math.max(high, y) : high, TOP), Array.from({ length: rows - 1 }, (_, j) => -long / 2 + .018 + (j + 1) * ch)))
  // The sodden gap under it.
  const under = new T.Mesh(new T.PlaneGeometry(wide - .02, long - .02).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#0b0a07', roughness: .1, metalness: .3 }))
  under.position.y = .0028
  g.add(under)
  for (const [x, z, w, d] of [[-.34, .5, .3, .18], [.2, .52, .36, .16], [-.52, -.1, .14, .3]]) {
    const pool = puddle(w * wide, d * long * 2, seed + Math.round(x * 90), .5)
    pool.position.set(x * wide, -.002, z * long)
    g.add(pool)
  }
  return g
}
