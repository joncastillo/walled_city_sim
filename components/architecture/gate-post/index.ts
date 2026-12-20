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
  slab(0, .2, .14, 0, render(seed + 1, '#8c6650', c => {
    c.strokeStyle = 'rgba(40,24,22,.75)'; c.lineWidth = 4; c.lineCap = 'round'
    c.font = '54px "Segoe Print", cursive'; c.fillStyle = 'rgba(46,28,26,.7)'; c.fillText('126', 70, 300); c.fillText('39', 92, 370)
    const q = random(seed + 7)
    for (let i = 0; i < 16; i++) { const x = 40 + q() * 170, y = 260 + q() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q() * 60 - 20, y + q() * 40 - 10); c.stroke() }
  }))
  slab(-.12, .045, .15, 0, dark)
  slab(.122, .055, .12, -.02, dark)
  slab(.13 + wall / 2, wall, .1, -.08, render(seed + 2, '#a8908a', c => {
    const q = random(seed + 9)
    c.strokeStyle = 'rgba(146,24,36,.8)'; c.lineWidth = 17; c.lineCap = 'round'
    c.fillStyle = 'rgba(150,22,36,.85)'; c.beginPath(); c.moveTo(52, 590); c.bezierCurveTo(90, 545, 170, 540, 158, 585); c.bezierCurveTo(150, 640, 112, 700, 84, 690); c.bezierCurveTo(70, 660, 118, 612, 96, 600); c.closePath(); c.fill()
    for (let i = 0; i < 420; i++) { c.fillStyle = q() < .55 ? 'rgba(168,144,138,.65)' : 'rgba(146,24,36,.5)'; c.fillRect(45 + q() * 125, 535 + q() * 175, 2 + q() * 5, 2 + q() * 5) }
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
  // Cables as glossy rubber hose, so each one carries its own line of light.
  const rubber = new T.MeshPhysicalMaterial({ color: '#2a2026', roughness: .3, clearcoat: .8, clearcoatRoughness: .25 })
  for (const [k, radius] of [.05, .044, .036].entries()) {
    const path = new T.CatmullRomCurve3([[.74 - k * .095, height, .02], [.73 - k * .1, 1.5, .03 + k * .05], [.62 - k * .13, .78, .06 + k * .05], [.42 - k * .1, .3, .1 + k * .02], [.26 - k * .05, .05, .14 + k * .08]].map(p => new T.Vector3(...p)))
    o.add(new T.Mesh(new T.TubeGeometry(path, 60, radius, 10), rubber))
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
