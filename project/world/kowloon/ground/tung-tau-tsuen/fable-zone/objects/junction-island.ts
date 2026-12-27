import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { Kit } from './lot-7-kit'
import { blotch, FONT, matte, SHADE, shadeFilm, speckle, streaks } from './lot-7-paint'

// The refuge island on the centre line of Tung Tau Tsuen Road at the junction: a raised kerb 3.2 m long and 0.8 m
// wide with round ends, and one fat bollard, yellow below and white above. Sizes and colours are from the brief,
// which describes the 1980s junction photographs. Invented or provisional: where the bollard stands along the
// island (put toward the junction end), the joints of the kerb stones, the wear and the litter, and the bollard's
// fittings: keep left discs on the two faces that meet traffic, a service door with its lock and hinges, a
// stencilled number (217, made up) and the cap bolt. Lit bollards of the time had such parts; these are by eye.
// Units are metres. The island lies along x about the origin; nothing passes z -0.4 or z 0.4.
const LONG = 3.2, WIDE = .8, HIGH = .15, R = WIDE / 2, PX = 320
// The kerb stones stand this far inside the 0.8 m, so that the silt and grit lying against their foot fit within it.
const SKIRT = .022

// The outline of the island seen from above, inset by a margin: two straights joined by half circles.
function outline(inset: number, arc = 32) {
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
    const path = (inset: number) => { c.beginPath(); outline(inset, 32).forEach(([x, z], i) => { const px = (x + LONG / 2) * PX, py = (z + R) * PX; i ? c.lineTo(px, py) : c.moveTo(px, py) }); c.closePath() }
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
    speckle(c, w, top, 5, 2200, .22, .08)
    // Fine aggregate: single grains, dark and pale, and mica glints in the granite.
    for (let i = 0; i < 26000; i++) { const v = r(); c.fillStyle = v < .5 ? 'rgba(30,28,24,' + (.1 + r() * .3) + ')' : v < .9 ? 'rgba(236,232,220,' + (.08 + r() * .22) + ')' : 'rgba(120,96,70,' + (.15 + r() * .25) + ')'; c.fillRect(r() * w, r() * top, .6 + r() * 1.1, .6 + r() * 1.1) }
    // Soot and rubber dust lie heaviest along the kerb stones, which no broom reaches.
    path(.06); c.strokeStyle = 'rgba(40,36,30,.22)'; c.lineWidth = 34; c.stroke()
    // Dirt swept against the foot of the bollard and into the lee of the kerb.
    const lee = c.createRadialGradient(832, 128, 40, 832, 128, 120); lee.addColorStop(0, 'rgba(46,40,32,.55)'); lee.addColorStop(1, 'rgba(46,40,32,0)')
    c.fillStyle = lee; c.fillRect(700, 0, 264, top)
    // The kerb face: granite, black with tyre rubber along its upper edge, road dirt at the foot, joints.
    c.save(); c.translate(0, top)
    c.fillStyle = '#8f8c82'; c.fillRect(0, 0, w, band)
    blotch(c, w, band, 7, 50, 40, .14)
    speckle(c, w, band, 8, 1500, .25, .14)
    for (let i = 0; i < 9000; i++) { const v = r(); c.fillStyle = v < .55 ? 'rgba(30,28,24,' + (.1 + r() * .3) + ')' : 'rgba(236,232,220,' + (.08 + r() * .2) + ')'; c.fillRect(r() * w, r() * band, .6 + r() * 1.2, .6 + r() * 1.2) }
    // Tyre rubber wiped along the upper edge in short strokes that fade at both ends, and chips knocked off the arris.
    for (let i = 0; i < 90; i++) {
      const x0 = r() * w, long = 14 + r() * 80, y = 1 + r() * r() * 26, g = c.createLinearGradient(x0, 0, x0 + long, 0), a = .12 + r() * .34
      g.addColorStop(0, 'rgba(18,18,18,0)'); g.addColorStop(.3 + r() * .4, 'rgba(18,18,18,' + a + ')'); g.addColorStop(1, 'rgba(18,18,18,0)')
      c.fillStyle = g; for (const dx of [0, -w]) { c.save(); c.translate(dx, 0); c.fillRect(x0, y, long, .8 + r() * 2.6); c.restore() }
    }
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(196,192,180,.75)'; c.beginPath(); const x = r() * w; c.moveTo(x, 0); c.lineTo(x + 5 + r() * 12, 0); c.lineTo(x + 3 + r() * 6, 2 + r() * 5); c.closePath(); c.fill() }
    const foot = c.createLinearGradient(0, 30, 0, band); foot.addColorStop(0, 'rgba(50,44,34,0)'); foot.addColorStop(1, 'rgba(50,44,34,.75)')
    c.fillStyle = foot; c.fillRect(0, 30, w, band - 30)
    for (let x = 0; x < w; x += w / 3) { c.fillStyle = 'rgba(22,20,16,.9)'; c.fillRect(x + 1, 0, 3, band); c.fillStyle = 'rgba(210,206,194,.35)'; c.fillRect(x + 4, 0, 1.2, band * .7); c.fillRect(x - .2, 0, 1.2, band * .7) }
    c.restore()
  }) })
}

// The island as one skin: kerb face, a worn arris, and the top.
function island() {
  const ring = outline(SKIRT), nose = outline(SKIRT + .005), inner = outline(SKIRT + .02), n = ring.length, pos: number[] = [], uv: number[] = [], idx: number[] = []
  const split = 256 / 320
  let run = 0
  const along = ring.map((p, i) => { if (i) run += Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]); return run })
  const total = run + Math.hypot(ring[0][0] - ring[n - 1][0], ring[0][1] - ring[n - 1][1])
  const plan = (x: number, z: number) => [(x + LONG / 2) / LONG, 1 - (z + R) / WIDE * split]
  // Two rings for the face (the outline is closed with a repeat of its first point so the picture meets itself).
  for (let i = 0; i <= n; i++) {
    const [x, z] = ring[i % n], u = (i === n ? total : along[i]) / total
    pos.push(x, 0, z, x, HIGH - .02, z)
    // The face picture goes four times round, so a stone is 0.6 m long and its grain is fine.
    uv.push(u * 4, 0, u * 4, (1 - split) * .92)
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  // The arris and the top, mapped from above.
  const base = pos.length / 3
  // The arris is worn round, not cut: three rings from the face over the nose to the top.
  for (let i = 0; i < n; i++) { const [x, z] = ring[i], [mx, mz] = nose[i], [ix, iz] = inner[i]; pos.push(x, HIGH - .02, z, mx, HIGH - .006, mz, ix, HIGH, iz); uv.push(...plan(x, z), ...plan(mx, mz), ...plan(ix, iz)) }
  for (let i = 0; i < n; i++) { const a = base + i * 3, b = base + ((i + 1) % n) * 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1) }
  const mid = pos.length / 3
  pos.push(0, HIGH + .004, 0); uv.push(...plan(0, 0))
  for (let i = 0; i < n; i++) idx.push(mid, base + ((i + 1) % n) * 3 + 2, base + i * 3 + 2)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

// What lies where the kerb meets the road, all within the island's 0.8 m: a band of black silt against the foot of
// the stones, fading out toward the traffic, and the grit, leaf scraps and cigarette ends that wheels throw there.
function skirt(k: Kit, film: T.Material, solid: T.Material) {
  const r = random(515), outer = outline(0), foot = outline(SKIRT + .003), n = outer.length
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], u = (SHADE.fall[0] + SHADE.fall[2]) / 2
  // The film is darkest at the top of its picture: that edge goes to the kerb.
  for (let i = 0; i < n; i++) { pos.push(outer[i][0], .0035, outer[i][1], foot[i][0], .0042, foot[i][1]); uv.push(u, .12, u, .98) }
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  const band = new T.BufferGeometry()
  band.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); band.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); band.setIndex(idx); band.computeVertexNormals()
  k.solid(film, band)
  // Up the face too: splash and rubber dust on the lowest 5 cm.
  const up: number[] = [], upUV: number[] = [], upIdx: number[] = [], face = outline(SKIRT - .0015)
  for (let i = 0; i < n; i++) { up.push(face[i][0], .002, face[i][1], face[i][0], .06, face[i][1]); upUV.push(u, .9, u, .02) }
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; upIdx.push(a, a + 1, b, a + 1, b + 1, b) }
  const splash = new T.BufferGeometry()
  splash.setAttribute('position', new T.Float32BufferAttribute(up, 3)); splash.setAttribute('uv', new T.Float32BufferAttribute(upUV, 2)); splash.setIndex(upIdx); splash.computeVertexNormals()
  k.solid(film, splash)
  // Grit: stones 3 to 9 mm, thickest hard against the kerb.
  for (let i = 0; i < 260; i++) {
    const at = Math.floor(r() * n), t = r(), next = (at + 1) % n, out = r() * r()
    const a = outline(SKIRT - .002 - out * (SKIRT - .004))
    const x = a[at][0] + (a[next][0] - a[at][0]) * t, z = a[at][1] + (a[next][1] - a[at][1]) * t, size = .003 + r() * r() * .006
    k.solid(solid, new T.OctahedronGeometry(size, 0).scale(1 + r() * .5, .55, 1).rotateY(r() * 6.3).translate(x, .0042 + size * .25, z), ['#3c3b3a', '#57544e', '#2f2f30', '#6a665c', '#4a4844'][i % 5])
  }
  for (let i = 0; i < 7; i++) {
    const at = Math.floor(r() * n), [x, z] = outline(SKIRT - .011)[at]
    k.solid(solid, new T.CylinderGeometry(.0038, .0038, .026, 5).rotateZ(Math.PI / 2).rotateY(Math.atan2(outer[(at + 1) % n][1] - outer[at][1], -(outer[(at + 1) % n][0] - outer[at][0])) + (r() - .5) * .5).translate(x, .0085, z), i % 3 ? '#cfc8b2' : '#a87a40')
  }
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

// The pictures of the bollard's fittings on one sheet: [left, top, right, bottom] as fractions of it.
const FIT: Record<'disc' | 'door' | 'number', [number, number, number, number]> = { disc: [0, 0, .5, 1], door: [.5, 0, .9, 1], number: [.9, 0, 1, .25] }
// What glows on that sheet: only the two keep left discs, lit from inside by the bollard's lamp as such bollards
// were. The lamp shows as a brighter heart behind the face; the white arrow passes most light, the blue little.
function glow() {
  const map = canvasMap(512, 256, c => {
    c.fillStyle = '#000000'; c.fillRect(0, 0, 512, 256)
    c.save(); c.beginPath(); c.arc(128, 128, 114, 0, 6.3); c.clip()
    c.fillStyle = '#122a52'; c.fillRect(0, 0, 256, 256)
    c.translate(128, 128); c.rotate(Math.PI / 4)
    c.fillStyle = '#b8b6a6'; c.fillRect(-13, -72, 26, 96)
    c.beginPath(); c.moveTo(-46, 16); c.lineTo(46, 16); c.lineTo(0, 80); c.closePath(); c.fill()
    c.rotate(-Math.PI / 4)
    const lamp = c.createRadialGradient(0, 10, 0, 0, 10, 120); lamp.addColorStop(0, 'rgba(255,244,214,.5)'); lamp.addColorStop(.5, 'rgba(255,244,214,.12)'); lamp.addColorStop(1, 'rgba(0,0,0,.45)')
    c.fillStyle = lamp; c.fillRect(-128, -128, 256, 256)
    c.restore()
  })
  return map
}
function fittingsFinish() {
  return new T.MeshStandardMaterial({ roughness: .6, emissive: '#ffffff', emissiveIntensity: .55, emissiveMap: glow(), map: canvasMap(512, 256, c => {
    const r = random(3131)
    // Keep left: a blue disc with a white arrow down to the left, the blue gone chalky and scratched.
    c.fillStyle = '#8d8f8c'; c.fillRect(0, 0, 256, 256)
    c.beginPath(); c.arc(128, 128, 124, 0, 6.3); c.fillStyle = '#e9e7dc'; c.fill()
    c.beginPath(); c.arc(128, 128, 114, 0, 6.3); c.fillStyle = '#27508f'; c.fill()
    c.save(); c.translate(128, 128); c.rotate(Math.PI / 4)
    c.fillStyle = '#ecebe2'; c.fillRect(-13, -72, 26, 96)
    c.beginPath(); c.moveTo(-46, 16); c.lineTo(46, 16); c.lineTo(0, 80); c.closePath(); c.fill()
    c.restore()
    c.save(); c.beginPath(); c.arc(128, 128, 124, 0, 6.3); c.clip()
    blotch(c, 256, 256, 21, 30, 50, .1)
    c.fillStyle = 'rgba(236,232,214,.16)'; c.fillRect(0, 0, 256, 256)
    streaks(c, 256, 256, 22, 26, '50,48,40', 0, 20, 200, .3)
    for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(214,214,206,' + (.2 + r() * .4) + ')'; c.lineWidth = .5 + r() * 1.4; const x = r() * 256, y = 60 + r() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 60, y + (r() - .5) * 10); c.stroke() }
    const low = c.createLinearGradient(0, 150, 0, 256); low.addColorStop(0, 'rgba(50,44,34,0)'); low.addColorStop(1, 'rgba(50,44,34,.5)')
    c.fillStyle = low; c.fillRect(0, 150, 256, 106)
    c.restore()
    // The service door: the same yellow, a dark gap all round, three slots to let the heat of the lamp out.
    c.save(); c.translate(256, 0)
    c.fillStyle = '#cf9c18'; c.fillRect(0, 0, 205, 256)
    blotch(c, 205, 256, 23, 30, 60, .1)
    c.strokeStyle = 'rgba(24,22,18,.8)'; c.lineWidth = 5; c.strokeRect(2.5, 2.5, 200, 251)
    c.strokeStyle = 'rgba(255,236,170,.35)'; c.lineWidth = 2; c.strokeRect(8, 8, 189, 240)
    for (const y of [44, 62, 80]) { c.fillStyle = 'rgba(18,16,14,.9)'; c.fillRect(46, y, 112, 7); c.fillStyle = 'rgba(255,240,190,.4)'; c.fillRect(46, y + 7, 112, 2) }
    streaks(c, 205, 256, 24, 30, '70,52,26', 84, 10, 150, .45)
    for (let i = 0; i < 14; i++) { c.strokeStyle = 'rgba(30,28,24,' + (.2 + r() * .4) + ')'; c.lineWidth = .6 + r() * 2; const x = r() * 150, y = 20 + r() * 150; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + r() * 60, y + (r() - .5) * 8); c.stroke() }
    const mud = c.createLinearGradient(0, 150, 0, 256); mud.addColorStop(0, 'rgba(58,50,38,0)'); mud.addColorStop(1, 'rgba(58,50,38,.8)')
    c.fillStyle = mud; c.fillRect(0, 150, 205, 106)
    speckle(c, 205, 256, 25, 900, .14, .1)
    c.restore()
    // The number, stencilled black on the white and half worn away.
    c.fillStyle = '#e1ded1'; c.fillRect(461, 0, 51, 64)
    c.save(); c.translate(486, 32); c.rotate(-Math.PI / 2); c.fillStyle = 'rgba(26,24,22,.8)'; c.font = '700 30px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('217', 0, 2); c.restore()
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(225,222,209,.8)'; c.fillRect(461 + r() * 51, r() * 64, 1 + r() * 3, 1 + r() * 2) }
  }) })
}

// The fittings, built about the bollard's own foot so they turn with it. Its faces stand 0.2 m from the centre.
function fittings(high: number) {
  const k = new Kit(), M = matte(), F = fittingsFinish()
  // A keep left disc on each face that meets traffic: a pressed rim proud of the moulding and the disc set in it.
  for (const side of [1, -1]) {
    const y = high * .7, face = side * .197
    k.solid(M, new T.CylinderGeometry(.142, .146, .012, 28, 1).rotateZ(Math.PI / 2).translate(face + side * .005, y, 0), '#8d8f8c')
    const disc = new T.CircleGeometry(.134, 28), uv = disc.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, FIT.disc[0] + uv.getX(i) * (FIT.disc[2] - FIT.disc[0]), uv.getY(i))
    k.solid(F, disc.rotateY(side * Math.PI / 2).translate(face + side * .0125, y, 0))
    for (const a of [.8, 2.4, 4.0, 5.5]) k.solid(M, new T.CylinderGeometry(.006, .006, .006, 6).rotateZ(Math.PI / 2).translate(face + side * .012, y + Math.sin(a) * .138, Math.cos(a) * .138), '#5d5a52')
  }
  // The service door low on the side away from the kerb line: a lid 8 mm proud, two hinges, a three-cornered lock.
  const z = -.2075
  k.block(M, 0, .25, z - .003, .22, .3, .008, '#b98c1c')
  k.card(F, 0, .25, z - .0075, .22, .3, FIT.door)
  for (const y of [.16, .34]) k.solid(M, new T.CylinderGeometry(.008, .008, .05, 7).translate(-.118, y, z - .005), '#5d5648')
  k.solid(M, new T.CylinderGeometry(.016, .018, .01, 10).rotateX(Math.PI / 2).translate(.078, .25, z - .011), '#6c6a62')
  k.solid(M, new T.CylinderGeometry(.007, .007, .008, 3).rotateX(Math.PI / 2).translate(.078, .25, z - .017), '#2c2a26')
  // The number reads up the white, by the corner.
  k.card(F, -.1, high * .52, -.2, .04, .1, FIT.number)
  // The bolt that holds the cap moulding down, rusted, and a washer under it.
  k.drum(M, 0, high + .003, 0, .03, .03, .004, '#7a776c', 10)
  k.drum(M, 0, high + .011, 0, .013, .015, .012, '#6a4630', 6)
  return k.build()
}

export function build() {
  const g = new T.Group(), k = new Kit(), M = matte(), r = random(77), at = 1.0
  g.name = 'junction-island'
  g.add(new T.Mesh(island(), islandFinish()))
  const post = new T.Group()
  post.add(new T.Mesh(bollard(1.25), bollardFinish()), fittings(1.25))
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
  // Shade at the foot of the bollard, and a darker ring under the lip of its base, kept inside the kerb.
  const S = shadeFilm()
  skirt(k, S, M)
  k.card(S, at, HIGH + .0062, 0, .96, .78, SHADE.pool, 0, '#ffffff', -Math.PI / 2)
  k.card(S, at, HIGH + .0068, 0, .74, .74, SHADE.pool, 0, '#ffffff', -Math.PI / 2)
  g.add(k.build())
  return g
}
