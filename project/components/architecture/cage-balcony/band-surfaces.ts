import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The finishes of the glazed band: its concrete trim, painted casement timber, parapet sheets and the rooms behind.

/** A long concrete member along x: arrises knocked and uneven. Vertices only ever move inward, so it stays clear. */
export function concreteShape(low: boolean): [T.BufferGeometry, T.Material] {
  const g = new T.BoxGeometry(1, 1, 1, low ? 1 : 72, 3, 3)
  const at = g.attributes.position, q = random(131), knocks = Array.from({ length: 73 }, () => q() < .07 ? .04 + q() * .07 : q() * .015)
  if (!low) for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = Math.round((x + .5) * 72)
    const edge = Math.abs(y) > .49 && Math.abs(z) > .49
    const bite = edge ? knocks[(k + (y > 0 ? 0 : 29) + (z > 0 ? 0 : 47)) % 73] : 0
    at.setXYZ(i, x, y * (1 - bite * 2), z * (1 - bite * .5))
  }
  g.computeVertexNormals()
  const map = canvasMap(1024, 64, c => {
    const r = random(137)
    c.fillStyle = '#efece4'; c.fillRect(0, 0, 1024, 64)
    for (let i = 0; i < 90; i++) { const x = r() * 1024, y = r() * 64, R = 8 + r() * 40, soak = c.createRadialGradient(x, y, 0, x, y, R); soak.addColorStop(0, i % 3 ? 'rgba(90,82,64,.18)' : 'rgba(255,252,240,.5)'); soak.addColorStop(1, 'rgba(120,110,90,0)'); c.fillStyle = soak; c.fillRect(x - R, y - R, R * 2, R * 2) }
    // Sand and grit, then pits where the stones have dropped out.
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(70,62,48,' + (.1 + r() * .25) + ')' : 'rgba(255,252,244,.6)'; c.fillRect(r() * 1024, r() * 64, 1 + r() * 1.4, 1 + r() * 2.4) }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(50,44,34,.45)'; c.beginPath(); c.ellipse(r() * 1024, r() * 64, 1 + r() * r() * 4, 1 + r() * r() * 3, r() * 3, 0, 6.3); c.fill() }
    for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(36,30,20,' + (.1 + r() * .25) + ')'; c.fillRect(r() * 1024, 0, 1 + r() * r() * 9, 12 + r() * 52) }
    // A crack or two wandering along the member.
    c.strokeStyle = 'rgba(30,26,20,.6)'; c.lineWidth = 1.2
    for (let k = 0; k < 5; k++) { let x = r() * 900, y = 10 + r() * 44; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 12; i++) c.lineTo(x += 4 + r() * 9, y += (r() - .5) * 9); c.stroke() }
  })
  return [g, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .93 })]
}

/** Old oil paint on casement timber: crazed, flaking to grey wood, grimed where hands and rain reach. */
export function timberPaint() {
  const map = canvasMap(256, 256, c => {
    const r = random(149)
    c.fillStyle = '#eceae4'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) { const x = r() * 256, y = r() * 256, R = 6 + r() * 34, fade = c.createRadialGradient(x, y, 0, x, y, R); fade.addColorStop(0, i % 2 ? 'rgba(255,255,255,.7)' : 'rgba(78,66,46,.28)'); fade.addColorStop(1, 'rgba(128,120,100,0)'); c.fillStyle = fade; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(40,32,22,' + (.1 + r() * .25) + ')'; c.fillRect(r() * 256, r() * 256, 5 + r() * 28, .8) }
    // Flakes: a pale lifted lip above the weathered wood.
    for (let i = 0; i < 46; i++) {
      const x = r() * 256, y = r() * 256, long = 2 + r() * r() * 26, high = 1.5 + r() * r() * 9
      for (const [tone, dy] of [['rgba(255,254,246,.85)', -1.4], [i % 3 ? '#77706a' : '#554a3e', 0]] as const) {
        c.fillStyle = tone; c.beginPath()
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283, d = .6 + ((k * 7 + i * 3) % 5) / 9; c.lineTo(x + Math.cos(a) * long * d, y + dy + Math.sin(a) * high * d) }
        c.fill()
      }
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .6 })
}

/** Painted steel sheet: chalked paint, grime settled low, rust creeping in from the lapped edges and foot. */
export function sheetPaint(seed: number) {
  return canvasMap(512, 512, c => {
    const q = random(seed)
    c.fillStyle = '#e6e4dc'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 170; i++) { const x = q() * 512, y = q() * 512, R = 10 + q() * q() * 110, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(84,86,72,.12)' : 'rgba(255,255,250,.45)'); g.addColorStop(1, 'rgba(180,180,170,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    const settled = c.createLinearGradient(0, 260, 0, 512)
    settled.addColorStop(0, 'rgba(74,62,42,0)'); settled.addColorStop(1, 'rgba(74,62,42,.22)')
    c.fillStyle = settled; c.fillRect(0, 260, 512, 252)
    for (let i = 0; i < 190; i++) { const y = q() * q() * 300, long = 30 + q() * q() * 320, run = c.createLinearGradient(0, y, 0, y + long); run.addColorStop(0, 'rgba(52,44,32,' + (.1 + q() * .25) + ')'); run.addColorStop(1, 'rgba(52,44,32,0)'); c.fillStyle = run; c.fillRect(q() * 512, y, .8 + q() * q() * 7, long) }
    // Each bloom: an ochre halo, a broken brown crust, black pitting at its heart and a run below.
    const bloom = (x: number, y: number, R: number) => {
      const run = c.createLinearGradient(0, y, 0, y + 30 + R * 5)
      run.addColorStop(0, 'rgba(150,82,34,.45)'); run.addColorStop(1, 'rgba(150,82,34,0)')
      c.fillStyle = run; c.fillRect(x - R * .4, y, R * (.2 + q() * .6), 30 + R * 5)
      const halo = c.createRadialGradient(x, y, 0, x, y, R * 1.7)
      halo.addColorStop(0, 'rgba(156,90,36,.6)'); halo.addColorStop(1, 'rgba(156,90,36,0)')
      c.fillStyle = halo; c.fillRect(x - R * 1.7, y - R * 1.7, R * 3.4, R * 3.4)
      for (let k = 0, n = Math.floor(R * R * .9) + 12; k < n; k++) {
        const a = q() * 6.283, d = Math.pow(q(), .8) * R * (1 + .35 * Math.sin(a * 3 + x) + .25 * Math.sin(a * 7 + y))
        c.fillStyle = d < R * .35 && q() < .5 ? 'rgba(44,24,14,.85)' : q() < .5 ? 'rgba(122,62,28,.8)' : 'rgba(150,84,40,.6)'
        c.fillRect(x + Math.cos(a) * d * 1.2, y + Math.sin(a) * d * .8, .8 + q() * 2.6, .8 + q() * 2.6)
      }
    }
    // The foot rots unevenly: worst where water lies, sound elsewhere.
    for (let k = 0; k < 3; k++) {
      const hub = q() * 512, reach = 30 + q() * 90
      for (let i = 0; i < 16; i++) { const off = (q() - .5) * reach * 2; bloom(hub + off, 512 - q() * q() * (60 - Math.abs(off) * .3), 3 + q() * q() * 20) }
    }
    for (let i = 0; i < 26; i++) bloom(i % 2 ? q() * 14 : 498 + q() * 14, q() * 480, 2 + q() * 7)
    for (let i = 0; i < 7; i++) bloom(q() * 512, q() * 400, 2 + q() * q() * 16)
    for (let i = 0; i < 60; i++) { c.strokeStyle = i % 2 ? 'rgba(255,252,236,.6)' : 'rgba(80,54,36,.45)'; c.lineWidth = .8; const x = q() * 512, y = q() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - .5) * 60, y + (q() - .5) * 16); c.stroke() }
  })
}

/** The back of the room: limewash over a green dado, a doorway, things on nails and the furniture against it.
 *  It carries a little light of its own, so the room still reads when the sun is off the front. `lit` is a
 *  household with its tube switched on. */
export function roomLining(seed: number, lit: boolean) {
  const map = canvasMap(1024, 512, c => {
    const q = random(seed)
    const block = (x: number, y: number, w: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(x, y, w, h) }
    block(0, 0, 1024, 512, '#c2b89c'); block(0, 300, 1024, 212, '#6f8a78'); block(0, 296, 1024, 6, '#4c5e50')
    for (let i = 0; i < 260; i++) { const x = q() * 1024, y = q() * 512, R = 8 + q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, q() < .65 ? 'rgba(70,52,30,.22)' : 'rgba(240,232,208,.2)'); g.addColorStop(1, 'rgba(90,76,52,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    // A doorway through to the back, its curtain half drawn.
    const door = 90 + q() * 700
    block(door, 130, 150, 382, '#7a6446'); block(door + 12, 142, 126, 370, '#17130e')
    for (let k = 0; k < 6; k++) block(door + 14 + k * 11, 142, 9, 280 + q() * 20, k % 2 ? '#7d4a40' : '#94584a')
    // A wardrobe with its mirror, a cupboard with glazed doors, a bunk with folded quilts.
    const wardrobe = (door + 250 + q() * 120) % 860
    block(wardrobe, 150, 150, 362, '#5a3a24'); block(wardrobe + 12, 166, 58, 250, '#8fa0a0'); block(wardrobe + 80, 166, 58, 250, '#4a2e1c')
    block(wardrobe + 20, 176, 8, 200, 'rgba(255,255,255,.35)'); block(wardrobe + 62, 290, 6, 26, '#c8b070'); block(wardrobe + 80, 290, 6, 26, '#c8b070')
    const bunk = (wardrobe + 190) % 760
    for (const y of [250, 400]) {
      block(bunk, y, 260, 12, '#4a3626')
      for (let x = bunk + 6; x < bunk + 230;) { const w = 30 + q() * 60, h = 18 + q() * 34; block(x, y - h, Math.min(w, bunk + 254 - x), h, ['#a8483a', '#d8cdb4', '#4a6488', '#b89048', '#6f7f5c'][Math.floor(q() * 5)]); block(x, y - h * .5, Math.min(w, bunk + 254 - x), 2, 'rgba(30,20,10,.4)'); x += w + 3 }
    }
    for (const x of [bunk, bunk + 252]) block(x, 150, 8, 362, '#6a5236')
    // On the wall: a calendar, a round clock, framed photographs, clothes and bags on nails.
    const cal = 40 + q() * 900
    block(cal, 70, 62, 96, '#e8e0cc'); block(cal, 70, 62, 40, '#a8382c')
    for (let y = 118; y < 160; y += 9) for (let x = cal + 6; x < cal + 56; x += 9) block(x, y, 5, 4, '#4a4238')
    const clock = (cal + 200) % 960 + 30
    c.fillStyle = '#5a3a24'; c.beginPath(); c.arc(clock, 92, 30, 0, 6.3); c.fill(); c.fillStyle = '#e4ddc6'; c.beginPath(); c.arc(clock, 92, 23, 0, 6.3); c.fill()
    c.strokeStyle = '#1c1812'; c.lineWidth = 3; c.beginPath(); c.moveTo(clock, 74); c.lineTo(clock, 92); c.lineTo(clock + 13, 99); c.stroke()
    for (let i = 0; i < 4; i++) { const x = (cal + 330 + i * 46) % 980, y = 60 + q() * 40; block(x, y, 36, 46, '#3a2a1a'); block(x + 4, y + 4, 28, 38, '#b8ac90'); block(x + 12, y + 14, 12, 28, '#5a5246') }
    for (let i = 0; i < 6; i++) {
      const x = q() * 980, y = 130 + q() * 90, w = 30 + q() * 34, h = 60 + q() * 90
      c.fillStyle = ['#2f4a78', '#d8d2c0', '#33302a', '#9a3a30', '#8a8478'][Math.floor(q() * 5)]
      c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w, y + 16); c.lineTo(x + w * .86, y + h); c.lineTo(x + w * .1, y + h * .94); c.lineTo(x, y + 16); c.fill()
      for (let k = 1; k < 4; k++) block(x + w * k / 4, y + 20, 2, h - 26, 'rgba(0,0,0,.25)')
    }
    // Light: from the tube overhead when lit, otherwise only from the window.
    const shade = c.createLinearGradient(0, 0, 0, 512)
    shade.addColorStop(0, lit ? 'rgba(10,8,4,.1)' : 'rgba(10,8,4,.72)'); shade.addColorStop(.5, lit ? 'rgba(10,8,4,.15)' : 'rgba(10,8,4,.3)'); shade.addColorStop(1, 'rgba(10,8,4,.55)')
    c.fillStyle = shade; c.fillRect(0, 0, 1024, 512)
    for (const x of [0, 1024]) { const corner = c.createRadialGradient(x, 256, 0, x, 256, 300); corner.addColorStop(0, 'rgba(8,6,3,.6)'); corner.addColorStop(1, 'rgba(8,6,3,0)'); c.fillStyle = corner; c.fillRect(0, 0, 1024, 512) }
  })
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: new T.Color(lit ? '#ffe9c4' : '#d8d0c0'), emissiveIntensity: lit ? .55 : .2, roughness: .95 })
}
