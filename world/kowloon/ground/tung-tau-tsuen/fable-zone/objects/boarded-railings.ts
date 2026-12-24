import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { Parts, cost, random, type Finish, type V3 } from './lot-3-kit'
import { blotches, grain, runs, stain, stainCell } from './lot-3-finishes'
import { blob } from './lot-3-fittings'

// The kerb railing of the junction, as the 1980s street photograph P03 shows it on the city side (described in
// ../plan.ts and first built in world/kowloon/north-block/road-photo-fittings.ts): dark green square posts, a top
// and a middle rail, a white painted board filling the lower half of some lengths. Four 2 m lengths run along x
// about the origin and the east end turns a quarter circle toward the pavement (+z). Copied from the photograph:
// colour, square section, two rails, boards. Invented: sizes to the centimetre, base plates and bolts, the dent, the
// chain, and the bills on the boards, including the drain cleaner's telephone number.
const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
const HIGH = 1.04, POST = .05, RAIL = .045, MID = .52, TOP = 1.0, LENGTH = 2, START = -4.5, BEND = .75
const GREEN = '#ffffff'

// Old gloss paint over steel. The tile is one post high, so rust climbs from the foot and the top is worn pale.
let coat: Finish | undefined
function paint(): Finish {
  return coat ??= (() => {
    const S = 512
    const map = canvasMap(S, S, c => {
      c.fillStyle = '#2b4a3c'; c.fillRect(0, 0, S, S)
      blotches(c, S, S, 40, 70, ['#1f382c50', '#3a5c4a40', '#24402f40'], 2101)
      const r = random(2102)
      // Chips to primer and rust, thickest low down; each bleeds a short run.
      for (let i = 0; i < 420; i++) {
        const y = S - r() * r() * S * .9, x = r() * S, s = .8 + r() * r() * 6
        c.fillStyle = ['#6e3a1cd0', '#4a2a18d0', '#8a8f86b0'][i % 3]
        c.beginPath(); c.ellipse(x, y, s, s * (.5 + r()), r() * 3, 0, 6.3); c.fill()
        if (i % 3 < 2) { c.fillStyle = 'rgba(122,66,30,.3)'; c.fillRect(x - s / 2, y, s, 6 + r() * 30) }
      }
      // The foot: rust and road dirt. The top: paint polished thin by hands.
      const foot = c.createLinearGradient(0, S, 0, S * .86); foot.addColorStop(0, 'rgba(96,52,26,.95)'); foot.addColorStop(.5, 'rgba(84,60,40,.55)'); foot.addColorStop(1, 'rgba(84,60,40,0)')
      c.fillStyle = foot; c.fillRect(0, S * .86, S, S * .14)
      const head = c.createLinearGradient(0, 0, 0, S * .1); head.addColorStop(0, 'rgba(150,170,156,.55)'); head.addColorStop(1, 'rgba(150,170,156,0)')
      c.fillStyle = head; c.fillRect(0, 0, S, S * .1)
      runs(c, S, S, 60, 140, ['#1a2a2240', '#7a421e38', '#c8d0c41c'], 2103)
      grain(c, S, S, 16, 2104)
    })
    map.anisotropy = 8
    const bump = canvasMap(128, 128, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 128, 128); blotches(c, 128, 128, 50, 9, ['#b0b0b080', '#50505080'], 2105); grain(c, 128, 128, 40, 2106) })
    bump.colorSpace = T.NoColorSpace; bump.repeat.set(6, 6)
    return { material: new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .5, metalness: .2, bumpMap: bump, bumpScale: .8 }), tile: [0, 0] }
  })()
}
// The white boards: three different ones in rows of one canvas. Brushed paint, chips, rust from the four bolts,
// road splash along the foot, and what people pasted or stencilled on them.
let boards: Finish | undefined
function boardPaint(): Finish {
  return boards ??= (() => {
    const W = 1024, H = 768, row = 256
    const map = canvasMap(W, H, c => {
      const r = random(2110)
      for (let k = 0; k < 3; k++) {
        const y0 = k * row
        c.save(); c.beginPath(); c.rect(0, y0, W, row); c.clip()
        c.fillStyle = ['#dedbd0', '#d6d4cc', '#e0dccc'][k]; c.fillRect(0, y0, W, row)
        for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,250,.14)' : 'rgba(120,112,96,.1)'; c.fillRect(r() * W, y0, 1 + r() * 3, row) }
        if (k === 0) {
          // A drain cleaner's stencil in red, the commonest street bill of the time. The number is invented.
          c.fillStyle = 'rgba(150,34,26,.82)'; c.textBaseline = 'middle'; c.textAlign = 'left'
          c.font = '700 104px ' + FONT; c.fillText('\u901a\u6e20', 150, y0 + 112)
          c.font = '700 78px Arial, sans-serif'; c.fillText('3-246810', 420, y0 + 118)
        } else if (k === 1) {
          // Bills pasted and torn away: paper edges, a few characters left.
          for (let i = 0; i < 5; i++) {
            const x = 90 + i * 180 + r() * 40, y = y0 + 30 + r() * 60, w = 90 + r() * 60, h = 110 + r() * 60
            c.fillStyle = ['#c9c2a8', '#d2c6b0', '#a8463a', '#cfcab8', '#d6d0a8'][i]; c.globalAlpha = .8
            c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + r() * 5)
            // The foot of each bill is torn in a ragged line.
            for (let t = 0; t <= 8; t++) c.lineTo(x + w - w * t / 8, y + h * (.72 + r() * .28))
            c.fill()
            c.globalAlpha = 1; c.fillStyle = i === 2 ? '#e8d890' : '#3a3026'; c.font = '700 30px ' + FONT; c.textAlign = 'center'
            ;[...['\u62db\u79df', '\u642c\u5c4b', '\u5927\u5409', '\u88dc\u7fd2', '\u8acb\u4eba'][i]].forEach((ch, n) => c.fillText(ch, x + w * .32, y + 34 + n * 34))
          }
        } else {
          c.fillStyle = 'rgba(30,30,28,.7)'; c.font = '700 60px Arial, sans-serif'; c.textAlign = 'left'; c.fillText('K 14', 720, y0 + 90)
          c.strokeStyle = 'rgba(40,60,120,.5)'; c.lineWidth = 5; c.beginPath(); c.moveTo(120, y0 + 150); c.bezierCurveTo(240, y0 + 40, 300, y0 + 220, 470, y0 + 100); c.stroke()
        }
        // Chips, most along the edges; bolt rust; splash; soot along the top.
        for (let i = 0; i < 90; i++) {
          const edge = r() < .6, x = r() * W, y = y0 + (edge ? (r() < .5 ? r() * 26 : row - r() * 40) : r() * row), s = 1 + r() * r() * 12
          c.fillStyle = ['#8c8f88', '#6e3a1c', '#a8a498'][i % 3]; c.beginPath(); c.ellipse(x, y, s, s * (.3 + r() * .6), r() * 3, 0, 6.3); c.fill()
        }
        for (const bx of [30, W - 30]) for (const by of [44, row - 44]) {
          const g = c.createLinearGradient(0, y0 + by, 0, y0 + by + 150); g.addColorStop(0, 'rgba(120,62,26,.75)'); g.addColorStop(1, 'rgba(120,62,26,0)')
          c.fillStyle = g; c.fillRect(bx - 8, y0 + by, 16 + r() * 8, 150)
        }
        const splash = c.createLinearGradient(0, y0 + row, 0, y0 + row * .45); splash.addColorStop(0, 'rgba(70,62,50,.7)'); splash.addColorStop(.4, 'rgba(84,76,62,.3)'); splash.addColorStop(1, 'rgba(84,76,62,0)')
        c.fillStyle = splash; c.fillRect(0, y0, W, row)
        for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(60,52,42,' + (.2 + r() * .3) + ')'; c.fillRect(r() * W, y0 + row - r() * r() * row * .6, 1 + r() * 2, 1 + r() * 2) }
        c.restore()
      }
      runs(c, W, H, 130, 120, ['#3a362e30', '#6e3a1c28'], 2111, false)
      grain(c, W, H, 12, 2112)
    })
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping; map.anisotropy = 8
    return { material: new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .8, side: T.DoubleSide }), tile: [0, 0] }
  })()
}

// Lay the paint on a shape: along its run across, up the post in height. shift moves each piece along the tile.
// lift is the height of the piece's own origin, for pieces built about zero and placed later.
function skin(g: T.BufferGeometry, shift = 0, lift = 0) {
  const at = g.attributes.position as T.BufferAttribute, uv = g.attributes.uv as T.BufferAttribute
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + at.getZ(i)) * .9 + shift, Math.min(.995, Math.max(.005, (at.getY(i) + lift) / 1.1)))
  return g
}
// A square bar swept through level points, mitred where it turns: the rails and the quarter bend.
function bar(points: V3[], size: number, shift = 0) {
  const pos: number[] = [], idx: number[] = [], h = size / 2, n = points.length, v = points.map(p => new T.Vector3(...p)), up = new T.Vector3(0, 1, 0)
  const corners = v.map((p, i) => {
    const t = v[Math.min(i + 1, n - 1)].clone().sub(v[Math.max(i - 1, 0)]).normalize(), side = new T.Vector3().crossVectors(up, t).normalize()
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => p.clone().addScaledVector(side, a * h).addScaledVector(up, b * h))
  })
  // Each of the four faces has its own vertices so that the edges stay sharp.
  for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) {
    pos.push(...corners[i][f].toArray(), ...corners[i][(f + 1) % 4].toArray())
    if (i) { const a = (f * n + i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  for (const [i, flip] of [[0, false], [n - 1, true]] as const) {
    const a = pos.length / 3; for (const c of corners[i]) pos.push(...c.toArray())
    idx.push(...(flip ? [a, a + 2, a + 1, a, a + 3, a + 2] : [a, a + 1, a + 2, a, a + 2, a + 3]))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2))
  g.setIndex(idx); g.computeVertexNormals()
  return skin(g, shift)
}

// A post on its base plate: square tube, a welded cap with a shallow point, four bolts with rusted nuts.
function post(p: Parts, x: number, z: number, turn: number, seed: number, lean = 0) {
  const f = paint(), o = { keep: true, tint: GREEN }, shift = seed * .37
  p.place([x, 0, z], [lean, turn, 0], () => {
    p.add(f, skin(new T.BoxGeometry(POST, HIGH, POST).translate(0, HIGH / 2, 0), shift), o)
    p.add(f, skin(new T.CylinderGeometry(.004, POST * .74, .016, 4).rotateY(Math.PI / 4).translate(0, HIGH + .008, 0), shift), o)
    p.add(f, skin(new T.BoxGeometry(.13, .01, .13).translate(0, .005, 0), shift), o)
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const bolt = new T.CylinderGeometry(.011, .011, .012, 6).translate(a * .045, .016, b * .045)
      p.add(f, skin(bolt, shift), { keep: true, tint: '#b88a6a' })
      p.add(f, skin(new T.CylinderGeometry(.005, .005, .014, 5).translate(a * .045, .027, b * .045), shift), { keep: true, tint: '#b88a6a' })
    }
    // Four small fillet welds show as a collar at the foot.
    p.add(f, skin(new T.BoxGeometry(POST + .012, .012, POST + .012).translate(0, .016, 0), shift), o)
    // Rust gathers where water does: it climbs the tube from the welds at the foot, and runs down from the weld
    // under the cap. The film is turned over for the foot so that it is strongest at the plate.
    const film = (high: number) => new T.CylinderGeometry(POST * .715, POST * .715, high, 4, 1, true).rotateY(Math.PI / 4)
    p.add(stain(), film(.26 + (seed % 3) * .05).rotateZ(Math.PI).translate(0, .15 + (seed % 3) * .025, 0), { cell: stainCell(seed % 2 ? 1 : 5) })
    if (seed % 2 === 0) p.add(stain(), film(.3).translate(0, HIGH - .15, 0), { cell: stainCell(seed % 4 ? 5 : 1) })
  })
  blob(p, x, 0, z, .62, .62, 0)
}

// A white board in the lower half of one length: 12 mm sheet, a little bowed, on four bolted lugs.
function board(p: Parts, x0: number, row: number, seed: number, loose = false) {
  const r = random(seed), w = LENGTH - POST - .03, lo = .1, hi = MID - RAIL / 2 - .012, h = hi - lo
  const g = new T.BoxGeometry(w, h, .012, 12, 1, 1), at = g.attributes.position as T.BufferAttribute, uv = g.attributes.uv as T.BufferAttribute
  const bow = (r() - .5) * .03, n = g.attributes.normal as T.BufferAttribute
  // Both faces show the same picture, each the right way round to whoever looks at it.
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5
    uv.setXY(i, n.getZ(i) < -.5 ? 1 - u : u, 1 - (row + 1) / 3 + (.02 + (at.getY(i) / h + .5) * .96) / 3)
    at.setZ(i, at.getZ(i) + Math.sin(u * Math.PI) * bow)
  }
  g.computeVertexNormals()
  p.place([x0 + LENGTH / 2, lo + h / 2, 0], [loose ? .1 : 0, 0, loose ? -.035 : 0], () => {
    p.add(boardPaint(), g, { keep: true, tint: ['#b8b4a8', '#ffffff'] })
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      if (loose && sx > 0 && sy > 0) continue
      const bx = sx * (w / 2 - .05), by = sy * (h / 2 - .06)
      p.add(paint(), skin(new T.BoxGeometry(.11, .03, .006).translate(bx + sx * .03, by, -.012), seed, .3), { keep: true, tint: GREEN })
      for (const s of [-1, 1]) p.add(paint(), skin(new T.CylinderGeometry(.009, .009, .01, 6).rotateX(Math.PI / 2).translate(bx, by, s * .016)), { keep: true, tint: '#b88a6a' })
    }
  })
}

export function build(): T.Object3D {
  const p = new Parts(), f = paint(), o = { keep: true, tint: GREEN }
  const lengths = 4, end = START + lengths * LENGTH
  // Posts every metre: a full post at each joint, a lighter one mid length. One length was struck by a lorry.
  const dent = 1
  for (let i = 0; i <= lengths * 2; i++) {
    const x = START + i * LENGTH / 2, hit = i === dent * 2 + 1
    post(p, x, hit ? .05 : 0, 0, i, hit ? .07 : 0)
  }
  for (let k = 0; k < lengths; k++) {
    const a = START + k * LENGTH + POST / 2, b = a + LENGTH - POST
    for (const y of [MID, TOP]) {
      const push = k === dent ? (y === TOP ? .075 : .03) : 0
      const pts: V3[] = push ? [[a, y, 0], [a + .55, y, push * .35], [a + .98, y - .012, push], [a + 1.4, y, push * .4], [b, y, 0]] : [[a, y, 0], [b, y, 0]]
      p.add(f, bar(pts, RAIL, k * .31 + y), o)
      // Each rail is sleeved and bolted to the post at both ends.
      for (const x of [a + .03, b - .03]) {
        p.add(f, skin(new T.BoxGeometry(.07, RAIL + .012, RAIL + .012).translate(x, y, 0), k), { keep: true, tint: (k * 3 + Math.round(x * 7)) % 3 ? GREEN : '#e8c0a0' })
        // Rust at the joint itself: it runs down the post below the sleeve on both faces, and blooms along the
        // rail from the sleeve's edge, where the paint cracked when the bolts were drawn up.
        const out = x < (a + b) / 2 ? 1 : -1, long = .2 + ((k * 5 + Math.round(y * 10)) % 4) * .06
        for (const s of [-1, 1]) {
          const face = () => s < 0 ? new T.PlaneGeometry(1, 1).rotateY(Math.PI) : new T.PlaneGeometry(1, 1)
          if (out > 0 || k === lengths - 1) p.add(stain(), face().scale(POST * .96, .22, 1).translate(out > 0 ? a - POST / 2 : b + POST / 2, y - RAIL / 2 - .11, s * (POST / 2 + .002)), { cell: stainCell(1) })
          p.add(stain(), face().scale(RAIL, long, 1).rotateZ(out * Math.PI / 2).translate(x + out * (.035 + long / 2), y, s * (RAIL / 2 + .0015)), { cell: stainCell((k + (s > 0 ? 1 : 0)) % 2 ? 5 : 1) })
        }
        for (const s of [-1, 1]) p.add(f, skin(new T.CylinderGeometry(.008, .008, .01, 6).rotateX(Math.PI / 2).translate(x, y, s * (RAIL / 2 + .011))), { keep: true, tint: '#b88a6a' })
      }
    }
    // A flat capping strip rides on the top rail. The dented length lost its strip when it was struck.
    if (k !== dent) p.add(f, skin(new T.BoxGeometry(LENGTH - POST - .01, .008, .064).translate((a + b) / 2, TOP + RAIL / 2 + .004, 0), k * .2), o)
    // A light flat carries the foot of the board.
    p.add(f, skin(new T.BoxGeometry(LENGTH - POST, .03, .008).translate((a + b) / 2, .09, 0), k * .13), o)
    p.add(stain(), new T.PlaneGeometry(LENGTH - .1, .5).rotateX(-Math.PI / 2).translate((a + b) / 2, .012, 0), { cell: [.5, .004, .746, .246] })
  }
  board(p, START, 0, 2201); board(p, START + LENGTH * 2, 1, 2203); board(p, START + LENGTH * 3, 2, 2204, true)
  // The quarter bend: both rails swept round to face the pavement, a post at the turn's middle and at its end.
  const arc = (y: number): V3[] => Array.from({ length: 11 }, (_, i) => { const t = i / 10 * Math.PI / 2; return [end + Math.sin(t) * BEND, y, BEND - Math.cos(t) * BEND] as V3 })
  for (const y of [MID, TOP]) p.add(f, bar([[end + POST / 2, y, 0], ...arc(y).slice(1)], RAIL, y), o)
  post(p, end + Math.sin(Math.PI / 4) * BEND, BEND - Math.cos(Math.PI / 4) * BEND, -Math.PI / 4, 21)
  post(p, end + BEND, BEND + .01, 0, 22)
  // Left by a hawker: a rusted chain and padlock round one post, and a rag knotted on the mid rail.
  const cx = START + LENGTH, links: V3[] = Array.from({ length: 13 }, (_, i) => { const t = i / 12 * 6.283; return [cx + Math.cos(t) * .05, .3 + Math.sin(t * 2) * .012 - Math.cos(t) * .025, Math.sin(t) * .055] as V3 })
  p.add(f, skin(new T.TubeGeometry(new T.CatmullRomCurve3(links.map(l => new T.Vector3(...l)), true), 26, .006, 5, true)), { keep: true, tint: '#a8785a' })
  p.add(f, skin(new T.BoxGeometry(.04, .05, .018).translate(cx + .01, .24, -.062)), { keep: true, tint: '#c8b070' })
  p.add(stain(), new T.CylinderGeometry(POST * .72, POST * .72, .3, 4, 1, true).rotateY(Math.PI / 4).translate(cx, .15, 0), { cell: stainCell(1) })
  const lot = p.build('boarded-railings')
  lot.userData.cost = cost(lot)
  return lot
}
