import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The surfaces of the frontage: a glazed mosaic wall, painted window trim and pasted paper.
type Ctx = CanvasRenderingContext2D
const TILE = .06, PX = 500

// Soft round stain.
function blot(c: Ctx, x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore()
}

// A map that holds heights or roughness and not colour.
function data(map: T.CanvasTexture) {
  map.colorSpace = T.NoColorSpace
  return map
}

export type Opening = { left: number, right: number, low: number, high: number }

/** The tiled wall, `wide` by `high` metres, its foot at y = 0 and its face at z = `face`. Tiles have fallen from
 *  the top edge, the upper corners and the foot, so the outline steps; each tile is bevelled and set a little
 *  differently, with grout between. `letter` paints over the tiles in canvas pixels. */
export function tiledWall(wide: number, high: number, face: number, deep: number, seed: number,
  letter: (c: Ctx, W: number, H: number) => void, opening?: Opening) {
  const W = Math.round(wide * PX), H = Math.round(high * PX), step = TILE * PX
  const cols = Math.ceil(wide / TILE), rows = Math.ceil(high / TILE)
  const r = random(seed)
  const cells: { x: number, y: number, tone: number, gone: boolean, tilt: number, cracked: boolean }[] = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++)
    cells.push({ x: i * step, y: H - (j + 1) * step, tone: r(), gone: r() < .012 && j < rows - 6, tilt: r() - .5, cracked: r() < .03 })

  const colour = canvasMap(W, H, c => {
    const q = random(seed + 1)
    c.fillStyle = '#8d8471'; c.fillRect(0, 0, W, H)
    for (const t of cells) {
      if (t.gone) {
        c.fillStyle = '#6e675a'; c.fillRect(t.x, t.y, step, step)
        for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(40,34,26,.6)' : 'rgba(170,160,138,.5)'; c.fillRect(t.x + q() * step, t.y + q() * step, 1 + q() * 3, 1 + q() * 2) }
        continue
      }
      const k = t.tone
      c.fillStyle = k < .06 ? '#b7ad93' : k > .95 ? '#e4ded0' : `rgb(${208 + k * 16 | 0},${201 + k * 15 | 0},${180 + k * 14 | 0})`
      c.fillRect(t.x + 1.5, t.y + 1.5, step - 3, step - 3)
      // Glaze pools toward one edge.
      const g = c.createLinearGradient(t.x, t.y, t.x + step * .4, t.y + step)
      g.addColorStop(0, 'rgba(255,252,236,.18)'); g.addColorStop(1, 'rgba(110,94,62,.14)')
      c.fillStyle = g; c.fillRect(t.x + 1.5, t.y + 1.5, step - 3, step - 3)
      if (t.cracked) {
        // A crazed line that wanders from one edge to another.
        c.strokeStyle = 'rgba(64,52,32,.55)'; c.lineWidth = .8; c.beginPath()
        let x = t.x + step * (.2 + q() * .6); c.moveTo(x, t.y + 2)
        for (let y = t.y + 7; y < t.y + step - 1; y += 5) { x += (q() - .42) * 4; c.lineTo(x, y) }
        c.stroke()
      }
    }
    // No two joints hold the same dirt: some are black with mildew, thickest toward the lane, and grime creeps
    // from them over the edge of the glaze.
    for (const t of cells) {
      if (t.gone) continue
      const low = t.y / H
      for (const [x, y, w, h] of [[t.x, t.y, step, 1.6], [t.x, t.y, 1.6, step]]) {
        const dirt = q() * (.25 + low * low * .7)
        c.fillStyle = `rgba(52,42,24,${dirt})`; c.fillRect(x - .8, y - .8, w + .8, h + .8)
        if (q() < .05 + low * .12) blot(c, x + q() * w, y + q() * h, 3 + q() * 9, 3 + q() * 9, '40,34,18', .3 + q() * .35)
      }
    }
    letter(c, W, H)
    // Keep the shadow on the tile bed. A separate oversized plane shrinks the whole fitted front.
    if (opening) {
      const { left, right, low, high } = opening
      c.save()
      c.shadowColor = 'rgba(32,21,12,.72)'
      c.shadowBlur = 14
      c.shadowOffsetY = 9
      c.fillStyle = '#473a29'
      c.fillRect(W / 2 + left * PX - 12, H - high * PX - 17, (right - left) * PX + 24, (high - low) * PX + 38)
      c.restore()
    }
    // The lettering has flaked, and the grout shows through it again.
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(206,198,176,.75)'; c.fillRect(q() * W, q() * H * .2, 1 + q() * q() * 5, 1 + q() * 2) }
    c.strokeStyle = 'rgba(126,114,90,.45)'; c.lineWidth = 2
    for (let x = 0; x <= W; x += step) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke() }
    for (let y = H; y >= 0; y -= step) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke() }
    // Soot under the eaves, rain carried down the face, and hands and shoulders along the middle.
    const soot = c.createLinearGradient(0, 0, 0, H * .3)
    soot.addColorStop(0, 'rgba(52,44,28,.55)'); soot.addColorStop(1, 'rgba(52,44,28,0)')
    c.fillStyle = soot; c.fillRect(0, 0, W, H * .3)
    for (let i = 0; i < 46; i++) {
      const x = q() * W, y = q() < .6 ? 0 : q() * H * .5, long = 60 + q() * q() * H * .5
      const g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, `rgba(86,66,34,${.16 + q() * .24})`); g.addColorStop(1, 'rgba(86,66,34,0)')
      c.fillStyle = g; c.fillRect(x, y, 2 + q() * q() * 16, long)
    }
    for (let i = 0; i < 60; i++) blot(c, q() * W, q() * H, 14 + q() * 90, 20 + q() * 120, '104,86,52', .14)
    // Glue and torn corners left by older notices.
    for (let i = 0; i < 14; i++) {
      const x = q() * W * .66, y = H * (.53 + q() * .32), w = 20 + q() * 70, t = 20 + q() * 80
      c.fillStyle = 'rgba(150,122,70,.16)'; c.fillRect(x, y, w, t)
      c.fillStyle = 'rgba(226,218,190,.8)'
      for (const u of [x, x + w - 8]) { c.beginPath(); c.moveTo(u, y); c.lineTo(u + 6 + q() * 8, y + q() * 4); c.lineTo(u + q() * 5, y + 5 + q() * 10); c.fill() }
    }
    // Damp climbs from the lane, black where it stays wet.
    const damp = c.createLinearGradient(0, H - .5 * PX, 0, H)
    damp.addColorStop(0, 'rgba(66,52,28,0)'); damp.addColorStop(.6, 'rgba(58,46,26,.35)'); damp.addColorStop(1, 'rgba(28,22,12,.85)')
    c.fillStyle = damp; c.fillRect(0, H - .5 * PX, W, .5 * PX)
    for (let i = 0; i < 70; i++) blot(c, q() * W, H - q() * q() * .28 * PX, 10 + q() * 40, 8 + q() * 34, '36,34,18', .24)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = `rgba(48,36,20,${q() * .4})`
      const low = i % 3 === 0
      c.fillRect(q() * W, low ? H - q() * q() * .4 * PX : q() * H, 1 + q() * 1.6, 1 + q() * 1.6)
    }
  })

  const relief = data(canvasMap(W, H, c => {
    const q = random(seed + 2)
    c.fillStyle = '#505050'; c.fillRect(0, 0, W, H)
    for (const t of cells) {
      if (t.gone) {
        c.fillStyle = '#282828'; c.fillRect(t.x, t.y, step, step)
        for (let i = 0; i < 30; i++) { c.fillStyle = i % 2 ? '#404040' : '#181818'; c.fillRect(t.x + q() * (step - 4), t.y + q() * (step - 4), 2 + q() * 3, 2 + q() * 3) }
        continue
      }
      // Three nested squares round the edge off into the grout.
      const g = c.createLinearGradient(t.x, t.y, t.x + step, t.y + step), v = 190 + t.tilt * 40 | 0
      g.addColorStop(0, `rgb(${v + 14},${v + 14},${v + 14})`); g.addColorStop(1, `rgb(${v - 14},${v - 14},${v - 14})`)
      for (const [inset, fill] of [[1.5, '#808080'], [2.5, '#a4a4a4'], [3.5, g]] as const) { c.fillStyle = fill; c.fillRect(t.x + inset, t.y + inset, step - inset * 2, step - inset * 2) }
    }
  }))

  const gloss = data(canvasMap(W, H, c => {
    const q = random(seed + 3)
    c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, W, H)
    for (const t of cells) if (!t.gone) { const v = 72 + t.tone * 40 | 0; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(t.x + 2.5, t.y + 2.5, step - 5, step - 5) }
    for (let i = 0; i < 90; i++) blot(c, q() * W, q() * H, 10 + q() * 60, 16 + q() * 90, '220,220,220', .5)
    const foot = c.createLinearGradient(0, H - .4 * PX, 0, H)
    foot.addColorStop(0, 'rgba(200,200,200,0)'); foot.addColorStop(1, 'rgba(200,200,200,.8)')
    c.fillStyle = foot; c.fillRect(0, H - .4 * PX, W, .4 * PX)
  }))

  // The outline, anticlockwise from the lower left: whole tiles lost at the corners and along the top.
  const half = wide / 2, t = TILE
  // One ragged bite out of the top row and a single tile elsewhere, not a regular pattern.
  const bite = 2 + Math.floor(r() * (cols - 9)), lone = bite + 5 + Math.floor(r() * 3)
  const top = (i: number) => high - (i === bite ? .45 : i === bite + 1 ? 1 : i === bite + 2 ? .7 : i === lone ? .4 : 0) * t
  const points: [number, number][] = [
    [-half + t, 0], [half - t * .5, 0], [half - t * .5, t], [half, t], [half, high - t * 3], [half - t * .45, high - t * 3],
    [half - t * .45, high - t], [half - t, high - t],
  ]
  for (let i = cols - 2; i >= 1; i--) {
    const x1 = Math.min(half - t, -half + (i + 1) * t), x0 = -half + i * t
    if (x1 <= x0) continue
    const y = top(i)
    points.push([x1, y])
    // A fractured tile leaves an angled edge. Keep the intact courses level.
    if (opening && x1 - x0 > .03 && y < high && y > high - t) {
      points.push([x1 - .012, y - r() * .009], [x0 + .016, y + r() * .013], [x0 + .006, y - .004])
    }
    points.push([x0, y])
  }
  points.push([-half + t, high - t * 2], [-half + t * .4, high - t * 2], [-half + t * .4, high - t * 4], [-half, high - t * 4])
  if (opening) {
    // Chips along the damp bottom courses stop short of the paper.
    points.push([-half, 3 * t], [-half + .009, 3 * t - .006], [-half + .004, 2 * t], [-half + .017, 1.4 * t])
  }
  points.push([-half, t], [-half + t, t])
  const shape = new T.Shape()
  points.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y))
  if (opening) {
    const { left, right, low, high } = opening
    const cut = new T.Path()
    cut.moveTo(left, low)
    cut.lineTo(left, high)
    cut.lineTo(right, high)
    cut.lineTo(right, low)
    cut.closePath()
    shape.holes.push(cut)
  }
  const geometry = new T.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false })
  geometry.translate(0, 0, face - deep)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const inward = face - at.getZ(i)
    // Fold the texture inward at exposed edges so the damp foot cannot wrap onto the top.
    const dx = opening && at.getX(i) > 0 ? -inward : inward
    const dy = opening && at.getY(i) > high / 2 ? -inward : inward
    uv.setXY(i, (at.getX(i) + dx + half) / wide, (at.getY(i) + dy) / high)
  }
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map: colour, bumpMap: relief, bumpScale: 2.5, roughnessMap: gloss, roughness: 1 }))
}

/** A trim member with eased arrises: thick paint over cement or timber, chipped along the edges, dirt under
 *  its lower edge. `grain` runs the brush marks up a post instead of along a rail. */
export function paintedMember(w: number, h: number, d: number, base: string, seed: number, grain = false) {
  // The sheet is as broad as the member's broader face, so chips on the side of a post are not drawn out.
  const W = Math.max(24, Math.round((grain ? Math.max(w, d) : w) * 600)), H = Math.max(24, Math.round((grain ? h : Math.max(h, d)) * 600))
  const map = canvasMap(W, H, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, W, H)
    const area = W * H
    for (let i = 0; i < area / 700 + 14; i++) blot(c, q() * W, q() * H, 3 + q() * 26, 3 + q() * 18, q() < .7 ? '62,50,30' : '224,216,192', .28)
    for (let i = 0; i < area / 90; i++) {
      c.fillStyle = q() < .6 ? 'rgba(44,34,20,.3)' : 'rgba(232,226,204,.22)'
      const long = 3 + q() * 22
      c.fillRect(q() * W, q() * H, grain ? 1 : long, grain ? long : 1)
    }
    // Chips gather on the edges: an old coat shows round bare grey.
    for (let i = 0; i < (W + H) / 38; i++) {
      const along = q(), side = q() < .5
      const x = grain ? (side ? q() * 3 : W - q() * 3) : along * W, y = grain ? along * H : side ? q() * 3 : H - q() * 3
      const R = 1 + q() * q() * (grain ? 3 : 6)
      for (const [fill, k] of [['#c2b89c', 1.5], [q() < .5 ? '#6a5e48' : '#867c68', 1]] as const) {
        c.fillStyle = fill; c.beginPath()
        for (let n = 0; n < 6; n++) { const a = n / 6 * 6.283, s = R * k * (.4 + q() * .8); c.lineTo(x + Math.cos(a) * s * (grain ? .7 : 1.5), y + Math.sin(a) * s * (grain ? 1.5 : .7)) }
        c.fill()
      }
    }
    const under = c.createLinearGradient(0, H * (grain ? .8 : .45), 0, H)
    under.addColorStop(0, 'rgba(40,30,16,0)'); under.addColorStop(1, 'rgba(40,30,16,.6)')
    c.fillStyle = under; c.fillRect(0, 0, W, H)
    for (let i = 0; i < area / 140; i++) { c.fillStyle = `rgba(30,22,12,${q() * .35})`; c.fillRect(q() * W, q() * H, 1.3, 1.3) }
  })
  const geometry = new RoundedBoxGeometry(w, h, d, 2, Math.min(.006, w / 3, h / 3, d / 3))
  return new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, roughness: .62 }))
}

export type Sheet = { x: number, y: number, w: number, h: number, turn: number }

// Whether a later sheet lies over this point of the wall.
const covered = (x: number, y: number, later: Sheet[]) => later.some(s => Math.abs(x - s.x) < s.w / 2 + .02 && Math.abs(y - s.y) < s.h / 2 + .02)

/** One pasted sheet at depth z: torn at the edges, creased, a little askew. A lower corner that no later sheet
 *  covers and that hangs below `loose` has come unstuck and stands off the wall. */
export function pasted(s: Sheet, z: number, later: Sheet[], loose: number, seed: number, paint: (c: Ctx, W: number, H: number, q: () => number) => void) {
  const SCALE = 1.75
  const map = canvasMap(Math.round(s.w * 700), Math.round(s.h * 700), c => {
    const q = random(seed), W = c.canvas.width / SCALE, H = c.canvas.height / SCALE
    c.scale(SCALE, SCALE)
    c.beginPath(); c.moveTo(q() * 2, q() * 2)
    for (let x = 8; x < W; x += 8) c.lineTo(x, q() * 1.6)
    c.lineTo(W - q() * 2, q() * 2)
    for (let y = 8; y < H; y += 8) c.lineTo(W - q() * 1.8, y)
    // Some have lost a lower corner.
    const lost = q() < .3 ? Math.min(W, H) * (.12 + q() * .2) : 0
    c.lineTo(W, H - lost); c.lineTo(W - lost * .6, H - lost * .5); c.lineTo(W - lost, H - q() * 2)
    for (let x = W - lost - 6; x > 0; x -= 6) c.lineTo(x, H - q() * 4)
    for (let y = H - 8; y > 0; y -= 8) c.lineTo(q() * 1.8, y)
    c.closePath(); c.clip()
    paint(c, W, H, q)
    // Cockles and creases, each a light edge beside a dark one.
    for (let i = 0; i < 7; i++) {
      const x = q() * W, y = q() * H, dx = (q() - .5) * W * .8, dy = (q() - .5) * H * .25
      for (const [off, fill] of [[0, 'rgba(255,248,228,.28)'], [1.2, 'rgba(70,52,28,.24)']] as const) {
        c.strokeStyle = fill; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + off); c.lineTo(x + dx, y + dy + off); c.stroke()
      }
    }
    for (let i = 0; i < 6; i++) blot(c, q() * W, q() * H, 4 + q() * W * .35, 4 + q() * H * .3, '128,96,44', .3)
    for (let i = 0; i < W * H / 70; i++) { c.fillStyle = `rgba(62,46,24,${q() * .35})`; c.fillRect(q() * W, q() * H, .8 + q(), .8 + q()) }
  })
  const geometry = new T.PlaneGeometry(s.w, s.h, 8, 8)
  const at = geometry.attributes.position, cos = Math.cos(s.turn), sin = Math.sin(s.turn), r = random(seed + 1)
  const lifts = [-1, 1].map(side => {
    const x = s.x + side * s.w / 2, y = s.y - s.h / 2
    return y < loose && !covered(x, y, later) && r() < .7 ? .003 + r() * .009 : 0
  })
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / s.w + .5, v = at.getY(i) / s.h + .5
    let lift = 0
    lifts.forEach((most, k) => { lift += most * Math.max(0, 1 - Math.hypot((u - k) * s.w, v * s.h) / .07) ** 2 })
    const x = at.getX(i), y = at.getY(i)
    at.setXYZ(i, x * cos - y * sin, x * sin + y * cos, lift)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .85 }))
  mesh.position.set(s.x, s.y, z)
  return mesh
}
