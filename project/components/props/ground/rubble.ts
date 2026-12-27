import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'

// What lies round a cover let into old paving (P22): a broken collar of newer cement, angular chips and
// gravel thrown off it, black silt and a few pale scraps. All under 3 cm, so it can be walked over.
// Metres, centred on the hole of radius `inner`.

// A faceted stone with every corner pushed its own way.
function chip(r: () => number) {
  const geo = new T.IcosahedronGeometry(1, 0), p = geo.attributes.position
  const push = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(n => n.toFixed(3)).join()
    if (!push.has(key)) push.set(key, .55 + r() * .8)
    const k = push.get(key)!
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  geo.deleteAttribute('uv')
  return geo
}

export function coverRubble(inner: number, outer: number, seed: number) {
  const r = random(seed), g = new T.Group()
  const kinds = Array.from({ length: 8 }, () => chip(r)), parts: T.BufferGeometry[] = []
  const tones = ['#8b877b', '#6a665c', '#4a473f', '#a49e8e', '#2c2a25', '#7a6450'].map(c => new T.Color(c))
  const add = (x: number, y: number, z: number, sx: number, sy: number, sz: number, tone: T.Color) => {
    const geo = kinds[Math.floor(r() * 8)].clone().scale(sx, sy, sz).rotateY(r() * 6.3).translate(x, y, z)
    const colour = new Float32Array(geo.attributes.position.count * 3), shade = .8 + r() * .4
    for (let i = 0; i < colour.length; i += 3) colour.set([tone.r * shade, tone.g * shade, tone.b * shade], i)
    geo.setAttribute('color', new T.BufferAttribute(colour, 3))
    parts.push(geo)
  }
  const scale = lightGraphics ? .4 : 1
  // Bigger lumps broken from the collar, gathered on two sides.
  for (let i = 0; i < 46 * scale; i++) {
    const a = (i % 3 ? 2.2 : 5.1) + (r() - .5) * 1.9, far = inner + .045 + r() * r() * (outer - inner), s = .012 + r() * r() * .026
    add(Math.cos(a) * far, s * .12, Math.sin(a) * far, s, s * .55, s * (.6 + r() * .6), tones[Math.floor(r() * 4)])
  }
  // Gravel and grit, thinning outward.
  for (let i = 0; i < 900 * scale; i++) {
    const a = r() * 6.3, far = inner + .012 + r() * r() * (outer - inner) * 1.25, s = .0022 + r() ** 3 * .009
    add(Math.cos(a) * far, s * .25, Math.sin(a) * far, s, s * .6, s, tones[i % 41 === 0 ? 5 : Math.floor(r() * 5)])
  }
  const stones = new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .08, flatShading: true }))
  stones.receiveShadow = true
  g.add(stones)

  // The collar: a ragged ring of cement, proud of the paving, with a length of it broken away.
  const N = 96, position: number[] = [], colour: number[] = [], uv: number[] = [], index: number[] = []
  const rings = [[inner + .03, .004], [inner + .045, .014], [inner + .085, .012], [inner + .1, -.004]]
  const cement = new T.Color('#8a8270')
  const wob = (a: number, k: number) => Math.sin(a * 5 + seed + k) * .012 + Math.sin(a * 13 + k * 2) * .007 + (r() - .5) * .008
  for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, broken = Math.max(0, Math.cos(a - 2.2)) ** 6
    rings.forEach(([far, y], k) => {
      const out = far + (k ? wob(a, k) * (1 + k * .5) : 0) - (k > 1 ? broken * .05 : 0)
      position.push(Math.cos(a) * out, k === 1 || k === 2 ? y * (1 - broken * .8) + wob(a, k) * .15 : y, Math.sin(a) * out)
      const shade = [.45, 1.15, .95, .5][k] * (.85 + r() * .3)
      colour.push(cement.r * shade, cement.g * shade, cement.b * shade)
      uv.push(0, 0)
    })
    if (i) for (let k = 0; k < 3; k++) {
      const n = i * 4 + k, m = n - 4
      index.push(m, n, m + 1, m + 1, n, n + 1)
    }
  }
  const ring = new T.BufferGeometry()
  ring.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  ring.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  ring.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  ring.setIndex(index)
  const flat = ring.toNonIndexed()
  flat.computeVertexNormals()
  const collar = new T.Mesh(flat, new T.MeshStandardMaterial({ vertexColors: true, roughness: .4, side: T.DoubleSide }))
  collar.receiveShadow = true
  g.add(collar)

  // Cigarette ends and torn paper washed against the collar.
  const paper = new T.MeshStandardMaterial({ color: '#b9b4a2', roughness: .7, side: T.DoubleSide })
  const cork = new T.MeshStandardMaterial({ color: '#a4743c', roughness: .6 })
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.3, far = inner + .1 + r() * r() * (outer - inner), turn = r() * 6.3
    const bit = new T.Mesh(i < 7 ? new T.CylinderGeometry(.0042, .0042, .032, 6).rotateZ(Math.PI / 2) : new T.CircleGeometry(.008 + r() * .016, 5).rotateX(-Math.PI / 2), paper)
    bit.position.set(Math.cos(a) * far, .007, Math.sin(a) * far); bit.rotation.y = turn
    g.add(bit)
    if (i < 7) {
      const tip = new T.Mesh(new T.CylinderGeometry(.0044, .0044, .011, 6).rotateZ(Math.PI / 2), cork)
      tip.position.set(.02, 0, 0); bit.add(tip)
    }
  }
  return g
}
