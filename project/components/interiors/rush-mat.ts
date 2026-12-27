// A woven rush sitting mat: strands across cotton warps, a cloth tape bound round it, worn pale where it is sat on,
// frayed at the ends and lifting at one corner. Flat on the floor, its middle at the origin. Inferred.
import * as T from 'three'
import { canvasMap } from '../../materials/canvas-map'
import { asCloth } from '../../materials/grain'
import { random } from '../../../engine/objects'

let skin: T.MeshStandardMaterial | undefined

function rush() {
  return skin ??= (() => {
    const map = canvasMap(1024, 512, c => {
      const r = random(419)
      c.fillStyle = '#6d5a30'
      c.fillRect(0, 0, 1024, 512)
      // Strands run the mat's length, each passing over and under the warps.
      for (let y = 0; y < 512; y += 5) for (let x = -(y % 2) * 9; x < 1024; x += 18) {
        const tone = r(), green = r() < .12
        c.fillStyle = green ? `rgb(${120 + tone * 40},${126 + tone * 34},${66 + tone * 20})` : `rgb(${150 + tone * 66},${124 + tone * 56},${68 + tone * 34})`
        c.fillRect(x + .8, y + .5, 16.6, 4)
        c.fillStyle = 'rgba(255,240,190,.28)'
        c.fillRect(x + 3, y + 1.2, 12, 1.2)
      }
      // Rows of stitching and a dyed stripe toward each end.
      for (let x = 64; x < 1024; x += 112) {
        c.fillStyle = 'rgba(62,42,20,.55)'
        for (let y = 2; y < 512; y += 10) c.fillRect(x, y, 2.5, 5)
      }
      for (const x of [105, 885]) {
        c.fillStyle = 'rgba(128,36,28,.62)'
        c.fillRect(x, 0, 34, 512)
        c.fillStyle = 'rgba(40,66,48,.55)'
        c.fillRect(x + 40, 0, 9, 512)
      }
      // Sat pale in the middle, a tea ring, and grime round the edges.
      for (const [x, y, wide] of [[500, 270, 210], [300, 190, 120]]) {
        const worn = c.createRadialGradient(x, y, 10, x, y, wide)
        worn.addColorStop(0, 'rgba(232,216,170,.45)')
        worn.addColorStop(1, 'rgba(232,216,170,0)')
        c.fillStyle = worn
        c.fillRect(0, 0, 1024, 512)
      }
      c.strokeStyle = 'rgba(86,48,14,.45)'
      c.lineWidth = 5
      c.beginPath()
      c.arc(740, 150, 31, .4, 5.6)
      c.stroke()
      for (let i = 0; i < 1400; i++) {
        const edge = r() < .65, x = r() * 1024, y = edge ? (r() < .5 ? r() * 60 : 512 - r() * 60) : r() * 512
        c.fillStyle = `rgba(44,30,14,${r() * .38})`
        c.fillRect(x, y, 1 + r() * 9, 1 + r() * 3)
      }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .72, side: T.DoubleSide })
  })()
}

export function rushMat(long: number, wide: number) {
  const g = new T.Group(), r = random(127)
  // The height of the mat at a point: a low ripple, and the corner at +x +z kicked up.
  const lift = (x: number, z: number) => .0012 * (1 + Math.sin(x * 11 + z * 5) * Math.sin(z * 17)) +
    .045 * Math.max(0, (x / long + z / wide - .72) / .28) ** 2
  const sheet = (w: number, d: number, at: [number, number], material: T.Material, above: number, cols: number, rows: number) => {
    const shape = new T.PlaneGeometry(w, d, cols, rows).rotateX(-Math.PI / 2).translate(at[0], 0, at[1]), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, lift(p.getX(i), p.getZ(i)) + above)
    shape.computeVertexNormals()
    g.add(new T.Mesh(shape, material))
  }
  sheet(long, wide, [0, 0], rush(), 0, 60, 34)
  const tape = asCloth(new T.MeshStandardMaterial({ color: '#59241d', roughness: .9, side: T.DoubleSide }))
  for (const s of [-1, 1]) sheet(long, .032, [0, s * (wide / 2 - .014)], tape, .0022, 60, 2)
  // Loose strands past both short ends.
  const straw = new T.MeshStandardMaterial({ color: '#b39458', roughness: .8 })
  for (const s of [-1, 1]) for (let z = -wide / 2 + .008; z < wide / 2; z += .011) {
    const from = new T.Vector3(s * long / 2, lift(s * long / 2, z), z)
    const to = new T.Vector3(s * (long / 2 + .018 + r() * .03), Math.max(.001, from.y - .004 * r()), z + (r() - .5) * .02)
    g.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(from, to), 1, .0011, 3), straw))
  }
  return g
}
