import * as T from 'three'
import { pastedPaper } from '../../signs/pasted-paper'
import { random } from '../../../engine/objects'
import { fuseBox } from '../../electrical/fuse-box'
import { canvasMap } from '../../../materials/canvas-map'
import { liftedFlakes } from './flakes'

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
  const W = 512, H = 742, S = 2
  // Which coat shows at a point of the 512 wide layout: 2 the cream top coat, 1 the old green one, 0 bare render.
  const coat = (x: number, y: number) => {
    const fine = noise(x * 1.1, y * 1.1) * .6 + noise(x / 3, y / 3) * .4
    if (fbm(x / 26 + 31, y / 34 + 7) + (fine - .5) * .12 < .24 + .2 * Math.exp(-(((x / W - .48) / .2) ** 2 + ((y / H - .38) / .13) ** 2))) return 0
    return fbm(x / 34 + 9, y / 52) + (fine - .5) * .14 < .44 ? 1 : 2
  }
  // The photograph is black and white; cream over green over cement render is inferred from the lane's other walls.
  const tones = [[84, 72, 60], [116, 134, 116], [188, 184, 162]]
  const map = canvasMap(W * S, H * S, c => {
    const img = c.createImageData(W * S, H * S)
    const levels = new Uint8Array(W * S * H * S)
    for (let py = 0; py < H * S; py++) for (let px = 0; px < W * S; px++) levels[py * W * S + px] = coat(px / S, py / S)
    const at = (px: number, py: number) => levels[Math.max(0, Math.min(H * S - 1, py)) * W * S + Math.max(0, Math.min(W * S - 1, px))]
    for (let py = 0; py < H * S; py++) for (let px = 0; px < W * S; px++) {
      const x = px / S, y = py / S, i = (py * W * S + px) * 4, fine = noise(x * .9, y * .9), level = levels[py * W * S + px]
      // Each coat stands proud of the one under it: a lit torn lip below a flake, a shadow under one above.
      let lit = 1
      if (at(px, py - 5) > level) lit = .55
      else if (at(px, py - 9) > level) lit = .78
      else if (at(px, py + 3) < level) lit = 1.22
      const soot = 1 - .3 * Math.max(0, noise(x / 11, y / 160) - .55) * 2 - .25 * Math.max(0, y / H - .72)
      const damp = Math.max(0, fbm(x / 70 + 5, y / 90) - .52) * 1.6
      const grain = (fine - .5) * (level ? 24 : 58) + (fbm(x / 90, y / 120) - .5) * 40
      for (let k = 0; k < 3; k++) img.data[i + k] = (tones[level][k] + grain) * lit * soot * (1 - damp * [.12, .2, .42][k])
      img.data[i + 3] = 255
    }
    c.putImageData(img, 0, 0)
    c.scale(S, S)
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
      // Scraps of older bills: newsprint, faded red and yellow dyed paper, all gone pale.
      const [cr, cg, cb] = [[1, .97, .88], [1.02, .66, .56], [1.04, .92, .6], [.96, .96, .92]][i % 4]
      c.fillStyle = `rgb(${v * cr | 0},${v * cg | 0},${v * cb | 0})`; torn(x, y, w, h); c.fill()
      if (i % 3 === 0) continue
      // columns of faded print
      c.fillStyle = v > 150 ? 'rgba(30,28,26,.6)' : 'rgba(225,222,214,.45)'
      // Brush characters in loose columns, rubbed away in places.
      for (let col = x + 12; col < x + w - 8; col += 15) for (let row = y + 12; row < y + h - 12; row += 14) {
        if (q() < .35) continue
        for (let k = 0; k < 5; k++) { c.save(); c.translate(col + (q() - .5) * 8, row + (q() - .5) * 9); c.rotate((q() - .5) * (k % 2 ? .5 : 2.6)); c.fillRect(-4, -1, 3 + q() * 6, 1.2 + q() * 1.4); c.restore() }
      }
    }
    // Torn bills and the dark holes where fittings came away.
    const scrap = (x: number, y: number, w: number, h: number, tone: string) => {
      c.fillStyle = tone; c.beginPath()
      // A rounded, ragged break rather than a cut square.
      const turn = q() * 7
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * 6.283, far = .5 + .11 * Math.sin(a * 3 + turn) + .08 * Math.sin(a * 7 + turn * 2) + (q() - .5) * .16
        c.lineTo(x + w / 2 + Math.cos(a) * w * far, y + h / 2 + Math.sin(a) * h * far)
      }
      c.fill()
      // Grit in the render that the loss lays bare.
      for (let i = 0; i < w * h / 26; i++) {
        c.fillStyle = q() < .7 ? 'rgba(120,116,106,.5)' : 'rgba(8,8,7,.6)'
        c.fillRect(x + w * (.2 + q() * .6), y + h * (.2 + q() * .6), 1 + q() * 2.5, 1 + q() * 2)
      }
    }
    scrap(180, 196, 92, 26, '#d8d6cf'); scrap(272, 184, 46, 42, '#2b2a28'); scrap(246, 228, 40, 22, '#3a3936'); scrap(196, 320, 46, 70, '#31302d')
    scrap(236, 352, 30, 30, '#1f1e1c'); scrap(128, 500, 16, 96, '#2c2b29'); scrap(150, 560, 26, 50, '#d2d0c8'); scrap(330, 420, 34, 52, '#c9c7bf')
    // Old painted writing still shows faintly high up and down the left.
    c.fillStyle = 'rgba(40,38,34,.55)'
    for (const [x0, y0, cols, rows] of [[250, 34, 5, 6], [120, 150, 3, 9]] as const) for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
      if (q() < .25) continue
      for (let k = 0; k < 6; k++) { c.save(); c.translate(x0 + cx * 22 + (q() - .5) * 12, y0 + cy * 20 + (q() - .5) * 13); c.rotate((q() - .5) * (k % 2 ? .4 : 2.7)); c.fillRect(-5, -1, 4 + q() * 9, 1.5 + q() * 2); c.restore() }
    }
    // Where the bills were ripped hardest the dark render shows in a broken cluster.
    for (let i = 0; i < 46; i++) { const a = q() * 7, d = q() * q(), x = 250 + Math.cos(a) * d * 130, y = 290 + Math.sin(a) * d * 120; scrap(x, y, 8 + q() * q() * 46, 8 + q() * q() * 34, q() < .75 ? 'rgba(52,49,44,.86)' : 'rgba(106,103,95,.82)') }
    // Splashes and rubbing have blackened the foot and the margins.
    for (let i = 0; i < 260; i++) { const x = q() * W, y = H - q() * q() * H * .42, R = 3 + q() * q() * 30, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(30,28,24,' + (.35 + q() * .45) + ')'); g.addColorStop(1, 'rgba(30,28,24,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 700; i++) { c.fillStyle = q() < .7 ? 'rgba(24,22,20,.6)' : 'rgba(238,236,228,.6)'; c.fillRect(q() * W, q() * H, 1 + q() * 5, 1 + q() * 4) }
  })
  const wall = new T.Mesh(new T.PlaneGeometry(1, 1.45), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .92 }))
  o.add(wall)
  // The newest bills still stand off the wall, buckled and torn. Their trades are those of the lane; the numbers
  // are invented.
  const q = random(seed + 2)
  for (const [i, [x, y, w, h]] of [[-.2, .3, .15, .19], [.04, .34, .17, .12], [-.06, -.2, .13, .2], [.12, -.02, .12, .16], [-.22, -.04, .11, .15], [.1, -.34, .1, .17]].entries()) {
    const [head, body, paper, ink] = [
      ['\u901a\u6e20', '\u758f\u901a\u53a0\u6240', '#c9bc98', '#8c2418'], ['\u642c\u5c4b', '\u50f9\u9322\u516c\u9053', '#c8a852', '#1e1a14'],
      ['\u62db\u79df', '\u623f\u9593\u5e8a\u4f4d', '#b06450', '#1c100c'], ['\u88c1\u8863', '\u6539\u8932\u63db\u93c8', '#beb8a4', '#25201a'],
      ['\u88dc\u7fd2', '\u4e2d\u82f1\u6578\u79d1', '#c4ae7c', '#8c2418'], ['\u8a3a\u6240', '\u8dcc\u6253\u99c1\u9aa8', '#b9b4a2', '#1e1a14']][i]
    const bill = pastedPaper(w, h, seed + Math.round(x * 90 + y * 70), paper, c => {
      const W = c.canvas.width, H = c.canvas.height, face = '"KaiTi", "DFKai-SB", "Noto Serif CJK TC", serif'
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = .82
      // A large heading across, the particulars in two columns, the telephone along the foot.
      c.font = 'bold ' + Math.min(W * .4, H * .25) + 'px ' + face
      ;[...head].forEach((ch, k) => c.fillText(ch, W * (.29 + k * .42), H * .17))
      c.fillRect(W * .08, H * .31, W * .84, 6)
      const size = Math.min(W * .24, H * .12)
      c.font = 'bold ' + size + 'px ' + face
      ;[...body].forEach((ch, k) => c.fillText(ch, W * (k < 2 ? .68 : .32), H * .4 + size * .1 + (k % 2) * size * 1.15 + (k > 3 ? size : 0)))
      c.font = 'bold ' + W * .11 + 'px Arial, sans-serif'
      c.fillText('3-' + (82 + Math.floor(q() * 16)) + (1000 + Math.floor(q() * 8999)), W / 2, H * .86)
      // Rubbed and rain-washed in places.
      c.globalAlpha = 1; c.fillStyle = paper
      for (let k = 0; k < 700; k++) c.fillRect(q() * W, q() * H, 2 + q() * 9, 1 + q() * 5)
    })
    bill.position.set(x, y, .003 + q() * .002)
    bill.rotation.z = (q() - .5) * .16
    o.add(bill)
  }
  // Flakes curl off thickest round the ragged middle, along the damp foot and beside the post.
  liftedFlakes(o, [[-.02, .14, .34, .24, 60], [-.14, -.02, .12, .2, 16], [.02, .36, .4, .12, 14], [-.25, -.45, .1, .36, 18],
    [0, -.58, .55, .16, 34], [.17, -.2, .07, .6, 14]], seed + 3)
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
  const stud = (x: number, y: number, z: number, radius: number, m: T.Material) => {
    const part = new T.Mesh(new T.SphereGeometry(radius, 8, 6), m)
    part.position.set(x, y, z)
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
  // A tarred timber board carries the four boxes.
  slab(.33, 0, .008, .19, .36, .014, mat('#2e241b', .85))
  for (const [i, [x, y, w, h]] of [[.28, .1, .075, .14], [.36, .08, .07, .13], [.29, -.07, .08, .14], [.38, -.11, .05, .09]].entries()) {
    const fuses = fuseBox(w, h, seed + i, i === 2)
    fuses.position.set(x, y, .05)
    o.add(fuses)
  }
  slab(.47, 0, .016, .08, 1.5, .032, mat('#8c8a82'))
  // A second window at the head of the right-hand side, and rivets down the panel below.
  slab(.43, .55, .036, .13, .28, .008, dark)
  for (const x of [.368, .43, .494]) slab(x, .55, .044, .014, .29, .014, post)
  for (const y of [.405, .53, .695]) slab(.43, y, .046, .145, .016, .016, post)
  for (let y = -.55; y < .34; y += .085) slab(.47 + (r() - .5) * .012, y, .034, .008 + r() * .016, .008 + r() * .016, .006, dark)
  // Cloth and tins hang from nails beside the boxes, in two dark bunches.
  for (const [cx, cy, n] of [[.4, .28, 9], [.37, -.24, 12]] as const) {
    { for (let i = 0; i < 3; i++) bar(cx - .05 + i * .05, .004, .08, cy - .02, cy + .13, dark) }
    for (let i = 0; i < n; i++) {
      const x = cx + (r() - .5) * .1, y = cy - r() * r() * .12, z = .08 + r() * .016, wide = .012 + r() * .024, long = .04 + r() * .11
      const loop = new T.CatmullRomCurve3([[0, .02], [-wide, -long * .5], [-wide * .2, -long], [wide, -long * .6], [wide * .2, .015]].map(([u, v]) => new T.Vector3(x + u, y + v, z + u * .2)))
      o.add(new T.Mesh(new T.TubeGeometry(loop, 24, .0028 + (i % 3) * .0009, 6), i % 4 ? dark : post))
    }
  }
  // The vent high in the wall.
  slab(-.3, .57, .004, .26, .24, .008, dark)
  for (let x = -.4; x < -.18; x += .07) bar(x, .004, .016, .45, .69, post)
  // Its timber frame, a middle rail and a paler pane behind.
  for (const x of [-.44, -.3, -.165]) slab(x, .57, .022, .018, .27, .022, post)
  for (const y of [.442, .58, .7]) slab(-.3, y, .024, .295, .018, .024, post)
  slab(-.37, .64, .01, .115, .09, .004, mat('#4a4a46', .3))
  // Tilted timber louvres behind the bars, a sheet-iron hood over the head and a sill that drips.
  const slat = mat('#8b8272'), tin = mat('#6f5a48', .55)
  for (let y = .465; y < .69; y += .038) {
    slab(-.3, y, .018, .255, .026, .008, slat)
    ;(o.children.at(-1) as T.Mesh).rotation.x = .65
  }
  slab(-.3, .735, .062, .34, .012, .11, tin)
  ;(o.children.at(-1) as T.Mesh).rotation.x = .38
  for (const x of [-.455, -.145]) slab(x, .7, .045, .012, .05, .07, tin)
  slab(-.3, .425, .04, .32, .022, .06, pale)
}
