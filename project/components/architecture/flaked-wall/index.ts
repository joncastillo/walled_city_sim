import * as T from 'three'
import { pastedPaper } from '../../signs/pasted-paper'
import { random } from '../../../../engine/objects'
import { fuseBox } from '../../electrical/fuse-box'
import { peeledCoats } from './peeled-coats'
import { tornPaper } from './torn-paper'
import { hungBunch } from './hung-bunch'
import { doorPost } from './door-post'
import { ironPost } from './iron-post'
import { cableBoard } from './cable-board'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// A stretch of wall whose pale paint is flaking over dark damp render, between a door post with its latch and a
// run of drain pipe and fuse boxes (P34). It faces +z, 1 m wide and 1.45 m tall, centred on x = 0, y = 0.
export function flakedWall(o: T.Object3D, { seed = 79 }: { seed?: number } = {}) {
  const coats = peeledCoats(o, { wide: 1, tall: 1.45, seed })
  // Marks are laid out on a sheet 512 wide.
  const W = 512, H = 742
  const plugs = [[132, 520], [150, 180], [352, 130], [344, 590], [160, 640]] as const
  coats.build(W, (c, level) => {
    const q = random(seed + 1)
    // Old brush writing still shows faintly high up and down the left, too far gone to read: common characters,
    // then rubbed through in short strokes.
    const brushed = '\u5927\u4eba\u4e2d\u4e0a\u751f\u5730\u4f5c\u51fa\u5e74\u6210\u5206\u4e3b\u6709\u548c\u4f86\u6703'
    c.font = 'bold 21px "KaiTi", "DFKai-SB", "Noto Serif CJK TC", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    // It was brushed on the cream coat, so it goes wherever that has fallen.
    if (level === 2) for (const [x0, y0, cols, rows] of [[250, 34, 5, 6], [120, 150, 3, 9]] as const) for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
      if (q() < .2) continue
      // By hand: no two characters the same size or quite upright, and each column wanders.
      const x = x0 + cx * 25 + (q() - .5) * 5 + Math.sin(cy * .9 + cx) * 3, y = y0 + cy * 23 + (q() - .5) * 8
      c.save(); c.translate(x, y); c.rotate((q() - .5) * .2); c.scale(.82 + q() * .32, .86 + q() * .34)
      c.fillStyle = 'rgba(42,38,32,' + (.24 + q() * .42) + ')'
      c.fillText(brushed[Math.floor(q() * brushed.length)], 0, 0)
      c.restore()
      for (let k = 0; k < 30; k++) {
        c.fillStyle = 'rgba(160,154,132,.5)'; c.beginPath()
        c.ellipse(x - 12 + q() * 24, y - 12 + q() * 24, .6 + q() * q() * 4, .6 + q() * 2.5, q() * 3, 0, 7); c.fill()
      }
    }
    // Splashes and rubbing have blackened the foot and the margins.
    for (let i = 0; i < 320; i++) {
      const x = q() * W, y = H - q() * q() * H * .36, R = 2 + q() * q() * 22, g = c.createRadialGradient(0, 0, 0, 0, 0, R)
      g.addColorStop(0, 'rgba(38,34,27,' + (.12 + q() * .26) + ')'); g.addColorStop(1, 'rgba(38,34,27,0)')
      c.save(); c.translate(x, y); c.scale(.7, 1.6); c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2); c.restore()
    }
    // A few pits and fly spots, and the plug holes where fittings came away.
    for (let i = 0; i < 150; i++) { c.fillStyle = 'rgba(24,22,20,' + (.18 + q() * .25) + ')'; c.beginPath(); c.arc(q() * W, q() * H, .4 + q() * q() * 1.4, 0, 7); c.fill() }
    for (const [x, y] of plugs) {
      // The plaster broke away unevenly round each one, more below than above.
      const broken = (dx: number, dy: number, size: number, fill: string) => {
        const a = q() * 7, b = q() * 7
        c.fillStyle = fill; c.beginPath()
        for (let k = 0; k < 40; k++) {
          const t = k * .157, d = size * (1 + .24 * Math.sin(t * 2 + a) + .14 * Math.sin(t * 3 + b) + (q() - .5) * .12)
          c.lineTo(x + dx + Math.cos(t) * d, y + dy + Math.sin(t) * d * (Math.sin(t) > 0 ? 1.15 : .7))
        }
        c.fill()
      }
      broken(.6, 1.2, 7, 'rgba(184,174,152,.6)'); broken(0, .4, 4.6, 'rgba(112,100,82,.75)'); broken(-.4, -.2, 2.2, 'rgba(48,38,28,.8)')
      // Rust weeps from the nail left in the plug.
      const weep = c.createLinearGradient(0, y, 0, y + 34)
      weep.addColorStop(0, 'rgba(104,62,28,.34)'); weep.addColorStop(1, 'rgba(104,62,28,0)')
      c.fillStyle = weep; c.fillRect(x - 1.2, y + 3, 2.4, 31)
    }
  })
  const pasted = tornPaper(o, seed + 4, coats.height)
  // The newest bills still stand off the wall, buckled and torn. Their trades are those of the lane; the numbers
  // are invented.
  const q = random(seed + 2)
  const bills = [[-.2, .3, .15, .19], [.04, .34, .17, .12], [-.06, -.2, .13, .2], [.12, -.02, .12, .16], [-.22, -.04, .11, .15], [.1, -.34, .1, .17]] as const
  for (const [i, [x, y, w, h]] of bills.entries()) {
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
      const worn = random(seed + 30 + i)
      // Years on the wall: dirty water has run down it, hands and soot have browned its edges.
      for (let k = 0; k < 16; k++) {
        const x = worn() * W, top = worn() * H * .7, wide = 4 + worn() * worn() * 40, long = H * (.2 + worn() * .6)
        const run = c.createLinearGradient(0, top, 0, top + long)
        run.addColorStop(0, 'rgba(74,54,26,0)'); run.addColorStop(.8, 'rgba(74,54,26,' + (.08 + worn() * .16) + ')'); run.addColorStop(1, 'rgba(74,54,26,0)')
        c.fillStyle = run; c.fillRect(x, top, wide, long)
      }
      const soiled = c.createRadialGradient(W / 2, H * .4, W * .2, W / 2, H / 2, H * .75)
      soiled.addColorStop(0, 'rgba(60,44,22,.06)'); soiled.addColorStop(1, 'rgba(46,32,16,.5)')
      c.fillStyle = soiled; c.fillRect(0, 0, W, H)
      // A corner or a strip of the foot has been ripped away, leaving the pale torn fibre along the break.
      const side = worn() < .5 ? 0 : W, inward = side ? -1 : 1, across = W * (.3 + worn() * .45), up = H * (.07 + worn() * .09)
      const tear: [number, number][] = Array.from({ length: 15 }, (_, k) => {
        const t = k / 14, jag = k % 14 ? (worn() - .5) * W * .035 : 0
        return [side + inward * (across * (1 - t) + jag * .5), H - up * t + jag]
      })
      c.strokeStyle = 'rgba(232,224,200,.8)'; c.lineWidth = 12; c.beginPath()
      for (const [x, y] of tear) c.lineTo(x, y)
      c.stroke()
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath()
      for (const [x, y] of tear) c.lineTo(x, y)
      c.lineTo(side, H + 4); c.lineTo(tear[0][0], H + 4); c.fill()
    })
    // Leave room for the drain sockets and clips, including the turned corners.
    const centre = Math.min(x, .154 - w / 2)
    bill.position.set(centre, y, pasted.height(centre, y, w, h) + .001 + q() * .001)
    bill.rotation.z = (q() - .5) * .16
    // Pasted flat: a narrow shade, not that of a card held off the wall.
    const shade = bill.children[0]
    shade.position.x = .0018; shade.position.y = -.0028
    o.add(bill)
  }
  // What is left in each hole: the end of a wooden plug and a bent, rusted nail. None where paper covers it.
  const wood = new T.MeshStandardMaterial({ color: '#4c3a28', roughness: .95 }), nail = new T.MeshStandardMaterial({ color: '#57321e', roughness: .7, metalness: .45 })
  for (const [i, [px, py]] of plugs.entries()) {
    const x = px / W - .5, y = (H / 2 - py) / W, wall = coats.height(x, y)
    if (pasted.covered(x, y) || bills.some(([bx, by, w, h]) => Math.abs(x - bx) < w / 2 + .02 && Math.abs(y - by) < h / 2 + .02)) continue
    const stub = new T.Mesh(new T.CylinderGeometry(.0042, .0048, .005, 9), wood)
    stub.rotation.x = Math.PI / 2; stub.position.set(x, y, wall + .0028)
    const bend = i % 2 ? 1 : -1
    o.add(stub, new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(x, y, wall + .004), new T.Vector3(x + bend * .001, y, wall + .013),
      new T.Vector3(x + bend * .007, y - .004, wall + .016), new T.Vector3(x + bend * .012, y - .009, wall + .015)]), 16, .0015, 6), nail))
  }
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
  // Door frame and latch at the left.
  // The frame and the conduit beside it stop under the vent's sill; a head closes the frame.
  doorPost(o, seed + 20)
  bar(-.385, .017, .035, -.72, .371, pale)
  // Pipes, fuse boxes and the panel at the right.
  // The drain pipe runs clear of the boxes; the conduit stops at them and starts again below.
  bar(.2, .022, .042, -.72, .22, pipe); bar(.29, .012, .02, .195, .72, post); bar(.29, .012, .02, -.72, -.2, post)
  // Sockets at the pipe's joints and the clips that hold it, each with two screw heads.
  for (const y of [.205, -.3, -.68]) bar(.2, .027, .042, y - .022, y + .022, pipe)
  for (const y of [.12, -.45]) {
    slab(.2, y, .068, .06, .016, .006, rust)
    for (const s of [-1, 1]) { slab(.2 + s * .031, y, .035, .008, .016, .062, rust); stud(.2 + s * .022, y, .072, .004, dark) }
  }
  cableBoard(o, seed + 21)
  // A tarred timber board carries the four boxes.
  slab(.33, 0, .008, .19, .36, .014, mat('#2e241b', .85))
  for (const [i, [x, y, w, h]] of [[.28, .1, .075, .14], [.36, .08, .07, .13], [.29, -.07, .08, .14], [.38, -.11, .05, .09]].entries()) {
    const fuses = fuseBox(w, h, seed + i, i === 2)
    fuses.position.set(x, y, .05)
    o.add(fuses)
  }
  ironPost(o, .47, seed + 22)
  // A second window at the head of the right-hand side.
  const grimed = canvasMap(128, 256, c => {
    const q = random(seed + 5), g = c.createLinearGradient(0, 0, 40, 256)
    g.addColorStop(0, '#1d2320'); g.addColorStop(.55, '#343a32'); g.addColorStop(1, '#4a4636')
    c.fillStyle = g; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(150,138,104,' + (.04 + q() * .1) + ')'; c.beginPath(); c.ellipse(q() * 128, 256 - q() * q() * 250, 2 + q() * 14, 3 + q() * 30, 0, 0, 7); c.fill() }
    // A torn sheet of newsprint has been stuck inside against the draught.
    c.fillStyle = 'rgba(160,150,122,.55)'; c.beginPath(); c.moveTo(12, 150); c.lineTo(116, 138); c.lineTo(110, 232); c.lineTo(80, 222); c.lineTo(52, 240); c.lineTo(16, 226); c.fill()
    c.fillStyle = 'rgba(30,26,18,.35)'
    for (let y = 158; y < 214; y += 7) for (let x = 22; x < 102; x += 6) if (q() > .3) c.fillRect(x, y, 4, 3)
  })
  slab(.43, .55, .036, .13, .28, .008, new T.MeshStandardMaterial({ map: grimed, roughness: .25 }))
  for (const x of [.368, .43, .494]) slab(x, .55, .044, .014, .29, .014, post)
  for (const y of [.405, .53, .695]) slab(.43, y, .046, .145, .016, .016, post)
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
