import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../../materials/lattice-noise'

export type PatchKind = 'hollowblock' | 'oldhall' | 'stairplaster' | 'plaster' | 'lanefloor' | 'gate'

// A broken outline: uneven corners joined by nearly straight fracture runs, a bay or two where a lump has come
// away, then smaller breaks along each run. Angles only ever increase, so the face can be built in rings from the
// middle. Points are shares of the half width and half height.
function ragged(r: () => number, passage: boolean) {
  const corners = 9 + Math.floor(r() * 3), square = 3 + r() * 3, turn = r()
  const bay = Math.floor(r() * corners), other = (bay + 3 + Math.floor(r() * (corners - 5))) % corners
  let points = Array.from({ length: corners }, (_, i) => {
    const a = (i + turn + (r() - .5) * .75) / corners * Math.PI * 2
    const full = Math.pow(Math.abs(Math.cos(a)) ** square + Math.abs(Math.sin(a)) ** square, -1 / square)
    // Render lets go unevenly: two deep bays, and no two corners holding out as far.
    const reach = full * (i === bay ? .46 + r() * .12 : i === other ? .57 + r() * .12 : .73 + r() * .27)
    return new T.Vector2(Math.cos(a) * reach, Math.sin(a) * reach)
  })
  for (const jump of [.22, .13, .07, .035]) points = points.flatMap((p, i) => {
    const q = points[(i + 1) % points.length], long = p.distanceTo(q)
    const mid = p.clone().lerp(q, .3 + r() * .4)
    mid.multiplyScalar(1 + (r() - .5) * jump * Math.min(1, long * 2.5) / (mid.length() || 1))
    // Keep passage corners on their rays. Clamping one axis can reverse two close angles.
    return [p, passage ? mid : mid.clampScalar(-1, 1)]
  })
  // Blunt the longest points with short, sloping breaks before adding the fine teeth.
  if (passage) for (const p of points) {
    const extent = Math.max(Math.abs(p.x + p.y * .09), Math.abs(p.y - p.x * .12))
    const limit = .83 + .035 * Math.sin(p.x * 15 + turn * 7) + .025 * Math.sin(p.y * 19)
    if (extent > limit) p.multiplyScalar((limit + .1 * (extent - limit)) / extent)
  }
  return points
}

// Whether a point lies inside a closed outline.
function within(x: number, y: number, ring: T.Vector2[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

// The torn side of a sheet of limewash that hangs on along 'outer', a run of the break: a few lobes reaching at
// most 'deep' into the render, then each run between them broken again and again, as a brittle coat tears.
// Returns nothing when the tear would cross itself.
function tornEdge(outer: T.Vector2[], deep: number, rim: T.Vector2[], r: () => number) {
  const last = outer.length - 1, lobes = 3 + Math.floor(r() * 3)
  let edge = [outer[0].clone().multiplyScalar(.985)]
  for (let k = 1; k < lobes; k++) {
    const p = outer[Math.round((k + (r() - .5) * .6) / lobes * last)]
    const reach = deep * Math.sqrt(Math.sin(Math.PI * k / lobes)) * (.25 + r() * .75)
    edge.push(p.clone().multiplyScalar(1 - Math.min(.55, reach / (p.length() || 1))))
  }
  edge.push(outer[last].clone().multiplyScalar(.985))
  for (let pass = 0; pass < 6; pass++) edge = edge.flatMap((p, i) => {
    const q = edge[i + 1]
    if (!q || p.distanceTo(q) < .009) return [p]
    const off = (r() - .5) * .5
    const mid = p.clone().lerp(q, .35 + r() * .3).add(new T.Vector2(p.y - q.y, q.x - p.x).multiplyScalar(off))
    while (mid.length() > .002 && !within(mid.x / .985, mid.y / .985, rim)) mid.multiplyScalar(.96)
    return [p, mid]
  })
  const side = (a: T.Vector2, b: T.Vector2, c: T.Vector2) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x))
  const ring = [...outer, ...edge.slice().reverse()]
  const crossed = ring.some((a, i) => {
    const b = ring[(i + 1) % ring.length]
    return ring.some((c, j) => {
      const d = ring[(j + 1) % ring.length]
      return j > i + 1 && (j + 1) % ring.length !== i && side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
    })
  })
  return crossed ? undefined : edge
}

const flat = (positions: number[], uvs?: number[]) => {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  if (uvs) geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

// Join two closed rings of equal length. The outer ring is the second, so the faces look out of the wall.
function band(inner: number[][], outer: number[][], put: (ring: number, i: number) => void) {
  for (let i = 0; i < inner.length; i++) {
    const j = (i + 1) % inner.length
    for (const [ring, k] of [[0, i], [1, i], [1, j], [0, i], [1, j], [0, j]]) put(ring, k)
  }
}

let shade: T.MeshBasicMaterial | undefined
// Soft shadow, dark against the broken edge and fading out from it.
function edgeShadow() {
  if (!shade) {
    const map = canvasMap(4, 64, c => {
      const g = c.createLinearGradient(0, 0, 0, 64)
      g.addColorStop(0, 'rgba(13,10,7,.6)')
      g.addColorStop(.4, 'rgba(13,10,7,.26)')
      g.addColorStop(1, 'rgba(13,10,7,0)')
      c.fillStyle = g
      c.fillRect(0, 0, 4, 64)
    })
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  return shade
}

// Height above the nominal damp line, in metres. U28 in the photo guide
// describes damp lower plaster. Short fingers rise above broader wet areas.
function dampRise(x: number, seed: number) {
  const soak = fbm(x, .5, 5, 1, seed + 11) - .5
  const wick = fbm(x, .5, 54, 1, seed + 12, 3)
  return soak * .16 + wick ** 3 * .055
}

// Where a wall has been patched: a skin standing a few millimetres proud, with a broken edge, scales of old
// limewash still clinging to it and a shadow. The outline is kept in userData.rim for cracks to start from.
// 'centre' is the height of its middle above the floor, so that damp reaches only its low parts.
export function patch(kind: PatchKind, width: number, height: number, seed: number, tint: string, centre?: number, flush = false) {
  // Kept shallow so that handbills pasted on the same wall stay on top.
  const r = random(seed), outline = ragged(r, flush), proud = .003
  const small = Math.max(.4, Math.min(1, Math.min(width, height) / .4))
  const p1 = r() * 7, p2 = r() * 7
  // The trowel never left it flat.
  const level = (x: number, y: number) => proud + .0005 * Math.sin(x * 17 + p1) * Math.sin(y * 13 + p2)
  // A few millimetres of bite and tooth along the fracture, the same size on large and small breaks.
  let rim = outline.map(p => new T.Vector2(p.x * width / 2, p.y * height / 2))
    .map(p => p.multiplyScalar(1 + (r() - .5) * .009 * small / (p.length() || 1)))
  // Break up the long runs with teeth a finger wide and finer. Each moves in or out from the middle only.
  for (const long of [.028, .014]) rim = rim.flatMap((p, i) => {
    const q = rim[(i + 1) % rim.length], run = p.distanceTo(q)
    if (run < long * small) return [p]
    const mid = p.clone().lerp(q, .3 + r() * .4)
    return [p, mid.multiplyScalar(1 + (r() - .5) * Math.min(.012, run * .34) / (mid.length() || 1))]
  })
  const n = rim.length
  // Neighbours this far along set the way an edge faces, so the finer teeth do not fold the slope.
  const span = Math.max(3, Math.round(n * .025))
  // How far each stretch of edge faces up (1) or down (-1), eased over its neighbours.
  const rise = rim.map((_, i) => {
    const a = rim[(i + n - span) % n], b = rim[(i + span) % n]
    return -(b.x - a.x) / (a.distanceTo(b) || 1)
  })

  // The face, in rings from the middle to the lip.
  const rings = 6, face: number[] = [0, 0, level(0, 0)], index: number[] = []
  for (let k = 1; k <= rings; k++) for (const p of rim) face.push(p.x * k / rings, p.y * k / rings, level(p.x * k / rings, p.y * k / rings))
  const at = (k: number, i: number) => 1 + (k - 1) * n + i % n
  for (let i = 0; i < n; i++) {
    index.push(0, at(1, i), at(1, i + 1))
    for (let k = 1; k < rings; k++) index.push(at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i), at(k + 1, i + 1), at(k, i + 1))
  }
  const sheet = flat(face)
  sheet.setIndex(index)
  sheet.computeVertexNormals()
  const top = sheet.toNonIndexed()
  const position = Array.from(top.attributes.position.array), normal = Array.from(top.attributes.normal.array)
  // The bare cement render is a little darker and greyer than the limewash that covered it.
  const colour = Array.from({ length: position.length }, (_, i) => [.8, .815, .825][i % 3])

  // The way each corner of the edge faces, out of the patch: eased over the teeth so the slope never folds.
  const facing = rim.map((_, i) => {
    const a = rim[(i + n - span) % n], b = rim[(i + span) % n]
    return new T.Vector2(b.y - a.y, a.x - b.x).normalize()
  })
  // The break slopes from the lip into the wall in two steps: the thin limewash skin, then the coarse render.
  let slope = .5
  const widths = rim.map(() => (slope = Math.min(1, Math.max(0, slope + (r() - .5) * .4)), (.004 + slope * slope * .018) * small))
  // On the passage wall keep each tooth on its own ray. Offsetting along the
  // smoothed normal can fold the bevel back across itself in narrow notches.
  const out = (i: number, far: number, z: number) => {
    const p = rim[i], direction = flush ? p.clone().normalize() : facing[i]
    return [p.x + direction.x * far, p.y + direction.y * far, z]
  }
  const lip = rim.map(p => [p.x, p.y, level(p.x, p.y)])
  const skin = rim.map((_, i) => out(i, widths[i] * .25, proud * .55 + (r() - .5) * .0012))
  const foot = rim.map((_, i) => out(i, widths[i] * (.9 + r() * .2), flush ? 0 : -.004))
  // Carry the damp stain over the broken edge where the weathering film ends.
  const grit = rim.map(p => {
    const tone = .8 + r() * .4
    if (!flush || centre === undefined || centre + p.y > .74) return tone
    const above = centre + p.y - .55 - dampRise(p.x + width / 2, seed)
    return tone * (.7 + .3 * smooth(-.05, .02, above))
  })
  const add = (points: number[], tones: number[], warm: number) => {
    position.push(...points)
    normal.push(...flat(points).attributes.normal.array)
    for (const tone of tones) colour.push(tone, tone * (.5 + warm / 2), tone * warm)
  }
  // Lit from above: the upper broken edge is pale, the lower one shaded.
  for (const [inner, outer, base, light, warm] of [[lip, skin, 1.14, .24, .96], [skin, foot, .74, .34, .86]] as const) {
    const points: number[] = [], tones: number[] = []
    band(inner, outer, (ring, i) => {
      points.push(...(ring ? outer : inner)[i])
      tones.push((base + rise[i] * light) * grit[i])
    })
    add(points, tones, warm)
  }

  // The old limewash still clings in ragged tongues where the coat round the break holds it, and in the scales
  // that came away round them. Each has a broken edge, one side lifted, and a shadow under it. No two overlap.
  const shadow: number[] = [], suv: number[] = [], sheets: number[] = []
  const flakes: { x: number, y: number, size: number }[] = []
  const tongues: T.Vector2[][] = [], torn: T.Vector2[] = []
  const covered = (x: number, y: number, size: number) =>
    tongues.some(ring => within(x, y, ring)) || torn.some(p => Math.hypot(p.x - x, p.y - y) < size + .003)
  const free = (x: number, y: number, size: number) => !covered(x, y, size) && !flakes.some(f => Math.hypot(f.x - x, f.y - y) < f.size + size)
  // The broken side of a sheet, from a to b with the sheet on its left, and its shadow where it faces down.
  const fracture = (a: T.Vector2, b: T.Vector2, ha: number, hb: number, tone: number, size: number, sides: number[], light: number[]) => {
    const za = level(a.x, a.y) + .0004, zb = level(b.x, b.y) + .0004
    sides.push(a.x, a.y, ha, a.x, a.y, za, b.x, b.y, zb, a.x, a.y, ha, b.x, b.y, zb, b.x, b.y, hb)
    // The side that faces up catches the light; the one that faces down is in shade.
    const up = (a.x - b.x) / (a.distanceTo(b) || 1), edge = up > 0 ? tone + up * .3 : tone + up * .65
    for (let v = 0; v < 6; v++) light.push(edge)
    if (up < -.2) {
      const drop = (.002 + Math.min(size, .05) * .1) * -up, z = level((a.x + b.x) / 2, (a.y + b.y) / 2) + .00045
      shadow.push(a.x, a.y, z, a.x, a.y - drop, z, b.x, b.y - drop, z, a.x, a.y, z, b.x, b.y - drop, z, b.x, b.y, z)
      suv.push(.5, 1, .5, 0, .5, 0, .5, 1, .5, 0, .5, 1)
    }
  }
  // A run of the edge for each tongue. Most hang from the top and one side, where water has not undercut them.
  const taken = new Set<number>(), side = Math.PI / 2 + (r() - .5) * 1.6
  const wantedTongues = Math.round(Math.min(5, 2 + width * height * 2))
  for (let tries = 0, laid = 0; tries < 60 && laid < wantedTongues; tries++) {
    const count = Math.round(n * (.07 + r() * r() * .22)), first = Math.floor(r() * n)
    const run = Array.from({ length: count }, (_, k) => (first + k) % n)
    const middle = rim[run[count >> 1]]
    if (count < 5 || r() > .2 + .8 * Math.max(0, Math.cos(Math.atan2(middle.y, middle.x) - side))) continue
    if (run.some(i => [-3, 0, 3].some(d => taken.has((i + d + n) % n)))) continue
    const deep = Math.min(width, height) * (.13 + r() * .3)
    const outer = run.map(i => rim[i].clone().multiplyScalar(.996))
    const inner = tornEdge(outer, deep, rim, r)
    if (!inner) continue
    const ring = [...outer, ...inner.slice().reverse()]
    // Two sheets in one plane must not overlap.
    if (inner.some(p => tongues.some(other => within(p.x, p.y, other))) || torn.some(p => within(p.x, p.y, ring))) continue
    run.forEach(i => taken.add(i))
    tongues.push(ring)
    torn.push(...inner)
    const tone = 1.3 + r() * .2, cool = .9 + r() * .16
    // Its free edge stands a little off the render.
    const free = new Set(inner), high = (p: T.Vector2) => level(p.x, p.y) + .0007 + (free.has(p) ? .0004 : 0)
    const face: number[] = [], sides: number[] = [], tones: number[] = [], light: number[] = []
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(ring.slice(), [])) {
      const a = ring[i], b = ring[j], c = ring[k]
      const turned = (b.x - a.x) * (c.y - a.y) < (b.y - a.y) * (c.x - a.x)
      for (const p of turned ? [a, c, b] : [a, b, c]) face.push(p.x, p.y, high(p))
    }
    // The sheet lies flat, so no fold shows where its triangles meet.
    position.push(...face)
    for (let v = 0; v < face.length / 3; v++) {
      normal.push(0, 0, 1)
      colour.push(tone, tone * (.93 + cool * .08), tone * cool * 1.06)
    }
    for (let k = 0; k < inner.length - 1; k++) {
      const a = inner[k + 1], b = inner[k]
      fracture(a, b, high(a), high(b), tone, deep * .5, sides, light)
    }
    add(sides, light, .9)
    sheets.push(...face)
    // Scales break off along the torn edge.
    for (let k = 3; k < inner.length - 3; k += 7) flakes.push({ x: inner[k].x, y: inner[k].y, size: .008 })
    laid++
  }
  // These only mark where scales may gather; they take up no room of their own.
  const seats = flakes.splice(0)
  const scale = (x: number, y: number, ring: T.Vector2[], tone: number) => {
    const size = Math.max(...ring.map(p => Math.hypot(p.x - x, p.y - y)))
    flakes.push({ x, y, size })
    const lift = r() * Math.PI * 2
    const high = (p: T.Vector2) => level(p.x, p.y) + .0007 + .0004 * Math.max(0, ((p.x - x) * Math.cos(lift) + (p.y - y) * Math.sin(lift)) / size)
    const centre = new T.Vector2(x, y), half = ring.map(p => p.clone().lerp(centre, .5))
    const face: number[] = [], sides: number[] = [], tones: number[] = [], light: number[] = []
    const corner = (p: T.Vector2) => face.push(p.x, p.y, high(p))
    for (let k = 0; k < ring.length; k++) {
      const j = (k + 1) % ring.length, a = ring[k], b = ring[j]
      for (const p of [centre, half[k], half[j], half[k], a, b, half[k], b, half[j]]) corner(p)
      for (let v = 0; v < 9; v++) tones.push(tone)
      fracture(a, b, high(a), high(b), tone, size, sides, light)
    }
    add(face, tones, 1)
    add(sides, light, .9)
    return face
  }
  const wanted = flakes.length + Math.min(34, Math.round(6 + width * height * 26))
  for (let tries = 0; tries < 500 && flakes.length < wanted; tries++) {
    // Most lie where a sheet or the edge broke up.
    const by = r() < .65 && seats.length ? seats[Math.floor(r() * seats.length)] : undefined
    const turn = r() * Math.PI * 2, near = rim[Math.floor(r() * n)], deep = .4 + Math.sqrt(r()) * .55
    const x = by ? by.x + Math.cos(turn) * by.size * (1.05 + r() * .5) : near.x * deep
    const y = by ? by.y + Math.sin(turn) * by.size * (1.05 + r() * .5) : near.y * deep
    const size = (.004 + r() * r() * .022) * small
    const lean = r() * Math.PI, long = 1 + r() * .7, points = 6 + Math.floor(r() * 5)
    const ring = Array.from({ length: points }, (_, k) => {
      const a = (k + (r() - .5) * .7) / points * Math.PI * 2, d = size * (.4 + r() * .6)
      return new T.Vector2(Math.cos(a) * d * long / 1.35, Math.sin(a) * d / long).rotateAround(new T.Vector2(), lean).add(new T.Vector2(x, y))
    })
    if (!free(x, y, size * 1.3) || ring.some(p => !within(p.x, p.y, rim))) continue
    sheets.push(...scale(x, y, ring, 1.15 + r() * .35))
  }
  // Coarse sand and stone chips stand out of the bare render and catch the light.
  const stones = Math.round(Math.min(520, width * height * 520))
  const grains: [number, number, number][] = []
  for (let tries = 0; grains.length < stones && tries < stones * 3; tries++) {
    const x = (r() - .5) * width, y = (r() - .5) * height, size = .0015 + r() * r() * r() * .006
    if (!within(x / .95, y / .95, rim) || !free(x, y, size * 1.2) || grains.some(([gx, gy, gs]) => Math.hypot(gx - x, gy - y) < (gs + size) * 1.2)) continue
    grains.push([x, y, size])
    // Kept under the cracks, which run between and over them.
    const spin = r() * 7, z = level(x, y) + .00035, tip = [x, y, z + .0002]
    // Extra corners use their own seed so the stone layout and cracks stay put.
    const chip = random(seed + grains.length * 73)
    const corners = flush && size > .002 ? 4 + Math.floor(chip() * 3) : 3
    const foot = Array.from({ length: corners }, (_, k) => {
      const roll = k < 3 ? r : chip
      const a = corners === 3 ? spin + k * 2.1 + (roll() - .5) * .8 : spin + (k + roll() * .45) * Math.PI * 2 / corners
      const d = size * (corners === 3 ? .6 + roll() * .6 : .45 + roll() * .64)
      return [x + Math.cos(a) * d, y + Math.sin(a) * d, z]
    })
    const tone = .62 + r() * .48
    if (corners > 3) tip[2] = z + .00008 + chip() * .00012
    for (let k = 0; k < foot.length; k++) {
      const a = foot[k], b = foot[(k + 1) % foot.length]
      // The face of the stone turned up is pale, the one turned down dark.
      const up = (a[0] - b[0]) / Math.hypot(a[0] - b[0], a[1] - b[1])
      const lit = tone * (1 + (flush ? .23 * up : .4 * Math.sin(spin + k * 2.1 + 1.05)))
      add([...a, ...b, ...tip], [lit, lit, lit], .94)
    }
  }
  // One picture runs over face and break at true scale.
  const dx = r(), dy = r(), uv: number[] = []
  for (let i = 0; i < position.length; i += 3) uv.push(position[i] / 1.1 + dx, position[i + 1] / 1.1 + dy)
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  body.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  const mesh = new T.Mesh(body, new T.MeshStandardMaterial({ map: paintedMap(kind, 'color'), normalMap: paintedMap(kind, 'normal'),
    roughnessMap: paintedMap(kind, 'rough'), color: tint, roughness: 1, vertexColors: true }))

  // The years have marked the sheets of limewash as much as the render between them.
  const film = flat([...Array.from(top.attributes.position.array), ...sheets.map((v, i) => i % 3 === 2 ? v - .00012 : v)])
  const spot = film.attributes.position, fuv: number[] = []
  for (let i = 0; i < spot.count; i++) fuv.push(spot.getX(i) / width + .5, spot.getY(i) / height + .5)
  film.setAttribute('uv', new T.Float32BufferAttribute(fuv, 2))
  film.translate(0, 0, .0003)
  // The tide stands about half a metre up the wall. Give its place as a share of the skin, from the top down.
  const tide = centre === undefined ? .7 : (centre + height / 2 - .55) / height
  const map = weathered(seed, tide, width, height, flush)
  if (flush) map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  mesh.add(new T.Mesh(film, new T.MeshStandardMaterial({ map, transparent: true, roughness: .95, depthWrite: false })))

  // The shadow lies close round the edge and falls further below it.
  const cast = foot.map((_, i) => {
    const under = Math.max(0, -rise[i])
    if (flush) return out(i, widths[i] * 1.1 + .002 + under * .006, -.0002)
    const [x, y] = out(i, widths[i] + (.004 + under * .012) * small, 0)
    return [x, y - under * .012 * small, .0005]
  })
  const start = flush ? foot.map(([x, y]) => [x, y, -.0002]) : rim.map((_, i) => out(i, widths[i] * .5, .0005))
  band(start, cast, (ring, i) => {
    shadow.push(...(ring ? cast : start)[i])
    suv.push(.5, 1 - ring)
  })
  mesh.add(new T.Mesh(flat(shadow, suv), edgeShadow()))

  // Hairline cracks run in from the broken edge, forking as they thin.
  const lines: number[] = [], lips: number[] = []
  const inside = (x: number, y: number) => within(x / .97, y / .97, rim) && !covered(x, y, 0) && !flakes.some(f => Math.hypot(f.x - x, f.y - y) < f.size)
  const crack = (x: number, y: number, angle: number, length: number, thick: number) => {
    const heading = angle
    let w0 = thick
    for (let i = 0; i < 26; i++) {
      // Short uneven steps: a split goes round each grain of sand, and opens and closes on its way.
      angle += (r() - .5) * 2 + (heading - angle) * .5
      const long = length / 26 * (.5 + r())
      const nx = x + Math.cos(angle) * long, ny = y + Math.sin(angle) * long
      if (!inside(nx, ny)) break
      const w = w0, next = thick * (1 - (i + 1) / 27) * (.45 + r() * .8), ox = -Math.sin(angle) * w, oy = Math.cos(angle) * w
      const z = level(x, y) + .0006, nz = level(nx, ny) + .0006
      // Both ends of a step share their width, so the split stays one unbroken line.
      const fx = -Math.sin(angle) * next, fy = Math.cos(angle) * next
      lines.push(x - ox, y - oy, z, nx - fx, ny - fy, nz, nx + fx, ny + fy, nz, x - ox, y - oy, z, nx + fx, ny + fy, nz, x + ox, y + oy, z)
      w0 = next
      // The lower lip of the split faces up and catches the light.
      const d = w * 1.9 + .0003, under = z - .00005, last = nz - .00005
      lips.push(x - ox, y - oy - d, under, nx - ox, ny - oy - d, last, nx + ox, ny + oy - d, last, x - ox, y - oy - d, under, nx + ox, ny + oy - d, last, x + ox, y + oy - d, under)
      x = nx; y = ny
      if (i === 11 && thick > .0008 * small) crack(x, y, angle + (r() < .5 ? .9 : -.9), length * .45, thick * .55)
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = rim[Math.floor(r() * n)]
    crack(a.x * .95, a.y * .95, Math.atan2(-a.y, -a.x) + (r() - .5), Math.min(width, height) * (.3 + r() * .4), .0016 * small)
  }
  mesh.add(new T.Mesh(flat(lines), new T.MeshBasicMaterial({ color: '#1b150e', transparent: true, opacity: .6, depthWrite: false, side: T.DoubleSide })))
  mesh.add(new T.Mesh(flat(lips), new T.MeshBasicMaterial({ color: '#e6dcc4', transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide })))
  mesh.userData.rim = flush ? foot.map(([x, y]) => new T.Vector2(x, y)) : rim
  return mesh
}

// U28 describes damp lower plaster. Let moisture follow pores in the render, leaving
// broken salt deposits just above the wettest part. Distances are in metres.
function wickStain(c: CanvasRenderingContext2D, seed: number, width: number, height: number, tide: number) {
  const { width: w, height: h } = c.canvas
  const start = Math.max(0, Math.floor((tide - .21 / height) * h))
  const film = c.getImageData(0, start, w, h - start)
  const pixels = film.data
  const salt = [228, 222, 202], damp = [54, 45, 31]
  for (let x = 0; x < w; x++) {
    const u = x * width / w, rise = dampRise(u, seed)
    for (let y = start; y < h; y++) {
      const v = y * height / h
      const pore = fbm(u, v, 53, 35, seed + 23, 3)
      const grit = hash(x, y, seed)
      const depth = v - tide * height + rise + (pore - .5) * .038 + (grit - .5) * .008
      const soak = fbm(u, v, 16, 6, seed + 41, 3)
      const wet = smooth(-.05, .014, depth) * (.12 + .4 * soak + .08 * grit)
      const band = 1 - smooth(.002, .014 + .045 * soak, Math.abs(depth + .009))
      const crust = band * smooth(.38, .77, pore * .7 + grit * .3) * (.22 + .57 * soak)
      // Composite both into the existing weathering film so no extra surface sits over the flakes.
      const i = ((y - start) * w + x) * 4
      const base = pixels[i + 3] / 255 * (1 - wet) * (1 - crust)
      const stain = wet * (1 - crust), alpha = base + stain + crust
      if (alpha === 0) continue
      for (let k = 0; k < 3; k++) pixels[i + k] = (pixels[i + k] * base + damp[k] * stain + salt[k] * crust) / alpha
      pixels[i + 3] = alpha * 255
    }
  }
  c.putImageData(film, 0, start)
}

// The unevenness of a hand-laid coat, lit from above: hollows and swells, the ridge each pass of the trowel
// left along its edge, and coarse sand. 'pixel' is the size of one pixel in metres.
function relief(seed: number, w: number, h: number, pixel: number) {
  const r = random(seed + 9), rise = new Float32Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x * pixel, v = y * pixel
    rise[y * w + x] = (fbm(u, v, 8, 8, seed, 3) - .5) * .009 + (fbm(u, v, 90, 90, seed + 3, 2) - .5) * .0014
  }
  // One hand laid them, so the passes lean much the same way, nearer level than upright.
  const hand = (r() - .5) * 1.2
  for (let k = Math.round(w * h * pixel * pixel * 22) + 2; k > 0; k--) {
    const cx = r() * w, cy = r() * h, lean = hand + (r() - .5) * .6
    const long = (.05 + r() * .09) / pixel, broad = (.018 + r() * .025) / pixel, lift = .0007 + r() * .0009
    const cos = Math.cos(lean), sin = Math.sin(lean), reach = Math.ceil(long + broad)
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(h, cy + reach); y++)
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(w, cx + reach); x++) {
        const along = ((x - cx) * cos + (y - cy) * sin) / long, across = (-(x - cx) * sin + (y - cy) * cos) / broad
        if (Math.abs(along) >= 1 || across <= -1 || across >= 1.25) continue
        // Rises gently to the trailing edge, then rolls off over a centimetre or two. The ends fade out.
        const ragged = across + (fbm(x * pixel, y * pixel, 45, 45, seed + 7, 2) - .5) * .25
        rise[y * w + x] += lift * smooth(-1, .55, ragged) * (1 - smooth(.55, 1.25, ragged)) * (1 - along * along)
      }
  }
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const c = surface.getContext('2d')!, picture = c.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y * w + x
    // Positive where the face turns up to the light: the height falls towards the top of the picture's row.
    const slope = (rise[at + (y < h - 1 ? w : 0)] - rise[at - (y ? w : 0)]) / (pixel * 2)
    const side = (rise[at + (x < w - 1 ? 1 : 0)] - rise[at - (x ? 1 : 0)]) / (pixel * 2)
    const light = Math.max(-1, Math.min(1, slope * 2.2 + side * .7))
    picture.data.set(light > 0 ? [242, 234, 214, light * 105] : [24, 18, 11, -light * 150], at * 4)
  }
  c.putImageData(picture, 0, 0)
  return surface
}

// What years do to a skin: soot, paint flaked to a grey undercoat, pits, and damp climbing from the floor.
// 'tide' is where the damp stops, from 0 at the top of the skin to 1 at its foot; past 1 the skin is clear of it.
function weathered(seed: number, tide: number, width: number, height: number, passage: boolean) {
  // The canvas keeps the skin's own proportions, so grit and pits stay round.
  const w = Math.round(Math.min(512, Math.max(128, width * 440))), h = Math.round(Math.min(640, Math.max(128, height * 440)))
  return canvasMap(w, h, c => {
    const r = random(seed + 5), much = w * h / 82000
    const blot = (x: number, y: number, size: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + tone + ')')
      g.addColorStop(1, 'rgba(' + tone.replace(/[^,]+$/, '0') + ')')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // A stain has no round edge: it is many small soakings run together, longer than it is wide.
    const cloud = (x: number, y: number, size: number, tone: string) => {
      for (let k = 0; k < 9; k++) blot(x + (r() - .5) * size * 1.4, y + (r() - .5) * size * 2.2, size * (.16 + r() * r() * .6), tone)
    }
    for (let i = 0; i < 34; i++) cloud(r() * w, r() * h, 14 + r() * 62, i % 3 ? '74,56,32,.17' : '226,214,188,.11')
    // Worked at half size to keep loading short, and smoothed up to the skin's.
    c.drawImage(relief(seed, w >> 1, h >> 1, width / (w >> 1)), 0, 0, w, h)
    // Sand in the render.
    for (let i = 0; i < 5200 * much; i++) {
      c.fillStyle = i % 5 < 3 ? 'rgba(34,26,16,' + (.12 + r() * .3) + ')' : 'rgba(240,232,212,' + (.1 + r() * .24) + ')'
      const x = r() * w, y = r() * h, sx = .6 + r() * r() * 2.4, sy = .6 + r() * r() * 2
      if (passage) {
        c.beginPath()
        c.ellipse(x, y, sx * .47, sy * .42, i * 2.4, 0, Math.PI * 2)
        c.fill()
      } else c.fillRect(x, y, sx, sy)
    }
    const line = Math.max(0, tide) * h
    if (passage && tide < 1 + .15 / height) {
      wickStain(c, seed, width, height, tide)
    } else if (line < h) {
      const edge = (x: number) => line - dampRise(x * width / w, seed) * h / height
      // The damp fills everything below its ragged line.
      c.fillStyle = 'rgba(70,50,28,.26)'
      c.beginPath()
      c.moveTo(0, h)
      for (let x = 0; x <= w + 2; x += 2) c.lineTo(x, edge(x))
      c.lineTo(w, h)
      c.fill()
      for (let i = 0; i < 18; i++) cloud(r() * w, line + 20 + r() * (h - line), 16 + r() * 36, '62,44,22,.2')
      // Salt furs the line where the damp dries out, in soft clumps.
      for (let i = 0; i < 420 * w / 256; i++) {
        const x = r() * w
        blot(x, edge(x) - r() * r() * 24 + r() * 4, .8 + r() * r() * r() * 7, '226,220,204,' + (.1 + r() * .3).toFixed(2))
      }
    }
    // Blow holes and old nail holes: uneven, with the light caught on the lower lip.
    for (let i = 0; i < 22 * much; i++) {
      const x = r() * w, y = r() * h, size = .7 + r() * r() * r() * 4, squash = .5 + r() * .5, lean = r() * 3
      for (const [dy, colour] of [[size * .5, 'rgba(236,228,208,.4)'], [0, 'rgba(28,20,12,.8)']] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.ellipse(x, y + dy, size, size * squash, lean, 0, 7)
        c.fill()
      }
    }
  })
}

// Zinc gone to rust: brown blooms, runs below the nail lines and a corroded foot.
function rustedZinc(seed: number) {
  return canvasMap(512, 384, c => {
    const r = random(seed)
    c.fillStyle = '#8b8d86'
    c.fillRect(0, 0, 512, 384)
    const bloom = (x: number, y: number, s: number, tone: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(' + tone + ',.85)')
      g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 130; i++) bloom(r() * 512, r() * 384, 8 + r() * 46, i % 3 ? '124,66,32' : '74,42,26')
    for (let i = 0; i < 70; i++) bloom(r() * 512, 384 - r() * r() * 150, 18 + r() * 44, '92,48,24')
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = i % 2 ? 18 : 190 + r() * 180
      c.fillStyle = 'rgba(96,50,22,' + (.2 + r() * .35) + ')'
      c.fillRect(x, y, 1 + r() * 5, 20 + r() * 110)
    }
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = i % 3 ? 'rgba(52,28,14,.6)' : 'rgba(196,140,92,.5)'
      c.fillRect(r() * 512, r() * 384, 1 + r() * 2.5, 1 + r() * 2.5)
    }
  })
}

// A nailed-up piece of corrugated sheet covering a hole, one corner sprung away from the wall.
export function tinSheet(width: number, height: number, seed: number) {
  const r = random(seed), pitch = .076, wave = .008
  const sheet = new T.PlaneGeometry(width, height, Math.round(width / pitch) * 8, 10)
  const position = sheet.attributes.position
  const sprung = r() < .5 ? -1 : 1
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    const corner = Math.max(0, 1 - Math.hypot(x - sprung * width / 2, y + height / 2) / .3)
    // The snips that cut it left an uneven top and bottom.
    if (Math.abs(y) > height / 2 - .001) position.setY(i, y + Math.sin(x * 23 + seed) * .006 + Math.sin(x * 7) * .008)
    position.setZ(i, wave + .002 + wave * Math.cos(x / pitch * Math.PI * 2) + corner ** 2 * .045)
  }
  sheet.computeVertexNormals()
  // Baked into colour so the ridges read under flat lane light.
  const shade: number[] = []
  for (let i = 0; i < position.count; i++) {
    const phase = position.getX(i) / pitch * Math.PI * 2
    const tone = .74 + .26 * Math.cos(phase) - .14 * Math.sin(phase)
    shade.push(tone, tone, tone)
  }
  sheet.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  const mesh = new T.Mesh(sheet, new T.MeshStandardMaterial({ map: rustedZinc(seed), vertexColors: true,
    metalness: .35, roughness: .62, side: T.DoubleSide }))
  const nail = new T.CylinderGeometry(.008, .01, .006, 10).rotateX(Math.PI / 2)
  const head = new T.MeshStandardMaterial({ color: '#4a3326', metalness: .5, roughness: .55 })
  const across = Math.floor((width - .06) / (pitch * 3))
  for (const y of [height / 2 - .045, -height / 2 + .05])
    for (let i = 0; i <= across; i++) {
      const x = (Math.round((i - across / 2) * 3)) * pitch
      if (y < 0 && Math.abs(x - sprung * width / 2) < .2) continue
      const stud = new T.Mesh(nail, head)
      stud.position.set(x, y + (r() - .5) * .012, wave * 2 + .004)
      mesh.add(stud)
    }
  const shadow = new T.Mesh(new T.PlaneGeometry(width, .035),
    new T.MeshBasicMaterial({ color: '#0d0a07', transparent: true, opacity: .42, depthWrite: false }))
  shadow.position.set(.012, -height / 2 - .014, .001)
  mesh.add(shadow)
  mesh.rotation.z = (r() - .5) * .05
  return mesh
}
