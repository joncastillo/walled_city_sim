import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { Kit } from './lot-7-kit'
import { blotch, matte, speckle, streaks } from './lot-7-paint'

// The refuge island on the centre line of Tung Tau Tsuen Road at the junction: a raised kerb 3.2 m long and 0.8 m
// wide with round ends, and one fat bollard, yellow below and white above. Sizes and colours are from the brief,
// which describes the 1980s junction photographs. Invented or provisional: where the bollard stands along the
// island (put toward the junction end), the joints of the kerb stones, the wear and the litter.
// Units are metres. The island lies along x about the origin; nothing passes z -0.4 or z 0.4.
const LONG = 3.2, WIDE = .8, HIGH = .15, R = WIDE / 2, PX = 320

// The outline of the island seen from above, inset by a margin: two straights joined by half circles.
function outline(inset: number, arc = 14) {
  const pts: [number, number][] = [], r = R - inset, half = LONG / 2 - R
  for (let i = 0; i <= arc; i++) { const a = -Math.PI / 2 + i * Math.PI / arc; pts.push([half + Math.cos(a) * r, Math.sin(a) * r]) }
  for (let i = 0; i <= arc; i++) { const a = Math.PI / 2 + i * Math.PI / arc; pts.push([-half + Math.cos(a) * r, Math.sin(a) * r]) }
  return pts
}

// Top and kerb face in one picture: the plan of the island above (3.2 m by 0.8 m), the kerb face unrolled below.
function islandFinish() {
  const w = 1024, top = 256, band = 64
  return new T.MeshStandardMaterial({ roughness: .93, map: canvasMap(w, top + band, c => {
    const r = random(4040)
    // Infill of old concrete, darker than the kerb, cracked across and stained where people stand and spit.
    c.fillStyle = '#8b877c'; c.fillRect(0, 0, w, top)
    blotch(c, w, top, 3, 60, 70, .12)
    // Granite kerb stones round the edge, 12 cm wide, with joints.
    c.save()
    const path = (inset: number) => { c.beginPath(); outline(inset, 24).forEach(([x, z], i) => { const px = (x + LONG / 2) * PX, py = (z + R) * PX; i ? c.lineTo(px, py) : c.moveTo(px, py) }); c.closePath() }
    path(0); c.fillStyle = '#99968c'; c.fill()
    path(.125); c.fillStyle = '#85817a'; c.fill()
    c.strokeStyle = 'rgba(40,36,30,.7)'; c.lineWidth = 2.5; c.stroke()
    c.strokeStyle = 'rgba(40,36,30,.75)'; c.lineWidth = 2
    for (let x = R * PX; x <= (LONG - R) * PX + 1; x += (LONG - WIDE) * PX / 4) for (const y of [0, top - 40]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 3, y + 40); c.stroke() }
    for (const cx of [R * PX, (LONG - R) * PX]) for (const a of [-.9, 0, .9]) {
      const dir = cx < 512 ? Math.PI + a : a
      c.beginPath(); c.moveTo(cx + Math.cos(dir) * 88, 128 + Math.sin(dir) * 88); c.lineTo(cx + Math.cos(dir) * 128, 128 + Math.sin(dir) * 128); c.stroke()
    }
    c.restore()
    // Cracks in the infill, moss in the joints, gum and oil spots.
    c.strokeStyle = 'rgba(36,32,26,.6)'; c.lineWidth = 1.3
    for (let i = 0; i < 5; i++) { let x = 120 + r() * 780, y = 44; c.beginPath(); c.moveTo(x, y); while (y < 212) { x += (r() - .5) * 26; y += 8 + r() * 16; c.lineTo(x, y) } c.stroke() }
    for (let i = 0; i < 160; i++) { const a = r() * 6.283, px = 512 + Math.cos(a) * (380 + r() * 20), py = 128 + Math.sin(a) * 86; c.fillStyle = 'rgba(70,86,48,' + (.2 + r() * .4) + ')'; c.fillRect(px, py, 2 + r() * 6, 2 + r() * 3) }
    for (let i = 0; i < 40; i++) { c.fillStyle = r() < .5 ? 'rgba(28,26,24,.5)' : 'rgba(214,208,196,.5)'; c.beginPath(); c.ellipse(60 + r() * 900, 30 + r() * 196, 2 + r() * 4, 2 + r() * 3, r() * 3, 0, 6.3); c.fill() }
    speckle(c, w, top, 5, 9000, .3, .1)
    // Soot and rubber dust lie heaviest along the kerb stones, which no broom reaches.
    path(.06); c.strokeStyle = 'rgba(40,36,30,.22)'; c.lineWidth = 34; c.stroke()
    // Dirt swept against the foot of the bollard and into the lee of the kerb.
    const lee = c.createRadialGradient(832, 128, 40, 832, 128, 120); lee.addColorStop(0, 'rgba(46,40,32,.55)'); lee.addColorStop(1, 'rgba(46,40,32,0)')
    c.fillStyle = lee; c.fillRect(700, 0, 264, top)
    // The kerb face: granite, black with tyre rubber along its upper edge, road dirt at the foot, joints.
    c.save(); c.translate(0, top)
    c.fillStyle = '#8f8c82'; c.fillRect(0, 0, w, band)
    blotch(c, w, band, 7, 50, 40, .14)
    speckle(c, w, band, 8, 5000, .3, .18)
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(20,20,20,' + (.15 + r() * .4) + ')'; c.fillRect(r() * w, 2 + r() * 18, 20 + r() * 110, 1.5 + r() * 5) }
    const foot = c.createLinearGradient(0, 30, 0, band); foot.addColorStop(0, 'rgba(50,44,34,0)'); foot.addColorStop(1, 'rgba(50,44,34,.75)')
    c.fillStyle = foot; c.fillRect(0, 30, w, band - 30)
    c.fillStyle = 'rgba(36,32,26,.75)'; for (let x = 0; x < w; x += w / 12) c.fillRect(x, 0, 2.5, band)
    c.restore()
  }) })
}

// The island as one skin: kerb face, a worn arris, and the top.
function island() {
  const ring = outline(0), inner = outline(.018), n = ring.length, pos: number[] = [], uv: number[] = [], idx: number[] = []
  const split = 256 / 320
  let run = 0
  const along = ring.map((p, i) => { if (i) run += Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]); return run })
  const total = run + Math.hypot(ring[0][0] - ring[n - 1][0], ring[0][1] - ring[n - 1][1])
  const plan = (x: number, z: number) => [(x + LONG / 2) / LONG, 1 - (z + R) / WIDE * split]
  // Two rings for the face (the outline is closed with a repeat of its first point so the picture meets itself).
  for (let i = 0; i <= n; i++) {
    const [x, z] = ring[i % n], u = (i === n ? total : along[i]) / total
    pos.push(x, 0, z, x, HIGH - .018, z)
    uv.push(u, 0, u, (1 - split) * .92)
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  // The arris and the top, mapped from above.
  const base = pos.length / 3
  for (let i = 0; i < n; i++) { const [x, z] = ring[i], [ix, iz] = inner[i]; pos.push(x, HIGH - .018, z, ix, HIGH, iz); uv.push(...plan(x, z), ...plan(ix, iz)) }
  for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const mid = pos.length / 3
  pos.push(0, HIGH + .004, 0); uv.push(...plan(0, 0))
  for (let i = 0; i < n; i++) idx.push(mid, base + ((i + 1) % n) * 2 + 1, base + i * 2 + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

// Moulded plastic, yellow below and white above, as it looks after years beside lorries.
function bollardFinish() {
  const s = 512
  return new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(s, s, c => {
    const r = random(909), seam = s * .58
    c.fillStyle = '#e4e1d4'; c.fillRect(0, 0, s, seam)
    c.fillStyle = '#d6a31a'; c.fillRect(0, seam, s, s - seam)
    blotch(c, s, s, 11, 40, 90, .08)
    // Sun has chalked the south and west faces.
    for (const x of [0, 256]) { c.fillStyle = 'rgba(255,250,232,.12)'; c.fillRect(x, 0, 128, s) }
    streaks(c, s, s, 12, 50, '60,58,48', 0, 30, 380, .3)
    // The joint between the two mouldings holds dirt, and water runs from it down the yellow.
    c.fillStyle = 'rgba(30,28,22,.75)'; c.fillRect(0, seam - 2, s, 4)
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, seam - 5, s, 2)
    streaks(c, s, s, 13, 40, '70,56,30', seam, 6, 150, .4)
    // Scrapes from bumpers and tail boards, black and grey, mostly level and at one height.
    for (let i = 0; i < 34; i++) {
      const y = s * (.46 + r() * .3), x = r() * s, long = 14 + r() * 90
      c.strokeStyle = r() < .6 ? 'rgba(26,24,22,' + (.15 + r() * .4) + ')' : 'rgba(150,150,146,' + (.25 + r() * .35) + ')'; c.lineWidth = .6 + r() * 2
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + (r() - .5) * 12); c.stroke()
      if (x + long > s) { c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + long - s, y); c.stroke() }
    }
    // Two moulding lines below the cap.
    for (const y of [46, 58]) { c.fillStyle = 'rgba(40,38,32,.4)'; c.fillRect(0, y, s, 1.5); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, y + 1.5, s, 1.5) }
    // Chips through to the grey core.
    for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(96,94,88,.7)'; c.beginPath(); c.ellipse(r() * s, s * (.35 + r() * .6), 1.5 + r() * 5, 1 + r() * 3, r() * 3, 0, 6.3); c.fill() }
    // Remains of a pasted bill on one white face.
    c.fillStyle = 'rgba(206,196,170,.7)'; c.fillRect(150, 120, 70, 50); c.fillStyle = 'rgba(228,225,212,.9)'; c.fillRect(176, 136, 50, 40)
    speckle(c, s, s, 14, 2200, .12, .1)
    // Road dirt thrown up the foot, and a grey film on the cap.
    const mud = c.createLinearGradient(0, s * .74, 0, s); mud.addColorStop(0, 'rgba(58,50,38,0)'); mud.addColorStop(1, 'rgba(58,50,38,.85)')
    c.fillStyle = mud; c.fillRect(0, s * .74, s, s * .26)
    const cap = c.createLinearGradient(0, 0, 0, 40); cap.addColorStop(0, 'rgba(70,68,60,.55)'); cap.addColorStop(1, 'rgba(70,68,60,0)')
    c.fillStyle = cap; c.fillRect(0, 0, s, 40)
  }) })
}

// A square post with rounded corners: rings of the same outline stacked from the foot to a low domed cap.
function bollard(high: number) {
  // [height, half width, corner radius]. The white upper moulding sits a little inside the yellow one.
  const rings: [number, number, number][] = [[0, .205, .075], [.03, .21, .08], [high * .42 - .012, .207, .08], [high * .42, .2, .078], [high * .42 + .012, .198, .078],
    [high - .07, .192, .075], [high - .025, .178, .07], [high - .006, .14, .06], [high, .07, .035]]
  const corner = 6, per = corner * 4 + 4, pos: number[] = [], uv: number[] = [], idx: number[] = []
  rings.forEach(([y, a, rad], j) => {
    const pts: [number, number][] = []
    for (let q = 0; q < 4; q++) for (let i = 0; i <= corner; i++) {
      const t = q * Math.PI / 2 + i * Math.PI / 2 / corner, cx = (q === 0 || q === 3 ? 1 : -1) * (a - rad), cz = (q < 2 ? 1 : -1) * (a - rad)
      pts.push([cx + Math.cos(t) * rad, cz + Math.sin(t) * rad])
    }
    pts.push(pts[0])
    // The picture is laid round by distance, so the flat faces get their fair share of it.
    let run = 0
    const along = pts.map((p, i) => i ? run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)
    pts.forEach(([x, z], i) => { pos.push(x, y, z); uv.push(along[i] / run, y / high) })
    if (j) for (let i = 0; i < per; i++) { const a0 = (j - 1) * (per + 1) + i, b0 = j * (per + 1) + i; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1) }
  })
  const tip = pos.length / 3, last = (rings.length - 1) * (per + 1)
  pos.push(0, high + .004, 0); uv.push(.5, 1)
  for (let i = 0; i < per; i++) idx.push(tip, last + i + 1, last + i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function build() {
  const g = new T.Group(), k = new Kit(), M = matte(), r = random(77), at = 1.0
  g.name = 'junction-island'
  g.add(new T.Mesh(island(), islandFinish()))
  const post = new T.Mesh(bollard(1.25), bollardFinish())
  post.position.set(at, HIGH + .022, 0)
  post.rotation.y = .04
  g.add(post)
  // The bollard's cast base, bolted down at its corners, rust running from the bolts.
  k.solid(M, new T.CylinderGeometry(.33, .34, .022, 4, 1).rotateY(Math.PI / 4).translate(at, HIGH + .011, 0), ['#55524a', '#6b675d'])
  for (const [ex, ez] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.drum(M, at + ex * .21, HIGH + .028, ez * .21, .012, .014, .014, '#6a4630', 6)
  // What collects on an island: cigarette ends, a flattened drink carton, a few leaves, a tuft of weed in a joint.
  for (let i = 0; i < 9; i++) k.solid(M, new T.CylinderGeometry(.004, .004, .03, 5).rotateZ(Math.PI / 2).rotateY(r() * 6).translate(-1.2 + r() * 1.9, HIGH + .008, (r() - .5) * .5), i % 3 ? '#d9d2bc' : '#b98a4a')
  k.solid(M, new T.BoxGeometry(.1, .008, .06).rotateY(.7).translate(.62, HIGH + .008, .2), '#b33a2c')
  k.solid(M, new T.BoxGeometry(.062, .003, .04).rotateY(-.4).translate(-.4, HIGH + .0065, -.22), '#d9d4c4')
  for (let i = 0; i < 12; i++) {
    const blade = new T.ConeGeometry(.004, .05 + r() * .05, 3).rotateZ((r() - .5) * .9).rotateX((r() - .5) * .9)
    k.solid(M, blade.translate(-1.22 + (r() - .5) * .05, HIGH + .025, .27 + (r() - .5) * .03), ['#55703a', '#6c8344', '#8a8a4a'][i % 3])
  }
  g.add(k.build())
  return g
}
