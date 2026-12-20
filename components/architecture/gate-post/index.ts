import * as T from 'three'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The jamb beside a folding gate and the stretch of wall past it: a rendered post scratched with numbers, a drain
// pipe, a red daub, thick cables and the silt banked at the foot (P24, right). It faces +z, stands on y = 0 and
// the post is centred on x = 0; the wall runs to the right.
export function gatePost(o: T.Object3D, { height = 2.6, wall = .55, seed = 53 }: { height?: number, wall?: number, seed?: number } = {}) {
  const r = random(seed)
  const render = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 1024, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 1024)
      for (let i = 0; i < 180; i++) {
        const x = q() * 256, y = q() * 1024, R = 3 + q() * q() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, ['rgba(30,20,22,.34)', 'rgba(230,214,205,.24)', 'rgba(96,52,40,.22)'][i % 3]); g.addColorStop(1, 'rgba(80,70,70,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(16,10,12,' + q() * .7 + ')'; c.beginPath(); c.arc(q() * 256, q() * 1024, q() * q() * 4.5, 0, 7); c.fill() }
      for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(20,14,14,.35)' : 'rgba(240,228,220,.18)'; c.fillRect(q() * 256, q() * 1024, 1.6, 1.6) }
      mark?.(c)
      const foot = c.createLinearGradient(0, 740, 0, 1024)
      foot.addColorStop(0, 'rgba(14,8,10,0)'); foot.addColorStop(1, 'rgba(14,8,10,.85)')
      c.fillStyle = foot; c.fillRect(0, 740, 256, 284)
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .85 })
  }
  const slab = (x: number, w: number, d: number, z: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, height, d), m)
    part.position.set(x, height / 2, z)
    o.add(part)
  }
  const dark = new T.MeshStandardMaterial({ color: '#160f14', roughness: .8 })
  slab(0, .2, .14, 0, render(seed + 1, '#8c6650', c => {
    c.strokeStyle = 'rgba(40,24,22,.75)'; c.lineWidth = 4; c.lineCap = 'round'
    c.font = '54px "Segoe Print", cursive'; c.fillStyle = 'rgba(46,28,26,.7)'; c.fillText('126', 70, 300); c.fillText('39', 92, 370)
    const q = random(seed + 7)
    for (let i = 0; i < 16; i++) { const x = 40 + q() * 170, y = 260 + q() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q() * 60 - 20, y + q() * 40 - 10); c.stroke() }
  }))
  slab(-.115, .03, .15, 0, dark)
  slab(.115, .035, .12, -.02, dark)
  slab(.13 + wall / 2, wall, .1, -.08, render(seed + 2, '#a8908a', c => {
    const q = random(seed + 9)
    c.strokeStyle = 'rgba(146,24,36,.8)'; c.lineWidth = 17; c.lineCap = 'round'
    c.beginPath(); c.moveTo(66, 580); c.quadraticCurveTo(100, 530, 140, 560); c.quadraticCurveTo(130, 610, 96, 630); c.quadraticCurveTo(70, 660, 90, 700); c.stroke()
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < .5 ? 'rgba(168,144,138,.7)' : 'rgba(146,24,36,.45)'; c.fillRect(55 + q() * 100, 535 + q() * 170, 2 + q() * 4, 2 + q() * 4) }
  }))
  // Drain pipe with its clip and the wider socket near the floor.
  const pipe = new T.MeshStandardMaterial({ color: '#5a5c66', roughness: .4, metalness: .5 })
  const run = (from: number, to: number, radius: number) => {
    const m = new T.Mesh(new T.CylinderGeometry(radius, radius, to - from, 14), pipe)
    m.position.set(.2, (from + to) / 2, .02)
    o.add(m)
  }
  run(.3, height, .022); run(.2, .52, .045); run(.5, .55, .056); run(1.21, 1.235, .034)
  for (const [k, radius] of [.05, .04, .032].entries()) wire(o, [[.72 - k * .045, height, .02], [.71 - k * .05, 1.5, .03 + k * .02], [.62 - k * .07, .75, .05], [.44 - k * .05, .28, .08], [.34 - k * .02, .02, .12 + k * .05]], radius, '#4a3440')
  rod(o, [.22, .46, .02], [.4, .36, .03], .016, '#5a3a2c')
  // Silt and rubble banked against the foot.
  const silt = new T.MeshStandardMaterial({ color: '#241c1c', roughness: .7 })
  for (let i = 0; i < 260; i++) {
    const a = r() * r(), x = .24 + (r() - .5) * .62, z = .06 + a * .34
    const m = new T.Mesh(new T.IcosahedronGeometry(.012 + r() * .034 * (1 - a), 0), silt)
    m.position.set(x, Math.max(.006, (1 - a * 1.6) * .11 * (1 - Math.abs(x - .24) * 2.4) * r()), z)
    m.rotation.set(r() * 3, r() * 3, 0); m.scale.y = .6
    o.add(m)
  }
}
