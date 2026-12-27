// What is rigged over the packing shop against the drips, after P36: sagging polythene, sacking and a
// striped nylon sheet tied to bamboo poles, bundles lashed up beneath them and a boxed timber beam.
// P36 shows the sheeting and beam. The nylon stripes, ties and bundles are inferred.
import { T, box, rod, random, canvasMap, wire, place, crinkled } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'

type Kind = 'film' | 'sacking' | 'stripes'

function skin(kind: Kind, seed: number) {
  const paint = (relief: boolean) => canvasMap(512, 512, c => {
    const r = random(seed * 47 + 5)
    c.fillStyle = relief ? '#808080' : { film: '#a8a690', sacking: '#6e573a', stripes: '#c8c6ba' }[kind]
    c.fillRect(0, 0, 512, 512)
    if (kind === 'stripes' && !relief) {
      // Red and blue bands woven through white, the cheap nylon sheet of the period.
      for (let x = 0; x < 512; x += 128) {
        c.fillStyle = '#8c2a20'
        c.fillRect(x + 8, 0, 34, 512)
        c.fillStyle = '#23407c'
        c.fillRect(x + 58, 0, 46, 512)
        c.fillStyle = '#8c2a2080'
        c.fillRect(x + 112, 0, 6, 512)
      }
    }
    if (kind !== 'film') for (let i = 0; i < 512; i += 5) {
      c.fillStyle = relief ? '#b0b0b0' : '#00000022'
      c.fillRect(i, 0, 2, 512)
      c.fillStyle = relief ? '#505050' : '#fff0d814'
      c.fillRect(0, i, 512, 2)
    }
    // Creases where the sheet has been folded and pulled.
    for (let i = 0; i < 46; i++) {
      let x = r() * 512, y = r() * 512
      const a = r() * 6.3
      c.strokeStyle = relief ? (i % 2 ? '#c0c0c070' : '#40404070') : (i % 2 ? '#ffffff20' : '#1c140c30')
      c.lineWidth = 1 + r() * 4
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 5; k++) c.lineTo(x += Math.cos(a) * 24 + (r() - .5) * 18, y += Math.sin(a) * 24 + (r() - .5) * 18)
      c.stroke()
    }
    if (relief) return
    // Thin film catches the light along its creases.
    if (kind !== 'sacking') {
      c.globalCompositeOperation = 'multiply'
      c.drawImage(crinkled().image as CanvasImageSource, 0, 0, 512, 512)
      c.globalCompositeOperation = 'source-over'
    }
    // Black drip water and silt gathered in the belly, and run marks towards it.
    for (let i = 0; i < 70; i++) {
      const spread = i < 40 ? .28 : 1, x = 256 + (r() - .5) * 512 * spread, y = 256 + (r() - .5) * 512 * spread, reach = 8 + r() ** 2 * 70
      const silt = c.createRadialGradient(x, y, 0, x, y, reach)
      silt.addColorStop(0, '#241a0c70')
      silt.addColorStop(.8, '#3a2a1430')
      silt.addColorStop(1, '#3a2a1400')
      c.fillStyle = silt
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // The turned hem round the edge.
    c.strokeStyle = '#1c140c60'
    c.lineWidth = 16
    c.strokeRect(8, 8, 496, 496)
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: kind === 'film' ? 1.4 : .9, side: T.DoubleSide,
    roughness: kind === 'film' ? .16 : kind === 'stripes' ? .45 : .95,
    ...(kind === 'film' ? { transparent: true, opacity: .46, depthWrite: false } : {}) })
}

// A sheet held by its four corners: it sags in the middle, its edges dip and folds run in from the ties.
// Returns the corners, in the sheet's own frame, so cords can reach them.
function sheet(g: T.Object3D, w: number, d: number, sag: number, seed: number, material: T.Material) {
  const shape = new T.PlaneGeometry(w, d, 48, 48), at = shape.attributes.position, r = random(seed), phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w * 2, v = at.getY(i) / d * 2
    const belly = (1 - .7 * u * u) * (1 - .7 * v * v)
    let fold = 0
    for (const [cu, cv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const reach = Math.hypot(u - cu, v - cv), a = Math.atan2(v - cv, u - cu)
      fold += .022 * Math.sin(a * 11 + phase + cu) * Math.max(0, 1 - reach / 1.5) * Math.min(1, reach * 5)
    }
    // The hem hangs unevenly between the ties.
    const slack = .02 * Math.sin((u + v) * 5 + phase) * Math.max(u * u, v * v)
    at.setXYZ(i, at.getX(i) * (1 - .07 * (1 - v * v) * u * u), at.getY(i) * (1 - .07 * (1 - u * u) * v * v), -sag * belly + fold + slack)
  }
  shape.computeVertexNormals()
  const mesh = place(g, new T.Mesh(shape, material), 0, 0, 0)
  mesh.rotation.x = -Math.PI / 2
  return mesh
}

// A sheet in place, with a cord from each corner up to the roof wires.
function slung(g: T.Object3D, x: number, y: number, z: number, w: number, d: number, sag: number, seed: number, material: T.Material) {
  const mesh = sheet(g, w, d, sag, seed, material)
  mesh.position.set(x, y, z)
  const cord = glossy({ color: '#6a5a3c' }, .05)
  for (const e of [-1, 1]) for (const f of [-1, 1]) {
    const cx = x + e * w / 2, cz = z + f * d / 2
    wire(g, [[cx, y, cz], [cx + e * .025, (y + 2.58) / 2, cz + f * .02], [cx + e * .02, 2.58, cz + f * .05]], .0028, cord)
    place(g, new T.Mesh(new T.SphereGeometry(.011, 8, 6), cord), cx, y, cz)
  }
}

export function packingPlastic(g: T.Object3D, left: number, right: number) {
  const r = random(363), film = skin('film', 1), sacking = skin('sacking', 2), stripes = skin('stripes', 3)
  slung(g, -.92, 2.02, -2.0, .9, 1.3, .2, 3, stripes)
  slung(g, -.5, 2.17, -3.0, .84, .9, .16, 5, film)
  slung(g, -1.0, 2.25, -3.45, .7, 1.0, .13, 9, sacking)
  slung(g, -.05, 2.3, -1.75, .9, .8, .12, 13, film)
  // A length of sacking hung down against the partition.
  const hang = sheet(g, .5, 1.1, .08, 11, sacking)
  hang.rotation.set(0, Math.PI / 2 - .2, 0)
  hang.position.set(-1.28, 1.75, -1.75)

  // Bamboo poles from wall to wall, their nodes and the turns of cord that hold them.
  const bamboo = glossy({ color: '#7a5c2e' }, .25), node = glossy({ color: '#3e2c14' }, .2)
  for (const [z, y] of [[-1.4, 2.12], [-2.2, 2.2], [-3.1, 2.3]] as const) {
    rod(g, [left, y, z], [right, y + .08, z], .018, bamboo, 12)
    for (let t = .12; t < 1; t += .19) rod(g, [left + (right - left) * t, y + .08 * t, z], [left + (right - left) * t + .012, y + .08 * t + .0004, z], .021, node, 12)
    for (const t of [.03, .97]) for (let k = 0; k < 3; k++) place(g, new T.Mesh(new T.TorusGeometry(.022, .0035, 5, 14), node), left + (right - left) * t + k * .009, y + .08 * t, z, Math.PI / 2)
  }
  // Old flex and wire criss-crossing above it all.
  for (let i = 0; i < 16; i++) wire(g, [[left + r() * 2, 2.58, -1 - r() * 2.6], [left + .2 + r() * 1.7, 2.3 + r() * .18, -1.2 - r() * 2.4], [left + r() * 2, 2.56, -1.5 - r() * 2]], .0022 + r() * .002, '#17130e')

  // The boxed beam: three boards nailed up, their ends uneven, and a brace under it.
  const wood = [reclaimed(5), reclaimed(2), reclaimed(1)]
  box(g, [.08, 2.0, -3.0], [.82, .022, .5], wood[0])
  for (const [z, long, k] of [[-2.76, .8, 1], [-3.24, .84, 2]] as const) box(g, [.08, 2.1, z], [long, .2, .024], wood[k])
  for (const x of [-.28, .1, .46]) for (const z of [-2.746, -3.254]) rod(g, [x, 2.03, z], [x, 2.03, z + (z > -3 ? .004 : -.004)], .006, node, 6)
  box(g, [.42, 1.965, -2.75], [.56, .038, .09], wood[2]).rotation.z = -.35

  // Sacking bundles lashed up under the sheets on the left.
  for (const [x, y, z, size, seed] of [[-.92, 1.8, -1.95, .17, 91], [-.72, 1.9, -2.3, .135, 92], [-1.08, 1.76, -2.55, .125, 93]]) bundle(g, x, y, z, size, seed, sacking)
}

// A lumpy roll of rags in sacking, cross-tied; the cords bite into the same surface the cloth follows.
function bundle(g: T.Object3D, x: number, y: number, z: number, size: number, seed: number, cloth: T.Material) {
  const lump = (d: T.Vector3) => {
    const k = 1 + .14 * Math.sin(d.x * 4 + seed) * Math.sin(d.y * 5 + d.z * 3) + .09 * Math.sin(d.z * 7 - d.x * 5 + seed) + .05 * Math.sin(d.y * 13 + d.x * 11)
    const tie = 1 - .13 * Math.exp(-((d.x * 6) ** 2)) - .11 * Math.exp(-((d.z * 6) ** 2))
    return new T.Vector3(d.x * 1.25, d.y * .82, d.z).multiplyScalar(size * k * tie)
  }
  const shape = new T.SphereGeometry(1, 40, 30), at = shape.attributes.position, d = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    const p = lump(d.fromBufferAttribute(at, i))
    at.setXYZ(i, p.x, p.y, p.z)
  }
  shape.computeVertexNormals()
  const made = place(g, new T.Group(), x, y, z, seed)
  made.add(new T.Mesh(shape, cloth))
  const cord = glossy({ color: '#2e2416' }, .05)
  for (const across of [true, false]) {
    const points: [number, number, number][] = []
    for (let i = 0; i <= 24; i++) {
      const a = i / 24 * Math.PI * 2, p = lump(new T.Vector3(across ? 0 : Math.cos(a), Math.sin(a), across ? Math.cos(a) : 0)).multiplyScalar(1.015)
      points.push([p.x, p.y, p.z])
    }
    wire(made, points, .0045, cord)
  }
  wire(made, [[0, size * .66, 0], [.02, size * 1.9, 0], [.04, 2.55 - y, 0]], .004, cord)
}
