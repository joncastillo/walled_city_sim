import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { headHigh, headWide, piercedBeads, piercedPlate } from './pierced-head'
import { p10LeafPaint } from './p10-leaf-paint'
import { gateLock, worn } from './gate-lock'
import { gateMail } from './gate-mail'
import { gateDrift } from './gate-drift'

// A pleated steel gate that folds sideways along a top rail, with a band of cut diamonds along the head
// (study-14: the gate behind the standpipe; study-4: the shuttered doors). Same frame as rollerShutter:
// the wall plane is x = side * 1.47 and the gate spans z - width / 2 to z + width / 2.
// open is 0 for shut and up to 1 for pushed back to the near jamb. post is false where no one would leave mail.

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
export function foldGate(g: T.Group, side: number, z: number, height: number, width: number, open = .5, tone = '#3d4241', post = true) {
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
    ? [[0, 0, .35], [.04, .003, .6], [.1, .012, 1], [.15, .0165, 1.15], [.19, .017, 1.2],
      [.24, .015, 1], [.30, .006, .65], [.34, .0055, .73], [.38, .0065, .88], [.5, .0075, .9],
      [.62, .0065, .88], [.66, .0055, .73], [.70, .006, .65], [.76, .015, 1],
      [.81, .017, 1.2], [.85, .0165, 1.15], [.9, .012, 1], [.96, .003, .6], [1, 0, .35]]
    : ([[0, 0], [.04, .001], [.12, .015], [.2, .017], [.3, .0125], [.5, .016], [.7, .0125], [.8, .017], [.88, .015], [.96, .001], [1, 0]] as const).map(([t, d]) => [t, d, 1])
  const crown = .0175
  const out = (i: number, t: number) => (i % 2 ? swing * (1 - t) : swing * t)
  const acrossZ = (i: number, t: number) => z - span / 2 + folded * (i + t) / count
  const depthX = (i: number, t: number, d: number) => x0 - side * (out(i, t) + d)
  const pos: number[] = [], uv: number[] = [], shade: number[] = [], idx: number[] = []
  // On the P10 gate the back of each fold sits in its own shadow and neighbouring leaves turn to the light
  // differently, so the zigzag reads from straight on.
  // No two leaves have weathered alike; one here and there has been brushed over in a darker grey.
  const aging = random(326)
  const coats = Array.from({ length: count }, () => aging() < .17 ? .72 : .9 + aging() * .24)
  const fold = (i: number, t: number) => p10 ? (.5 + .65 * out(i, t) / swing) * (i % 2 ? .78 : 1.16) * coats[i] : 1
  // Years of barrows and shoulders have pushed shallow dents into the P10 leaves. A dent only ever goes in, and
  // fades out at the turned edges, so nothing fixed to the face of the gate is touched.
  const knock = random(323)
  const dents = Array.from({ length: p10 ? count : 0 }, () => Array.from({ length: 3 }, (_, k) =>
    ({ at: .12 + knock() * (k ? 1.2 : .45), reach: .04 + knock() * .1, deep: .0012 + knock() * .0028, t: .25 + knock() * .5 })))
  const dent = (i: number, t: number, y: number) => Math.min(.0045, (dents[i] ?? []).reduce((sum, m) =>
    sum + m.deep * Math.exp(-(((y - m.at) / m.reach) ** 2) - (((t - m.t) / .3) ** 2)), 0)) * T.MathUtils.smoothstep(Math.min(t, 1 - t), .04, .2)
  // Form the roll in the sheet itself. Its two halves meet at the crest of each outward fold.
  function leafProfile(i: number) {
    const points = profile.slice()
    const left = i % 2 === 1
    if (left || i + 1 < count) {
      const roll: Point[] = [[0, .0085, 1.35], [.025, .0087, 1.23], [.05, .008, 1], [.075, .006, .6]]
      if (left) points.splice(0, 2, ...roll)
      else points.splice(-2, 2, ...roll.reverse().map(([t, d, shade]): Point => [1 - t, d, shade]))
    }
    return points
  }

  // Press the shoulders flush into the bottom of the pierced plate over the last 14 mm.
  // Keep the outer returns continuous alongside the plate.
  const plateDepth = .015
  const strip = (i: number, points: Point[], from: number, to: number) => {
    const body = p10 && from === lo
    const end = body ? to - .014 : to
    const steps = body ? Math.max(1, Math.round((end - from) / .05)) : 1
    const levels = Array.from({ length: steps + 1 }, (_, j) => from + (end - from) * j / steps)
    if (body) levels.push(to - .011, to - .003, to)
    const rows = levels.length - 1, first = pos.length / 3
    points.forEach(([t, d, press], k) => {
      // Both leaves at a joint lose the same amount of metal right at the seam.
      const phase = (i + t) * 8.3
      const rot = .008 * (.5 + .5 * Math.sin(phase)) ** 3 + .0012 * Math.abs(Math.sin(phase * 3.7))
      for (let j = 0; j <= rows; j++) {
        const y = levels[j] + (body && !j ? rot : 0)
        const blend = p10 && t >= .1 && t <= .9 ? T.MathUtils.smoothstep(y, neck - .014, neck) : 0
        // A shallow buckle between the ribs breaks the long straight reflection.
        const bow = body && t > .24 && t < .76
          ? .0016 * Math.sin(13 * y + phase) * Math.sin(5 * y + i) * Math.sin(Math.PI * (t - .24) / .52)
          : 0
        const depth = T.MathUtils.lerp(d - dent(i, t, y) + bow, plateDepth, blend)
        const tone = T.MathUtils.lerp(press, 1, blend) * fold(i, t)
        pos.push(depthX(i, t, depth), y, acrossZ(i, t))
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
    const points = p10 ? leafProfile(i) : profile
    strip(i, points, lo, neck)
    if (p10) {
      strip(i, points.filter(([t]) => t <= .1), neck, hi)
      strip(i, points.filter(([t]) => t >= .9), neck, hi)
    }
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
      for (const [shape, back] of [[plate, plateDepth - thick], [beads, plateDepth + .0004]] as const) {
        const face = shape.clone(), p = face.attributes.position, st = face.attributes.uv, tones = new Float32Array(p.count * 3)
        for (let k = 0; k < p.count; k++) {
          const t = .1 + .8 * p.getX(k) / headWide, y = neck + (hi - neck) * p.getY(k) / headHigh
          st.setXY(k, (i + t) / count, (y - lo) / (hi - lo))
          const depth = p.getZ(k)
          const lip = shape === plate && k >= plate.userData.rimStart
          const rub = lip ? T.MathUtils.lerp(.32, 1.85, depth / thick) : 1
          tones.fill(fold(i, t) * rub, k * 3, k * 3 + 3)
          p.setXYZ(k, depthX(i, t, back + p.getZ(k)), y, acrossZ(i, t))
        }
        face.setAttribute('color', new T.BufferAttribute(tones, 3))
        face.computeVertexNormals()
        g.add(new T.Mesh(face, enamel))
      }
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
    hinges(g, side, x0 - side * swing, Array.from({ length: Math.floor(count / 2) }, (_, k) => z - span / 2 + folded * (2 * k + 1) / count), [.16, .75, neck - .05])
    // Behind the cut plates is the unlit shop, so no wall or sky shows through the stars.
    const void_ = new T.Mesh(new T.PlaneGeometry(folded, height - .06 - neck), new T.MeshBasicMaterial({ color: '#070605' }))
    void_.rotation.y = -side * Math.PI / 2
    void_.position.set(x0 + side * .04, (neck + height - .06) / 2, z - span / 2 + folded / 2)
    g.add(void_)
    // A folded stop behind each end of the leaves, so no daylight shows between them and the jambs.
    for (const e of [-1, 1]) box(g, [x0 + side * .009, (.0535 + height - .0715) / 2, z + e * (width / 2 - .05325)], [.004, height - .125, .0255], dark)
    const r = random(319)
    // The dirt banked along the bottom track, and loose crumbs thrown out beyond it.
    gateDrift(g, side, x0 - side * .0236, z - width / 2 + .045, z + width / 2 - .045)
    const grit = new T.MeshStandardMaterial({ color: '#4a3e32', roughness: .95 }), crumb = new T.IcosahedronGeometry(1, 0)
    for (let i = 0; i < 170; i++) {
      const m = new T.Mesh(crumb, grit), size = .002 + r() * r() * r() * .013
      m.position.set(x0 - side * (.024 + size + r() * r() * .1), size * .4, z - width / 2 + .05 + r() * (width - .1))
      m.scale.set(size, size * .45, size * (.8 + r()))
      m.rotation.y = r() * 3
      g.add(m)
    }
  }
  // Post left in the gate: slid in behind the drop bolt of a shut P10 gate, caught in a fold on the others.
  const along = z - span / 2 + folded * .55, caught = swing + .0195
  const bolt = z - span / 2 + .2
  if (post) gateMail(g, side, x0, p10 ? {
    // Each lies between two keeps of the bolt, a few millimetres proud of the leaves and behind the rod.
    paper: { width: .12, height: .17, out: .0402, y: 1.01, z: bolt + .026, tilt: .045, held: bolt },
    brown: { width: .14, height: .085, out: .0396, y: .545, z: bolt + .035, tilt: -.11, held: bolt },
    white: { width: .11, height: .068, out: .0396, y: .845, z: bolt - .022, tilt: .13, held: bolt },
  } : {
    paper: { width: .12, height: .18, out: caught, y: 1.12, z: along, tilt: .16 },
    brown: { width: .14, height: .085, out: caught, y: .97, z: along + .09, tilt: -.22 },
    white: { width: .11, height: .068, out: caught, y: 1.27, z: along - .1, tilt: .34 },
  })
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
    // Separate wings stop at the knuckle. A domed fastener sits on each wing.
    for (const e of [-1, 1]) {
      put(new T.BoxGeometry(.0022, .03, .019), .0165, y, z + e * .0145)
      const cap = new T.SphereGeometry(.0042, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2)
      cap.scale(1, .62, 1).rotateZ(side * Math.PI / 2)
      put(cap, .0177, y + (jitter() - .5) * .008, z + e * .0155)
    }
    for (const k of [-1, 0, 1]) {
      put(new T.CylinderGeometry(.0048, .0048, .0125, 12), .0176, y + k * .0136, z)
    }
  }
  if (!parts.length) return
  g.add(new T.Mesh(mergeGeometries(parts), worn('#56584f', 'rgba(104,58,28,.8)', .5, .55)))
  parts.forEach(part => part.dispose())
}
