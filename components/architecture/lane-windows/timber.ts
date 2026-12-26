import * as T from 'three'
import { box, rod, random, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { roomGlow, wallShade } from '../opening-light'
import { lump, splinter } from './decay'

// U14: a tall casement between two broad posts of flaking pale paint, its glass dusty, broken and half dark.
// Built facing +z on a solid wall with nothing behind z = 0. Every part keeps its own depth, so none shares a face.

type Random = () => number
type Ctx = CanvasRenderingContext2D
type Point = [number, number]
const PPM = 1400 // texture pixels per metre of timber

const sheetOf = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h))
  return [c, c.getContext('2d')!] as const
}

// A ragged closed patch, longer along the grain (y) than across it.
function patch(c: Ctx, x: number, y: number, rx: number, ry: number, r: Random) {
  c.beginPath()
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * Math.PI * 2, d = .6 + r() * .55 + (r() < .06 ? .35 : 0)
    c.lineTo(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d)
  }
  c.closePath(); c.fill()
}

// A wandering line running mostly down the grain, thinning to nothing at both ends.
function check(c: Ctx, x: number, y: number, long: number, wide: number, r: Random) {
  const n = 14, pts: Point[] = []
  for (let i = 0; i <= n; i++) pts.push([x += (r() - .5) * wide * 1.6, y + long * i / n])
  for (let i = 0; i < n; i++) {
    c.lineWidth = Math.max(.6, wide * Math.sin((i + .5) / n * Math.PI))
    c.beginPath(); c.moveTo(...pts[i]); c.lineTo(...pts[i + 1]); c.stroke()
  }
}

// One length of old painted softwood, grain running down the sheet: its colour and its relief.
function timberSheet(W: number, H: number, paint: string, seed: number, bare = .5) {
  const r = random(seed)
  const [wood, wc] = sheetOf(W, H), [skin, sc] = sheetOf(W, H), [colour, c] = sheetOf(W, H), [relief, b] = sheetOf(W, H)
  // Weathered bare wood: brown gone silver, fine wandering grain and a knot or two.
  wc.fillStyle = '#56473c'; wc.fillRect(0, 0, W, H)
  for (let i = 0; i < W * 1.4; i++) {
    let x = r() * W, y = r() * H
    wc.strokeStyle = i % 3 ? 'rgba(38,27,21,' + (.15 + r() * .4) + ')' : 'rgba(186,170,152,' + r() * .35 + ')'
    wc.lineWidth = .6 + r() * 1.8
    wc.beginPath(); wc.moveTo(x, y)
    for (let k = 0; k < 6; k++) wc.lineTo(x += (r() - .5) * 3, y += 12 + r() * 30)
    wc.stroke()
  }
  for (let i = 0; i < H / 700; i++) {
    const x = W * (.2 + r() * .6), y = r() * H, R = 5 + r() * 9
    for (let k = 4; k > 0; k--) { wc.fillStyle = k % 2 ? '#2c201a' : '#6a5444'; wc.beginPath(); wc.ellipse(x, y, R * k / 4, R * k / 2, 0, 0, 7); wc.fill() }
  }
  // The paint: chalked, stained, crazed across, the grain telegraphing through.
  sc.fillStyle = paint; sc.fillRect(0, 0, W, H)
  for (let i = 0; i < W * H / 1300; i++) {
    const x = r() * W, y = r() * H, R = 4 + r() * r() * 34, g = sc.createRadialGradient(x, y, 0, x, y, R)
    const tone = i % 3 ? '58,44,40' : '226,220,218'
    g.addColorStop(0, 'rgba(' + tone + ',' + (.05 + r() * .17) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
    sc.fillStyle = g; sc.fillRect(x - R, y - R, R * 2, R * 2)
  }
  for (let i = 0; i < W * H / 180; i++) { sc.fillStyle = i % 2 ? 'rgba(46,34,32,.22)' : 'rgba(236,232,230,.16)'; sc.fillRect(r() * W, r() * H, 1, 3 + r() * r() * 34) }
  sc.strokeStyle = 'rgba(48,34,30,.45)'; sc.lineWidth = 1
  for (let i = 0; i < W * H / 800; i++) {
    let x = r() * W, y = r() * H
    sc.beginPath(); sc.moveTo(x, y)
    for (let k = 0; k < 3; k++) sc.lineTo(x += 2 + r() * 6, y += (r() - .5) * 6)
    sc.stroke()
  }
  // It has let go in ragged flakes, worst at the foot and along the arrises.
  sc.globalCompositeOperation = 'destination-out'; sc.fillStyle = '#000'
  for (let i = 0; i < bare * (W * H / 3600); i++) {
    const x = r() < .35 ? (r() < .5 ? r() * r() * 14 : W - r() * r() * 14) : r() * W
    const y = r() < .3 ? H - r() * r() * H * .3 : r() * H
    const rx = 2.5 + r() * r() * r() * 46
    patch(sc, x, y, rx, rx * (1.6 + r() * 3.5), r)
  }
  sc.globalCompositeOperation = 'source-over'
  // The paint stands off the wood: a shadow under each lower edge and a lit lip above it.
  const tinted = (tone: string) => { const [s, t] = sheetOf(W, H); t.drawImage(skin, 0, 0); t.globalCompositeOperation = 'source-in'; t.fillStyle = tone; t.fillRect(0, 0, W, H); return s }
  c.drawImage(wood, 0, 0)
  c.drawImage(tinted('rgba(18,12,10,.75)'), 2, 3)
  c.drawImage(tinted('#d8d0cc'), -1, -1)
  c.drawImage(skin, 0, 0)
  b.fillStyle = '#4c4c4c'; b.fillRect(0, 0, W, H)
  b.globalAlpha = .35; b.filter = 'grayscale(1) contrast(1.8)'; b.drawImage(wood, 0, 0); b.filter = 'none'; b.globalAlpha = 1
  b.drawImage(tinted('#b4b4b4'), 0, 0)
  // Deep checks split paint and wood alike.
  for (let i = 0; i < H / 170; i++) {
    const x = r() * W, y = r() * H, long = 30 + r() * r() * 260, wide = 1.2 + r() * 3.2, at = seed * 97 + i
    c.strokeStyle = 'rgba(16,10,8,.9)'; check(c, x, y, long, wide, random(at))
    c.strokeStyle = 'rgba(214,204,198,.3)'; check(c, x + wide * .8, y, long, 1, random(at))
    b.strokeStyle = '#000'; check(b, x, y, long, wide * 1.2, random(at))
  }
  // Grime: damp climbing from the foot, dust settled at the head, run marks between.
  const foot = c.createLinearGradient(0, H * .7, 0, H); foot.addColorStop(0, 'rgba(24,20,14,0)'); foot.addColorStop(1, 'rgba(24,20,14,.7)')
  c.fillStyle = foot; c.fillRect(0, H * .7, W, H * .3)
  for (let i = 0; i < W / 7; i++) {
    const x = r() * W, y = r() * H * .8, long = 40 + r() * 320, g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(34,24,18,' + (.12 + r() * .25) + ')'); g.addColorStop(1, 'rgba(34,24,18,0)')
    c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 9, long)
  }
  return { colour, relief }
}

// A material from a drawing, laid over the rectangle x0..x1, y0..y1 of an extruded face.
function fitted(colour: HTMLCanvasElement, relief: HTMLCanvasElement, x0: number, x1: number, y0: number, y1: number) {
  const fit = (source: HTMLCanvasElement) => {
    const map = canvasMap(source.width, source.height, c => c.drawImage(source, 0, 0), false, 1024)
    map.repeat.set(1 / (x1 - x0), 1 / (y1 - y0)); map.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0))
    return map
  }
  const bumpMap = fit(relief); bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: fit(colour), bumpMap, bumpScale: 2.2, roughness: .86 })
}

const shapeOf = (pts: Point[]) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))
const pathOf = (pts: Point[]) => new T.Path(pts.map(([x, y]) => new T.Vector2(x, y)))

// A solid cut to an outline, filling z0..z1 exactly, the grain carried round onto its sides.
function solid(o: T.Object3D, shape: T.Shape, z0: number, z1: number, material: T.Material, bevel = .0025) {
  const side = (v: number[], i: number) => new T.Vector2(v[i * 3], v[i * 3 + 1])
  const g = new T.ExtrudeGeometry(shape, {
    depth: z1 - z0 - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1,
    UVGenerator: {
      generateTopUV: (_g, v, a, b, c) => [side(v, a), side(v, b), side(v, c)],
      generateSideWallUV: (_g, v, a, b, c, d) => {
        const upright = Math.abs(v[a * 3 + 1] - v[b * 3 + 1]) > Math.abs(v[a * 3] - v[b * 3])
        return [a, b, c, d].map(i => upright ? new T.Vector2(v[i * 3] + v[i * 3 + 2] * .6, v[i * 3 + 1]) : new T.Vector2(v[i * 3], v[i * 3 + 1] + v[i * 3 + 2] * .6))
      },
    },
  })
  g.translate(0, 0, z0 + bevel)
  const m = new T.Mesh(g, material)
  o.add(m)
  return m
}

// Points along a to b, each pushed up to 'jag' to one side of the line, with the odd deeper bite.
function torn(a: Point, b: Point, jag: number, r: Random, step = .03): Point[] {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len
  return Array.from({ length: n }, (_, i) => {
    const k = i ? (r() - .5) * jag * (r() < .1 ? 4 : 1) : 0
    return [a[0] + (b[0] - a[0]) * i / n + nx * k, a[1] + (b[1] - a[1]) * i / n + ny * k]
  })
}

// Flat sheets that are seen through: drawn once and kept out of the lane's wear pass.
function veil(o: T.Object3D, shape: T.BufferGeometry, map: T.Texture, z: number, { rough = 1, glow = 0 } = {}) {
  const material = new T.MeshStandardMaterial({ map, roughness: rough, transparent: true, depthWrite: false })
  if (glow) Object.assign(material, { emissive: new T.Color('#ffffff'), emissiveMap: map, emissiveIntensity: glow })
  material.userData.weathered = true
  const m = new T.Mesh(shape, material)
  m.position.z = z
  o.add(m)
  return m
}

// An old corner cobweb, long abandoned: a grey mat in the angle, slack threads strung across it in no order, holes
// torn through, clots of dust and loose ends hanging. 'turn' picks the corner.
function web(o: T.Object3D, x: number, y: number, reach: number, turn: number, z: number, seed: number) {
  const r = random(seed), S = 512
  // Which way is down on the drawing, once it has been turned into its corner.
  const [gx, gy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][turn]
  const map = canvasMap(S, S, c => {
    // Drawn with the corner at the top left.
    const grey = (a: number, k = 0) => 'rgba(' + (182 + k) + ',' + (174 + k) + ',' + (164 + k) + ',' + a + ')'
    const thread = (ax: number, ay: number, bx: number, by: number, sag: number, wide: number, alpha: number) => {
      const mx = (ax + bx) / 2 + gx * sag, my = (ay + by) / 2 + gy * sag
      c.strokeStyle = grey(alpha); c.lineWidth = wide
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke()
      return (t: number): Point => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by]
    }
    // The mat: thickest in the angle, built from thousands of short crossed fibres.
    const haze = c.createRadialGradient(0, 0, 0, 0, 0, S * .62)
    haze.addColorStop(0, grey(.7, -34)); haze.addColorStop(.4, grey(.26, -30)); haze.addColorStop(1, grey(0, -30))
    c.fillStyle = haze; c.beginPath(); c.moveTo(0, 0); c.lineTo(S * .8, 0)
    c.quadraticCurveTo(S * .2 + gx * 50, S * .2 + gy * 50, 0, S * .72); c.fill()
    for (let i = 0; i < 2200; i++) {
      const a = r() * Math.PI / 2, d = r() * r() * S * .66, px = Math.cos(a) * d, py = Math.sin(a) * d, turnBy = r() * Math.PI, long = 3 + r() * 13
      thread(px, py, px + Math.cos(turnBy) * long, py + Math.sin(turnBy) * long, (r() - .5) * 5, .5 + r() * .8, .1 + r() * .3)
    }
    // What is left of the lines out from the angle: each sags, and most have parted and been caught up short.
    for (let i = 0; i < 16; i++) {
      const a = r() * Math.PI / 2, far = S * (.16 + r() * r() * .6), ex = Math.cos(a) * far, ey = Math.sin(a) * far
      const at = thread(0, 0, ex, ey, 12 + r() * 30, .8 + r(), .18 + r() * .32)
      const [px, py] = at(.55 + r() * .4)
      thread(px, py, px + gx * 30 + (r() - .5) * 70, py + gy * 30 + (r() - .5) * 70, 6 + r() * 14, .7 + r(), .15 + r() * .3)
    }
    // Slack threads from one side of the corner to the other, bunched near the angle.
    for (let i = 0; i < 80; i++) {
      const k = .08 + r() * r() * .72, a = S * k * (.6 + r() * .6), b = S * k * (.6 + r() * .6)
      const at = thread(Math.min(a, S - 3), r() * 5, r() * 5, Math.min(b, S - 3), (.1 + r() * r()) * a * .34, .5 + r() * r() * 1.8, .14 + r() * .45)
      // Dust caught along them.
      for (let n = r() * r() * 7; n > 0; n--) {
        const [px, py] = at(.1 + r() * .8)
        c.fillStyle = grey(.25 + r() * .5, -20); c.beginPath(); c.ellipse(px, py, .8 + r() * r() * 5, .7 + r() * 2.2, r() * 3, 0, 7); c.fill()
      }
      // And the odd end broken loose, hanging with a clot on it.
      if (r() < .16) {
        const [px, py] = at(.2 + r() * .6), long = 16 + r() * r() * 110
        const ex = px + gx * long + (r() - .5) * 18, ey = py + gy * long + (r() - .5) * 18
        thread(px, py, ex, ey, (r() - .5) * 12, .7 + r(), .35 + r() * .35)
        c.fillStyle = grey(.45, -40); patch(c, ex, ey, 1 + r() * 2, 2 + r() * 5, r)
      }
    }
    // Torn through where something has brushed past.
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,.85)'
    for (let i = 0; i < 7; i++) {
      const a = .15 + r() * 1.25, d = S * (.22 + r() * .45)
      patch(c, Math.cos(a) * d, Math.sin(a) * d, 8 + r() * 28, 6 + r() * 18, r)
    }
    c.globalCompositeOperation = 'source-over'
    // Flies and flakes of paint held in it.
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI / 2, d = r() * S * .5
      c.fillStyle = i % 3 ? 'rgba(38,30,26,.85)' : grey(.8, 20); patch(c, Math.cos(a) * d, Math.sin(a) * d, 1.5 + r() * 3.5, 1 + r() * 2.5, r)
    }
  })
  const g = new T.PlaneGeometry(reach, reach)
  // turn: 0 top left, 1 bottom left, 2 bottom right, 3 top right.
  g.translate(reach / 2, -reach / 2, 0).rotateZ(turn * Math.PI / 2)
  veil(o, g, map, z, { glow: .2 }).position.set(x, y, z)
}

// A run of old glazing putty along one side of a light: one wedge, sloping from the timber down onto the glass,
// uneven along its toe, broken off square where lengths of it have dropped out. 'into' points across the glass.
function puttyRun(o: T.Object3D, from: Point, to: Point, into: Point, material: T.Material, r: () => number) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / long, dy = (to[1] - from[1]) / long
  // Kept short of the corners, where the run across would otherwise cross this one.
  const start = into[0] ? .012 : .0008, end = long - start
  const v: number[] = []
  const tri = (...p: T.Vector3[]) => p.forEach(q => v.push(q.x, q.y, q.z))
  const section = (d: number, toe: number, rise: number) => {
    const at = (k: number, z: number) => new T.Vector3(from[0] + dx * d + into[0] * k, from[1] + dy * d + into[1] * k, z)
    return [at(.0005, .0518), at(.0005, .0518 + rise), at(toe * .55, .0518 + rise * .42), at(toe, .0522)]
  }
  // Wound so the faces look out whichever way the run travels.
  const flip = dx * into[1] - dy * into[0] > 0
  const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => flip ? tri(a, c, b) : tri(a, b, c)
  let d = start
  while (d < end - .01) {
    const stop = r() < .55 ? end : Math.min(end, d + .03 + r() * .09)
    const toe = .0062 + r() * .0018, rise = .0085 + r() * .003
    let last = section(d, toe * (.6 + r() * .3), rise * .8)
    face(last[0], last[2], last[1]); face(last[0], last[3], last[2])
    while (d < stop - .0005) {
      d = Math.min(stop, d + .014 + r() * .016)
      const next = section(d, toe + (r() - .5) * .0016, rise + (r() - .5) * .0014)
      for (let i = 0; i < 3; i++) { face(last[i], next[i + 1], next[i]); face(last[i], last[i + 1], next[i + 1]) }
      last = next
    }
    face(last[0], last[1], last[2]); face(last[0], last[2], last[3])
    d += .012 + r() * r() * .07
  }
  if (!v.length) return
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  // Planar uvs, so the merge with other meshes finds the same attributes on every part.
  g.setAttribute('uv', new T.Float32BufferAttribute(v.filter((_, i) => i % 3 !== 2).map(n => n * 9), 2))
  g.computeVertexNormals()
  o.add(new T.Mesh(g, material))
}

// The broken edge of the glass itself: a thin uneven glint along each fracture, lying just proud of the sheet.
function brokenGlass(o: T.Object3D, hole: Point[], inPutty: (i: number) => boolean, material: T.Material, r: () => number) {
  const area = hole.reduce((sum, [x, y], i) => { const [u, v] = hole[(i + 1) % hole.length]; return sum + x * v - u * y }, 0)
  const v: number[] = [], tones: number[] = []
  hole.forEach(([ax, ay], i) => {
    if (inPutty(i)) return
    const [bx, by] = hole[(i + 1) % hole.length], long = Math.hypot(bx - ax, by - ay), side = area > 0 ? 1 : -1
    const nx = (by - ay) / long * side, ny = -(bx - ax) / long * side, n = Math.max(2, Math.ceil(long / .012))
    let last: number[][] | undefined, tone = 0
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, wide = .0002 + Math.sin(Math.PI * t) * (.0004 + r() * .0019)
      const next = [[x, y, .0522], [x + nx * wide, y + ny * wide, .0516]], light = .12 + r() ** 3 * .88
      if (last) for (const [p, c] of [[last[0], tone], [last[1], tone], [next[1], light], [last[0], tone], [next[1], light], [next[0], light]] as const) {
        v.push(...p); tones.push(c, c, c)
      }
      last = next; tone = light
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  g.computeVertexNormals()
  o.add(new T.Mesh(g, material))
}

export function timberCasement(o: T.Object3D, w: number, h: number, wall: T.Material, seed: number) {
  const r = random(seed)
  const plain = (color: string, roughness = .9, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const at = (x: number, y: number, z: number, sx: number, sy: number, sz: number, m: T.Material) => box(o, [x, y, z], [sx, sy, sz], m)
  const bar = (a: [number, number, number], b: [number, number, number], radius: number, m: T.Material) => rod(o, a, b, radius, m, 8)
  const rust = (() => {
    const map = canvasMap(64, 128, c => {
      c.fillStyle = '#3a2a22'; c.fillRect(0, 0, 64, 128)
      for (let i = 0; i < 700; i++) { c.fillStyle = ['#6e3c1f', '#21150f', '#8a5a34', '#4a4038'][i % 4]; c.fillRect(r() * 64, r() * 128, 1 + r() * r() * 7, 1 + r() * r() * 7) }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .7, metalness: .25 })
  })()

  // ---- The room behind: dim, and darker still under the head. ----
  const ix = w / 2 - .02, hh = h / 2
  wallShade(o, w + .15, h + .15)
  roomGlow(o, ix * 2 - .002, h - .002, { z: .012, seed, tone: [112, 92, 128], lampAt: [.4, .2] })
  veil(o, new T.PlaneGeometry(ix * 2 - .004, h - .004), canvasMap(64, 96, c => {
    const g = c.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, 'rgba(8,6,10,.92)'); g.addColorStop(.5, 'rgba(8,6,10,.5)'); g.addColorStop(1, 'rgba(8,6,10,.12)')
    c.fillStyle = g; c.fillRect(0, 0, 64, 96)
  }), .018)

  // ---- The wall round the frame: stains and cracks, then a broken plaster bedding. ----
  const W = 1.06, H = 1.84
  veil(o, new T.PlaneGeometry(W, H), canvasMap(384, 672, c => {
    const px = (x: number) => (x / W + .5) * 384, py = (y: number) => (.5 - y / H) * 672
    // Water off the sill has run down the wall for years, green where it stays damp.
    for (let i = 0; i < 90; i++) {
      const x = px((r() - .5) * .92), y = py(-hh - .09 - r() * .05), long = 20 + r() * r() * 150, g = c.createLinearGradient(0, y, 0, y + long)
      const tone = i % 4 ? '24,17,13' : '40,44,28'
      g.addColorStop(0, 'rgba(' + tone + ',' + (.2 + r() * .4) + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 9, long)
    }
    c.strokeStyle = 'rgba(20,14,10,.75)'
    for (const [x, y, dx, dy] of [[-.445, .66, -1, .5], [.445, .52, 1, .9], [.445, -.55, 1, -1], [-.445, -.3, -1, -.35], [.1, .6, .3, 1.4]]) {
      let cx = px(x), cy = py(y)
      for (let i = 0; i < 11; i++) {
        c.lineWidth = 2 * (1 - i / 12); c.beginPath(); c.moveTo(cx, cy)
        c.lineTo(cx += dx * 5 + (r() - .5) * 8, cy -= dy * 5 + (r() - .5) * 8); c.stroke()
      }
    }
  }), .0045)
  // Plaster made good round the frame and since broken: only its ragged outer lip is left.
  const bedding = (wall as T.MeshStandardMaterial).clone()
  bedding.color.multiply(new T.Color('#b5a596'))
  for (const s of [-1, 1]) {
    const inner = w / 2 + .1115, edge = torn([s * (inner + .022), .72], [s * (inner + .022), -.64], .008, r, .018)
    solid(o, shapeOf([[s * inner, -.64], [s * inner, .72], ...edge]), .0055, .017, bedding)
  }
  solid(o, shapeOf([[-ix + .002, hh + .0905], [ix - .002, hh + .0905], ...torn([ix - .01, hh + .122], [-ix + .01, hh + .116], .009, r, .018)]), .0055, .019, bedding)
  solid(o, shapeOf([...torn([-ix + .01, -hh - .106], [ix - .01, -hh - .1], .009, r, .018), [ix - .002, -hh - .0765], [-ix + .002, -hh - .0765]]), .0055, .017, bedding)

  // ---- Two broad posts, their ends rotted and split. ----
  const postOuter = w / 2 + .11
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -postOuter : ix, x1 = s < 0 ? -ix : postOuter, top = s < 0 ? .79 : .76, foot = s < 0 ? -.68 : -.7
    const inner = s * ix, outer = s * postOuter, mid = (x0 + x1) / 2
    const outline: Point[] = [
      // Foot: rot has eaten it to teeth, with one split running up.
      [inner, foot + .014], [mid - s * .04, foot + .008], [mid - s * .016, foot + .016], [mid - s * .007, foot + .12], [mid - s * .001, foot + .012], [mid + s * .024, foot], [mid + s * .037, foot + .011], [outer - s * .006, foot + .006],
      // The outer arris is only ever worn inward, clear of the plaster beside it.
      ...torn([outer - s * .002, foot + .03], [outer, top - .04], .006, r, .06).map(([x, y]): Point => [s * Math.min(s * x, postOuter), y]),
      [outer - s * .006, top - .012], [mid + s * .02, top], [mid, top - .024], [mid - s * .03, top - .006], [inner, top - .018],
    ]
    const { colour, relief } = timberSheet((postOuter - ix) * PPM, (top - foot) * PPM, '#aea2a2', seed + 6 + s, .8)
    const c = colour.getContext('2d')!
    // Old nails at head, sill and foot, each weeping rust.
    for (const y of [hh + .045, .02, -hh - .04, -hh - .15]) {
      const x = (mid - s * .02 - x0) * PPM, py = (top - y) * PPM, g = c.createLinearGradient(0, py, 0, py + 130)
      g.addColorStop(0, 'rgba(96,48,20,.85)'); g.addColorStop(1, 'rgba(96,48,20,0)')
      c.fillStyle = g; c.fillRect(x - 3, py, 7, 130)
      const head = new T.Mesh(new T.SphereGeometry(.0075, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), rust)
      head.rotation.x = Math.PI / 2; head.scale.y = .55; head.position.set(mid - s * .02, y, .1202); o.add(head)
    }
    solid(o, shapeOf(outline), .006, .12, fitted(colour, relief, x0, x1, foot, top), .004)
    // Curls of paint still hanging on by one edge.
    const curl = new T.MeshStandardMaterial({ color: '#a2979a', roughness: .85, side: T.DoubleSide })
    for (let i = 0; i < 14; i++) {
      const long = .014 + r() * r() * .05, wide = .005 + r() * .011, g = new T.PlaneGeometry(wide, long, 2, 5), p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const down = .5 - p.getY(k) / long
        p.setXYZ(k, p.getX(k) * (1 - down * .6 + (r() - .5) * .5), p.getY(k) - long / 2 + (r() - .5) * .004, down * down * (.006 + long * .12))
      }
      g.computeVertexNormals()
      const m = new T.Mesh(g, curl)
      const y = -.6 + r() * 1.25
      // None where the wire and rag hang, or behind the sill's front strip.
      if ((s < 0 && y > .2) || (y < -hh + .08 && y > -hh - .1)) continue
      m.position.set(mid + (r() - .5) * .09, y, .1205); m.rotation.z = (r() - .5) * .3; o.add(m)
    }
  }

  // ---- Head and sill, housed between the posts. ----
  const across = (long: number, deep: number, paint: string, s: number) => {
    const sheet = timberSheet(deep * PPM, long * PPM, paint, s)
    const turned = (source: HTMLCanvasElement) => { const [t, c] = sheetOf(source.height, source.width); c.transform(0, 1, 1, 0, 0, 0); c.drawImage(source, 0, 0); return t }
    return [turned(sheet.colour), turned(sheet.relief)] as const
  }
  const board = (y0: number, y1: number, z0: number, z1: number, x: number, s: number, outline?: Point[]) =>
    solid(o, shapeOf(outline ?? [[-x, y0], [x, y0], [x, y1], [-x, y1]]), z0, z1, fitted(...across(x * 2, y1 - y0, '#95878b', s), -x, x, y0, y1))
  board(hh, hh + .09, .006, .106, ix - .0005, seed + 11)
  board(-hh - .076, -hh, .006, .117, ix - .0005, seed + 12)
  // The weathering strip nailed across the front, its right end split away.
  const lx = w / 2 + .105, ly = -hh - .062, hy = -hh - .022
  board(ly, hy, .1255, .147, lx, seed + 13, [[-lx, ly + .006], [-lx + .006, ly], ...torn([-.3, ly], [.28, ly], .005, r, .05),
    [lx - .09, ly], [lx - .035, ly + .016], [lx - .12, ly + .019], [lx - .02, ly + .024], [lx - .004, hy - .006], [lx - .03, hy],
    ...torn([.25, hy], [-.3, hy], .004, r, .05), [-lx, hy - .004]])
  for (const x of [-lx + .055, lx - .055]) bar([x, ly + .026, .146], [x, ly + .026, .1495], .006, rust)
  // Fibres standing out of the split.
  const fibre = plain('#6e5c4c')
  for (let i = 0; i < 9; i++) splinter(o, [lx - .05 - r() * .06, ly + .013 + r() * .006, .1485], .014 + r() * .03, -Math.PI / 2 + (r() - .5) * .25, fibre)
  // Grit and fallen flakes lie on the sill and the head.
  const grit = [plain('#776a60'), plain('#a79b9a'), plain('#3c332c')]
  for (let i = 0; i < 90; i++) {
    const size = .003 + r() * r() * .009, onHead = i > 64
    lump(o, [(r() - .5) * (ix * 2 - .04), (onHead ? hh + .09 : -hh) + size * .5, onHead ? .06 + r() * .04 : .08 + r() * .027], [size * 1.5, size * .6, size], grit[i % 3], r)
  }

  // ---- The casement: one joined sash with nine lights, sagged a little on its hinges. ----
  const sx = ix - .003, sy = hh - .003, stile = .033, barWide = .019
  const cols = [-sx + stile, -.094, .09, sx - stile], rows = [-sy + .05, -.162, .141, sy - .034]
  const lights: { pts: Point[], col: number, row: number }[] = []
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) {
    const xa = cols[col] + (col ? barWide / 2 : 0), xb = cols[col + 1] - (col < 2 ? barWide / 2 : 0)
    const ya = rows[row] + (row ? barWide / 2 : 0), yb = rows[row + 1] - (row < 2 ? barWide / 2 : 0)
    const sag = (x: number) => -(x + sx) * .008
    const j = () => (r() - .5) * .003
    lights.push({ col, row, pts: [[xa + j(), ya + (row ? sag(xa) : 0)], [xb + j(), ya + (row ? sag(xb) : 0)], [xb + j(), yb + (row < 2 ? sag(xb) : 0)], [xa + j(), yb + (row < 2 ? sag(xa) : 0)]] })
  }
  const SW = sx * 2 * PPM, SH = sy * 2 * PPM
  const [sash, sc] = sheetOf(SW, SH), [sashRelief, sb] = sheetOf(SW, SH)
  // Each member keeps its own grain: rails first, stiles and upright bars over them.
  const member = (x0: number, x1: number, y0: number, y1: number, flat: boolean, s: number) => {
    const [wide, long] = flat ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0]
    const { colour, relief } = timberSheet(wide * PPM, long * PPM, '#73676c', s, .65)
    for (const [ctx, source] of [[sc, colour], [sb, relief]] as const) {
      ctx.save(); ctx.translate((x0 + sx) * PPM, (sy - y1) * PPM)
      if (flat) ctx.transform(0, 1, 1, 0, 0, 0)
      ctx.drawImage(source, 0, 0); ctx.restore()
    }
    // The open joint where one member meets the next.
    sc.strokeStyle = 'rgba(12,8,8,.8)'; sc.lineWidth = 2; sc.strokeRect((x0 + sx) * PPM, (sy - y1) * PPM, (x1 - x0) * PPM, (y1 - y0) * PPM)
  }
  member(-sx, sx, sy - .036, sy, true, seed + 21)
  member(-sx, sx, -sy, -sy + .052, true, seed + 22)
  for (const y of [rows[1], rows[2]]) member(-sx, sx, y - barWide / 2 - .006, y + barWide / 2, true, seed + 23)
  for (const x of [cols[1], cols[2]]) member(x - barWide / 2, x + barWide / 2, -sy + .052, sy - .036, false, seed + 24)
  for (const s of [-1, 1]) member(s < 0 ? -sx : sx - stile, s < 0 ? -sx + stile : sx, -sy, sy, false, seed + 25 + s)
  const sashShape = shapeOf([[-sx, -sy], [sx, -sy], [sx, sy], [-sx, sy]])
  sashShape.holes.push(...lights.map(l => pathOf(l.pts)))
  solid(o, sashShape, .042, .069, fitted(sash, sashRelief, -sx, sx, -sy, sy), .0028)

  // ---- Glass, putty and the breaks. ----
  const putty = [plain('#817870', .95), plain('#6a6058', .95)]
  // Where each broken light has lost its glass, as fractions of the light: whole pieces gone along straight
  // fractures, no two edges matching, with blades of glass left wedged in the putty.
  const glint = new T.MeshStandardMaterial({ color: '#8fa8a0', vertexColors: true, roughness: .12, transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide })
  glint.userData.weathered = true
  const breaks: Record<string, Point[]> = {
    '0,2': [[.015, .37], [.44, .48], [.67, .37], [.985, .17], [.985, .73], [.82, .69], [.77, .985], [.33, .985], [.43, .79], [.015, .55]],
    '2,1': [[.36, .57], [.63, .67], [.985, .61], [.985, .47], [.81, .43], [.72, .27], [.61, .44]],
    '1,0': [[.06, .012], [.94, .012], [.94, .08], [.67, .19], [.43, .43], [.37, .21], [.06, .28]],
  }
  for (const { pts, col, row } of lights) {
    const [a, b, c, d] = pts, x0 = a[0], x1 = b[0], y0 = Math.min(a[1], b[1]), y1 = Math.max(c[1], d[1])
    // Putty, cracked and in places dropped out.
    for (const [from, to, inX, inY] of [[a, b, 0, 1], [d, c, 0, -1], [a, d, 1, 0], [b, c, -1, 0]] as const)
      puttyRun(o, from, to, [inX, inY], putty[r() < .3 ? 1 : 0], r)
    const key = col + ',' + row, hole = breaks[key], cracked = key === '0,1'
    const spot = ([u, v]: Point): Point => [x0 + u * (x1 - x0), y0 + v * (y1 - y0)]
    const pane = shapeOf(pts)
    if (hole) pane.holes.push(pathOf(hole.map(spot)))
    const gs = 256, gt = 416, on = ([u, v]: Point): Point => [u * gs, (1 - v) * gt]
    const film = canvasMap(gs, gt, g => {
      // A thin grey film, thick where rain and fingers never reach.
      g.fillStyle = 'rgba(120,112,116,.09)'; g.fillRect(0, 0, gs, gt)
      for (const [edgeX, edgeY] of [[0, 1], [1, 1], [0, 0], [1, 0], [.5, 1]]) {
        const R = edgeY ? 190 : 100, shade = g.createRadialGradient(edgeX * gs, edgeY * gt, 0, edgeX * gs, edgeY * gt, R)
        shade.addColorStop(0, 'rgba(156,142,128,' + (.25 + r() * .3) + ')'); shade.addColorStop(1, 'rgba(156,142,128,0)')
        g.fillStyle = shade; g.fillRect(0, 0, gs, gt)
      }
      // Dust settles thickest low down, in soft blots with fine grit through them.
      for (let i = 0; i < 90; i++) {
        const x = r() * gs, y = gt - r() * r() * gt, R = 5 + r() * 26, blot = g.createRadialGradient(x, y, 0, x, y, R)
        blot.addColorStop(0, 'rgba(168,156,140,' + r() * .16 + ')'); blot.addColorStop(1, 'rgba(168,156,140,0)')
        g.fillStyle = blot; g.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 2200; i++) { g.fillStyle = 'rgba(196,186,174,' + r() * r() * .4 + ')'; g.fillRect(r() * gs, gt - r() * r() * gt, .5 + r(), .5 + r()) }
      // Old rain runs: faint, soft-edged, fading as they go.
      g.filter = 'blur(2px)'
      for (let i = 0; i < 9; i++) {
        let x = r() * gs, y = r() * gt * .5
        const long = 60 + r() * 190, run = g.createLinearGradient(0, y, 0, y + long), tone = i % 3 ? '14,11,14' : '176,168,160'
        run.addColorStop(0, 'rgba(' + tone + ',0)'); run.addColorStop(.7, 'rgba(' + tone + ',.2)'); run.addColorStop(1, 'rgba(' + tone + ',.05)')
        g.strokeStyle = run; g.lineWidth = 2 + r() * 7
        g.beginPath(); g.moveTo(x, y)
        for (let k = 0; k < 5; k++) g.lineTo(x += (r() - .5) * 8, y += long / 5)
        g.stroke()
      }
      // The pale sky of the lane slides across the surface, broken up differently in every pane of the old sheet.
      g.filter = 'blur(7px)'
      const shift = (r() - .5) * .5, lean = .35 + r() * .5
      const shine = g.createLinearGradient(shift * gs, 0, gs * (1 + shift), gt * lean)
      for (const [stop, a] of [[0, 0], [.28, 0], [.4, .14], [.47, .02], [.54, .08], [.72, 0], [1, 0]]) shine.addColorStop(stop, 'rgba(172,188,214,' + a * (.4 + r()) + ')')
      g.fillStyle = shine; g.fillRect(0, 0, gs, gt)
      g.filter = 'none'
      // Cracks run nearly straight from a break to the putty, catching the light in places only.
      const crack = (from: Point, to: Point) => {
        const [ax, ay] = on(from), [bx, by] = on(to), bend = (r() - .5) * 12
        const points = [0, .3, .65, 1].map((t): Point => {
          const off = Math.sin(t * Math.PI) * bend + (t > 0 && t < 1 ? (r() - .5) * 4 : 0), long = Math.hypot(bx - ax, by - ay)
          return [ax + (bx - ax) * t - (by - ay) / long * off, ay + (by - ay) * t + (bx - ax) / long * off]
        })
        for (let i = 0; i < 3; i++) for (const [dx, tone, wide] of [[1.6, 'rgba(0,0,0,.5)', 1.4], [0, 'rgba(206,220,218,' + (.2 + r() * .65) + ')', .8 + r() * .7]] as const) {
          g.strokeStyle = tone; g.lineWidth = wide; g.beginPath(); g.moveTo(points[i][0] + dx, points[i][1]); g.lineTo(points[i + 1][0] + dx, points[i + 1][1]); g.stroke()
        }
      }
      if (key === '0,2') { crack(hole![1], [.62, .012]); crack(hole![0], [.3, .012]); crack(hole![3], [.82, .012]) }
      if (key === '2,1') for (const [i, to] of [[0, [.015, .66]], [0, [.015, .3]], [1, [.5, .985]], [2, [.9, .985]], [5, [.82, .012]]] as const) crack(hole![i], [to[0], to[1]])
      if (key === '1,0') { crack(hole![4], [.66, .985]); crack(hole![4], [.015, .62]); crack([.33, .57], [.6, .42]) }
      if (cracked) {
        const rays: Point[] = [[.015, .88], [.24, .985], [.985, .76], [.985, .2], [.56, .012], [.015, .17]]
        for (const to of rays) crack([.6, .39], to)
        // Short breaks cross between neighbouring rays near the blow.
        const near = (to: Point, k: number): Point => [.6 + (to[0] - .6) * k, .39 + (to[1] - .39) * k]
        for (const i of [0, 1, 3, 5]) crack(near(rays[i], .2 + r() * .2), near(rays[(i + 1) % 6], .2 + r() * .2))
      }
    })
    // A side of the hole that runs along the timber is under the putty and shows no broken edge.
    if (hole) brokenGlass(o, hole.map(spot), i => [0, 1].some(k => [hole[i][k], hole[(i + 1) % hole.length][k]].every(v => v < .02) ||
      [hole[i][k], hole[(i + 1) % hole.length][k]].every(v => v > .98)), glint, r)
    const g = new T.ShapeGeometry(pane), uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - x0) / (x1 - x0), (uv.getY(i) - y0) / (y1 - y0))
    film.wrapS = film.wrapT = T.ClampToEdgeWrapping
    veil(o, g, film, .051, { rough: .16, glow: .05 })
  }

  // ---- Ironwork: butt hinges, a turn latch and a stay hooked across the foot. ----
  const screws = (x: number, y: number, z: number) => bar([x, y, z], [x, y, z + .0022], .0036, rust)
  for (const y of [-h * .29, h * .17]) {
    at(-sx + .019, y, .0711, .03, .062, .0032, rust)
    bar([-sx + .001, y - .034, .0755], [-sx + .001, y + .034, .0755], .0052, rust)
    for (const dy of [-.019, .019]) screws(-sx + .024, y + dy, .0728)
  }
  at(sx - .016, -.03, .0711, .022, .056, .0032, rust)
  bar([sx - .016, -.03, .0728], [sx - .016, -.03, .084], .0055, rust)
  bar([sx - .016, -.03, .084], [sx - .03, -.088, .084], .0045, rust)
  // Both eyes are screwed into the bottom rail, not the glass.
  const eyes = [[-sx + .17, -sy + .022], [sx - .15, -sy + .031]] as const
  for (const [x, y] of eyes) { at(x, y, .0712, .02, .028, .0034, rust); bar([x, y, .0729], [x, y, .079], .0035, rust) }
  bar([eyes[0][0], eyes[0][1], .0825], [eyes[1][0], eyes[1][1], .0825], .0038, rust)

  // ---- Webs grey with dust, spun across the corners. ----
  web(o, -sx + .004, sy - .006, .25, 0, .0735, seed + 8)
  web(o, sx - .004, sy - .006, .19, 3, .0738, seed + 9)
  web(o, -sx + .004, -sy + .006, .12, 1, .0741, seed + 10)
  web(o, cols[2] + barWide / 2 - .002, rows[2] - .02, .13, 0, .0747, seed + 15)

  // ---- A coil of slack wire and a stiffened rag hung on a nail at the upper left. ----
  const nx = -w / 2 - .045, ny = h * .57, black = plain('#1a181b', .6)
  bar([nx, ny, .1205], [nx, ny, .15], .0045, rust)
  for (let i = 0; i < 3; i++) {
    const loop = new T.Mesh(new T.TorusGeometry(.043 + r() * .012, .0032, 6, 32), black)
    loop.position.set(nx + (r() - .5) * .012, ny - .045 - r() * .012, .1262 + i * .0065)
    loop.scale.set(.86 + r() * .2, 1.05 + r() * .15, 1); o.add(loop)
  }
  wire(o, [[nx, ny, .148], [nx - .04, ny - .12, .137], [nx - .052, h * .28, .131], [nx - .025, h * .13, .129], [nx - .034, h * .08, .127]], .0032, '#1a181b')
  const cloth = new T.PlaneGeometry(.062, .2, 10, 20), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const down = .5 - p.getY(i) / .2, u = p.getX(i) / .062
    // Gathered at the nail, falling into folds, frayed along the hem.
    p.setXYZ(i, p.getX(i) * (.35 + down * .75) + Math.sin(down * 5) * .006, p.getY(i) - .1 - (down > .97 ? r() * .028 : 0), Math.sin(u * 17 + down * 2) * .0045 * Math.min(1, down * 3))
  }
  cloth.computeVertexNormals()
  const weave = canvasMap(64, 192, c => {
    c.fillStyle = '#4f5a57'; c.fillRect(0, 0, 64, 192)
    for (let y = 0; y < 192; y += 3) { c.fillStyle = 'rgba(14,16,16,.3)'; c.fillRect(0, y, 64, 1) }
    for (let x = 0; x < 64; x += 3) { c.fillStyle = 'rgba(176,184,176,.14)'; c.fillRect(x, 0, 1, 192) }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(48,34,22,' + r() * .4 + ')'; c.beginPath(); c.ellipse(r() * 64, 192 - r() * r() * 190, 2 + r() * 12, 3 + r() * 16, 0, 0, 7); c.fill() }
  })
  const rag = new T.Mesh(cloth, new T.MeshStandardMaterial({ map: weave, bumpMap: weave, roughness: 1, side: T.DoubleSide }))
  rag.position.set(nx + .017, ny - .004, .1455); o.add(rag)
}
