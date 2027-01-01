import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Point = [number, number]

const knots = [0, .17, .41, .58, .84, 1]

// The free edge pulls in towards the corner. Use the same curve to hang the loose ends.
function fringe(turn: number, t: number): Point {
  const [gx, gy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][turn]
  // Unequal spans droop between the points where the outer cord is held up.
  const span = knots.findIndex(k => k > t) - 1
  const f = span < 0 ? 0 : (t - knots[span]) / (knots[span + 1] - knots[span])
  const sag = span < 0 ? 0 : f * (1 - f) * [.04, .12, .07, .16, .055][span]
  const s = 1 - t
  return [.87 * s * s + 2 * s * t * (.24 + gx * .12) + gx * sag, .79 * t * t + 2 * s * t * (.26 + gy * .12) + gy * sag]
}

// An old corner cobweb, long abandoned and heavy with dust: a grey gauze felted into the angle, bellying under its
// own weight, fine threads running out from it, slack loops between them and a few dirty ropes hanging free. Two
// layers stand a few millimetres apart, so it shifts against itself as a walker passes. 'turn' picks the corner:
// 0 top left, 1 bottom left, 2 bottom right, 3 top right. The corner is at x, y and nothing lies behind z.
export function cornerWeb(o: T.Object3D, x: number, y: number, reach: number, turn: number, z: number, seed: number) {
  // How far the web stands forward at a share u along and v down from its corner: flat on the timber, full between.
  const belly = (u: number, v: number) => Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) * Math.sin(Math.min(1, v * 1.5) * Math.PI / 2) * Math.max(0, 1 - (u + v) * .6) * reach * .09
  for (const layer of [0, 1]) {
    const map = webMap(turn, random(seed * 31 + layer), layer)
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    const g = new T.PlaneGeometry(reach, reach, 16, 16), p = g.attributes.position
    g.translate(reach / 2, -reach / 2, 0)
    for (let i = 0; i < p.count; i++) p.setZ(i, belly(p.getX(i) / reach, -p.getY(i) / reach) * (1 + layer * .35))
    g.rotateZ(turn * Math.PI / 2)
    g.computeVertexNormals()
    const material = new T.MeshStandardMaterial({ map, roughness: 1, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
    material.userData.weathered = true
    const m = new T.Mesh(g, material)
    m.position.set(x, y, z + layer * .003)
    m.renderOrder = 1 + layer
    o.add(m)
  }
  // Ropes of web and dirt that have come away from a corner overhead and swing just clear of the sheet.
  if (turn !== 0 && turn !== 3) return
  const r = random(seed + 97), way = turn === 0 ? 1 : -1
  const silk = new T.MeshStandardMaterial({ color: '#b4aa9b', emissive: '#b4aa9b', emissiveIntensity: .08, roughness: 1, transparent: true, opacity: .5, depthWrite: false })
  silk.userData.weathered = true
  for (let i = 0; i < 3; i++) {
    const [u, v] = fringe(turn, .16 + i * .27 + r() * .12)
    const long = reach * (.18 + r() * .24)
    const across = turn === 0 ? u : v, down = turn === 0 ? v : u
    const sway = (r() - .5) * .016
    const path = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, j) => {
      const t = j / 8, a = across + sway * (Math.sin(t * Math.PI) + .4 * t) / reach
      const b = down + long * t / reach
      const depth = z + .0038 + belly(a, b) * 1.35 + t * .002
      return new T.Vector3(x + way * a * reach, y - b * reach, depth)
    }))
    o.add(new T.Mesh(new T.TubeGeometry(path, 16, .00025 + r() * .0003, 4), silk))
  }
}

function webMap(turn: number, r: () => number, layer: number) {
  const S = 1024
  // Which way is down on the drawing, once it has been turned into its corner.
  const [gx, gy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][turn]
  return canvasMap(S, S, c => {
    // Drawn with the corner at the top left. Dust has turned the silk a dull warm grey.
    const grey = (a: number, k = 0) => 'rgba(' + (158 + k) + ',' + (149 + k) + ',' + (136 + k) + ',' + a + ')'
    const bend = (a: Point, b: Point, sag: number): Point => [(a[0] + b[0]) / 2 + gx * sag, (a[1] + b[1]) / 2 + gy * sag]
    const thread = (a: Point, b: Point, sag: number, wide: number, alpha: number, tone = 0) => {
      const [mx, my] = bend(a, b, sag)
      c.strokeStyle = grey(alpha, tone); c.lineWidth = wide
      c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(mx, my, ...b); c.stroke()
      return (t: number): Point => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * my + t * t * b[1]]
    }
    // Soft fluff: no hard edge anywhere.
    const fluff = (p: Point, size: number, alpha: number, tone = 0) => {
      const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], size)
      g.addColorStop(0, grey(alpha, tone)); g.addColorStop(.5, grey(alpha * .5, tone)); g.addColorStop(1, grey(0, tone))
      c.fillStyle = g; c.fillRect(p[0] - size, p[1] - size, size * 2, size * 2)
    }
    const rim = (t: number): Point => {
      const [u, v] = fringe(turn, t)
      return [u * S, v * S]
    }
    const anchors = layer ? knots : [0, .13 + r() * .1, .34 + r() * .09, .55 + r() * .1, .76 + r() * .12, 1]
    const spokes = anchors.map(t => {
      const end = rim(t)
      const sag = Math.min(30 + r() * 54, end[0] * .42, end[1] * .42)
      return thread([0, 0], end, sag, layer ? 3.4 : 3, layer ? .88 : .62, 48)
    })
    const along = (i: number, t: number) => spokes[i](t)
    // Gauze between neighbouring lines: several sheets, one over another, thinning out to a sagging free edge.
    for (let i = 0; i < spokes.length - 1; i++) for (let k = 0; k < 3; k++) {
      const t = (layer ? .2 : .34) + k * .09 + r() * .2, a = along(i, t), b = along(i + 1, t * (.65 + r() * .5))
      const [mx, my] = bend(a, b, 20 + r() * 80)
      const felt = c.createRadialGradient(0, 0, 0, 0, 0, S * t)
      felt.addColorStop(0, grey(.26, -20)); felt.addColorStop(.5, grey(layer ? .05 : .09)); felt.addColorStop(1, grey(0))
      c.fillStyle = felt
      c.beginPath(); c.moveTo(0, 0); c.lineTo(...a); c.quadraticCurveTo(mx * .84, my * .84, ...b); c.closePath(); c.fill()
      thread(a, b, 20 + r() * 80, 2.2, .64, 42)
    }
    // Slack loops from line to line; some have parted and hang from one end.
    for (let i = 0; i < spokes.length - 1; i++) for (let t = .08; t < .85; t += .02 + r() * .045) {
      const a = along(i, t * (.85 + r() * .3)), b = along(i + 1, t * (.85 + r() * .3))
      const span = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (r() < .15) { thread(a, [a[0] + gx * span * .7 + (r() - .5) * 40, a[1] + gy * span * .7 + (r() - .5) * 40], (r() - .5) * 20, 1.2, .35 + r() * .35, 10); continue }
      const at = thread(a, b, span * (.06 + r() * .34), 1 + r() * 1.8, .32 + r() * .49, 34)
      if (r() < .22) fluff(at(.2 + r() * .6), 4 + r() * r() * 22, .25 + r() * .45, -20)
    }
    // Lint through it all, curled and very fine.
    for (let i = 0; i < 2600; i++) {
      const a = r() * Math.PI / 2, d = r() * r() * S * .62, p: Point = [Math.cos(a) * d, Math.sin(a) * d], way = r() * Math.PI * 2, long = 5 + r() * 16
      thread(p, [p[0] + Math.cos(way) * long, p[1] + Math.sin(way) * long], (r() - .5) * 18, .7, .1 + r() * .3, 20)
    }
    // Dust matted into the angle.
    for (let i = 0; i < 160; i++) {
      const a = r() * Math.PI / 2, d = r() ** 2 * S * .34
      fluff([Math.cos(a) * d, Math.sin(a) * d], 8 + r() * 34, .1 + r() * .22, r() < .5 ? -34 : 8)
    }
    // Torn through where something has brushed past.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 11; i++) {
      const a = .15 + r() * 1.25, d = S * (.22 + r() * .45), px = Math.cos(a) * d, py = Math.sin(a) * d, R = 18 + r() * 54
      const hole = c.createRadialGradient(px, py, R * .5, px, py, R)
      hole.addColorStop(0, 'rgba(0,0,0,.9)'); hole.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = hole; c.fillRect(px - R, py - R, R * 2, R * 2)
    }
    c.globalCompositeOperation = 'source-over'
    // A surviving cord carries the dust in uneven tufts. Keep it on the outer sheet only.
    if (layer) {
      c.lineCap = 'round'
      for (let i = 0; i < 96; i++) {
        const a = rim(i / 96), b = rim((i + 1) / 96)
        thread(a, b, 0, 1.8 + r() * 2.2, .52 + r() * .42, 42)
        if (r() < .14) {
          const tie = thread(a, along(1 + Math.floor(r() * 4), .6 + r() * .35), 12 + r() * 54, 2.4, .72, 52)
          fluff(tie(r()), 3 + r() * 6, .62, 30)
        }
        if (r() < .35) {
          const at = thread(a, b, 4 + r() * 12, 2, .6, 16)
          fluff(at(.5), 5 + r() * 8, .62, 8)
        }
      }
    }
    // A few husks and flakes of paint caught in it, small and dull.
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI / 2, d = S * (.08 + r() * .4)
      c.fillStyle = 'rgba(52,42,34,.75)'
      c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 5, 1 + r() * 2.5, r() * 3, 0, 7); c.fill()
    }
  })
}
