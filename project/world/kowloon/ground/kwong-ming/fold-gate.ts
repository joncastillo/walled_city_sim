import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { headHigh, headWide, piercedBeads, piercedPlate } from './pierced-head'
import { p10LeafPaint } from './p10-leaf-paint'
import { gateLock, worn } from './gate-lock'

// A pleated steel gate that folds sideways along a top rail, with a band of cut diamonds along the head
// (study-14: the gate behind the standpipe; study-4: the shuttered doors). Same frame as rollerShutter:
// the wall plane is x = side * 1.47 and the gate spans z - width / 2 to z + width / 2.
// open is 0 for shut and up to 1 for pushed back to the near jamb.

// The leaves' old paint, one column a leaf: each worn a little differently, chipped to primer and rust, polished
// where hands drag the gate and rotten at the wet foot.
// The P10 gate has its own paint (p10-leaf-paint.ts).
function leafPaint(count: number) {
  const wide = 96, high = 1024
  return canvasMap(wide * count, high, c => {
    const r = random(317)
    for (let i = 0; i < count; i++) {
      const x = i * wide, tone = 80 + Math.round((r() - .5) * 20)
      c.save()
      c.beginPath(); c.rect(x, 0, wide, high); c.clip()
      c.fillStyle = '#55585a'; c.fillRect(x, 0, wide, high)
      for (let k = 0; k < 16; k++) {
        const px = x + r() * wide, py = r() * high, R = 10 + r() * r() * 90, g = c.createRadialGradient(px, py, 0, px, py, R)
        g.addColorStop(0, ['rgba(20,20,22,.3)', 'rgba(186,190,196,.14)', 'rgba(92,60,38,.3)'][k % 3]); g.addColorStop(1, 'rgba(60,56,52,0)')
        c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2)
      }
      // Rain and dust have run down it in thin streaks.
      for (let k = 0; k < 40; k++) { c.fillStyle = k % 3 ? 'rgba(14,14,14,.2)' : 'rgba(182,184,180,.13)'; c.fillRect(x + r() * wide, r() * high, 1 + r() * 2, 20 + r() * r() * 190) }
      // Turned edges are dark in the joint and rubbed pale on the shoulders.
      for (const [at, w, fill] of [[0, 7, 'rgba(5,5,7,.75)'], [.94, 6, 'rgba(5,5,7,.6)'], [.17, 5, 'rgba(206,208,204,.3)'], [.8, 4, 'rgba(206,208,204,.18)'], [.45, 9, 'rgba(10,10,12,.22)']] as const) {
        c.fillStyle = fill; c.fillRect(x + at * wide, 0, w, high)
        // The rubbing is broken, never a ruled line.
        for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(${tone - 8},${tone - 8},${tone - 8},.8)`; c.fillRect(x + at * wide - 1, r() * high, w + 2, 3 + r() * r() * 34) }
      }
      // Chips: rust inside a rim of red primer, thicker along the edges.
      for (let k = 0; k < 46; k++) {
        const px = x + (k % 2 ? r() * wide : (r() < .5 ? r() * 10 : wide - r() * 10)), py = high * (k % 3 ? r() : 1 - r() * r() * .4), R = 1 + r() * r() * r() * 11
        for (const [fill, grow] of [['#8b5a44', 1.5], [k % 4 ? '#4a2a18' : '#6e4020', 1]] as const) {
          c.fillStyle = fill; c.beginPath()
          for (let a = 0; a < 17; a++) { const d = R * grow * (.45 + r() * .9); c.lineTo(px + Math.cos(a * .37) * d, py + Math.sin(a * .37) * d * 1.5) }
          c.fill()
        }
        if (R > 3.5) {
          const run = c.createLinearGradient(0, py, 0, py + R * 14)
          run.addColorStop(0, 'rgba(118,62,28,.6)'); run.addColorStop(1, 'rgba(118,62,28,0)')
          c.fillStyle = run; c.fillRect(px - R * .3, py, R * .6, R * 14)
        }
      }
      // Rust weeps from under the head rail and from each link rivet.
      for (const [from, long] of [[0, 150], [high * .28, 60], [high * .52, 90], [high * .9, 40]] as const) {
        const px = x + wide * (.25 + r() * .5), run = long * (.4 + r()), g = c.createLinearGradient(0, from, 0, from + run)
        g.addColorStop(0, 'rgba(132,70,30,.75)'); g.addColorStop(1, 'rgba(132,70,30,0)')
        c.fillStyle = g; c.fillRect(px, from, 2 + r() * 5, run)
      }
      c.restore()
    }
    // Hands drag it shut at the leading leaves: the grime is polished off in short strokes.
    for (let k = 0; k < 420; k++) {
      const px = wide * count * (1 - r() * r() * .55), py = high * (.47 + (r() - .5) * .16 * (r() + .4))
      c.fillStyle = `rgba(188,188,178,${.03 + r() * .09})`
      c.beginPath(); c.ellipse(px, py, 1 + r() * r() * 9, .6 + r() * 1.4, (r() - .5) * .6, 0, 7); c.fill()
    }
    // Thrown-up mud and rot at the foot.
    const foot = c.createLinearGradient(0, high * .72, 0, high)
    foot.addColorStop(0, 'rgba(40,24,12,0)'); foot.addColorStop(.7, 'rgba(52,30,14,.55)'); foot.addColorStop(1, 'rgba(16,10,6,.92)')
    c.fillStyle = foot; c.fillRect(0, high * .72, wide * count, high * .28)
    for (let k = 0; k < 2600; k++) {
      const up = r() * r() * r()
      c.fillStyle = ['rgba(112,66,32,.6)', 'rgba(20,14,8,.65)', 'rgba(156,142,118,.4)'][k % 3]
      c.beginPath(); c.arc(r() * wide * count, high * (1 - up * .34), .6 + r() * r() * 3.5 * (1 - up), 0, 7); c.fill()
    }
    for (let k = 0; k < 3000; k++) { c.fillStyle = k % 2 ? 'rgba(8,8,10,.35)' : 'rgba(212,214,208,.18)'; c.fillRect(r() * wide * count, r() * high, 1.5, 1.5) }
  })
}

// A strip of pressed steel plates, one flower to a plate: the petals are cut through to the dark, and the metal is
// dished, so each cut has a lit lower lip.
function piercedPlates(count: number) {
  const W = 128, H = 768, tall = H / count
  return canvasMap(W, H, c => {
    const r = random(321)
    for (let k = 0; k < count; k++) {
      const top = k * tall, y = top + tall / 2, ry = Math.min(tall * .4, 72)
      // The plate, raised off the leaf: lit above and left, shaded below.
      c.fillStyle = '#4c4f4c'; c.fillRect(6, top + 5, W - 12, tall - 10)
      c.fillStyle = 'rgba(214,214,206,.4)'; c.fillRect(6, top + 5, W - 12, 4); c.fillRect(6, top + 5, 4, tall - 10)
      c.fillStyle = 'rgba(8,8,10,.65)'; c.fillRect(6, top + tall - 9, W - 12, 5); c.fillRect(W - 10, top + 5, 5, tall - 10)
      const petal = (a: number, dy: number, grow: number, fill: string) => {
        c.fillStyle = fill; c.beginPath()
        c.ellipse(W / 2 + Math.cos(a) * 30, y + dy + Math.sin(a) * ry * .62, 19 * grow, 11 * grow, Math.atan2(Math.sin(a) * ry, Math.cos(a) * 48), 0, 7)
        c.fill()
      }
      for (let p = 0; p < 6; p++) {
        const a = p * Math.PI / 3 + Math.PI / 2
        petal(a, 0, 1.22, 'rgba(24,22,20,.55)')
        petal(a, 3.5, 1, 'rgba(206,204,192,.6)')
        petal(a, 0, .96, '#070708')
      }
      // The boss in the middle, domed.
      const boss = c.createRadialGradient(W / 2 - 4, y - 5, 1, W / 2, y, 14)
      boss.addColorStop(0, '#c2c2ba'); boss.addColorStop(.5, '#6c6e6c'); boss.addColorStop(1, '#18181a')
      c.fillStyle = boss; c.beginPath(); c.arc(W / 2, y, 13, 0, 7); c.fill()
      for (const [dx, dy] of [[18, 16], [W - 18, 16], [18, tall - 16], [W - 18, tall - 16]]) {
        c.fillStyle = 'rgba(10,8,8,.7)'; c.beginPath(); c.arc(dx + 1, top + dy + 2, 6, 0, 7); c.fill()
        c.fillStyle = r() < .4 ? '#7a4a2c' : '#9a9c96'; c.beginPath(); c.arc(dx, top + dy, 4.5, 0, 7); c.fill()
      }
      for (let i = 0; i < 9; i++) {
        const px = 8 + r() * (W - 16), py = top + 8 + r() * (tall - 16), R = 2 + r() * r() * 16, g = c.createRadialGradient(px, py, 0, px, py, R)
        g.addColorStop(0, i % 3 ? 'rgba(96,52,26,.7)' : 'rgba(16,14,14,.55)'); g.addColorStop(1, 'rgba(96,52,26,0)')
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(px - R, py - R, R * 2, R * 2)
        c.globalCompositeOperation = 'source-over'
      }
    }
  })
}
export function foldGate(g: T.Group, side: number, z: number, height: number, width: number, open = .5, tone = '#3d4241') {
  const steel = aged(tone), dark = aged('#3f453f')
  const span = width - .12, x0 = side * 1.43
  const folded = span * (1 - open * .78), pitch = .09 - open * .03
  // The lane gate (P10) has flatter leaves, small stacked piercings, no cut band and a locked bar.
  const p10 = tone === '#3d4241'
  const count = Math.max(6, Math.round(folded / pitch))
  const swing = p10 ? .02 : .02 + open * .05
  // The P10 leaves hang from the head rail; the others stop short under their cut band.
  const lo = .06, hi = p10 ? height - .074 : height - .26
  // Where the pierced head starts on a P10 leaf.
  const neck = p10 ? hi - .5 : hi
  // Each leaf is a pressed channel on the zigzag: turned edges, two shoulders and a flat crown. The P10 leaf
  // is pressed harder, with a bead down each side of a sunk middle. The third number darkens the joints.
  type Point = [t: number, depth: number, shade: number]
  const profile: Point[] = p10
    ? [[0, 0, .35], [.04, .003, .6], [.1, .012, 1], [.17, .017, 1.35], [.24, .015, 1.1], [.31, .007, .55], [.36, .0075, .85],
      [.64, .0075, .85], [.69, .007, .55], [.76, .015, 1.1], [.83, .017, 1.35], [.9, .012, 1], [.96, .003, .6], [1, 0, .35]]
    : ([[0, 0], [.04, .001], [.12, .015], [.2, .017], [.3, .0125], [.5, .016], [.7, .0125], [.8, .017], [.88, .015], [.96, .001], [1, 0]] as const).map(([t, d]) => [t, d, 1])
  const crown = .0175
  const out = (i: number, t: number) => (i % 2 ? swing * (1 - t) : swing * t)
  const acrossZ = (i: number, t: number) => z - span / 2 + folded * (i + t) / count
  const depthX = (i: number, t: number, d: number) => x0 - side * (out(i, t) + d)
  const pos: number[] = [], uv: number[] = [], shade: number[] = [], idx: number[] = []
  // On the P10 gate the back of each fold sits in its own shadow and neighbouring leaves turn to the light
  // differently, so the zigzag reads from straight on.
  const fold = (i: number, t: number) => p10 ? (.5 + .65 * out(i, t) / swing) * (i % 2 ? .78 : 1.16) : 1
  // Years of barrows and shoulders have pushed shallow dents into the P10 leaves. A dent only ever goes in, and
  // fades out at the turned edges, so nothing fixed to the face of the gate is touched.
  const knock = random(323)
  const dents = Array.from({ length: p10 ? count : 0 }, () => Array.from({ length: 3 }, (_, k) =>
    ({ at: .12 + knock() * (k ? 1.2 : .45), reach: .04 + knock() * .1, deep: .0012 + knock() * .0028, t: .25 + knock() * .5 })))
  const dent = (i: number, t: number, y: number) => Math.min(.0045, (dents[i] ?? []).reduce((sum, m) =>
    sum + m.deep * Math.exp(-(((y - m.at) / m.reach) ** 2) - (((t - m.t) / .3) ** 2)), 0)) * T.MathUtils.smoothstep(Math.min(t, 1 - t), .04, .2)
  const strip = (i: number, points: Point[], from: number, to: number) => {
    const rows = p10 ? Math.max(1, Math.round((to - from) / .05)) : 1, first = pos.length / 3
    points.forEach(([t, d, press], k) => {
      const tone = press * fold(i, t)
      for (let j = 0; j <= rows; j++) {
        // The wet foot has rusted away unevenly, so the lower edge of a P10 leaf is ragged.
        const rotted = p10 && !j && from === lo ? .008 * (.5 + .5 * Math.sin(i * 12.9 + t * 5)) ** 3 + .0012 * Math.abs(Math.sin(i * 7 + k * 4.7)) : 0
        const y = from + (to - from) * j / rows + rotted
        pos.push(depthX(i, t, d - dent(i, t, y)), y, acrossZ(i, t))
        uv.push((i + t) / count, (y - lo) / (hi - lo))
        shade.push(tone, tone, tone)
        if (!k || !j) continue
        const a = first + (k - 1) * (rows + 1) + j - 1, b = a + rows + 1
        if (side > 0) idx.push(a, b, a + 1, a + 1, b, b + 1)
        else idx.push(a, a + 1, b, a + 1, b + 1, b)
      }
    })
  }
  for (let i = 0; i < count; i++) {
    strip(i, profile, lo, neck)
    // Beside the pierced plate only the turned edges are solid.
    if (p10) for (const edge of [[[0, 0, .35], [.04, .003, .6], [.1, .015, 1]], [[.9, .015, 1], [.96, .003, .6], [1, 0, .35]]] as Point[][]) strip(i, edge, neck, hi)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const skin = p10 ? p10LeafPaint(count, (hi - neck) / (hi - lo) * 1024) : leafPaint(count)
  // Old grey enamel: less mirror than bare steel, so it still reads where the sky is shut out.
  const enamel = new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.4, vertexColors: true, roughness: p10 ? .42 : .46, metalness: p10 ? .35 : .55, side: T.DoubleSide })
  g.add(new T.Mesh(geo, enamel))
  const roll = new T.MeshStandardMaterial({ color: '#46494c', roughness: .44, metalness: .5 })
  if (p10) {
    // The stars are cut through the head of every leaf, so the dark of the shop shows in them.
    const thick = .0025, plate = piercedPlate(thick), beads = piercedBeads()
    for (let i = 0; i < count; i++) {
      // The cut plate, then the raised moulding pressed round each square of it.
      for (const [shape, back] of [[plate, .015 - thick], [beads, .0154]] as const) {
        const face = shape.clone(), p = face.attributes.position, st = face.attributes.uv, tones = new Float32Array(p.count * 3)
        for (let k = 0; k < p.count; k++) {
          const t = .1 + .8 * p.getX(k) / headWide, y = neck + (hi - neck) * p.getY(k) / headHigh
          st.setXY(k, (i + t) / count, (y - lo) / (hi - lo))
          tones.fill(fold(i, t), k * 3, k * 3 + 3)
          p.setXYZ(k, depthX(i, t, back + p.getZ(k)), y, acrossZ(i, t))
        }
        face.setAttribute('color', new T.BufferAttribute(tones, 3))
        face.computeVertexNormals()
        g.add(new T.Mesh(face, enamel))
      }
      // A pressed lip closes the step between the beaded leaf and the flat head.
      rod(g, [depthX(i, .08, .0125), neck, acrossZ(i, .08)], [depthX(i, .92, .0125), neck, acrossZ(i, .92)], .004, roll, 8)
    }
    plate.dispose()
    beads.dispose()
  } else {
    // The other gates have one raised flower plate over another down the head of each leaf.
    const rosettes = piercedPlates(4)
    const ornament = new T.MeshStandardMaterial({ map: rosettes, alphaTest: .4, roughness: .5, metalness: .4, side: T.DoubleSide })
    for (let i = 0; i < count; i++) {
      const face = new T.BufferGeometry(), corners: number[] = []
      for (const t of [.12, .88]) for (const y of [hi - .5, hi - .02])
        corners.push(depthX(i, t, crown + .0015), y, acrossZ(i, t))
      face.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
      face.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2))
      face.setIndex([0, 2, 1, 1, 2, 3])
      face.computeVertexNormals()
      g.add(new T.Mesh(face, ornament))
    }
  }
  // The cut band: stamped diamonds along the head, seen against the dark behind.
  const band = canvasMap(256, 32, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 256, 32)
    c.globalCompositeOperation = 'destination-out'
    for (let k = 0; k < 16; k++) {
      c.beginPath()
      c.moveTo(k * 16 + 8, 6); c.lineTo(k * 16 + 14, 16); c.lineTo(k * 16 + 8, 26); c.lineTo(k * 16 + 2, 16)
      c.closePath(); c.fill()
    }
  })
  const cut = new T.MeshStandardMaterial({ color: tone, map: band, alphaTest: .5, roughness: .7, metalness: .55, side: T.DoubleSide })
  const head = new T.Mesh(new T.PlaneGeometry(span, .2), cut)
  head.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2
  head.position.set(x0 - side * .004, height - .15, z)
  if (!p10) g.add(head)
  box(g, [x0 - side * .004, height - .04, z], [.05, .06, width - .04], dark)
  if (!p10) box(g, [x0 - side * .004, height - .255, z], [.04, .022, span + .02], dark)
  box(g, [x0, .026, z], [.046, .052, width - .04], dark)
  for (const e of [-1, 1]) box(g, [x0 + side * .012, height / 2, z + e * (width / 2 - .02)], [.072, height, .04], dark)
  if (p10) {
    // The jambs and head track are folded angle, not solid bar: a rubbed lip stands on each, and the track
    // hangs a flange over the heads of the leaves.
    for (const e of [-1, 1]) box(g, [x0 - side * .0272, height / 2, z + e * (width / 2 - .036)], [.006, height - .15, .006], roll)
    box(g, [x0 - side * .04, height - .067, z], [.021, .006, width - .085], dark)
    box(g, [x0 - side * .0485, height - .0765, z], [.004, .012, width - .085], roll)
  }
  // Oil, grit and scraps lie along the runner where nobody can sweep.
  const spill = canvasMap(64, 512, c => {
    const r = random(318)
    for (let i = 0; i < 90; i++) {
      const x = 32 + (r() - .5) * r() * (p10 ? 40 : 56), y = 20 + r() * 472, size = 3 + r() * (p10 ? 9 : 15), blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, p10 ? 'rgba(16,11,6,.3)' : 'rgba(16,11,6,.5)'); blot.addColorStop(1, 'rgba(16,11,6,0)')
      if (!p10) { c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2); continue }
      // Oily dirt in broken patches, not round soft spots.
      for (let n = 0; n < 14; n++) {
        c.fillStyle = 'rgba(24,17,10,' + (.06 + r() * .16) + ')'
        const px = x + (r() - .5) * size * 1.6, py = y + (r() - .5) * size * 3, across = 1 + r() * 3
        c.beginPath(); c.moveTo(px - across, py); c.lineTo(px + r(), py - r() * 4); c.lineTo(px + across, py + r() * 2); c.lineTo(px - r() * 2, py + 1 + r() * 4); c.fill()
      }
    }
    for (let i = 0; i < 46; i++) {
      c.fillStyle = (p10 ? ['#5c5342', '#4e3622', '#78715f', '#3a3e2a'] : ['#8d8168', '#6b4a2c', '#b9b29c', '#4c5236'])[i % 4]
      const x = 32 + (r() - .5) * 24, y = 16 + r() * 480, w = 1 + r() * 5, h = 1 + r() * 4
      if (!p10) { c.fillRect(x, y, w, h); continue }
      // Torn scraps, not tidy squares.
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h * r()); c.lineTo(x + w * r(), y + h); c.lineTo(x - w * .3 * r(), y + h * r()); c.fill()
    }
  })
  const runner = new T.Mesh(new T.PlaneGeometry(p10 ? .14 : .26, width), new T.MeshStandardMaterial({ map: spill, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }))
  runner.rotation.x = -Math.PI / 2
  runner.position.set(x0 - side * (p10 ? .096 : .07), .006, z)
  g.add(runner)
  // Rivet heads fix the frame: down both jambs and along the head and foot.
  const rivet = new T.SphereGeometry(.0085, 8, 6)
  const fix = (y: number, zz: number, x: number) => { const head = new T.Mesh(rivet, p10 ? roll : steel); head.position.set(x, y, zz); if (p10) head.scale.x = .55; g.add(head) }
  for (const e of [-1, 1]) for (let y = .16; y < height - .1; y += .23) fix(y, z + e * (width / 2 - .02), x0 - side * .025)
  for (let k = 0; k <= 6; k++) for (const [y, out] of [[height - .04, .03], [.026, .024]]) fix(y, z - width / 2 + .06 + (width - .12) * k / 6, x0 - side * out)
  // Rollers on the head rail and a latch bar at the leading edge.
  for (let k = 0; k < 4; k++) rod(g, [x0, height - .04, z - span / 2 + folded * (k + .5) / 4], [x0 + side * .01, height - .04, z - span / 2 + folded * (k + .5) / 4], .012, steel, 10)
  const edge = z - span / 2 + folded
  if (p10) {
    // Drop bolt, hasp and padlock on the leading leaves.
    gateLock(g, side, x0, z - span / 2 + .2)
    // Each leaf is rolled round at its outer fold, so it catches a line of light.
    for (let i = 1; i < count; i += 2)
      rod(g, [x0 - side * swing, lo, z - span / 2 + folded * i / count], [x0 - side * swing, neck - .006, z - span / 2 + folded * i / count], .0085, roll, 10)
    hinges(g, side, x0 - side * swing, Array.from({ length: Math.floor(count / 2) }, (_, k) => z - span / 2 + folded * (2 * k + 1) / count), [.16, .75, neck - .05])
    // Behind the cut plates is the unlit shop, so no wall or sky shows through the stars.
    const void_ = new T.Mesh(new T.PlaneGeometry(folded, height - .06 - neck), new T.MeshBasicMaterial({ color: '#070605' }))
    void_.rotation.y = -side * Math.PI / 2
    void_.position.set(x0 + side * .04, (neck + height - .06) / 2, z - span / 2 + folded / 2)
    g.add(void_)
    // A folded stop behind each end of the leaves, so no daylight shows between them and the jambs.
    for (const e of [-1, 1]) box(g, [x0 + side * .009, (.0535 + height - .0715) / 2, z + e * (width / 2 - .05325)], [.004, height - .125, .0255], dark)
    // Rust weeps thinly from the head rail.
    const r = random(319), leaf = span * .99 * (1 - open * .78) / count
    const weep = new T.MeshStandardMaterial({ map: rustRun(), transparent: true, depthWrite: false, roughness: .8, metalness: .2 })
    for (let i = 0; i < count; i++) {
      const long = .06 + r() * r() * .34, run = new T.Mesh(new T.PlaneGeometry(.008 + r() * .016, long), weep)
      run.rotation.y = -side * Math.PI / 2
      run.position.set(x0 - side * (swing + .0095), neck - .008 - long / 2, z - span / 2 + folded * i / count + (r() - .5) * leaf * .5)
      g.add(run)
    }
    // The dirt banked along the bottom track.
    const grit = new T.MeshStandardMaterial({ color: '#4a3e32', roughness: .95 }), crumb = new T.IcosahedronGeometry(1, 0)
    for (let i = 0; i < 260; i++) {
      const m = new T.Mesh(crumb, grit), size = .002 + r() * r() * r() * .013
      m.position.set(x0 - side * (.024 + size + r() * r() * .1), size * .4, z - width / 2 + .05 + r() * (width - .1))
      m.scale.set(size, size * .45, size * (.8 + r()))
      m.rotation.y = r() * 3
      g.add(m)
    }
  }
  // Post left in the gate: a folded newspaper and two envelopes wedged between the leaves at hand height.
  const post = canvasMap(256, 384, c => {
    const r = random(320)
    c.fillStyle = '#c4bda6'; c.fillRect(0, 0, 256, 384)
    // Small marks in the shape of print, block by block: a masthead, headlines, narrow columns and a halftone.
    const glyph = (x: number, y: number, size: number) => {
      c.fillStyle = `rgba(36,32,26,${.5 + r() * .4})`
      for (let k = 0; k < 6; k++) {
        const flat = k % 2 === 0
        c.fillRect(x + (flat ? r() * size * .2 : r() * size * .85), y + (flat ? r() * size * .85 : r() * size * .2), flat ? size * (.5 + r() * .4) : size * .13, flat ? size * .11 : size * (.5 + r() * .4))
      }
    }
    for (let x = 34; x < 214; x += 36) glyph(x, 12, 30)
    c.fillStyle = 'rgba(36,32,26,.7)'; c.fillRect(10, 50, 236, 2); c.fillRect(10, 90, 236, 1)
    for (let x = 14; x < 230; x += 22) glyph(x, 62, 19)
    for (let col = 0; col < 4; col++) for (let y = 98; y < 368; y += 9) {
      if (col > 1 && y < 210) continue
      for (let x = 12 + col * 60; x < 62 + col * 60; x += 7) if (r() < .92) glyph(x, y, 6)
    }
    for (let x = 134; x < 242; x += 4) for (let y = 100; y < 204; y += 4) {
      c.fillStyle = 'rgba(40,36,30,.85)'
      c.beginPath(); c.arc(x, y, .5 + 1.9 * Math.abs(Math.sin(x * .045 + 1) * Math.cos(y * .037)) * (.6 + r() * .4), 0, 7); c.fill()
    }
    // Folded in four, then left in the damp: creases, yellowing and water marks.
    for (const [x, y, w, h] of [[0, 190, 256, 2], [127, 0, 2, 384]]) { c.fillStyle = 'rgba(80,66,44,.28)'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,250,232,.35)'; c.fillRect(x + (w < 3 ? 2 : 0), y + (h < 3 ? 2 : 0), w, h) }
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = 384 - r() * r() * 300, R = 4 + r() * r() * 46, blot = c.createRadialGradient(x, y, 0, x, y, R)
      blot.addColorStop(0, 'rgba(138,104,56,.22)'); blot.addColorStop(1, 'rgba(138,104,56,0)')
      c.fillStyle = blot; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
  // Each piece is caught by one edge in a fold, so the rest curls out from the steel.
  const sheet = (w: number, h: number, y: number, at: number, tilt: number, material: T.Material) => {
    const geometry = new T.PlaneGeometry(w, h, 8, 6), p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + .5, v = p.getY(i) / h
      p.setZ(i, u * u * .022 + Math.sin(v * 7 + u * 5) * .0025)
    }
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, material)
    m.position.set(x0 - side * (swing + .0195), y, at)
    m.rotation.order = 'YXZ'
    m.rotation.set(0, -side * Math.PI / 2, tilt)
    g.add(m)
  }
  const letter = (paper: string, seed: number) => new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide, map: canvasMap(128, 80, c => {
    const r = random(seed)
    c.fillStyle = paper; c.fillRect(0, 0, 128, 80)
    c.strokeStyle = 'rgba(70,56,36,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(64, 34); c.lineTo(128, 0); c.stroke()
    c.fillStyle = '#7a3a30'; c.fillRect(100, 8, 18, 22)
    c.fillStyle = 'rgba(30,28,26,.6)'
    for (let y = 40; y < 66; y += 9) for (let x = 36; x < 92; x += 6 + r() * 4) c.fillRect(x, y, 2 + r() * 4, 2 + r() * 3)
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(90,64,34,' + r() * .25 + ')'; c.fillRect(r() * 128, r() * r() * 30 + 56, 2 + r() * 8, 2 + r() * 5) }
  }) })
  const along = z - span / 2 + folded * .55
  sheet(.12, .18, 1.12, along, .16, new T.MeshStandardMaterial({ map: post, color: '#d6c9a4', roughness: .9, side: T.DoubleSide }))
  sheet(.14, .085, .97, along + .09, -.22, letter('#96744a', 321))
  sheet(.11, .068, 1.27, along - .1, .34, letter('#b6b09c', 322))
  if (p10) {
    // The leading stile is a full-height folded bar that shuts against the jamb, with a pull handle on two stubs.
    box(g, [x0 - side * .015, (lo + hi) / 2, edge + .01], [.038, hi - lo - .004, .017], dark)
    for (const y of [height * .5 - .07, height * .5 + .07]) rod(g, [x0 - side * .034, y, edge + .01], [x0 - side * .048, y, edge + .01], .005, roll, 8)
  } else box(g, [x0 - side * .02, height * .5, edge], [.022, height * .62, .03], dark)
  const grip = p10 ? [x0 - side * .048, edge + .01] : [x0 - side * .04, edge]
  rod(g, [grip[0], height * .5 - .08, grip[1]], [grip[0], height * .5 + .08, grip[1]], .008, aged('#8a7a52'), 8)
}

// The hinges that join one leaf to the next at each outer fold: a strap laid across both shoulders, a knuckled
// barrel over the joint and two screw heads. `x` is the fold itself; every part stands just clear of the leaves.
function hinges(g: T.Group, side: number, x: number, folds: number[], heights: number[]) {
  const parts: T.BufferGeometry[] = []
  const put = (part: T.BufferGeometry, out: number, y: number, z: number) => parts.push(part.translate(x - side * out, y, z))
  const jitter = random(324)
  for (const z of folds) for (const height of heights) {
    const y = height + (jitter() - .5) * .012
    put(new T.BoxGeometry(.0022, .03, .046), .0165, y, z)
    for (const k of [-1, 0, 1]) put(new T.CylinderGeometry(.0048, .0048, .0125, 10), .021, y + k * .0136, z)
    for (const e of [-1, 1]) put(new T.SphereGeometry(.0042, 8, 6).scale(.55, 1, 1), .0182, y + (jitter() - .5) * .008, z + e * .0155)
  }
  if (!parts.length) return
  g.add(new T.Mesh(mergeGeometries(parts), worn('#56584f', 'rgba(104,58,28,.8)', .5, .55)))
  parts.forEach(part => part.dispose())
}

// A thin run of rust, dark at its head and fading as it falls.
function rustRun() {
  return canvasMap(32, 256, c => {
    const r = random(332)
    for (let i = 0; i < 26; i++) {
      const x = 16 + (r() - .5) * r() * 24, long = 40 + r() * 210, g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, 'rgba(92,48,24,.75)'); g.addColorStop(1, 'rgba(120,70,36,0)')
      c.fillStyle = g; c.fillRect(x, 0, 1 + r() * 4, long)
    }
  })
}
