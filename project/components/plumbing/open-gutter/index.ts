import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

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
  const tile = (map: T.Texture) => { map.wrapS = map.wrapT = T.RepeatWrapping; return map }
  // Soft blotches that wrap at the tile's edges, so no seam or repeated dot shows.
  const blotches = (c: CanvasRenderingContext2D, tones: string[], count: number, least: number, most: number) => {
    for (let i = 0; i < count; i++) {
      const x = r() * 256, y = r() * 256, R = least + r() ** 2 * (most - least)
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
        if (x + dx < -R || x + dx > 256 + R || y + dy < -R || y + dy > 256 + R) continue
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R)
        g.addColorStop(.3, tones[i % tones.length]); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.fillRect(x + dx - R, y + dy - R, R * 2, R * 2)
      }
    }
  }
  const grit = (c: CanvasRenderingContext2D, tones: string[], count: number) => {
    for (let i = 0; i < count; i++) { c.fillStyle = tones[i % tones.length]; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  }
  const siltMap = tile(canvasMap(256, 256, c => {
    c.fillStyle = '#25241a'; c.fillRect(0, 0, 256, 256)
    blotches(c, ['rgba(8,8,4,.8)', 'rgba(74,86,28,.6)', 'rgba(112,66,24,.55)', 'rgba(92,86,62,.45)'], 190, 5, 30)
    grit(c, ['rgba(160,150,116,.5)', 'rgba(0,0,0,.6)', 'rgba(120,70,30,.6)'], 1500)
  }))
  const silt = new T.MeshStandardMaterial({ map: siltMap, bumpMap: siltMap, bumpScale: 2, roughness: .3 })
  // The strips run u = 4 x offset, so the lips beside the water sit at u = +-0.17.
  const lip = width / 2 * .78 * 4 * 256
  const cementMap = tile(canvasMap(256, 256, c => {
    c.fillStyle = '#6b665a'; c.fillRect(0, 0, 256, 256)
    blotches(c, ['rgba(40,37,30,.4)', 'rgba(140,134,118,.35)', 'rgba(96,74,48,.3)'], 160, 4, 34)
    grit(c, ['rgba(30,28,22,.5)', 'rgba(178,172,156,.45)'], 2600)
    for (const at of [lip, 256 - lip]) {
      const damp = c.createLinearGradient(at - 18, 0, at + 18, 0); damp.addColorStop(0, 'rgba(14,14,8,0)'); damp.addColorStop(.5, 'rgba(14,14,8,.8)'); damp.addColorStop(1, 'rgba(14,14,8,0)')
      c.fillStyle = damp; c.fillRect(at - 18, 0, 36, 256)
      for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(62,84,26,.7)' : 'rgba(104,116,40,.6)'; c.beginPath(); c.arc(at + (r() - .5) * r() * 34, (Math.floor(i / 52) * 53 + r() * 24) % 256, .6 + r() * 1.8, 0, 7); c.fill() }
    }
    // Cracks right across the shoulders: the old pour has broken into short lengths.
    c.strokeStyle = 'rgba(18,16,12,.85)'
    for (const at of [31, 108, 170, 229]) {
      c.lineWidth = 1.2 + r() * 2; c.beginPath(); c.moveTo(0, at)
      for (let x = 16; x <= 256; x += 16) c.lineTo(x, x === 256 ? at : at + (r() - .5) * 13)
      c.stroke()
    }
  }))
  const cement = new T.MeshStandardMaterial({ map: cementMap, bumpMap: cementMap, bumpScale: 3, roughness: .55 })
  // Slow ripples, as a normal map that tiles.
  const ripple = tile(canvasMap(128, 128, c => {
    const image = c.createImageData(128, 128), turn = Math.PI * 2 / 128
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const dx = Math.cos((x * 3 + y * 2) * turn) * .5 + Math.cos((x * 7 - y * 3) * turn) * .3
      const dy = Math.cos((y * 5 + x) * turn) * .5 + Math.cos((x * 3 + y * 9) * turn) * .3
      image.data.set([128 + dx * 46, 128 + dy * 46, 250, 255], (y * 128 + x) * 4)
    }
    c.putImageData(image, 0, 0)
  }))
  ripple.colorSpace = T.NoColorSpace
  const water = new T.MeshStandardMaterial({ color: '#171a10', normalMap: ripple, roughness: .05, metalness: .45, envMapIntensity: 1.6, transparent: true, opacity: .66, depthWrite: false })

  const w = width / 2
  strip([-w, -w * .5, 0, w * .5, w], [.002, .003, .002, .003, .002], .006, silt, 1)
  strip([-w * .62, 0, w * .55], [.0042, .0042, .0042], .014, water, 2.4)
  for (const s of [-1, 1]) {
    const edge = [w * .78, w * 1.02, w * 1.38, w * 1.75].map(v => v * s)
    const heights = [.002, .016, .012, .001]
    if (s < 0) strip(edge.reverse(), heights.reverse(), .008, cement, 3)
    else strip(edge, heights, .008, cement, 6)
  }
  // Soap scum caught against the edges, cigarette ends and a few stalks of greens going down with the water.
  const froth = new T.MeshStandardMaterial({ color: '#c9c7b4', roughness: .15, transparent: true, opacity: .7 })
  const bubble = new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
  const clumps = Math.round(length * 3.5), foam = new T.InstancedMesh(bubble, froth, clumps * 34), pose = new T.Object3D()
  for (let k = 0; k < clumps; k++) {
    const at = (k + r()) / clumps, side = across(Math.round(at * rows)), edge = (r() < .5 ? -1 : 1) * w * .42
    const centre = path.getPointAt(at).addScaledVector(side, edge)
    for (let i = 0; i < 34; i++) {
      const size = .0012 + r() ** 3 * .0046, a = r() * 6.3, far = r() * r() * .028
      pose.position.set(centre.x + Math.cos(a) * far * .5, .004, centre.z + Math.sin(a) * far)
      pose.scale.setScalar(size); pose.updateMatrix()
      foam.setMatrixAt(k * 34 + i, pose.matrix)
    }
  }
  o.add(foam)
  const butt = new T.CylinderGeometry(.004, .004, 1, 8).rotateX(Math.PI / 2)
  const white = new T.MeshStandardMaterial({ color: '#c4beac', roughness: .7 }), filter = new T.MeshStandardMaterial({ color: '#a8702c', roughness: .7 })
  const stalk = new T.MeshStandardMaterial({ color: '#7d8c48', roughness: .45 })
  for (let i = 0; i < length * 7; i++) {
    const at = r(), side = across(Math.round(at * rows)), here = path.getPointAt(at).addScaledVector(side, (r() - .5) * width * .9), turn = r() * 7
    const part = (from: number, long: number, mat: T.Material, girth: number) => {
      const piece = new T.Mesh(butt, mat)
      piece.position.set(here.x + Math.sin(turn) * from, .0065, here.z + Math.cos(turn) * from)
      piece.rotation.y = turn; piece.scale.set(girth, girth, long)
      o.add(piece)
    }
    if (i % 2) part(0, .03 + r() * .05, stalk, .6 + r() * .5)
    else { part(0, .026, white, 1); part(.021, .016, filter, 1.03) }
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
