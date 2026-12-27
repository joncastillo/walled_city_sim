import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A torn dark tarpaulin slung over a pole on two wall arms, with rags and a tied bundle of strips hanging below it,
// as over the pavement in public/references/study-5.jpg. Origin on the wall at the height of the pole, which runs
// along x at -z = out. The lowest strip hangs `drop` below the pole.
export function hungTarp({ width = 1.2, out = .34, drop = .85, seed = 12 } = {}) {
  const g = new T.Group(), r = random(seed), iron = '#4b4438'
  rod(g, [-width / 2 - .1, 0, -out], [width / 2 + .1, 0, -out], .016, '#6a5a3a', 8)
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + .05)
    rod(g, [x, -.012, 0], [x, -.012, -out - .02], .012, iron, 8)
    rod(g, [x, -.26, 0], [x, -.02, -out * .82], .008, iron, 8)
  }
  const sheet = (w: number, h: number, tone: string, torn: number, n: number) => {
    const map = canvasMap(256, 256, c => {
      const q = random(seed * 7 + n)
      c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
      // Soft mottles of dirt and bleaching, then fine runs and creases.
      for (let i = 0; i < 90; i++) {
        const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 60, fade = c.createRadialGradient(x, y, 0, x, y, R)
        fade.addColorStop(0, i % 3 ? 'rgba(6,6,6,.4)' : 'rgba(170,166,150,.22)'); fade.addColorStop(1, 'rgba(60,56,50,0)')
        c.fillStyle = fade; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 700; i++) {
        c.fillStyle = i % 3 ? 'rgba(8,8,8,.28)' : 'rgba(190,184,168,.14)'
        c.fillRect(q() * 256, q() * 256, 1 + q() * 1.5, 2 + q() * q() * 30)
      }
      c.globalCompositeOperation = 'destination-out'
      for (let x = 0; x < 256;) {
        const wide = 5 + q() * 26, deep = q() * q() * torn
        c.beginPath(); c.moveTo(x, 256); c.lineTo(x + wide * q(), 256 - deep); c.lineTo(x + wide, 256); c.fill()
        x += wide * .8
      }
      for (let i = 0; i < torn / 16; i++) { c.beginPath(); c.ellipse(q() * 256, 60 + q() * 170, 2 + q() * 7, 3 + q() * 16, q() * 3, 0, 7); c.fill() }
      c.globalCompositeOperation = 'source-over'
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1, roughness: .78, side: T.DoubleSide, alphaTest: .5 })
  }
  // The sheet rides over the pole: a short lap behind and a long ragged fall in front.
  const fall = (w: number, long: number, x: number, material: T.Material, phase: number) => {
    const geometry = new T.PlaneGeometry(w, long + .18, 30, 30), at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i), s = (long + .18) / 2 - at.getY(i), v = Math.max(0, s - .18) / long
      const over = s < .18, a = s / .18 * Math.PI
      const fold = Math.sin(u * 17 + phase + v * 2) * .035 * Math.min(1, v * 2)
      // Gathered toward the foot, its sides drawn in unevenly and one corner dragging lower than the other.
      const drag = v * v * (u / w * .3 + .09 * Math.sin(u * 9 + phase)) * long
      at.setXYZ(i, x + u * (1 - .34 * v * v) + Math.sin(v * 7 + phase + u * 2) * .03 * v, over ? Math.sin(a) * .024 - (a > Math.PI * .5 ? 0 : .08 * (1 - a / 1.57)) : -(s - .18) - drag,
        -out + (over ? Math.cos(a) * .022 : -.022 - fold - v * .02))
    }
    geometry.computeVertexNormals()
    g.add(new T.Mesh(geometry, material))
  }
  fall(width * .8, drop * .55, -width * .08, sheet(width, drop, '#222322', 120, 1), r() * 6)
  fall(width * .34, drop * .72, width * .32, sheet(width, drop, '#343632', 170, 2), r() * 6)
  // Rags and strips, tan and grubby white, knotted into one bundle that hangs clear below the sheet.
  const neck: [number, number, number] = [width * .16, -drop * .42, -out - .09]
  wire(g, [[neck[0], 0, -out - .03], [neck[0] + .01, neck[1] * .5, -out - .085], neck], .005, '#8a7a58')
  const tones = [sheet(.1, .4, '#a98d62', 120, 3), sheet(.1, .4, '#c9c2ae', 120, 4), sheet(.1, .4, '#6f5a42', 120, 5)]
  for (let i = 0; i < 11; i++) {
    const long = drop * (.3 + r() * .28), w = .035 + r() * .05, turn = r() * Math.PI
    const geometry = new T.PlaneGeometry(w, long, 4, 10), at = geometry.attributes.position, phase = r() * 6
    for (let k = 0; k < at.count; k++) {
      const v = .5 - at.getY(k) / long, spread = .25 + .75 * Math.min(1, v * 2)
      at.setXYZ(k, at.getX(k) * spread + Math.sin(phase) * .06 * v, -v * long, Math.sin(v * 9 + phase) * .012 + Math.cos(phase) * .05 * v)
    }
    geometry.computeVertexNormals()
    const strip = new T.Mesh(geometry, tones[i % 3])
    strip.position.set(neck[0] + (r() - .5) * .05, neck[1], neck[2] + (r() - .5) * .04)
    strip.rotation.y = turn
    g.add(strip)
  }
  const knot = new T.Mesh(new T.IcosahedronGeometry(.035, 1), tones[2])
  knot.scale.set(1.2, .8, .9)
  knot.position.set(...neck)
  g.add(knot)
  return g
}
