import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'

// A pleated steel gate that folds sideways along a top rail, with a band of cut diamonds along the head
// (study-14: the gate behind the standpipe; study-4: the shuttered doors). Same frame as rollerShutter:
// the wall plane is x = side * 1.47 and the gate spans z - width / 2 to z + width / 2.
// open is 0 for shut and up to 1 for pushed back to the near jamb.

// The leaves' old paint, one column a leaf: each worn a little differently, chipped to primer and rust, polished
// where hands drag the gate and rotten at the wet foot.
function leafPaint(count: number, p10: boolean) {
  const wide = 96, high = 1024
  return canvasMap(wide * count, high, c => {
    const r = random(317)
    for (let i = 0; i < count; i++) {
      const x = i * wide, tone = 80 + Math.round((r() - .5) * 20)
      c.save()
      c.beginPath(); c.rect(x, 0, wide, high); c.clip()
      c.fillStyle = p10 ? `rgb(${tone},${tone + 2},${tone + 4})` : '#55585a'; c.fillRect(x, 0, wide, high)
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
          for (let a = 0; a < 9; a++) { const d = R * grow * (.55 + r() * .7); c.lineTo(px + Math.cos(a * .7) * d, py + Math.sin(a * .7) * d * 1.5) }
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
      c.fillStyle = `rgba(188,188,178,${.05 + r() * .14})`; c.fillRect(px, py, 3 + r() * 20, 1 + r() * 3)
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
function piercedPlates(count: number, p10: boolean) {
  const W = 128, H = 768, tall = H / count
  return canvasMap(W, H, c => {
    const r = random(321)
    for (let k = 0; k < count; k++) {
      const top = k * tall, y = top + tall / 2, ry = Math.min(tall * .4, 72)
      // The plate, raised off the leaf: lit above and left, shaded below.
      c.fillStyle = p10 ? '#56595c' : '#4c4f4c'; c.fillRect(6, top + 5, W - 12, tall - 10)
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
  const lo = .06, hi = height - .26
  // Each leaf is a pressed channel on the zigzag: turned edges, two shallow shoulders and a flat crown.
  const profile = [[0, 0], [.04, .001], [.12, .015], [.2, .017], [.3, .0125], [.5, .016], [.7, .0125], [.8, .017], [.88, .015], [.96, .001], [1, 0]]
  const crown = .0175
  const out = (i: number, t: number) => (i % 2 ? swing * (1 - t) : swing * t)
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i < count; i++) for (let k = 0; k < profile.length; k++) {
    const [t, d] = profile[k], zz = z - span / 2 + folded * (i + t) / count
    const xx = x0 - side * (out(i, t) + d)
    pos.push(xx, lo, zz, xx, hi, zz)
    uv.push((i + t) / count, 0, (i + t) / count, 1)
    if (k) {
      const a = pos.length / 3 - 4
      if (side > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const skin = leafPaint(count, p10)
  // Old grey enamel: less mirror than bare steel, so it still reads where the sky is shut out.
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.4, roughness: p10 ? .42 : .46, metalness: p10 ? .35 : .55, side: T.DoubleSide })))
  // Pierced rosettes down the head of every leaf.
  const piercings = p10 ? 5 : 4
  const rosettes = p10 ? pierced(piercings) : canvasMap(64, 384, c => {
    for (let k = 0; k < piercings; k++) {
      const y = 384 / piercings * (k + .5)
      c.strokeStyle = '#6d6f69'; c.lineWidth = 5; c.beginPath(); c.arc(32, y, 24, 0, 7); c.stroke()
      c.fillStyle = '#080807'
      for (let a = 0; a < 6; a++) { c.beginPath(); c.arc(32 + Math.cos(a * 1.047) * 13, y + Math.sin(a * 1.047) * 13, 6.5, 0, 7); c.fill() }
      c.beginPath(); c.arc(32, y, 5, 0, 7); c.fill()
    }
  })
  // The P10 holes lie on the leaf itself, so only their cut edges and the dark behind them are painted.
  const ornament = new T.MeshStandardMaterial(p10
    ? { map: rosettes, bumpMap: rosettes, bumpScale: 1.4, transparent: true, alphaTest: .05, depthWrite: false, roughness: .42, metalness: .35, side: T.DoubleSide }
    : { map: rosettes, alphaTest: .4, roughness: .5, metalness: .4, side: T.DoubleSide })
  for (let i = 0; i < count; i++) {
    const face = new T.BufferGeometry(), corners: number[] = []
    for (const t of [.12, .88]) for (const y of [hi - .5, hi - .02])
      corners.push(x0 - side * ((i % 2 ? swing * (1 - t) : swing * t) + .003), y, z - span / 2 + folded * (i + t) / count)
    face.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
    face.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2))
    face.setIndex([0, 2, 1, 1, 2, 3])
    face.computeVertexNormals()
    g.add(new T.Mesh(face, ornament))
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
  box(g, [x0 - side * .004, height - .255, z], [.04, .022, span + .02], dark)
  box(g, [x0, .026, z], [.046, .052, width - .04], dark)
  for (const e of [-1, 1]) box(g, [x0 + side * .012, height / 2, z + e * (width / 2 - .02)], [.072, height, .04], dark)
  // Oil, grit and scraps lie along the runner where nobody can sweep.
  const spill = canvasMap(64, 512, c => {
    const r = random(318)
    for (let i = 0; i < 90; i++) {
      const x = 32 + (r() - .5) * r() * 56, y = 20 + r() * 472, size = 3 + r() * 15, blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, 'rgba(16,11,6,.5)'); blot.addColorStop(1, 'rgba(16,11,6,0)')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 46; i++) { c.fillStyle = ['#8d8168', '#6b4a2c', '#b9b29c', '#4c5236'][i % 4]; c.fillRect(32 + (r() - .5) * 24, 16 + r() * 480, 1 + r() * 5, 1 + r() * 4) }
  })
  const runner = new T.Mesh(new T.PlaneGeometry(.26, width), new T.MeshStandardMaterial({ map: spill, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }))
  runner.rotation.x = -Math.PI / 2
  runner.position.set(x0 - side * .07, .006, z)
  g.add(runner)
  // Rivet heads fix the frame: down both jambs and along the head and foot.
  const rivet = new T.SphereGeometry(.0085, 8, 6)
  const fix = (y: number, zz: number, x: number) => { const head = new T.Mesh(rivet, steel); head.position.set(x, y, zz); g.add(head) }
  for (const e of [-1, 1]) for (let y = .16; y < height - .1; y += .23) fix(y, z + e * (width / 2 - .02), x0 - side * .025)
  for (let k = 0; k <= 6; k++) for (const [y, out] of [[height - .04, .03], [.026, .024]]) fix(y, z - width / 2 + .06 + (width - .12) * k / 6, x0 - side * out)
  // Rollers on the head rail and a latch bar at the leading edge.
  for (let k = 0; k < 4; k++) rod(g, [x0, height - .04, z - span / 2 + folded * (k + .5) / 4], [x0 + side * .01, height - .04, z - span / 2 + folded * (k + .5) / 4], .012, steel, 10)
  const edge = z - span / 2 + folded
  if (p10) {
    // Lock bar with keeps and a padlocked hasp on the leading leaves.
    const bar = aged('#3c3e3a'), bright = new T.MeshStandardMaterial({ color: '#c6cbd6', roughness: .3, metalness: .7 }), x = x0 - side * .045, zz = z - span / 2 + .2
    rod(g, [x, .32, zz], [x, 1.2, zz], .011, bar, 8)
    for (const y of [.36, .62, .88, 1.14]) box(g, [x + side * .012, y, zz], [.03, .035, .05], '#23231f')
    box(g, [x, 1.25, zz - .02], [.024, .05, .13], '#1a1a18')
    // Knobs and the hasp are rubbed bright by hands.
    for (const [y, len] of [[1.25, .1], [.88, .06], [.55, .05]]) rod(g, [x - side * .03, y, zz - len / 2], [x - side * .03, y, zz + len / 2], .009, bright, 8)
    box(g, [x - side * .012, 1.2, zz + .02], [.022, .06, .045], '#55534a')
    // A brass padlock hangs through the hasp.
    const brass = new T.MeshStandardMaterial({ color: '#8d7538', roughness: .42, metalness: .75 })
    const shackle = new T.Mesh(new T.TorusGeometry(.019, .0045, 8, 16, Math.PI), bright)
    shackle.position.set(x - side * .034, 1.135, zz + .02)
    shackle.rotation.y = Math.PI / 2
    g.add(shackle)
    for (const dz of [-.019, .019]) rod(g, [x - side * .034, 1.105, zz + .02 + dz], [x - side * .034, 1.137, zz + .02 + dz], .0045, bright, 8)
    box(g, [x - side * .034, 1.078, zz + .02], [.022, .058, .056], brass)
    // Each leaf is rolled round at its outer fold, so it catches a line of light.
    const roll = new T.MeshStandardMaterial({ color: '#8c9096', roughness: .36, metalness: .5 })
    for (let i = 1; i < count; i += 2) for (const [from, to] of [[lo, hi - .52], [hi - .004, hi]])
      rod(g, [x0 - side * swing, from, z - span / 2 + folded * i / count], [x0 - side * swing, to, z - span / 2 + folded * i / count], .009, roll, 8)
    // Rust weeps thinly from the head rail, and a pin head holds each fold at three heights.
    const r = random(319), leaf = span * .99 * (1 - open * .78) / count
    const weep = new T.MeshStandardMaterial({ map: rustRun(), transparent: true, depthWrite: false, roughness: .8, metalness: .2 })
    for (let i = 0; i < count; i++) {
      const long = .06 + r() * r() * .34, run = new T.Mesh(new T.PlaneGeometry(.008 + r() * .016, long), weep)
      run.rotation.y = -side * Math.PI / 2
      run.position.set(x0 - side * (swing + .008), hi - .5 - long / 2, z - span / 2 + folded * i / count + (r() - .5) * leaf * .5)
      g.add(run)
      if (i % 2) for (const y of [.2, .98, hi - .56]) rod(g, [x0 - side * (swing + .008), y, z - span / 2 + folded * i / count], [x0 - side * (swing + .016), y, z - span / 2 + folded * i / count], .007, bright, 8)
    }
    // The dirt banked along the bottom track.
    const grit = new T.MeshStandardMaterial({ color: '#4a3e32', roughness: .95 }), crumb = new T.IcosahedronGeometry(1, 0)
    for (let i = 0; i < 90; i++) {
      const m = new T.Mesh(crumb, grit), size = .006 + r() * r() * .022
      m.position.set(x0 - side * (.02 + r() * r() * .12), size * .3, z - width / 2 + .05 + r() * (width - .1))
      m.scale.set(size, size * .45, size * (.8 + r()))
      m.rotation.y = r() * 3
      g.add(m)
    }
    // Narrow flat leaves: a shadowed joint down every second fold.
    for (let i = 1; i < count; i += 2) box(g, [x0 - side * (swing - .006), (lo + hi) / 2, z - span / 2 + folded * i / count], [.006, hi - lo, .011], '#14161a')
  }
  // Post left in the gate: a folded newspaper and two envelopes wedged between the leaves at hand height.
  const post = canvasMap(64, 96, c => {
    const r = random(320)
    c.fillStyle = '#c9c3ae'; c.fillRect(0, 0, 64, 96)
    c.fillStyle = '#38352e'; c.fillRect(6, 7, 52, 10)
    for (let y = 24; y < 90; y += 5) for (const col of [6, 36]) c.fillRect(col, y, 14 + r() * 9, 2)
    c.fillStyle = '#6e6a60'; c.fillRect(36, 26, 22, 20)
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
    m.position.set(x0 - side * (swing + .012), y, at)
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
  box(g, [x0 - side * .02, height * .5, edge], [.022, height * .62, .03], dark)
  rod(g, [x0 - side * .04, height * .5 - .08, edge], [x0 - side * .04, height * .5 + .08, edge], .008, aged('#8a7a52'), 8)
}

// Stacked star piercings (P10): a round eye, eight petal cuts and a small square at each corner. Only the
// cuts are painted: black through the plate, with the lower lip catching the light.
function pierced(cells: number) {
  return canvasMap(128, 128 * cells, c => {
    const r = random(331)
    const cut = (path: () => void) => {
      c.save(); c.translate(0, 2.5); c.fillStyle = 'rgba(196,204,218,.85)'; path(); c.fill(); c.restore()
      c.fillStyle = '#05060a'; path(); c.fill()
    }
    for (let k = 0; k < cells; k++) {
      const x = 64, y = 128 * (k + .5)
      // The pressed square round each star.
      c.lineWidth = 3
      c.strokeStyle = 'rgba(8,9,14,.55)'; c.strokeRect(9, y - 58, 110, 116)
      c.strokeStyle = 'rgba(190,198,214,.4)'; c.strokeRect(12, y - 55, 110, 116)
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, long = i % 2 ? 11 : 15
        cut(() => { c.beginPath(); c.ellipse(x + Math.cos(a) * 31, y + Math.sin(a) * 33, long, 6.5, a, 0, 7) })
      }
      cut(() => { c.beginPath(); c.arc(x, y, 11, 0, 7) })
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) cut(() => { c.beginPath(); c.moveTo(x + sx * 38, y + sy * 50); c.lineTo(x + sx * 47, y + sy * 41); c.lineTo(x + sx * 49, y + sy * 52); c.closePath() })
      // Rust and soot caught in the cuts.
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(112,66,36,' + (.15 + r() * .4) + ')'; c.fillRect(x + (r() - .5) * 90, y + r() * 56, 1 + r() * 4, 1 + r() * 4) }
    }
  })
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
