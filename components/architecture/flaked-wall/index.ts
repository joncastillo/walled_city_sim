import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A stretch of wall whose pale paint is flaking over dark damp render, between a door post with its latch and a
// run of drain pipe and fuse boxes (P34). It faces +z, 1 m wide and 1.45 m tall, centred on x = 0, y = 0.
export function flakedWall(o: T.Object3D, { seed = 79 }: { seed?: number } = {}) {
  const r = random(seed)
  const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453; return s - Math.floor(s) }
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
  }
  const fbm = (x: number, y: number) => noise(x, y) * .5 + noise(x * 2.3, y * 2.3) * .27 + noise(x * 5.1, y * 5.1) * .15 + noise(x * 12, y * 12) * .08
  const W = 512, H = 742
  const map = canvasMap(W, H, c => {
    const img = c.createImageData(W, H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, fine = noise(x / 2.4, y / 2.4)
      let v = 176 + (fbm(x / 90, y / 120) - .5) * 70
      // Lifted paint shows mid grey, deeper loss shows the dark render, both with torn edges.
      if (fbm(x / 34 + 9, y / 52) + (fine - .5) * .12 < .44) v = 126 + (fine - .5) * 40
      if (fbm(x / 26 + 31, y / 34 + 7) + (fine - .5) * .1 < .24 + .2 * Math.exp(-(((x / W - .48) / .2) ** 2 + ((y / H - .38) / .13) ** 2))) v = 52 + (fine - .5) * 46
      // Vertical tide of dirt down the middle and along the foot.
      v *= 1 - .3 * Math.max(0, noise(x / 11, y / 160) - .55) * 2 - .25 * Math.max(0, y / H - .72)
      v += (fine - .5) * 40
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v * .97; img.data[i + 3] = 255
    }
    c.putImageData(img, 0, 0)
    // Soften the grain, as the print does.
    c.filter = 'blur(1.4px)'; c.drawImage(c.canvas, 0, 0); c.filter = 'none'
    const q = random(seed + 1)
    // Bills pasted over bills, each torn back to show what is under it.
    const torn = (x: number, y: number, w: number, h: number) => {
      c.beginPath()
      for (let i = 0; i < 40; i++) {
        const t = i / 40 * 4, side = Math.floor(t), u = t - side, j = q() < .12 ? 16 : 5
        const [px, py] = [[u, 0], [1, u], [1 - u, 1], [0, 1 - u]][side]
        c.lineTo(x + px * w + (q() - .5) * j * 2, y + py * h + (q() - .5) * j * 2)
      }
      c.closePath()
    }
    for (let i = 0; i < 24; i++) {
      const x = 120 + q() * 220, y = 120 + q() * 430, w = 36 + q() * 90, h = 30 + q() * 110, v = 100 + q() * 125 | 0
      c.fillStyle = 'rgba(20,18,16,.45)'; torn(x + 3, y + 4, w, h); c.fill()
      c.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 5) + ')'; torn(x, y, w, h); c.fill()
      if (i % 3 === 0) continue
      // columns of faded print
      c.fillStyle = v > 150 ? 'rgba(30,28,26,.6)' : 'rgba(225,222,214,.45)'
      for (let col = x + 8; col < x + w - 8; col += 10) for (let row = y + 8; row < y + h - 10; row += 8) if (q() < .7) c.fillRect(col, row, 4 + q() * 3, 3 + q() * 3)
    }
    // Torn bills and the dark holes where fittings came away.
    const scrap = (x: number, y: number, w: number, h: number, tone: string) => {
      c.fillStyle = tone; c.beginPath()
      for (let i = 0; i < 16; i++) {
        const t = i / 16 * 4, side = Math.floor(t), u = t - side
        const [px, py] = [[u, 0], [1, u], [1 - u, 1], [0, 1 - u]][side]
        c.lineTo(x + px * w + (q() - .5) * 9, y + py * h + (q() - .5) * 9)
      }
      c.fill()
    }
    scrap(180, 196, 92, 26, '#d8d6cf'); scrap(272, 184, 46, 42, '#2b2a28'); scrap(246, 228, 40, 22, '#3a3936'); scrap(196, 320, 46, 70, '#31302d')
    scrap(236, 352, 30, 30, '#1f1e1c'); scrap(128, 500, 16, 96, '#2c2b29'); scrap(150, 560, 26, 50, '#d2d0c8'); scrap(330, 420, 34, 52, '#c9c7bf')
    for (let i = 0; i < 700; i++) { c.fillStyle = q() < .7 ? 'rgba(24,22,20,.6)' : 'rgba(238,236,228,.6)'; c.fillRect(q() * W, q() * H, 1 + q() * 5, 1 + q() * 4) }
  })
  const wall = new T.Mesh(new T.PlaneGeometry(1, 1.45), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .92 }))
  o.add(wall)
  const mat = (color: string, rough = .75) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: .15 })
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
  }
  const bar = (x: number, radius: number, z: number, from: number, to: number, m: T.Material) => {
    const part = new T.Mesh(new T.CylinderGeometry(radius, radius, to - from, 12), m)
    part.position.set(x, (from + to) / 2, z)
    o.add(part)
  }
  const post = mat('#55534e'), dark = mat('#1d1c1a'), pale = mat('#b8b6ae', .5), pipe = mat('#6e6c66', .5)
  // Door post and latch at the left.
  slab(-.46, 0, .02, .09, 1.5, .04, dark)
  bar(-.385, .017, .035, -.75, .75, pale)
  slab(-.33, 0, .012, .05, 1.5, .022, post)
  slab(-.45, -.33, .05, .055, .16, .03, pale); slab(-.45, -.36, .072, .02, .06, .012, dark)
  // Pipes, fuse boxes and the panel at the right.
  bar(.245, .022, .03, -.75, .22, pipe); bar(.29, .012, .02, -.75, .75, dark)
  slab(.36, .34, .012, .12, .3, .024, dark); for (const x of [.33, .36, .39]) bar(x, .004, .03, .2, .48, post)
  for (const [x, y, w, h] of [[.28, .1, .075, .14], [.36, .08, .07, .13], [.29, -.07, .08, .14], [.38, -.11, .05, .09]]) {
    slab(x, y, .045, w, h, .07, post); slab(x, y + h / 2 + .01, .05, w + .014, .018, .085, dark); slab(x, y - .02, .083, w * .5, h * .3, .01, pale)
    bar(x, .004, .06, y - h / 2 - .1 - r() * .16, y - h / 2, dark)
  }
  slab(.47, 0, .016, .08, 1.5, .032, mat('#8c8a82'))
  for (let y = -.1; y < .55; y += .045) slab(.47, y, .034, .035, .024, .006, dark)
  // The vent high in the wall.
  slab(-.3, .57, .004, .26, .24, .008, dark)
  for (let x = -.4; x < -.18; x += .035) bar(x, .004, .016, .45, .69, post)
  for (let i = 0; i < 26; i++) slab(.19 + (r() - .5) * .03, -.7 + r() * 1.3, .012, .012 + r() * .02, .006, .02, dark)
}
