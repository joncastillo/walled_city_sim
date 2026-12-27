import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

const LONG = .118, WALL = .0022

// The split bamboo at each step from the mouth (0) to the handle end (1): outer radius and half the angle it wraps.
// It is a deep trough at the mouth and nearly a flat strip at the handle.
function section(t: number) {
  const ease = T.MathUtils.smoothstep(t, .3, .62)
  return { radius: .013 + ease * .005, span: (1.38 - ease * .9) * (t > .94 ? 1 - (t - .94) * 5 : 1) }
}

// A sheet through rows of points, u along the scoop and v from one edge of the sheet to the other.
function sheet(rows: T.Vector3[][]) {
  const geometry = new T.PlaneGeometry(1, 1, rows[0].length - 1, rows.length - 1)
  const at = geometry.attributes.position
  rows.flat().forEach((p, i) => at.setXYZ(i, p.x, p.y, p.z))
  geometry.computeVertexNormals()
  return geometry
}

// Its underside lies flat along local y = 0, running from x = 0 at the mouth.
function scoopShape() {
  const along = 36, round = 14
  // A point across the section: k runs -1 to 1, depth is how far in from the skin.
  const point = (i: number, k: number, depth: number) => {
    const t = i / along, { radius, span } = section(t), a = k * span
    return new T.Vector3(t * LONG, radius - (radius - depth) * Math.cos(a), (radius - depth) * Math.sin(a))
  }
  const skin = (depth: number) => sheet(Array.from({ length: round + 1 }, (_, j) => Array.from({ length: along + 1 }, (_, i) => point(i, j / round * 2 - 1, depth))))
  const rim = (k: number) => sheet([0, WALL].map(depth => Array.from({ length: along + 1 }, (_, i) => point(i, k, depth))))
  const end = (i: number) => sheet([0, WALL].map(depth => Array.from({ length: round + 1 }, (_, j) => point(i, j / round * 2 - 1, depth))))
  return mergeGeometries([skin(0), skin(WALL), rim(-1), rim(1), end(0), end(along)])
}

// Straight fibres, the ring of one joint and a brown stain where leaves have been scooped for years.
function bamboo() {
  const r = random(911)
  return canvasMap(512, 128, c => {
    c.fillStyle = '#b28f52'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 3 ? 'rgba(96,66,26,.3)' : 'rgba(226,200,140,.35)'
      c.fillRect(r() * 512 - 40, r() * 128, 14 + r() * 120, .6 + r() * 1.4)
    }
    const stain = c.createLinearGradient(0, 0, 240, 0)
    stain.addColorStop(0, 'rgba(86,54,18,.55)'); stain.addColorStop(1, 'rgba(86,54,18,0)')
    c.fillStyle = stain; c.fillRect(0, 0, 240, 128)
    c.fillStyle = 'rgba(74,48,20,.75)'; c.fillRect(356, 0, 4, 128)
    c.fillStyle = 'rgba(232,208,150,.6)'; c.fillRect(361, 0, 5, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(58,38,16,.45)'; c.fillRect(r() * 512, r() * 128, 1 + r() * 3, 1) }
  })
}

// A Longjing leaf is pressed flat and pointed at both ends, with a low crease down the middle.
function leafShape() {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    -.008, 0, 0, -.002, 0, -.0017, -.002, .0008, 0, -.002, 0, .0016, .004, 0, -.0012, .004, .0006, 0, .004, 0, .0012, .0085, .0002, .0004,
  ], 3))
  geometry.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 5, 1, 5, 4, 2, 3, 6, 2, 6, 5, 4, 5, 7, 5, 6, 7])
  geometry.computeVertexNormals()
  return geometry
}

// The tea is weighed out loose: a bamboo scoop and dry leaves spilt on the counter.
export function teaScoop(g: T.Group, top: number) {
  const r = random(4127)
  // A bamboo scoop left across the caddy lid, its mouth over the middle. The lid's crown is .246 up.
  const scoop = new T.Group()
  scoop.position.set(2.787, top + .2466, 1.343)
  scoop.rotation.y = Math.atan2(-.057, .103)
  scoop.add(new T.Mesh(scoopShape(), new T.MeshStandardMaterial({ map: bamboo(), roughness: .5, envMapIntensity: .4, side: T.DoubleSide })))
  g.add(scoop)
  const leaf = ['#8b9447', '#a0a35a', '#6c7a34'].map(color => new T.MeshStandardMaterial({ color, roughness: .72, side: T.DoubleSide }))
  const shape = leafShape()
  for (let i = 0; i < 120; i++) {
    const piece = new T.Mesh(shape, leaf[i % 3])
    piece.scale.setScalar(.65 + r() * .4)
    if (i < 34) {
      // A heap in the scoop's mouth, lying mostly along it and resting on the curve of the bamboo.
      const z = (r() - .5) * .008, inner = .013 - WALL
      const floor = .013 - Math.sqrt(inner * inner - (Math.abs(z) + .003) ** 2)
      piece.position.set(.01 + r() * .03, floor + .0002 + (i % 6) * .0005, z)
      piece.rotation.set((r() - .5) * .2, (r() - .5) * .5, (r() - .5) * .12)
      scoop.add(piece)
    } else {
      // Spilt by the caddy's foot, thickest in the middle with strays further off.
      const a = r() * 6.3, d = r() ** 1.5 * .042
      piece.position.set(2.93 + Math.cos(a) * d * .7, top + .0006 + (i - 34) * .000018, 1.285 + Math.sin(a) * d * .6)
      piece.rotation.set((r() - .5) * .08, r() * 6.3, (r() - .5) * .08)
      g.add(piece)
    }
  }
}
