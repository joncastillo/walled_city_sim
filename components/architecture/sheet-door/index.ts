import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A door faced in pressed ribbed sheet, hung beside a grimy textured panel and a dark jamb (P34).
// It faces +z and stands on y = 0; the whole set is centred on x = 0.
export function sheetDoor(o: T.Object3D, { height = 2.2, seed = 41, gap = true }: { height?: number, seed?: number, gap?: boolean } = {}) {
  const r = random(seed)
  const finish = (s: number, base: string, w: number, h: number, mark: (c: CanvasRenderingContext2D, q: () => number) => void) => {
    const map = canvasMap(w, h, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, w, h)
      mark(c, q)
      for (let i = 0; i < 60; i++) {
        const x = q() * w, y = q() * h, R = 4 + q() * q() * w * .5, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, i % 3 ? 'rgba(6,6,6,.4)' : 'rgba(200,200,196,.1)'); g.addColorStop(1, 'rgba(60,60,60,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < w * h / 90; i++) { c.fillStyle = i % 2 ? 'rgba(5,5,5,.55)' : 'rgba(220,220,214,.14)'; c.fillRect(q() * w, q() * h, 1.8, 1.8) }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .6, metalness: .2 })
  }
  const slab = (x: number, w: number, d: number, z: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, height, d), m)
    part.position.set(x, height / 2, z)
    o.add(part)
  }
  // Left to right: black gap, dark jamb, the woven textured panel and the ribbed sheet.
  if (gap) slab(-.34, .26, .02, -.06, new T.MeshStandardMaterial({ color: '#050505', roughness: 1 }))
  slab(-.16, .11, .09, 0, finish(seed + 1, '#10100f', 64, 1024, () => {}))
  slab(-.015, .18, .05, -.01, finish(seed + 2, '#3a3a37', 256, 1600, (c, q) => {
    c.lineWidth = 2
    // A fine square weave, leaning a little, as pressed wire cloth.
    for (let i = -40; i < 1700; i += 13) { c.strokeStyle = 'rgba(12,12,10,.5)'; c.beginPath(); c.moveTo(0, i); c.lineTo(256, i + 26); c.stroke() }
    for (let i = -40; i < 300; i += 15) { c.strokeStyle = 'rgba(170,170,162,.22)'; c.beginPath(); c.moveTo(i, 0); c.lineTo(i - 30, 1600); c.stroke() }
    for (let i = 0; i < 22; i++) {
      const x = 40 + q() * 190, y = q() * 650, R = 14 + q() * 46, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(8,8,6,' + (.3 + q() * .4) + ')'); g.addColorStop(1, 'rgba(8,8,6,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R * 2, R * 2, R * 4)
    }
  }))
  // Bevelled strip between panel and sheet.
  slab(.083, .016, .06, .004, finish(seed + 3, '#6a6a66', 32, 1024, () => {}))
  const sheet = finish(seed + 4, '#9a9c98', 128, 1024, (c, q) => {
    for (let i = 0; i < 240; i++) { c.fillStyle = q() < .7 ? 'rgba(20,20,18,.4)' : 'rgba(240,240,232,.6)'; c.fillRect(q() * 128, q() * 1024, 2 + q() * 5, 1 + q() * 4) }
  })
  slab(.19, .2, .02, -.012, finish(seed + 5, '#8c8e8a', 128, 1024, () => {}))
  // A second, softer edge down the jamb.
  rod(o, [-.19, 0, .03], [-.19, height, .03], .016, '#1f1f1d')
  rod(o, [-.108, 0, .05], [-.108, height, .05], .004, '#45453f')
  rod(o, [-.155, 0, .048], [-.15, height, .048], .0022, '#3a3a36')
  // Ribs stand proud; each catches the light on one side.
  for (let i = 0; i < 10; i++) {
    const x = .101 + i * .02
    rod(o, [x, .01, .004], [x + (r() - .5) * .003, height - .01, .004], .0072, i % 5 === 2 ? '#d9dbd6' : '#b9bbb6')
    const m = o.children[o.children.length - 1] as T.Mesh
    m.material = sheet
    // A dark groove beside each rib and a thin bright crest on it.
    rod(o, [x + .0095, .01, .0005], [x + .0095, height - .01, .0005], .0028, '#1a1b19')
    rod(o, [x - .0015, .01, .0112], [x - .0015, height - .01, .0112], .0013, i % 3 ? '#b4b6b0' : '#d8d9d4')
    // Scratches and dust break each crest.
    for (let k = 0; k < 5; k++) { const y = r() * height; rod(o, [x - .0015, y, .0128], [x - .0015, y + .02 + r() * .09, .0128], .0015, k % 2 ? '#8a8c86' : '#e8e9e4') }
  }
  slab(.3, .025, .05, 0, finish(seed + 6, '#141413', 32, 512, () => {}))
  // Flecks of bare metal along the ribs, and dust caught on the panel.
  const fleck = new T.MeshStandardMaterial({ color: '#b0b2ac', roughness: .4 })
  for (let i = 0; i < 46; i++) {
    const m = new T.Mesh(new T.SphereGeometry(.0008 + r() * .0012, 6, 4), fleck)
    m.position.set(i % 4 ? .101 + Math.floor(r() * 10) * .02 : -.1 + r() * .17, r() * height, i % 4 ? .012 : .018)
    m.scale.y = 1 + r() * 3
    o.add(m)
  }
  // Screwed straps across head, waist and foot hold the facing to the leaf; butt hinges hang it from the jamb.
  const strap = finish(seed + 7, '#55534b', 256, 32, (c, q) => {
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(118,62,26,.55)'; c.fillRect(q() * 256, q() * 32, 2 + q() * 10, 1 + q() * 6) }
  })
  const zinc = new T.MeshStandardMaterial({ color: '#a9a89c', roughness: .42, metalness: .75 })
  const brass = new T.MeshStandardMaterial({ color: '#9a7a38', roughness: .38, metalness: .85 })
  const part = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), m)
    mesh.position.set(x, y, z)
    o.add(mesh)
  }
  const screw = (x: number, y: number, z: number) => { rod(o, [x, y, z], [x, y, z + .007], .006, '#8b877a', 8) }
  for (const y of [.09, 1.02, height - .12]) {
    part(.205, .065, .016, .19, y, .016, strap)
    for (let x = .105; x < .29; x += .042) screw(x, y, .022)
  }
  for (const y of [.3, 1.18, height - .3]) {
    part(.05, .11, .008, -.02, y, .02, zinc)
    rod(o, [.008, y - .065, .03], [.008, y + .065, .03], .011, '#6d6a60', 10)
    for (const dy of [-.035, 0, .035]) screw(-.028, y + dy, .023)
  }
  // Hasp, staple and padlock at the free edge, with a turned pull below them.
  part(.085, .03, .008, .268, 1.14, .024, zinc)
  for (const x of [.238, .262]) screw(x, 1.14, .028)
  const shackle = new T.Mesh(new T.TorusGeometry(.017, .0045, 8, 16), zinc)
  shackle.position.set(.296, 1.128, .032)
  o.add(shackle)
  part(.042, .048, .022, .296, 1.092, .036, brass)
  for (const y of [.93, 1.01]) rod(o, [.265, y, .012], [.265, y, .046], .006, '#77746a', 8)
  rod(o, [.265, .915, .046], [.265, 1.025, .046], .009, '#8b877a', 10)
  // The frame has settled out of true.
  for (const part of o.children) part.position.x += (part.position.y - height / 2) * -.012
  for (const part of o.children) part.rotation.z += .012
  // A bolt catch at the sheet's free edge.
  for (const y of [1.34, 1.3]) rod(o, [.288, y, .02], [.31, y, .02], .004, '#4a4b48')
}
