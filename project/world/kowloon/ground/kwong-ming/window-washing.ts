import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The 7/F stair window of Mei's building, seen with its washing. Opening z -3.6 to -2.7, y 20.2 to 21.3, wall face
// x -1.45. Its bars stand at x -1.52 (radius .011) with flat rails in front, the middle one at y 20.75 and
// x -1.509 to -1.503 (mei-building/build.ts). The frame, hinges, sill nose, stain and washing are inferred.
const opening = { south: -3.6, north: -2.7, sill: 20.2, head: 21.3 }
const rail = { x: -1.517, y: 20.75 }
const frameX = -1.575

type Add = (geometry: T.BufferGeometry, material: T.Material) => void

// A sheet of points, rows by columns, joined into triangles. Points are asked for in metres.
function skin(rows: number, cols: number, point: (j: number, i: number) => number[], uv: (j: number, i: number) => number[]) {
  const position: number[] = [], uvs: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    position.push(...point(j, i))
    uvs.push(...uv(j, i))
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + cols + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// A straight length of one cross-section between two end rings, with flat faces and closed ends.
function prism(from: T.Vector3[], to: T.Vector3[]) {
  const position: number[] = [], uv: number[] = []
  const push = (p: T.Vector3, u: number, v: number) => { position.push(p.x, p.y, p.z); uv.push(u, v) }
  const length = from[0].distanceTo(to[0])
  let around = 0
  for (let k = 0; k < from.length; k++) {
    const n = (k + 1) % from.length, wide = from[k].distanceTo(from[n])
    const v = around / .11, w = (around += wide) / .11
    push(from[k], 0, v); push(from[n], 0, w); push(to[k], length / .5, v)
    push(to[k], length / .5, v); push(from[n], 0, w); push(to[n], length / .5, w)
  }
  const flat = from.map(p => new T.Vector2(p.distanceTo(from[0]), 0))
  // The sections are near enough convex for a fan to close them.
  for (let k = 1; k < flat.length - 1; k++) {
    for (const i of [0, k + 1, k]) push(from[i], flat[i].x / .5, 0)
    for (const i of [0, k, k + 1]) push(to[i], flat[i].x / .5, 0)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

// Frame section: how far in from the reveal, and how far toward the lane. The lane side steps down to a
// glazing rebate (the panes are long gone) and the arrises are eased.
const section = [[.002, -.015], [.004, -.017], [.04, -.017], [.044, -.013], [.044, .004], [.041, .007], [.033, .008],
  [.03, .011], [.029, .015], [.027, .017], [.005, .017], [.002, .014]]

function frame(add: Add, timber: T.Material, iron: T.Material, flake: T.Material) {
  const { south, north, sill, head } = opening
  // Each corner as [z, y, step in z, step in y]. Members stop a hair short of the mitre, so the joint shows.
  const corners = [[south, sill, 1, 1], [north, sill, -1, 1], [north, head, -1, -1], [south, head, 1, -1]]
  for (let side = 0; side < 4; side++) {
    const a = corners[side], b = corners[(side + 1) % 4], along = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]
    const ring = (c: number[], way: number) => section.map(([u, d]) =>
      new T.Vector3(frameX + d, c[1] + c[3] * u + along[1] * way * .0004, c[0] + c[2] * u + along[0] * way * .0004))
    add(prism(ring(a, 1), ring(b, -1)), timber)
  }
  // The meeting post, a touch shallower than the frame it is let into.
  const post = (y: number) => [[-.015, -.015], [.015, -.015], [.015, .01], [.009, .015], [-.009, .015], [-.015, .01]]
    .map(([u, d]) => new T.Vector3(frameX + d, y, -3.055 + u))
  add(prism(post(sill + .0444), post(head - .0444)), timber)
  // Two rusty butt hinges left on the south jamb, where a casement once hung.
  const face = frameX + .017
  for (const y of [20.42, 21.08]) {
    add(new T.BoxGeometry(.0018, .075, .022).translate(face + .0012, y, -3.583), iron)
    for (const k of [-1, 0, 1]) {
      add(new T.CylinderGeometry(.0038, .0038, .0235, 10).translate(face + .0042, y + k * .0245, -3.568), iron)
      add(new T.CylinderGeometry(.003, .0036, .0016, 8).rotateZ(-Math.PI / 2).translate(face + .0032, y + k * .025, -3.584 + (k ? .003 : -.003)), iron)
    }
  }
  // Paint curling off the lower members, where rain blows in.
  const r = random(6231)
  for (let n = 0; n < 46; n++) {
    const low = n < 30
    const z = low ? south + .04 + r() * .82 : (n % 2 ? south + .011 + r() * .01 : north - .021 + r() * .01)
    const y = low ? sill + .011 + r() * .011 : sill + .04 + r() ** 2 * .5
    // None under the hinge plates.
    if (z < south + .03 && [20.42, 21.08].some(at => Math.abs(y - at) < .048)) continue
    const size = .0025 + r() * .0045, turn = r() * 6.3, lift = .0008 + r() * .0028
    const rim = Array.from({ length: 6 }, (_, k) => {
      const a = turn + k / 6 * Math.PI * 2, far = size * (.45 + r() * .7)
      return [Math.sin(a) * far, Math.cos(a) * far * .7]
    })
    add(skin(1, 6, (j, i) => {
      const [dz, dy] = rim[i % 6], out = j ? Math.max(0, -dy / size) * lift : 0
      return [face + .0007 + out, y + dy * j, z + dz * j]
    }, (j, i) => [rim[i % 6][0] * 2 * j + .5, rim[i % 6][1] * 6 * j + .5]), flake)
  }
}

// The concrete sill noses out past the render: a weathered top, a knocked front arris and a drip groove under it.
function sillNose(add: Add, stone: T.Material) {
  const r = random(6257)
  const profile = [[0, 0], [.02, .002], [.022, .011], [.029, .012], [.031, .004], [.045, .009], [.052, .016],
    [.052, .044], [.047, .051], [.03, .056], [0, .066]]
  const steps = 56, from = -3.64, long = .98
  const knocks = Array.from({ length: steps + 1 }, () => r() < .14 ? .004 + r() * .009 : r() * .0018)
  const ring = (j: number) => profile.map(([x, y], k) => {
    const edge = k === 7 || k === 8 ? knocks[j] : k === 6 ? knocks[(j + 23) % steps] * .5 : 0
    return new T.Vector3(-1.441 + Math.max(0, x - edge), 20.15 + y - (k === 8 ? edge * .6 : 0), from + j * long / steps)
  })
  const rings = Array.from({ length: steps + 1 }, (_, j) => ring(j))
  let around = 0
  for (let k = 0; k < profile.length; k++) {
    const n = (k + 1) % profile.length, wide = rings[0][k].distanceTo(rings[0][n])
    const v = around, w = (around += wide)
    add(skin(steps, 1, (j, i) => rings[j][i ? n : k].toArray(), (j, i) => [j * long / steps, i ? w : v]), stone)
  }
  // The two sawn ends.
  for (const [end, turn] of [[0, 1], [steps, -1]]) {
    const points = rings[end]
    const faces = T.ShapeUtils.triangulateShape(profile.map(([x, y]) => new T.Vector2(x, y)), [])
    const geometry = new T.BufferGeometry().setFromPoints(faces.flatMap(f => {
      const [a, b, c] = f.map(i => points[i])
      const facing = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).z
      return facing * turn < 0 ? [a, b, c] : [a, c, b]
    }))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: geometry.attributes.position.count },
      (_, i) => [geometry.attributes.position.getX(i), geometry.attributes.position.getY(i)]).flat(), 2))
    geometry.computeVertexNormals()
    add(geometry, stone)
  }
}

// The line a thing takes over the middle rail: up behind, round the top and down in front.
// Gives the place [x, y], the direction of travel and how far along the line the fold ends.
function over(back: number, around: number, rise: number) {
  // A squared-off curve, so the cloth clears the corners of the flat rail.
  const arc = Array.from({ length: 41 }, (_, k) => {
    const a = Math.PI * (1 - k / 40), c = Math.cos(a)
    return new T.Vector2(around * Math.sign(c) * Math.abs(c) ** .55, rise * Math.abs(Math.sin(a)) ** .55)
  })
  const lengths = [0]
  for (let k = 1; k < arc.length; k++) lengths.push(lengths[k - 1] + arc[k].distanceTo(arc[k - 1]))
  const turn = lengths[40]
  const at = (s: number) => {
    if (s <= back) return new T.Vector2(-around, s - back)
    if (s >= back + turn) return new T.Vector2(around, back + turn - s)
    const d = s - back, k = Math.max(1, lengths.findIndex(l => l >= d))
    return arc[k - 1].clone().lerp(arc[k], (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1]))
  }
  // The normal points away from the rail.
  const normal = (s: number) => {
    const t = at(s + .001).sub(at(s - .001)).normalize()
    return new T.Vector2(-t.y, t.x)
  }
  return { at, normal, turn }
}

// A thin cotton face cloth, hung askew: drawn in where it crosses the rail, falling into two soft pleats,
// with thicker hems and loose threads at both ends.
function faceCloth(add: Add, material: T.Material, thread: T.Material) {
  const back = .2, front = .37, wide = .136, z = -3.225
  const line = over(back, .019, .0175), total = back + line.turn + front
  const rows = 104, cols = 28
  // The front hem has one corner flipped back on itself, as wet cloth dries when it is flung over a rail.
  const corner = .056, clear = .0062
  const place = (s: number, u: number, layer: number) => {
    const past = Math.max(0, corner - (total - s) - (u + .5) * wide)
    if (past > 0) {
      // Fold across the diagonal: the tip comes back over the cloth, standing just clear of it.
      const turnedS = s - past, turnedU = u + past / wide, over = Math.min(1, past / .007)
      const p = flat(turnedS, turnedU, over > .5 ? -layer : layer)
      const n = line.normal(turnedS), up = clear * Math.sin(over * Math.PI / 2) + .004 * (past / corner) ** 2
      return [p[0] + n.x * up, p[1] + n.y * up, p[2]]
    }
    return flat(s, u, layer)
  }
  const flat = (s: number, u: number, layer: number) => {
    const behind = s < back, hang = behind ? (back - s) / back : Math.max(0, s - back - line.turn) / front
    const free = T.MathUtils.smoothstep(hang, 0, .3), p = line.at(s), n = line.normal(s)
    const pleat = free * (behind ? .0045 : .0085) * (1 + Math.cos(u * 10.5 + (behind ? 2.2 : .4) + hang * 2.4))
    const curl = free * (behind ? .006 : .02) * Math.max(0, (behind ? -u : u) - .28)
    const crease = .0007 * (2 + Math.sin(u * 31 + s * 75) * Math.sin(s * 128 - u * 17) + Math.sin(s * 310 + u * 9) * .6)
    const hem = Math.min(s, total - s) < .012 || Math.abs(u) > .455
    const half = (hem ? .0021 : .0013) * (Math.abs(u) > .49 ? .5 : 1)
    const out = pleat + curl + (hang > 0 ? crease : 0) + half * layer
    const width = wide * (.9 + .14 * free - .05 * Math.sin(Math.PI * Math.min(1, hang * 1.1)))
    const edge = free * .0028 * Math.sin(hang * (u < 0 ? 11 : 8) + (u < 0 ? 1 : 3))
    const slack = -hang * hang * (.02 * u + .004 * Math.sin(u * 13 + 1))
    return [rail.x + p.x + n.x * out, rail.y + p.y + n.y * out + slack, z + u * width + edge * Math.abs(u) * 2 + .004 * hang]
  }
  const s = (j: number) => total * j / rows
  for (const layer of [1, -1]) add(skin(rows, cols,
    (j, i) => place(s(j), (layer > 0 ? i : cols - i) / cols - .5, layer),
    (j, i) => [(layer > 0 ? i : cols - i) / cols, j / rows]), material)
  // Close the sides and hems.
  for (const side of [-.5, .5]) add(skin(rows, 1, (j, i) => place(s(j), side, (i ? 1 : -1) * Math.sign(side)),
    (j, i) => [side + .5 - i * .02 * Math.sign(side), j / rows]), material)
  for (const end of [0, total]) add(skin(cols, 1, (j, i) => place(end, j / cols - .5, (i ? -1 : 1) * (end ? 1 : -1)),
    (j, i) => [j / cols, end / total - i * .004 * (end ? 1 : -1)]), material)
  const r = random(6287), loose: T.BufferGeometry[] = []
  for (const end of [0, total]) for (let n = 0; n < 34; n++) {
    const u = r() * .96 - .48, a = new T.Vector3(...place(end, u, 0))
    const long = .003 + r() ** 3 * .016, drift = (r() - .5) * .006
    // None on the turned corner, where they would hang through the cloth under it.
    if (end && (u + .5) * wide < corner) continue
    const curve = new T.CatmullRomCurve3([a, a.clone().add(new T.Vector3(0, -long * .5, drift * .3)),
      a.clone().add(new T.Vector3(end ? .0008 : -.0008, -long, drift))])
    loose.push(new T.TubeGeometry(curve, 5, .00032, 3))
  }
  add(mergeGeometries(loose)!, thread)
}

// One ribbed sock over the rail: cuff behind, leg down the front, a heel pocket, and the foot turned to a rounded toe.
function sock(add: Add, material: T.Material, fuzz: T.Material) {
  const back = .095, leg = .165, bend = .045, foot = .08, z = -2.885
  const line = over(back, .021, .019), start = back + line.turn, total = start + leg + bend + foot
  const step = .0025, turned = (s: number) => .95 * T.MathUtils.smoothstep(s, start + leg, start + leg + bend)
  // The foot swings sideways along the window.
  const trail = [new T.Vector2(0, 0)]
  for (let s = step; s <= total - start + step; s += step) {
    const a = turned(start + s - step / 2)
    trail.push(trail[trail.length - 1].clone().add(new T.Vector2(Math.sin(a) * step, -Math.cos(a) * step)))
  }
  const centre = (s: number) => {
    const p = line.at(Math.min(s, start))
    if (s <= start) return new T.Vector3(rail.x + p.x, rail.y + p.y, z + .003 * Math.sin((start - s) * 30))
    const k = (s - start) / step, i = Math.min(trail.length - 2, Math.floor(k)), q = trail[i].clone().lerp(trail[i + 1], k - i)
    return new T.Vector3(rail.x + p.x, rail.y + q.y, z + q.x)
  }
  const around = 80
  const ring = (s: number, scale: number, i: number) => {
    const n2 = line.normal(s), n = new T.Vector3(n2.x, n2.y, 0)
    const t = centre(s + .002).sub(centre(Math.max(0, s - .002))).normalize()
    const w = t.clone().cross(n).normalize()
    const a = i / around * Math.PI * 2, c = Math.cos(a), d = Math.sin(a)
    const toe = Math.max(0, (s - (total - .034)) / .034), shut = Math.sqrt(Math.max(0, 1 - toe ** 2.4))
    const heel = Math.exp(-(((s - start - leg - bend * .45) / .022) ** 2))
    const ankle = Math.exp(-(((s - start - leg * .86) / .04) ** 2))
    let across = .0255 - .0038 * ankle + .0012 * Math.sin(s * 47) + .001 * T.MathUtils.smoothstep(s, start + leg + bend, total)
    across *= c < 0 ? 1 + .34 * heel : 1 - .1 * heel
    const sole = T.MathUtils.smoothstep(s, start + leg + bend * .5, start + leg + bend + .02)
    let thick = .0042 + .0018 * Math.max(0, 1 - s / .03) + .0012 * heel - .0012 * sole
    // Worn elastic: the leg has slumped into uneven rolls above the heel, and neither edge runs straight.
    const slouch = Math.exp(-(((s - start - leg * .8) / .03) ** 2))
    // The folds slant and fade round the leg, so no two sides match.
    const roll = Math.sin(s * 265 + 1.9 * Math.sin(a + .6) + .9 * Math.sin(s * 90))
    across *= 1 + .07 * slouch * roll + (c > 0 ? .055 * Math.sin(s * 61 + 1) : .045 * Math.sin(s * 97 + 4)) * T.MathUtils.smoothstep(s, .03, .09)
    thick += .0015 * slouch * Math.max(0, roll)
    // Ribbing stands up in the cuff and leg and dies out into the plain foot.
    const rib = s < .045 ? .0007 : .0003 * (1 - T.MathUtils.smoothstep(s, start + leg * .7, start + leg))
    const ridge = rib * Math.cos(a * 20)
    // A dry sock keeps the shape of the foot: small dents and a twist down its length.
    const crease = (c > 0 ? .0015 * heel * Math.sin(s * 720) : 0) + .0008 * sole * Math.sin(s * 310 + a * 2)
    // Two layers of knit lie nearly flat, pinched at the folded edges.
    thick *= 1 - .18 * Math.max(0, 1 - Math.abs(c) * 1.8)
    const x = Math.sign(c) * Math.abs(c) ** .85 * (across + ridge) * scale * shut
    const y = Math.sign(d) * Math.abs(d) ** .7 * (thick + ridge + crease) * scale * Math.max(.25, shut)
    return centre(s).addScaledVector(w, x).addScaledVector(n, y).toArray()
  }
  // Rings from just inside the gaping cuff, round its rolled lip and on to the toe.
  const rings: [number, number][] = [[.016, .55], [.007, .68], [.0015, .8], [0, .93]]
  for (let s = .0015; s < total - .034; s += .004) rings.push([s, 1])
  for (let k = 0; k <= 16; k++) rings.push([total - .034 + .034 * Math.sin(k / 16 * Math.PI / 2), 1])
  add(skin(rings.length - 1, around, (j, i) => ring(rings[j][0], rings[j][1], i),
    (j, i) => [i / around, rings[j][0] / total]), material)
  // Fibres standing off both folded edges soften the outline.
  const r = random(6327), fibres: T.BufferGeometry[] = []
  for (let n = 0; n < 170; n++) {
    const i = n % 2 ? 0 : around / 2, s = .004 + r() * (total - .012)
    const root = new T.Vector3(...ring(s, .995, i)), out = root.clone().sub(centre(s)).normalize()
    const tip = root.clone().addScaledVector(out, .0006 + r() ** 2 * .0022)
    tip.y += (r() - .6) * .003
    tip.x += (r() - .5) * .002
    fibres.push(new T.TubeGeometry(new T.LineCurve3(root, tip), 1, .00011, 3))
  }
  add(mergeGeometries(fibres)!, fuzz)
}

// Runs under the sill: heaviest where water leaves its two ends, thin and broken between them.
function stain() {
  const r = random(6299)
  const map = canvasMap(512, 512, c => {
    const damp = c.createLinearGradient(0, 0, 0, 70)
    damp.addColorStop(0, 'rgba(38,28,18,.5)'); damp.addColorStop(1, 'rgba(38,28,18,0)')
    c.fillStyle = damp; c.fillRect(14, 0, 484, 70)
    for (let n = 0; n < 150; n++) {
      const end = n % 5 < 3
      let x = end ? (n % 2 ? 30 : 482) + (r() - .5) * r() * 90 : 20 + r() * 472
      const long = (end ? 90 + r() * 400 : 25 + r() ** 2 * 260), wide = 1 + r() ** 2 * 9
      const tone = n % 4 ? '46,34,22' : '104,54,24', strong = (end ? .2 : .13) * (.6 + r() * .7)
      // One ragged tongue for each run: down one side, back up the other.
      const left: number[][] = [], right: number[][] = []
      for (let y = 0; y <= long; y += 11) {
        const half = wide * (1 - .65 * y / long) * (.4 + r() * .25)
        left.push([x - half, y]); right.unshift([x + half, y])
        x += (r() - .5) * 3.2
      }
      const fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, `rgba(${tone},${strong})`); fade.addColorStop(.5, `rgba(${tone},${strong * .6})`)
      fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade; c.beginPath()
      for (const [px, py] of [...left, ...right]) c.lineTo(px, py)
      c.fill()
    }
    for (let n = 0; n < 900; n++) {
      c.fillStyle = `rgba(30,24,16,${r() * .22})`
      c.fillRect(20 + r() * 470, r() ** 3 * 300, 1 + r() * 3, 1 + r() * 3)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

// Each surface paints its colour and its relief together, so loops, stitches and grain catch the light.
type Paint = (fill: CanvasRenderingContext2D, lift: CanvasRenderingContext2D, r: () => number) => void
function surface(w: number, h: number, seed: number, bumpScale: number, roughness: number, paint: Paint) {
  let bumpMap!: T.CanvasTexture
  // The relief is opened inside the colour's painting, so both canvases are live at once and shrink alike.
  const map = canvasMap(w, h, c => {
    bumpMap = canvasMap(w, h, lift => {
      lift.fillStyle = '#808080'; lift.fillRect(0, 0, w, h)
      paint(c, lift, random(seed))
    })
  })
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale, roughness, side: T.DoubleSide })
}

function blotches(c: CanvasRenderingContext2D, r: () => number, count: number, tone: string, size: number) {
  for (let i = 0; i < count; i++) {
    const x = r() * c.canvas.width, y = r() * c.canvas.height, wide = size * (.3 + r())
    const g = c.createRadialGradient(x, y, 0, x, y, wide)
    g.addColorStop(0, `rgba(${tone},${.05 + r() * .12})`); g.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = g; c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
  }
}

// White cotton gone grey, with a flat-woven band and faded red stripes near each end.
const towelling: Paint = (c, b, r) => {
  c.fillStyle = '#c6c0ae'; c.fillRect(0, 0, 256, 768)
  for (let y = 0; y < 768; y += 4) for (let x = (y % 8) / 2; x < 256; x += 4) {
    const px = x + (r() - .5) * 3.4, py = y + (r() - .5) * 3.4
    c.fillStyle = 'rgba(70,62,48,.13)'; c.fillRect(px, py + 2, 3, 2)
    c.fillStyle = 'rgba(250,245,232,.2)'; c.fillRect(px, py, 2, 2)
    b.fillStyle = '#5c5c5c'; b.fillRect(px, py + 2, 3, 2)
    b.fillStyle = '#c4c4c4'; b.fillRect(px, py, 2.5, 2)
  }
  // Canvas top is the front hem.
  for (const top of [44, 768 - 100]) {
    c.fillStyle = '#c1baa6'; c.fillRect(0, top, 256, 56)
    b.fillStyle = '#6c6c6c'; b.fillRect(0, top, 256, 56)
    for (const [y, h] of [[8, 4], [18, 16], [40, 4]]) { c.fillStyle = '#9a4a40d0'; c.fillRect(0, top + y, 256, h) }
    for (let y = top; y < top + 56; y += 3) {
      c.fillStyle = 'rgba(245,238,220,.2)'; c.fillRect(0, y, 256, 1)
      b.fillStyle = '#909090'; b.fillRect(0, y, 256, 1)
    }
  }
  for (const y of [9, 759]) for (let x = 2; x < 256; x += 7) {
    c.fillStyle = '#6f6857'; c.fillRect(x, y, 4, 2)
    b.fillStyle = '#303030'; b.fillRect(x, y, 4, 2)
  }
  blotches(c, r, 70, '96,80,52', 46)
  // The front hem is still damp.
  const damp = c.createLinearGradient(0, 0, 0, 150)
  damp.addColorStop(0, 'rgba(60,54,42,.24)'); damp.addColorStop(1, 'rgba(60,54,42,0)')
  c.fillStyle = damp; c.fillRect(0, 0, 256, 150)
}

// Machine-knit cotton in columns of V stitches, with a darker heel and toe and a thinning, faded sole.
// Across is round the sock: a quarter is the outer face, a half the heel side. Canvas top is the toe.
const knit: Paint = (c, b, r) => {
  const w = 512, h = 1024, total = .41, row = (metres: number) => h * (1 - metres / total)
  c.fillStyle = '#7d473b'; c.fillRect(0, 0, w, h)
  // The turned-in cuff, heel pocket and toe are knit in a darker yarn.
  c.fillStyle = '#5b332d'
  c.fillRect(0, 0, w, row(total - .038))
  c.fillRect(0, row(.035), w, h - row(.035))
  c.beginPath(); c.ellipse(256, row(.345), 130, (row(0) - row(.03)) * 1.1, 0, 0, Math.PI * 2); c.fill()
  c.lineWidth = 2.2; b.lineWidth = 3.4
  for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 512 / 60) {
    const tone = r()
    for (const side of [-1, 1]) {
      c.strokeStyle = tone < .5 ? `rgba(235,190,160,${.1 + r() * .2})` : `rgba(40,16,10,${.08 + r() * .2})`
      c.beginPath(); c.moveTo(x + 4 + side * 3.2, y); c.lineTo(x + 4 + side * .7, y + 6); c.stroke()
      b.strokeStyle = '#d4d4d4'
      b.beginPath(); b.moveTo(x + 4 + side * 2.8, y); b.lineTo(x + 4 + side * .8, y + 6); b.stroke()
    }
    c.fillStyle = 'rgba(30,10,6,.3)'; c.fillRect(x, y, 1.4, 6)
    b.fillStyle = '#383838'; b.fillRect(x, y, 1.6, 6)
  }
  // A darn on the outer face near the toe: yarn that nearly matches, woven over and under.
  const darn = { x: 128, y: row(.352), wide: 46, tall: 40 }
  for (let y = -darn.tall / 2; y < darn.tall / 2; y += 5) for (let x = -darn.wide / 2; x < darn.wide / 2; x += 6) {
    if ((x / darn.wide) ** 2 + (y / darn.tall) ** 2 > .22 + r() * .05) continue
    const across = (Math.floor(x / 6) + Math.floor(y / 5)) % 2 === 0
    c.fillStyle = across ? '#8d6450' : '#62413a'
    c.fillRect(darn.x + x, darn.y + y, across ? 7 : 3, across ? 3 : 7)
    b.fillStyle = across ? '#e0e0e0' : '#a8a8a8'
    b.fillRect(darn.x + x, darn.y + y, across ? 7 : 3, across ? 3 : 7)
  }
  blotches(c, r, 40, '216,180,156', 60)
  blotches(c, r, 30, '45,28,16', 50)
  for (let i = 0; i < 700; i++) {
    c.fillStyle = `rgba(214,184,166,${.15 + r() * .3})`
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
  }
}

// Old green paint along the grain, split and worn back to silvered timber.
const paintedTimber: Paint = (c, b, r) => {
  c.fillStyle = '#5d6c59'; c.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 900; i++) {
    const x = r() * 512, y = r() * 128, long = 8 + r() * 60
    c.fillStyle = i % 2 ? 'rgba(24,30,20,.2)' : 'rgba(196,204,176,.12)'; c.fillRect(x, y, long, 1)
    b.fillStyle = i % 2 ? '#6a6a6a' : '#949494'; b.fillRect(x, y, long, 1.5)
  }
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 128, long = 4 + r() ** 2 * 40, tall = 1.5 + r() * 6
    const patch = (g: CanvasRenderingContext2D, tone: string, grow: number) => {
      g.fillStyle = tone; g.beginPath()
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, far = .6 + ((i * 7 + k * 13) % 9) / 12
        g.lineTo(x + Math.cos(a) * (long / 2 + grow) * far, y + Math.sin(a) * (tall / 2 + grow) * far)
      }
      g.fill()
    }
    patch(c, '#a3a58c', 1.2)
    patch(c, i % 3 ? '#8a7b63' : '#56493a', 0)
    patch(b, '#3c3c3c', 0)
  }
  blotches(c, r, 50, '42,30,16', 36)
}

const concrete: Paint = (c, b, r) => {
  c.fillStyle = '#7d7b6d'; c.fillRect(0, 0, 256, 256)
  blotches(c, r, 90, '40,36,24', 36)
  blotches(c, r, 40, '190,184,166', 26)
  for (let i = 0; i < 2600; i++) {
    const x = r() * 256, y = r() * 256, size = .6 + r() ** 4 * 3.4, pit = r() < .55
    c.fillStyle = pit ? 'rgba(34,30,22,.3)' : 'rgba(205,198,178,.22)'; c.fillRect(x, y, size, size)
    b.fillStyle = pit ? '#404040' : '#c0c0c0'; b.fillRect(x, y, size, size)
  }
}

export function windowWashing(add: Add) {
  const timber = surface(512, 128, 6201, 1.1, .7, paintedTimber)
  const stone = surface(256, 256, 6203, 2, .94, concrete)
  stone.map!.repeat.set(3, 3)
  stone.bumpMap!.repeat.set(3, 3)
  const iron = new T.MeshStandardMaterial({ color: '#5a3522', roughness: .75, metalness: .45 })
  const flake = new T.MeshStandardMaterial({ color: '#7b8872', roughness: .65, side: T.DoubleSide })
  const thread = new T.MeshStandardMaterial({ color: '#bdb6a2', roughness: 1 })
  frame(add, timber, iron, flake)
  sillNose(add, stone)
  faceCloth(add, surface(256, 768, 6207, 1.6, .98, towelling), thread)
  sock(add, surface(512, 1024, 6211, 1.3, .96, knit), new T.MeshStandardMaterial({ color: '#8a5548', roughness: 1 }))
  add(new T.PlaneGeometry(.98, .95).rotateY(Math.PI / 2).translate(-1.447, 19.673, -3.15), stain())
}
