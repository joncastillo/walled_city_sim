import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../../materials/canvas-map'

// Galvanised pipe gone dull, with rust bleeding from its threads.
function galvanised() {
  const map = canvasMap(256, 256, c => {
    const r = random(5521)
    c.fillStyle = '#8b918a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 400; i++) {
      c.fillStyle = r() < .5 ? 'rgba(204,210,200,.22)' : 'rgba(50,56,48,.25)'
      c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() * 9, 0, 7); c.fill()
    }
    for (let i = 0; i < 140; i++) {
      c.fillStyle = `rgba(${110 + r() * 50},${52 + r() * 28},20,${.2 + r() * .55})`
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 1 + r() * 9, 1 + r() * 4, 0, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .5, metalness: .65 })
}

// Wet concrete of the post's cap: pitted, soap-crusted and green where the water stands.
function capstone() {
  const map = canvasMap(256, 256, c => {
    const r = random(5522)
    c.fillStyle = '#8f8a7a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = ['rgba(40,36,28,.3)', 'rgba(214,208,188,.28)', 'rgba(50,66,30,.3)'][i % 3]
      c.beginPath(); c.arc(r() * 256, r() * 256, .8 + r() ** 3 * 18, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .62 })
}

// Pipe, taps and cap for the washing post on the pavement. In world metres, on the post of the clinic's model.
export function standpipeFittings() {
  const g = new T.Group(), x = 18.685, z = 15.91
  const zinc = galvanised(), stone = capstone()
  const brass = new T.MeshStandardMaterial({ color: '#a8863c', roughness: .35, metalness: .8, emissive: '#2a1e08' })
  const slab = (w: number, h: number, y: number, edge: number) => {
    const shape = new RoundedBoxGeometry(w, h, w, 3, edge)
    // Mapped at one size on every face, or the thin sides draw the pits out into stripes.
    const at = shape.attributes.position, n = shape.attributes.normal, uv = shape.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
      uv.setXY(i, (ax > ay && ax > az ? at.getZ(i) : at.getX(i)) / .4, (ay >= ax && ay >= az ? at.getZ(i) : at.getY(i)) / .4)
    }
    const m = new T.Mesh(shape, stone)
    m.position.set(x, y, z)
    g.add(m)
  }
  slab(.375, .052, .955, .014)
  slab(.29, .026, .989, .01)
  // The supply comes up out of the ground on the side away from the washer and crooks over the top.
  const side = x - .2
  wire(g, [[side - .03, 0, z + .1], [side, .12, z + .1], [side, .94, z + .1], [side + .02, 1.04, z + .08], [x - .04, 1.045, z + .02]], .019, zinc)
  // Screwed couplings at the joints, and a gate valve with its red wheel low down.
  for (const y of [.14, .53, .9]) {
    rod(g, [side, y - .022, z + .1], [side, y + .022, z + .1], .026, zinc, 8)
    for (const e of [-.026, .026]) rod(g, [side, y + e - .003, z + .1], [side, y + e + .003, z + .1], .0225, '#6b4226', 16)
  }
  rod(g, [side, .25, z + .1], [side, .31, z + .1], .03, brass, 6)
  rod(g, [side, .28, z + .1], [side - .065, .28, z + .1], .008, brass, 8)
  const red = new T.MeshStandardMaterial({ color: '#8c2a1c', roughness: .5, metalness: .4 })
  const wheel = new T.Mesh(new T.TorusGeometry(.036, .0065, 8, 28), red)
  wheel.rotation.y = Math.PI / 2
  wheel.position.set(side - .068, .28, z + .1)
  g.add(wheel)
  for (const a of [0, 2.09, 4.19]) rod(g, [side - .068, .28, z + .1], [side - .068, .28 + Math.cos(a) * .035, z + .1 + Math.sin(a) * .035], .004, red, 6)
  // Saddle clips screwed through to the post's face.
  const face = x - .155
  for (const y of [.2, .66, .8]) {
    box(g, [(side + face) / 2 + .006, y, z + .1], [face - side + .012, .012, .022], '#5a3a24')
    box(g, [face - .003, y, z + .1], [.008, .032, .085], '#5a3a24')
    for (const dz of [-.03, .03]) rod(g, [face - .005, y, z + .1 + dz], [face - .012, y, z + .1 + dz], .006, '#2f2016', 8)
    const strap = new T.Mesh(new T.TorusGeometry(.0215, .005, 6, 20), zinc)
    strap.rotation.x = Math.PI / 2
    strap.position.set(side, y, z + .1)
    g.add(strap)
  }
  for (const [y, along] of [[.66, -.07], [.4, .06]]) {
    const tz = z + along
    // A branch tee off the riser, then the bib tap with its packing nut and cross handle.
    wire(g, [[side, y, z + .1], [side, y, tz + Math.sign(z + .1 - tz) * .03], [side, y, tz]], .012, zinc)
    rod(g, [side + .05, y, tz], [side - .07, y, tz], .017, brass, 12)
    rod(g, [side - .055, y, tz], [side - .055, y - .05, tz], .013, brass, 10)
    rod(g, [side - .055, y - .05, tz], [side - .055, y - .056, tz], .016, brass, 6)
    rod(g, [side - .03, y + .012, tz], [side - .03, y + .026, tz], .013, brass, 6)
    rod(g, [side - .03, y, tz], [side - .03, y + .045, tz], .007, brass, 8)
    rod(g, [side - .03, y + .045, tz - .032], [side - .03, y + .045, tz + .032], .006, brass, 8)
    for (const e of [-.034, .034]) {
      const end = new T.Mesh(new T.SphereGeometry(.0085, 10, 8), brass)
      end.position.set(side - .03, y + .045, tz + e)
      g.add(end)
    }
    rod(g, [side + .022, y, tz], [face, y, tz], .009, zinc, 10)
    rod(g, [face - .008, y, tz], [face, y, tz], .028, '#5f4022', 14)
  }
  // Water running from the upper tap, and the splash it leaves.
  const water = new T.MeshPhongMaterial({ color: '#cfe6ea', transparent: true, opacity: .5, depthWrite: false, shininess: 120 })
  wire(g, [[side - .055, .6, z - .07], [side - .062, .4, z - .07], [side - .068, .06, z - .07]], .006, water)
  const wet = new T.Mesh(new T.PlaneGeometry(.46, .46), new T.MeshStandardMaterial({ transparent: true, roughness: .08, metalness: .3, depthWrite: false, map: canvasMap(256, 256, c => {
    const r = random(5523)
    const blot = (px: number, py: number, size: number, alpha: number) => {
      const s = c.createRadialGradient(px, py, 0, px, py, size)
      s.addColorStop(0, `rgba(34,34,28,${alpha})`); s.addColorStop(.72, `rgba(34,34,28,${alpha * .8})`); s.addColorStop(1, 'rgba(34,34,28,0)')
      c.fillStyle = s; c.fillRect(px - size, py - size, size * 2, size * 2)
    }
    blot(128, 128, 78, .65)
    for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 50 + r() * 66; blot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3 + r() ** 2 * 18, .55) }
  }) }))
  wet.rotation.x = -Math.PI / 2
  wet.position.set(side - .09, .02, z - .05)
  g.add(wet)
  g.userData.excludeFromBake = true
  return tag(g, 'shop-standpipe')
}
