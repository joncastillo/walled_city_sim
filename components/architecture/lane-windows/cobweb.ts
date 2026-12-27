import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Ctx = CanvasRenderingContext2D
type Point = [number, number]

// An old corner cobweb, long abandoned and heavy with dust: a few taut lines out from the angle, slack rungs sagging
// between them, felted patches of old sheet web, clots and loose tails. Two layers stand a few millimetres apart, so
// it shifts against itself as a walker passes. 'turn' picks the corner: 0 top left, 1 bottom left, 2 bottom right,
// 3 top right. The corner is at x, y and the nearer layer lies 3 mm in front of z.
export function cornerWeb(o: T.Object3D, x: number, y: number, reach: number, turn: number, z: number, seed: number) {
  for (const layer of [0, 1]) {
    const map = webMap(turn, random(seed * 31 + layer), layer)
    const g = new T.PlaneGeometry(reach, reach, 8, 8)
    g.translate(reach / 2, -reach / 2, 0).rotateZ(turn * Math.PI / 2)
    const material = new T.MeshStandardMaterial({ map, roughness: 1, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
    material.userData.weathered = true
    const m = new T.Mesh(g, material)
    m.position.set(x, y, z + layer * .003)
    m.renderOrder = 1 + layer
    o.add(m)
  }
}

function webMap(turn: number, r: () => number, layer: number) {
  const S = 512
  // Which way is down on the drawing, once it has been turned into its corner.
  const [gx, gy] = [[0, 1], [-1, 0], [0, -1], [1, 0]][turn]
  return canvasMap(S, S, c => {
    // Drawn with the corner at the top left. Dust has turned the silk a warm grey.
    const grey = (a: number, k = 0) => 'rgba(' + (172 + k) + ',' + (163 + k) + ',' + (150 + k) + ',' + a + ')'
    const bend = (a: Point, b: Point, sag: number): Point => [(a[0] + b[0]) / 2 + gx * sag, (a[1] + b[1]) / 2 + gy * sag]
    const thread = (a: Point, b: Point, sag: number, wide: number, alpha: number, tone = 0) => {
      const [mx, my] = bend(a, b, sag)
      c.strokeStyle = grey(alpha, tone); c.lineWidth = wide
      c.beginPath(); c.moveTo(...a); c.quadraticCurveTo(mx, my, ...b); c.stroke()
      return (t: number): Point => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * mx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * my + t * t * b[1]]
    }
    const clot = (p: Point, size: number, alpha: number) => {
      const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], size)
      g.addColorStop(0, grey(alpha, -34)); g.addColorStop(.55, grey(alpha * .6, -20)); g.addColorStop(1, grey(0, -20))
      c.fillStyle = g; c.fillRect(p[0] - size, p[1] - size, size * 2, size * 2)
    }
    // The lines out from the angle, unevenly spread, the two outermost lying along the timber.
    const spokes = [.02, .2 + r() * .12, .45 + r() * .14, .68 + r() * .1, .88 + r() * .08, 1.55].map((a, i, all): Point => {
      const far = S * (i === 0 || i === all.length - 1 ? .62 : .42 + r() * .36)
      return [Math.max(3, Math.cos(a) * far), Math.max(3, Math.sin(a) * far)]
    })
    const along = (i: number, t: number): Point => [spokes[i][0] * t, spokes[i][1] * t]
    // Sheet web felted with dust between neighbouring lines, its free edge scalloped where it has sagged.
    for (let i = 0; i < spokes.length - 1; i++) {
      const t = (layer ? .24 : .42) + r() * .3, a = along(i, t), b = along(i + 1, t * (.65 + r() * .5))
      const [mx, my] = bend(a, b, 6 + r() * 34), inward: Point = [mx * .84, my * .84]
      const felt = c.createRadialGradient(0, 0, 0, 0, 0, S * t)
      felt.addColorStop(0, grey(.8, -28)); felt.addColorStop(.6, grey(layer ? .2 : .36, -10)); felt.addColorStop(1, grey(layer ? .1 : .22))
      c.fillStyle = felt
      c.beginPath(); c.moveTo(0, 0); c.lineTo(...a); c.quadraticCurveTo(...inward, ...b); c.closePath(); c.fill()
      thread(a, b, 6 + r() * 30, 2.2, .7, 14)
    }
    // Each is slack, and frays thinner and fainter towards its far end.
    for (const end of spokes) {
      const sag = 14 + r() * 34, mid: Point = [end[0] * .55 + gx * sag * .7, end[1] * .55 + gy * sag * .7]
      thread([0, 0], mid, sag * .3, 1.4 + r(), .5 + r() * .25, 6)
      thread(mid, end, sag * .5, .6 + r() * .6, .3 + r() * .3)
    }
    // Slack rungs from line to line, closer together near the angle; many have parted and hang from one end.
    for (let i = 0; i < spokes.length - 1; i++) for (let t = .12; t < .82; t += .035 + r() * .07) {
      const a = along(i, t * (.9 + r() * .2)), b = along(i + 1, t * (.9 + r() * .2))
      const span = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (r() < .18) { thread(a, [a[0] + gx * span * .7 + (r() - .5) * 20, a[1] + gy * span * .7 + (r() - .5) * 20], (r() - .5) * 8, 1 + r(), .4 + r() * .3); continue }
      const at = thread(a, b, span * (.08 + r() * .3), .7 + r() * 1.3, .25 + r() * .4)
      if (r() < .3) clot(at(.15 + r() * .7), 2.5 + r() * r() * 11, .5 + r() * .45)
    }
    // Felted fibre through it all.
    for (let i = 0; i < 1500; i++) {
      const a = r() * Math.PI / 2, d = r() * r() * S * .6, p: Point = [Math.cos(a) * d, Math.sin(a) * d], turnBy = r() * Math.PI, long = 4 + r() * 14
      thread(p, [p[0] + Math.cos(turnBy) * long, p[1] + Math.sin(turnBy) * long], (r() - .5) * 6, .6 + r() * .9, .12 + r() * .3)
    }
    // Loose tails weighted with dirt.
    for (let i = 0; i < 7; i++) {
      const k = 1 + (r() * (spokes.length - 2) | 0), a = along(k, .3 + r() * .55), long = 24 + r() * r() * 130
      const b: Point = [a[0] + gx * long + (r() - .5) * 24, a[1] + gy * long + (r() - .5) * 24]
      thread(a, b, (r() - .5) * 16, 1.4 + r() * 1.6, .5 + r() * .35)
      clot(b, 3 + r() * 7, .85)
    }
    // Torn through where something has brushed past.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 9; i++) {
      const a = .15 + r() * 1.25, d = S * (.24 + r() * .42), px = Math.cos(a) * d, py = Math.sin(a) * d, R = 9 + r() * 26
      c.fillStyle = 'rgba(0,0,0,.88)'; c.beginPath()
      for (let k = 0; k < 11; k++) { const b = k / 11 * Math.PI * 2, m = R * (.45 + r() * .9); c.lineTo(px + Math.cos(b) * m, py + Math.sin(b) * m * .7) }
      c.closePath(); c.fill()
    }
    c.globalCompositeOperation = 'source-over'
    // Flies and flakes of paint caught in it.
    for (let i = 0; i < 22; i++) {
      const a = r() * Math.PI / 2, d = r() * S * .5
      c.fillStyle = i % 3 ? 'rgba(30,24,20,.9)' : grey(.85, 26)
      c.beginPath(); c.ellipse(Math.cos(a) * d, Math.sin(a) * d, 1.5 + r() * 4, 1 + r() * 2.5, r() * 3, 0, 7); c.fill()
    }
  })
}
