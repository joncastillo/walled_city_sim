import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// Two coats of paint over cement render, as separate skins. Paint lets go plate by plate along its own cracks, so
// each break is a run of short straight edges. The broken edge has thickness, stands off the coat below where it
// has curled, and leaves a shadow there. Metres on a wall facing +z, centred on the origin; z = 0 is the render.

// Height of each coat above the render: render, old green, cream.
const RISE = [0, .0016, .0032]
const CURL = .0045

export function peeledCoats(o: T.Object3D, { wide, tall, seed }: { wide: number, tall: number, seed: number }) {
  // Whole numbers in, a fraction out. Cheap: it is asked many million times.
  const hash = (x: number, y: number, k = 0) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed + k, 1274126177)
    h = Math.imul(h ^ h >>> 13, 1103515245)
    return ((h ^ h >>> 16) >>> 0) / 4294967296
  }
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
  }
  const fbm = (x: number, y: number) => noise(x, y) * .55 + noise(x * 2.3, y * 2.3) * .3 + noise(x * 5.1, y * 5.1) * .15

  // Which coat has gone is settled once for each plate. Damp takes most along the foot and beside the drain pipe.
  const losses = new Map<number, number>()
  const plate = (i: number, j: number, size: number) => {
    const key = (i + 500) * 1000 + j + 500
    let level = losses.get(key)
    if (level === undefined) {
      const x = (i + .5) * size, y = (j + .5) * size
      // Seepage follows the pipe, widening towards the floor.
      const foot = T.MathUtils.smoothstep(-y, .3, .72)
      const track = (x - .2 + .035 * (noise(9, y * 9) - .5)) / (.052 + foot * .045)
      const damp = .09 * foot + .115 * Math.exp(-track * track) * T.MathUtils.smoothstep(-y, -.23, .04)
      const own = (hash(i, j, 3) - .5) * .022
      // Above the splash zone, only sustained damage takes both coats off.
      const dry = T.MathUtils.smoothstep(y, .18, .51)
      const cream = fbm(x * 5.5 + 9, y * 4) + own - damp
      const green = fbm(x * 6.5 + 31, y * 5 + 7) + own * .7 - damp * .7
      level = cream > .4 - .055 * dry ? 2 : green > .31 - .13 * dry ? 1 : 0
      losses.set(key, level)
    }
    return level
  }
  // The coat showing at a point.
  const SIZE = .022
  // Each plate's centre, worked out once.
  const centres = new Map<number, [number, number]>()
  const centre = (a: number, b: number) => {
    const key = (a + 500) * 1000 + b + 500
    let c = centres.get(key)
    if (!c) centres.set(key, c = [(a + .1 + hash(a, b, 1) * .8) * SIZE, (b + .1 + hash(a, b, 2) * .8) * SIZE])
    return c
  }
  const probe = (x: number, y: number) => {
    const wx = x + (noise(x * 70, y * 70) - .5) * .007, wy = y + (noise(x * 70 + 40, y * 70) - .5) * .007
    const i = Math.floor(wx / SIZE), j = Math.floor(wy / SIZE)
    let first = 1e9, second = 1e9, fi = 0, fj = 0
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      const [cx, cy] = centre(a, b), d = Math.sqrt((wx - cx) * (wx - cx) + (wy - cy) * (wy - cy))
      if (d < first) { second = first; first = d; fi = a; fj = b } else if (d < second) second = d
    }
    // 'seam' rises to 1 on the line between two plates, where paint cracks before it lets go.
    return { level: plate(fi, fj, SIZE), seam: Math.max(0, 1 - (second - first) / .0017) }
  }
  // The render stops short of a ruled line at the head of the wall, and above the door frame at its left side.
  const inside = (x: number, y: number) => y < tall / 2 - .004 - noise(x * 22, 3) * .02 - noise(x * 90, 8) * .006
    && (y < .37 || x > -wide / 2 + .003 + noise(y * 22, 5) * .016 + noise(y * 90, 2) * .006)

  const PX = 640, W = Math.round(wide * PX), H = Math.round(tall * PX)
  const levels = new Uint8Array(W * H), seams = new Uint8Array(W * H)
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const found = probe((px + .5) / PX - wide / 2, tall / 2 - (py + .5) / PX)
    levels[py * W + px] = found.level
    seams[py * W + px] = found.seam * 255
  }
  const at = (px: number, py: number) => levels[Math.max(0, Math.min(H - 1, py)) * W + Math.max(0, Math.min(W - 1, px))]

  // How near a point is to a place where the coat at 'level' has gone (-1) or a higher one still holds (1):
  // 1 close against it, falling to 0 some 5 cm off.
  const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]
  const near = (px: number, py: number, level: number, way: 1 | -1) => {
    for (const [far, strength] of [[7, 1], [17, .65], [30, .35]]) for (const [i, j] of AROUND)
      if ((at(px + Math.round(i * far), py + Math.round(j * far)) - level) * way > 0) return strength
    return 0
  }

  // Tone shared by all three coats, so that stains run on across a break.
  // Stains are soft, so they are sampled every fourth pixel.
  const STEP = 4, sw = Math.ceil(W / STEP), soil = new Float32Array(sw * Math.ceil(H / STEP) * 3)
  for (let py = 0; py < Math.ceil(H / STEP); py++) for (let px = 0; px < sw; px++) {
    const x = px * STEP / PX - wide / 2, y = tall / 2 - py * STEP / PX, n = (py * sw + px) * 3
    const broad = (fbm(x * 6 + 3, y * 4) - .5) * .28
    const run = Math.max(0, noise(x * 55, y * 2.5) - .55) * Math.max(0, fbm(x * 8, y * 3 + 11) - .3) * 1.5
    const foot = T.MathUtils.smoothstep(-y + (fbm(x * 14, y * 14) - .5) * .25, .28, .74) * .42
    const damp = Math.max(0, fbm(x * 5 + 5, y * 4 + 2) - .55) * 1.4
    const tone = (1 + broad) * (1 - run) * (1 - foot)
    soil[n] = tone * (1 - damp * .14); soil[n + 1] = tone * (1 - damp * .24); soil[n + 2] = tone * (1 - damp * .42)
  }

  // The photograph is black and white; cream over green over cement render is inferred from the lane's other walls.
  const tones = [[118, 109, 93], [86, 102, 84], [160, 154, 132]]
  // A few cracks run on from the breaks into the sound paint, forking and thinning to nothing.
  const cracks = (c: CanvasRenderingContext2D, level: number) => {
    const q = random(seed + 40 + level)
    const walk = (x: number, y: number, angle: number, steps: number, width: number) => {
      for (let k = 0; k < steps; k++) {
        angle += (q() - .5) * .9
        const nx = x + Math.cos(angle) * 5, ny = y + Math.sin(angle) * 5
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || at(Math.round(nx), Math.round(ny)) !== level) return
        const fade = 1 - k / steps
        c.lineWidth = width * fade * .8 + .25
        c.strokeStyle = 'rgba(38,32,22,' + (.15 + .38 * fade) + ')'
        c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke()
        if (width > 1 && q() < .08) walk(nx, ny, angle + (q() < .5 ? -1 : 1), steps - k >> 1, width * .6)
        x = nx; y = ny
      }
    }
    for (let found = 0, tries = 0; found < 26 && tries < 40000; tries++) {
      const x = Math.floor(q() * W), y = Math.floor(q() * H)
      if (at(x, y) !== level) continue
      // Which way the break lies from here.
      const from = [[-3, 0], [3, 0], [0, -3], [0, 3]].find(([i, j]) => at(x + i, y + j) < level)
      if (!from) continue
      found++
      walk(x, y, Math.atan2(-from[1], -from[0]), 8 + Math.floor(q() * q() * 30), 1.7)
    }
  }
  const coatMap = (level: number, mark: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(W, H, c => {
      const img = c.createImageData(W, H)
      for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
        const n = py * W + px, x = px / PX, y = py / PX, s = (Math.floor(py / STEP) * sw + Math.floor(px / STEP)) * 3
        // Render is sandy; paint carries only the drag of the brush.
        // The render also carries the sweeps of the float that laid it, and darker damp blooms.
        const grain = level ? (noise(x * 500, y * 90) - .5) * 9 + (noise(x * 45, y * 45) - .5) * 10
          : (noise(x * 330, y * 330) - .5) * 17 + (noise(x * 90, y * 90) - .5) * 13
            + (noise(x * 14 + y * 9, y * 60) - .5) * 17 + (fbm(x * 11, y * 11) - .5) * 44
        let lit = 1
        // Shadow under the lip of a higher coat, deepest close against it.
        if (at(px, py - 2) > level) lit = .5
        else if (at(px, py - 5) > level) lit = .72
        else if (at(px - 2, py) > level || at(px + 2, py) > level) lit = .8
        let tone = tones[level]
        const own = levels[n] === level
        // Scraps of the next coat up that stayed stuck when the rest came away.
        if (own && level < 2) {
          // Blended over a narrow band, so a scrap's outline is not stepped by the pixels.
          const left = (dy: number) => T.MathUtils.smoothstep(fbm(x * 34 + level * 9, (y + dy) * 22), .71, .75)
          const scrap = left(0)
          if (scrap && near(px, py, level, 1) > .8) {
            tone = tone.map((v, k) => T.MathUtils.lerp(v, tones[level + 1][k], scrap))
            lit *= 1 - .24 * Math.max(0, scrap - left(-.0025))
          }
        }
        // Sound-looking paint beside a break is already crazed along the plates it will lose next.
        if (own && level && seams[n]) {
          const strength = near(px, py, level, -1)
          // Cracks open in short, unequal lengths, not as a closed net.
          const open = T.MathUtils.smoothstep(noise(x * 75 + 5, y * 75) - (1 - strength) * .3, .42, .72)
          lit *= 1 - .28 * open * seams[n] / 255
        }
        for (let k = 0; k < 3; k++) img.data[n * 4 + k] = (tone[k] + grain) * lit * soil[s + k]
        img.data[n * 4 + 3] = 255
      }
      c.putImageData(img, 0, 0)
      if (level) cracks(c, level)
      mark(c)
    })
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    map.anisotropy = 8
    return map
  }

  const CELL = tier === 'low' ? .01 : .005
  const nx = Math.ceil(wide / CELL), ny = Math.ceil(tall / CELL), dx = wide / nx, dy = tall / ny
  // How far the broken edge of a coat has sprung at a point.
  const sprung = (x: number, y: number) => CURL * T.MathUtils.smoothstep(noise(x * 28 + 17, y * 28), .42, .8)

  // How high the curled rims stand, in cells of 5 mm, so that what is pasted on later clears them.
  const rims = new Map<number, number>(), cellKey = (i: number, j: number) => (i + 1000) * 4000 + j + 1000
  const rimHeight = (x: number, y: number) => {
    const i = Math.round(x / .005), j = Math.round(y / .005)
    let top = 0
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) top = Math.max(top, rims.get(cellKey(i + a, j + b)) ?? 0)
    return top
  }
  type Rim = { x: number, y: number, h: number, nx: number, ny: number }

  // Along stretches of each break the paint has let go and curls out over the bare coat: a ragged tongue that
  // starts at the edge and lifts as it goes. Neighbouring pieces of edge share their points, so it runs on unbroken.
  const curl = (segments: [Rim, Rim][], level: number, map: T.Texture) => {
    const points: number[] = [], uvs: number[] = []
    const corners = new Map<string, Rim>(), key = (p: Rim) => Math.round(p.x * 1e5) + ':' + Math.round(p.y * 1e5)
    for (const [p, q] of segments) {
      const dx = q.x - p.x, dy = q.y - p.y, long = Math.hypot(dx, dy)
      if (long < 1e-6) continue
      for (const end of [p, q]) {
        let c = corners.get(key(end))
        if (!c) corners.set(key(end), c = { ...end, nx: 0, ny: 0 })
        c.nx += dy / long; c.ny -= dx / long
      }
    }
    const strip = (p: Rim) => {
      const c = corners.get(key(p))!, long = Math.hypot(c.nx, c.ny) || 1, nx = c.nx / long, ny = c.ny / long
      let reach = .0085 * T.MathUtils.smoothstep(noise(c.x * 30 + 7 * level, c.y * 30), .46, .76) * (.65 + .7 * noise(c.x * 260, c.y * 260))
      // Only where there is bare wall to curl over.
      const clear = (d: number) => inside(c.x + nx * d, c.y + ny * d) && probe(c.x + nx * d, c.y + ny * d).level < level
      if (!clear(.004) || !clear(reach + .003)) reach = 0
      const along = [0, .5, 1].map(t => {
        const x = p.x + nx * reach * t, y = p.y + ny * reach * t, h = p.h + reach * .6 * t * t
        const k = cellKey(Math.round(x / .005), Math.round(y / .005))
        if (reach) rims.set(k, Math.max(rims.get(k) ?? 0, h))
        // The picture is taken just inside the edge, clear of the shadow painted outside it.
        return { x, y, h, u: (p.x - nx * .004 * (1 - t)) / wide + .5, v: (p.y - ny * .004 * (1 - t)) / tall + .5 }
      })
      return { reach, along }
    }
    for (const [p, q] of segments) {
      const a = strip(p), b = strip(q)
      if (!a.reach && !b.reach) continue
      for (let k = 0; k < 2; k++) {
        const quad = [a.along[k], a.along[k + 1], b.along[k + 1], a.along[k], b.along[k + 1], b.along[k]]
        for (const v of quad) { points.push(v.x, v.y, v.h); uvs.push(v.u, v.v) }
      }
    }
    if (!points.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    // Shared points are welded, so the curl catches the light as one rounded surface and not as facets.
    const welded = mergeVertices(g, 1e-6)
    g.dispose()
    welded.computeVertexNormals()
    o.add(new T.Mesh(welded, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .75, side: T.DoubleSide, userData: { weathered: true } })))
  }

  // One skin covering wherever 'has' holds, standing 'z' off the render, its broken edge dropping to 'under'.
  const skin = (has: (x: number, y: number) => boolean, z: number, under: number, curls: boolean, face: T.MeshStandardMaterial, lip: T.Material | undefined) => {
    const points: number[] = [], uvs: number[] = [], index: number[] = [], sides: number[] = []
    const made = new Map<string, number>(), sound: number[] = [], breaks: [Rim, Rim][] = []
    // A sprung point of the edge never serves as a corner of the flat sheet, even where the two fall together.
    const vertex = (x: number, y: number, h: number) => {
      const key = Math.round(x * 1e5) + ':' + Math.round(y * 1e5) + ':' + Math.round(h * 1e6)
      let v = made.get(key)
      if (v === undefined) {
        v = points.length / 3
        points.push(x, y, h); uvs.push(x / wide + .5, y / tall + .5)
        made.set(key, v)
        if (h === z) sound.push(v)
      }
      return v
    }
    const corner = Array.from({ length: (nx + 1) * (ny + 1) }, (_, n) => has(n % (nx + 1) * dx - wide / 2, Math.floor(n / (nx + 1)) * dy - tall / 2))
    for (let j = 0; j < ny; j++) {
      let run = -1
      const flush = (end: number) => {
        if (run < 0) return
        const x0 = run * dx - wide / 2, x1 = end * dx - wide / 2, y0 = j * dy - tall / 2, y1 = y0 + dy
        const a = vertex(x0, y0, z), b = vertex(x1, y0, z), c = vertex(x1, y1, z), d = vertex(x0, y1, z)
        index.push(a, b, c, a, c, d)
        run = -1
      }
      for (let i = 0; i < nx; i++) {
        const x0 = i * dx - wide / 2, y0 = j * dy - tall / 2, row = j * (nx + 1) + i
        const flags = [corner[row], corner[row + 1], corner[row + nx + 2], corner[row + nx + 1]]
        // Sound stretches go in as long strips.
        if (flags.every(Boolean)) { if (run < 0) run = i; continue }
        flush(i)
        if (!flags.some(Boolean)) continue
        const square = [[x0, y0], [x0 + dx, y0], [x0 + dx, y0 + dy], [x0, y0 + dy]]
        const ring: { v: number, x: number, y: number, h: number, cut: boolean }[] = []
        for (let k = 0; k < 4; k++) {
          const [ax, ay] = square[k], [bx, by] = square[(k + 1) % 4]
          if (flags[k]) ring.push({ v: vertex(ax, ay, z), x: ax, y: ay, h: z, cut: false })
          if (flags[k] === flags[(k + 1) % 4]) continue
          // Halve towards the true edge, always from the same end so that neighbouring cells agree.
          let [ix, iy] = flags[k] ? [ax, ay] : [bx, by], [ox, oy] = flags[k] ? [bx, by] : [ax, ay]
          for (let step = 0; step < 6; step++) {
            const mx = (ix + ox) / 2, my = (iy + oy) / 2
            if (has(mx, my)) { ix = mx; iy = my } else { ox = mx; oy = my }
          }
          const h = z + (curls ? sprung(ix, iy) : 0)
          ring.push({ v: vertex(ix, iy, h), x: ix, y: iy, h, cut: true })
        }
        for (let k = 1; k + 1 < ring.length; k++) index.push(ring[0].v, ring[k].v, ring[k + 1].v)
        if (lip) ring.forEach((p, k) => {
          const q = ring[(k + 1) % ring.length]
          // A lip as thick as the coat; where it has sprung, the gap behind it is left open.
          if (!p.cut || !q.cut) return
          breaks.push([{ ...p, nx: 0, ny: 0 }, { ...q, nx: 0, ny: 0 }])
          const back = (h: number) => Math.max(under, h - (z - under) - .0004)
          sides.push(p.x, p.y, p.h, p.x, p.y, back(p.h), q.x, q.y, back(q.h), p.x, p.y, p.h, q.x, q.y, back(q.h), q.x, q.y, q.h)
        })
      }
      flush(nx)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    // Paint still stuck down lies flat: a sprung neighbour must not shade across the long strips.
    for (const v of sound) g.attributes.normal.setXYZ(v, 0, 0, 1)
    o.add(new T.Mesh(g, face))
    if (lip && sides.length) {
      const edge = new T.BufferGeometry()
      edge.setAttribute('position', new T.Float32BufferAttribute(sides, 3))
      edge.computeVertexNormals()
      o.add(new T.Mesh(edge, lip))
    }
    if (curls) curl(breaks, z === RISE[2] ? 2 : 1, face.map!)
  }

  return {
    // The greatest height the wall can have at a point, for things pasted over it.
    height: (x: number, y: number) => {
      const { level } = probe(x, y)
      return Math.max(RISE[level] + (level ? sprung(x, y) : 0), rimHeight(x, y))
    },
    // Paints and builds the three skins. 'mark' draws writing, splashes and holes over each; its layout is 'layout' wide.
    build(layout: number, mark: (c: CanvasRenderingContext2D, level: number) => void) {
      // Its own stains are painted in, so the general grit of weather() is kept off: it read as speckle.
      const finish = (level: number) => {
        const map = coatMap(level, c => { c.save(); c.scale(W / layout, W / layout); mark(c, level); c.restore() })
        return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: level ? .5 : 2.5, roughness: level === 2 ? .72 : .93, userData: { weathered: true } })
      }
      const lip = (color: string) => new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide, userData: { weathered: true } })
      skin(inside, RISE[0], RISE[0], false, finish(0), undefined)
      skin((x, y) => inside(x, y) && probe(x, y).level >= 1, RISE[1], RISE[0], true, finish(1), lip('#76806a'))
      skin((x, y) => inside(x, y) && probe(x, y).level === 2, RISE[2], RISE[1], true, finish(2), lip('#aaa48c'))
    },
  }
}
