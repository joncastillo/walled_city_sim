import * as T from 'three'
import { pastedPaper } from '../../signs/pasted-paper'
import { random } from '../../../engine/objects'
import { fuseBox } from '../../electrical/fuse-box'
import { peeledCoats } from './peeled-coats'
import { liftedFlakes } from './flakes'
import { tornPaper } from './torn-paper'
import { hungBunch } from './hung-bunch'
import { aged } from '../../../materials/oxidation'

// A stretch of wall whose pale paint is flaking over dark damp render, between a door post with its latch and a
// run of drain pipe and fuse boxes (P34). It faces +z, 1 m wide and 1.45 m tall, centred on x = 0, y = 0.
export function flakedWall(o: T.Object3D, { seed = 79 }: { seed?: number } = {}) {
  const r = random(seed)
  const coats = peeledCoats(o, { wide: 1, tall: 1.45, seed })
  // Marks are laid out on a sheet 512 wide.
  const W = 512, H = 742
  coats.build(W, (c, level) => {
    const q = random(seed + 1)
    // Old brush writing still shows faintly high up and down the left, too far gone to read: common characters,
    // then rubbed through in short strokes.
    const brushed = '\u5927\u4eba\u4e2d\u4e0a\u751f\u5730\u4f5c\u51fa\u5e74\u6210\u5206\u4e3b\u6709\u548c\u4f86\u6703'
    c.font = 'bold 21px "KaiTi", "DFKai-SB", "Noto Serif CJK TC", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    if (level) for (const [x0, y0, cols, rows] of [[250, 34, 5, 6], [120, 150, 3, 9]] as const) for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
      if (q() < .2) continue
      const x = x0 + cx * 24 + (q() - .5) * 4, y = y0 + cy * 23 + (q() - .5) * 4
      c.fillStyle = 'rgba(42,38,32,' + (.22 + q() * .34) + ')'
      c.fillText(brushed[Math.floor(q() * brushed.length)], x, y)
      for (let k = 0; k < 26; k++) {
        c.fillStyle = level === 2 ? 'rgba(160,154,132,.45)' : 'rgba(86,102,84,.45)'; c.beginPath()
        c.ellipse(x - 12 + q() * 24, y - 12 + q() * 24, .6 + q() * q() * 4, .6 + q() * 2.5, q() * 3, 0, 7); c.fill()
      }
    }
    // Splashes and rubbing have blackened the foot and the margins.
    for (let i = 0; i < 320; i++) {
      const x = q() * W, y = H - q() * q() * H * .36, R = 2 + q() * q() * 22, g = c.createRadialGradient(0, 0, 0, 0, 0, R)
      g.addColorStop(0, 'rgba(38,34,27,' + (.12 + q() * .26) + ')'); g.addColorStop(1, 'rgba(38,34,27,0)')
      c.save(); c.translate(x, y); c.scale(.7, 1.6); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore()
    }
    // Pits and fly spots, and a few small plug holes where fittings came away, lit on their lower lips.
    for (let i = 0; i < 500; i++) { c.fillStyle = q() < .7 ? 'rgba(24,22,20,.4)' : 'rgba(238,236,228,.3)'; c.beginPath(); c.arc(q() * W, q() * H, .4 + q() * q() * 1.8, 0, 7); c.fill() }
    for (const [x, y] of [[132, 520], [150, 180], [352, 130], [344, 590], [160, 640]] as const) {
      c.fillStyle = 'rgba(228,222,200,.55)'; c.beginPath(); c.arc(x, y + 1.6, 4.4, 0, 7); c.fill()
      c.fillStyle = '#211d18'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill()
    }
  })
  const pasted = tornPaper(o, seed + 4, coats.height)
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
    // Over the older layers, never through them.
    bill.position.set(x, y, pasted(x, y, w, h) + .001 + q() * .001)
    bill.rotation.z = (q() - .5) * .16
    o.add(bill)
  }
  // Flakes curl off thickest round the ragged middle, along the damp foot and beside the post.
  const loose = new T.Group()
  // Clear of the top coat.
  loose.position.z = .0033
  o.add(loose)
  liftedFlakes(loose, [[-.26, -.45, .06, .36, 14], [-.02, -.665, .48, .05, 22], [-.245, .2, .05, .4, 9]], seed + 3, ['#bcb7a2', '#a9a48f', '#78887a'])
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
    // A flattened, domed head.
    part.scale.z = .45
    o.add(part)
  }
  const post = aged('#55534e'), dark = aged('#24221f'), pale = aged('#a9a69c'), pipe = aged('#6e6c66'), rust = mat('#55382a', .8)
  // Door post and latch at the left.
  // The frame and the conduit beside it stop under the vent's sill; a head closes the frame.
  slab(-.46, -.175, .02, .09, 1.09, .04, dark)
  bar(-.385, .017, .035, -.72, .371, pale)
  slab(-.33, -.175, .012, .05, 1.09, .022, post)
  slab(-.405, .388, .028, .2, .034, .056, dark)
  slab(-.45, -.33, .05, .055, .16, .03, pale); slab(-.45, -.36, .072, .02, .06, .012, dark)
  // Pipes, fuse boxes and the panel at the right.
  // The drain pipe runs clear of the boxes; the conduit stops at them and starts again below.
  bar(.2, .022, .042, -.72, .22, pipe); bar(.29, .012, .02, .195, .72, dark); bar(.29, .012, .02, -.72, -.2, dark)
  // Sockets at the pipe's joints and the clips that hold it, each with two screw heads.
  for (const y of [.205, -.3, -.68]) bar(.2, .027, .042, y - .022, y + .022, pipe)
  for (const y of [.12, -.45]) {
    slab(.2, y, .068, .06, .016, .006, rust)
    for (const s of [-1, 1]) { slab(.2 + s * .031, y, .035, .008, .016, .062, rust); stud(.2 + s * .022, y, .072, .004, dark) }
  }
  slab(.36, .34, .012, .12, .3, .024, dark); for (const x of [.33, .36, .39]) bar(x, .004, .03, .2, .48, post)
  // A tarred timber board carries the four boxes.
  slab(.33, 0, .008, .19, .36, .014, mat('#2e241b', .85))
  for (const [i, [x, y, w, h]] of [[.28, .1, .075, .14], [.36, .08, .07, .13], [.29, -.07, .08, .14], [.38, -.11, .05, .09]].entries()) {
    const fuses = fuseBox(w, h, seed + i, i === 2)
    fuses.position.set(x, y, .05)
    o.add(fuses)
  }
  slab(.47, 0, .016, .08, 1.44, .032, aged('#8c8a82'))
  // A second window at the head of the right-hand side, and rivets down the panel below.
  slab(.43, .55, .036, .13, .28, .008, dark)
  for (const x of [.368, .43, .494]) slab(x, .55, .044, .014, .29, .014, post)
  for (const y of [.405, .53, .695]) slab(.43, y, .046, .145, .016, .016, post)
  for (let y = -.55; y < .34; y += .085) stud(.47 + (r() - .5) * .006, y, .032, .006 + r() * .002, rust)
  // Cloth, cord and tins hang from nails beside the boxes, in two bunches.
  hungBunch(o, [.4, .31, .072], .11, seed + 11)
  hungBunch(o, [.375, -.23, .072], .2, seed + 12)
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
