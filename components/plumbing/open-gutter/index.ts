import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// A shallow open drain laid along a path on a flat floor, in metres: silt bed, a film of standing water,
// crumbling cement shoulders and the grit caught in it. Nothing stands more than 2 cm high.
export function openGutter(o: T.Object3D, points: [number, number][], { width = .11, seed = 5 } = {}) {
  const r = random(seed)
  const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  const length = path.getLength(), rows = Math.ceil(length / .025)
  const across = (i: number) => {
    const t = path.getTangentAt(i / rows)
    return new T.Vector3(t.z, 0, -t.x).normalize()
  }
  // Smooth wandering widths, different for each edge.
  const wave = (i: number, phase: number) => Math.sin(i * .31 + phase) * .5 + Math.sin(i * .83 + phase * 2.3) * .3 + Math.sin(i * 1.9 + phase) * .2
  // A strip between two offsets from the centre line, its height given at each of its columns.
  function strip(offsets: number[], heights: number[], rough: number, material: T.Material, phase: number) {
    const position: number[] = [], uv: number[] = [], index: number[] = []
    for (let i = 0; i <= rows; i++) {
      const at = path.getPointAt(i / rows), side = across(i)
      offsets.forEach((off, k) => {
        const d = off + wave(i, phase + k * 1.7) * rough, p = at.clone().addScaledVector(side, d)
        position.push(p.x, Math.max(.001, heights[k] + (heights[k] > .006 ? wave(i, k * 4 + phase) * heights[k] * .5 : 0)), p.z)
        uv.push(d * 4, i / rows * length * 4)
      })
    }
    const n = offsets.length
    for (let i = 0; i < rows; i++) for (let k = 0; k < n - 1; k++) {
      const a = i * n + k
      // Wind each face upwards, whichever way the path runs.
      index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    o.add(mesh)
    return mesh
  }
  const mottled = (base: string, spots: string[], count: number) => canvasMap(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < count; i++) {
      c.fillStyle = spots[i % spots.length]
      c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() ** 3 * 9, 0, 7); c.fill()
    }
  })
  const tile = (map: T.Texture) => { map.wrapS = map.wrapT = T.RepeatWrapping; return map }
  const siltMap = tile(mottled('#1f1e17', ['#100f0b', '#333022', '#171b11', '#413c2c'], 2600))
  const silt = new T.MeshStandardMaterial({ map: siltMap, bumpMap: siltMap, bumpScale: 2, roughness: .38 })
  const cementMap = tile(mottled('#5b574e', ['#3f3c35', '#75716a', '#2b2a24', '#4d4838'], 3400))
  const cement = new T.MeshStandardMaterial({ map: cementMap, bumpMap: cementMap, bumpScale: 3, roughness: .62 })
  const water = new T.MeshStandardMaterial({ color: '#16190f', roughness: .03, metalness: .35, transparent: true, opacity: .82, depthWrite: false })

  const w = width / 2
  strip([-w, -w * .5, 0, w * .5, w], [.002, .003, .002, .003, .002], .006, silt, 1)
  strip([-w * .62, 0, w * .55], [.0042, .0042, .0042], .014, water, 2.4)
  for (const s of [-1, 1]) {
    const edge = [w * .78, w * 1.02, w * 1.38, w * 1.75].map(v => v * s)
    const heights = [.002, .016, .012, .001]
    if (s < 0) strip(edge.reverse(), heights.reverse(), .008, cement, 3)
    else strip(edge, heights, .008, cement, 6)
  }
  // Broken bits of the shoulder, grit in the bed, and a few stalks and scraps the flow has left.
  const chip = new T.DodecahedronGeometry(1, 0)
  const paper = new T.MeshStandardMaterial({ color: '#a39a80', roughness: .7 }), leaf = new T.MeshStandardMaterial({ color: '#4c5a24', roughness: .6 })
  for (let i = 0; i < length * 90; i++) {
    const at = r(), row = Math.round(at * rows), side = across(row), inBed = i % 3 === 0
    const d = inBed ? (r() - .5) * width * .8 : (r() < .5 ? -1 : 1) * w * (.85 + r() * 1.1)
    const size = .003 + r() ** 3 * .011
    const bit = new T.Mesh(chip, i % 29 === 0 ? paper : i % 23 === 0 ? leaf : inBed ? silt : cement)
    bit.position.copy(path.getPointAt(at)).addScaledVector(side, d).setY(inBed ? .003 : .008)
    bit.scale.set(size, size * (i % 29 === 0 || i % 23 === 0 ? .12 : .6), size * (1 + r()))
    bit.rotation.set(r() * .4, r() * 7, r() * .4)
    o.add(bit)
  }
}
