import * as T from 'three'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The jamb beside a folding gate and the stretch of wall past it: a rendered post scratched with numbers, a drain
// pipe, a red daub, thick cables and the silt banked at the foot (P24, right). It faces +z, stands on y = 0 and
// the post is centred on x = 0; the wall runs to the right.
export function gatePost(o: T.Object3D, { height = 2.6, wall = .55, seed = 53, ground = true }: { height?: number, wall?: number, seed?: number, ground?: boolean } = {}) {
  const r = random(seed)
  const render = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 1024, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 1024)
      for (let i = 0; i < 180; i++) {
        const x = q() * 256, y = q() * 1024, R = 3 + q() * q() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, ['rgba(30,20,22,.34)', 'rgba(230,214,205,.24)', 'rgba(96,52,40,.22)'][i % 3]); g.addColorStop(1, 'rgba(80,70,70,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(16,10,12,' + q() * .7 + ')'; c.beginPath(); c.arc(q() * 256, q() * 1024, q() * q() * 4.5, 0, 7); c.fill() }
      for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(20,14,14,.35)' : 'rgba(240,228,220,.18)'; c.fillRect(q() * 256, q() * 1024, 1.6, 1.6) }
      mark?.(c)
      const foot = c.createLinearGradient(0, 740, 0, 1024)
      foot.addColorStop(0, 'rgba(14,8,10,0)'); foot.addColorStop(1, 'rgba(14,8,10,.85)')
      c.fillStyle = foot; c.fillRect(0, 740, 256, 284)
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .85 })
  }
  const slab = (x: number, w: number, d: number, z: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, height, d), m)
    part.position.set(x, height / 2, z)
    o.add(part)
  }
  const dark = new T.MeshStandardMaterial({ color: '#160f14', roughness: .8 })
  slab(0, .2, .14, 0, render(seed + 1, '#83604a', c => {
    const q = random(seed + 7)
    // Sawn timber under the old wash: long grain that bends round its knots, and checks opened by the damp.
    const knots = [[64, 140], [180, 560], [110, 830]]
    for (let i = 0; i < 150; i++) {
      let x = q() * 256
      c.strokeStyle = i % 4 ? `rgba(44,24,14,${.12 + q() * .3})` : `rgba(214,184,150,${.1 + q() * .2})`; c.lineWidth = .8 + q() * q() * 4
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 16; y <= 1040; y += 16) {
        x += (q() - .5) * 2.2
        let bend = 0
        for (const [kx, ky] of knots) if (Math.abs(x - kx) < 34) bend += Math.sign(x - kx || 1) * 16 * Math.exp(-(((y - ky) / 46) ** 2))
        c.lineTo(x + bend, y)
      }
      c.stroke()
    }
    for (const [x, y] of knots) for (const [w, h, tone] of [[15, 30, 'rgba(52,28,16,.75)'], [8, 17, '#24140c']] as const) { c.fillStyle = tone; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill() }
    for (let i = 0; i < 9; i++) {
      let x = 20 + q() * 216, y = q() * 940
      for (const [dx, tone, wide] of [[3, 'rgba(216,190,160,.4)', 2], [0, 'rgba(18,9,6,.9)', 3.5]] as const) {
        c.strokeStyle = tone; c.lineWidth = wide; c.beginPath(); c.moveTo(x + dx, y); c.lineTo(x + dx + 3, y + 40); c.lineTo(x + dx - 1, y + 70 + i * 12); c.stroke()
      }
    }
    // Numbers cut in with a nail: a dark groove with a pale torn lip.
    c.lineCap = 'round'; c.font = '54px "Segoe Print", cursive'
    for (const [dx, dy, tone] of [[2, 3, 'rgba(226,200,170,.55)'], [0, 0, 'rgba(34,18,14,.85)']] as const) {
      const n = random(seed + 8)
      c.fillStyle = c.strokeStyle = tone; c.lineWidth = 3
      c.fillText('126', 70 + dx, 300 + dy); c.fillText('39', 92 + dx, 370 + dy)
      for (let i = 0; i < 16; i++) { const x = 40 + n() * 170 + dx, y = 260 + n() * 190 + dy; c.beginPath(); c.moveTo(x, y); c.lineTo(x + n() * 60 - 20, y + n() * 40 - 10); c.stroke() }
    }
  }))
  slab(-.12, .045, .15, 0, dark)
  slab(.122, .055, .12, -.02, dark)
  slab(.13 + wall / 2, wall, .1, -.08, render(seed + 2, '#a8908a', c => {
    const q = random(seed + 9)
    // A figure 7 slapped on with a loaded brush: separate bristle tracks that run dry at the end, and two drips.
    c.lineCap = 'round'
    const stroke = (from: number[], bend: number[], to: number[], wide: number) => {
      for (let i = 0; i < 26; i++) {
        const off = (i / 25 - .5) * wide + (q() - .5) * 3, stop = .7 + q() * .3 - (i % 5 ? 0 : .12)
        c.strokeStyle = `rgba(${132 + Math.round(q() * 36)},${20 + Math.round(q() * 14)},30,${.55 + q() * .4})`
        c.lineWidth = 2 + q() * 3.5; c.beginPath(); c.moveTo(from[0] + off * .25, from[1] + off)
        for (let t = .1; t <= stop; t += .1) c.lineTo((1 - t) ** 2 * from[0] + 2 * t * (1 - t) * bend[0] + t * t * to[0] + off * t, (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * bend[1] + t * t * to[1] + off * (1 - t))
        c.stroke()
      }
    }
    stroke([52, 578], [104, 556], [166, 566], 24)
    stroke([160, 566], [120, 620], [96, 722], 28)
    c.fillStyle = 'rgba(138,22,30,.8)'
    for (const [x, y, long] of [[66, 586, 54], [101, 712, 36]]) { c.fillRect(x, y, 4, long); c.beginPath(); c.arc(x + 2, y + long, 4.5, 0, 7); c.fill() }
    // The render has lifted through the paint since.
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(172,146,138,.7)'; c.fillRect(45 + q() * 130, 540 + q() * 190, 1 + q() * 4, 1 + q() * 3) }
  }))
  // Mould and old splashes mottle the wall past the post.
  const mould = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(256, 1024, c => {
    const q = random(seed + 57)
    for (let i = 0; i < 2200; i++) { c.fillStyle = 'rgba(30,18,18,' + (.2 + q() * .55) + ')'; c.beginPath(); c.arc(q() * 256, q() * 1024, q() * q() * q() * 9, 0, 7); c.fill() }
    for (let i = 0; i < 46; i++) { const x = q() * 256, y = q() * 1024, R = 10 + q() * 46, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, i % 2 ? 'rgba(52,30,30,.4)' : 'rgba(225,215,205,.34)'); f.addColorStop(1, 'rgba(100,90,90,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2) }
  }) })
  const marks = new T.Mesh(new T.PlaneGeometry(wall - .02, height), mould); marks.position.set(.13 + wall / 2, height / 2, -.027); o.add(marks)
  // Drain pipe with its clip and the wider socket near the floor.
  const pipe = new T.MeshStandardMaterial({ color: '#5a5c66', roughness: .4, metalness: .5 })
  const run = (from: number, to: number, radius: number) => {
    const m = new T.Mesh(new T.CylinderGeometry(radius, radius, to - from, 14), pipe)
    m.position.set(.2, (from + to) / 2, .02)
    o.add(m)
  }
  run(.3, height, .022); run(.2, .52, .045); run(.5, .55, .056); run(1.21, 1.235, .034)
  // Cables as glossy rubber hose, so each one carries its own line of light: moulded ribs, dust and old splashes.
  const skin = canvasMap(1024, 64, c => {
    const q = random(seed + 63)
    c.fillStyle = '#1c161a'; c.fillRect(0, 0, 1024, 64)
    for (let x = 0; x < 1024; x += 9) { c.fillStyle = 'rgba(4,2,4,.7)'; c.fillRect(x, 0, 3, 64); c.fillStyle = 'rgba(96,86,92,.22)'; c.fillRect(x + 3, 0, 2, 64) }
    for (let i = 0; i < 1500; i++) { const x = 1024 * (1 - q() ** 2.2); c.fillStyle = `rgba(128,106,86,${.1 + q() * .3})`; c.fillRect(x, q() * 64, 1 + q() * q() * 22, 1 + q() * 2) }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(150,140,128,.35)'; c.fillRect(q() * 1024, q() * 64, 6 + q() * 30, 1.5) }
  })
  skin.wrapS = T.RepeatWrapping
  // Along the tube u runs from the head to the floor, so the dust thickens at the far end.
  const rubber = new T.MeshPhysicalMaterial({ map: skin, bumpMap: skin, bumpScale: 1.4, roughness: .34, clearcoat: .7, clearcoatRoughness: .28 })
  const tape = new T.MeshStandardMaterial({ color: '#4f4330', roughness: .6 })
  const tie = new T.MeshStandardMaterial({ color: '#8a8478', roughness: .4, metalness: .75 })
  for (const [k, radius] of [.05, .044, .036].entries()) {
    const path = new T.CatmullRomCurve3([[.74 - k * .095, height, .02], [.73 - k * .1, 1.5, .03 + k * .05], [.62 - k * .13, .78, .06 + k * .05], [.42 - k * .1, .3, .1 + k * .02], [.26 - k * .05, .05, .14 + k * .08]].map(p => new T.Vector3(...p)))
    o.add(new T.Mesh(new T.TubeGeometry(path, 90, radius, 14), rubber))
    const collar = (t: number, r: number, thick: number, m: T.Material) => {
      const ring = new T.Mesh(new T.CylinderGeometry(r, r, thick, 14, 1, true), m)
      ring.position.copy(path.getPointAt(t))
      ring.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(t))
      o.add(ring)
    }
    // A taped repair on each hose at its own height, and twisted wire binding where they were tidied once.
    const at = .2 + k * .17
    for (let i = 0; i < 4; i++) collar(at + i * .011, radius + .0022 - (i % 2) * .0008, .026, tape)
    for (const t of [.12, .47]) { collar(t + k * .008, radius + .003, .006, tie); collar(t + k * .008 + .006, radius + .0028, .004, tie) }
  }
  // Rusted nail heads stand proud of the post, and a split has opened beside the lower one.
  for (const [x, y] of [[-.06, 2.08], [.05, 1.62], [-.045, .96], [.06, .58]]) {
    rod(o, [x, y, .07], [x, y, .077], .008, new T.MeshStandardMaterial({ color: '#4a2e22', roughness: .5, metalness: .6 }), 8)
  }
  rod(o, [.22, .46, .02], [.4, .36, .03], .016, '#5a3a2c')
  // Water stains run down from the head of the wall and the post.
  const stain = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(512, 1024, c => {
    const q = random(seed + 31)
    for (let i = 0; i < 90; i++) {
      const x = q() * 512, top = q() * q() * 500, len = 80 + q() * 460, w = 2 + q() * q() * 26, f = c.createLinearGradient(0, top, 0, top + len)
      f.addColorStop(0, 'rgba(20,10,14,' + (.15 + q() * .4) + ')'); f.addColorStop(1, 'rgba(20,10,14,0)'); c.fillStyle = f; c.fillRect(x, top, w, len)
    }
    const head = c.createLinearGradient(0, 0, 0, 420); head.addColorStop(0, 'rgba(12,6,10,.8)'); head.addColorStop(1, 'rgba(12,6,10,0)'); c.fillStyle = head; c.fillRect(0, 0, 512, 420)
  }) })
  for (const [x, w, z] of [[0, .2, .0715], [.13 + wall / 2, wall, -.029]]) { const m = new T.Mesh(new T.PlaneGeometry(w, height), stain); m.position.set(x, height / 2, z); o.add(m) }
  // A torn yellow label near the head and the white clip on the pipe.
  const label = new T.MeshStandardMaterial({ color: '#d8b830', roughness: .8 })
  for (const [x, y, w, h, turn] of [[.235, 2.25, .06, .085, .15], [.19, 2.2, .035, .04, -.4]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), label); m.position.set(x, y, .046); m.rotation.z = turn; o.add(m) }
  rod(o, [.165, 1.22, .05], [.235, 1.22, .05], .008, new T.MeshStandardMaterial({ color: '#d8d8de', roughness: .5 }), 6)
  if (!ground) return
  // Silt banked against the foot as one lumpy heap, then grit over it.
  const silt = new T.MeshStandardMaterial({ color: '#3a302c', roughness: .75 })
  const heap = new T.PlaneGeometry(.72, .46, 48, 32).rotateX(-Math.PI / 2), p = heap.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), lump = Math.sin(x * 47 + z * 31) * Math.sin(x * 19 - z * 53)
    const h = Math.max(0, 1 - Math.hypot(x / .36, (z + .23) / .44))
    p.setY(i, h * .2 + (h > 0 ? lump * .018 + (r() - .5) * .012 : 0))
  }
  heap.computeVertexNormals()
  const bank = new T.Mesh(heap, silt); bank.position.set(.24, .004, .29); o.add(bank)
  const grit = new T.MeshStandardMaterial({ color: '#6a5a4a', roughness: .6 })
  for (let i = 0; i < 180; i++) {
    const x = .24 + (r() - .5) * .66, z = .08 + r() * .44, h = Math.max(0, 1 - Math.hypot((x - .24) / .36, (z - .06) / .44))
    const m = new T.Mesh(new T.IcosahedronGeometry(.004 + r() * r() * .016, 0), i % 7 ? silt : grit)
    m.position.set(x, h * .2 + .006, z); m.rotation.set(r() * 3, r() * 3, 0); o.add(m)
  }
  // Wet paving: a roughness map leaves pools that mirror the lamps.
  const pools = canvasMap(256, 256, c => {
    const q = random(seed + 41); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) { const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 46, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, 'rgba(16,16,16,.9)'); f.addColorStop(1, 'rgba(16,16,16,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2) }
  })
  pools.colorSpace = T.NoColorSpace
  const paving = new T.PlaneGeometry(1.9, .9, 90, 44).rotateX(-Math.PI / 2), v = paving.attributes.position
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i); v.setY(i, Math.sin(x * 23 + z * 17) * Math.sin(x * 9 - z * 29) * .006 + (r() - .5) * .004) }
  paving.computeVertexNormals()
  const wet = new T.Mesh(paving, new T.MeshStandardMaterial({ color: '#3a3836', roughness: .75, roughnessMap: pools, metalness: .25, transparent: true, opacity: .55, depthWrite: false }))
  wet.position.set(-.2, .008, .44); o.add(wet)
  // A worn stone step stands against the wall past the hoses.
  const stone = new T.MeshStandardMaterial({ color: '#4a4448', roughness: .8 })
  for (const [x, y, z, w, h, d, turn] of [[.68, .09, .14, .3, .18, .3, .05], [.5, .035, .42, .36, .07, .16, -.09]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, d, 6, 2, 4), stone), v = m.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getX(i) + (r() - .5) * .014, v.getY(i) + (r() - .5) * .016, v.getZ(i) + (r() - .5) * .016); m.geometry.computeVertexNormals(); m.position.set(x, y, z); m.rotation.y = turn; o.add(m) }
}
