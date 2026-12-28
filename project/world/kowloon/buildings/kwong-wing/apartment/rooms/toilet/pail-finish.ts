import { waterDipper } from './water-dipper'
import { bend, metal, turned } from '../../../../../../../components/household/fittings'
import { pailWater } from './wash-water'
import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random } from '../../../../../../../../engine/objects'

let plastic: T.Material
function pailFinish() {
  if (plastic) return plastic
  const map = canvasMap(768, 256, c => {
    const r = random(318)
    const red = c.createLinearGradient(0, 0, 0, 256)
    red.addColorStop(0, '#6e2a1f')
    red.addColorStop(.11, '#933b2e')
    red.addColorStop(.23, '#bd4935')
    red.addColorStop(.28, '#d96246')
    red.addColorStop(.34, '#b94431')
    red.addColorStop(.39, '#8c3326')
    red.addColorStop(.45, '#be4832')
    red.addColorStop(.85, '#b4422f')
    red.addColorStop(.92, '#873124')
    red.addColorStop(1, '#792b21')
    c.fillStyle = red
    c.fillRect(0, 0, 768, 256)
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = i % 2 ? '#ffbe9014' : '#63180513'
      c.fillRect(r() * 768, r() * 256, 1.2, .9)
    }
    for (let i = 0; i < 1150; i++) {
      const x = r() * 768
      const y = i < 420 ? 72 + r() * 12 : i < 930 ? 234 - r() ** 3 * 41 : 116 + r() * 113
      c.strokeStyle = i % 3 ? '#ffce9980' : '#5c231952'
      c.lineWidth = .16 + r() ** 3 * .73
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 2, y - .7, x + 1 + 13 * r() ** 5, y + (r() - .5) * (i < 420 ? 4 : 14))
      c.stroke()
    }
    // Small abrasions where the wire turns against the pivot.
    for (const x of [192, 576]) {
      for (let i = 0; i < 55; i++) {
        const a = r() * Math.PI
        c.strokeStyle = '#f9b89442'
        c.beginPath()
        c.arc(x, 117, 10 + r() * 8, a, a + .18)
        c.stroke()
      }
    }
  })
  plastic = new T.MeshPhongMaterial({ map, specularMap: map, specular: '#eddccc', shininess: 9 })
  return plastic
}

// Give most of the tile to the long outer wall. The rolled lip has
// many closely spaced rings that would take up most of a lathe UV.
function pailUv(part: T.Mesh) {
  const v = [0, .01, .02, .04, .07, .09, .56, .57, .58, .59, .61, .62,
    .63, .64, .67, .68, .7, .72, .73, .74, .77, .96, .97, 1]
  const uv = part.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, v[i % v.length])
}

export function washPail(g: T.Group, x: number, y: number, z: number, bay: number) {
  const pail = turned(g, 'Plastic pail', [x, y, z], [
    [0, .005], [.108, .005], [.112, 0], [.12, 0], [.121, .007],
    [.124, .011], [.149, .26], [.154, .261], [.154, .264], [.15, .265],
    [.151, .285], [.155, .285], [.155, .278], [.16, .278], [.16, .295],
    [.158, .299], [.154, .3], [.149, .3], [.146, .298], [.145, .295],
    [.144, .273], [.117, .019], [.113, .015], [0, .015],
  ], pailFinish(), 56)
  pailUv(pail)
  pailWater(g, x, y, z, bay)
  const wire = metal('#625e53').clone() as T.MeshPhongMaterial
  wire.specular.set('#d7d6c9')
  wire.shininess = 12
  for (const side of [-1, 1]) {
    const eye = x + .159 * side
    const loop = new T.Mesh(new T.TorusGeometry(.009, .0023, 8, 18), wire)
    loop.rotation.y = Math.PI / 2
    loop.position.set(eye, y + .25, z)
    g.add(loop)
  }
  bend(g, 'Wire bail', [
    [x - .159, y + .243, z + .006], [x - .154, y + .198, z + .05],
    [x - .121, y + .145, z + .103], [x - .064, y + .114, z + .134],
    [x, y + .108, z + .14], [x + .064, y + .114, z + .134],
    [x + .121, y + .145, z + .103], [x + .154, y + .198, z + .05],
    [x + .159, y + .243, z + .006],
  ], .0023, wire)
  if (bay === 0) return waterDipper(g, x, y, z, gripOutline())
  const blue = dipperFinish()
  turned(g, 'Water dipper', [x + .045, y + .223, z - .015], [
    [0, 0], [.047, 0], [.0506, .003], [.0624, .065], [.064, .066], [.064, .069],
    [.062, .071], [.059, .071], [.057, .069], [.0565, .065], [.046, .009], [.042, .006], [0, .006],
  ], blue, 56)
  const grip = new T.ExtrudeGeometry(gripOutline(), {
    depth: .005, bevelThickness: .001, bevelSize: .0016, bevelSegments: 3, curveSegments: 16,
  })
  const uv = grip.attributes.uv
  const pos = grip.attributes.position
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, pos.getX(i) * 4, .61 + pos.getY(i) * 2)
  grip.translate(0, 0, -.0025)
  const axis = new T.Vector3(-.135, .0318, .092).normalize()
  const across = new T.Vector3(axis.z, 0, -axis.x).normalize()
  grip.applyMatrix4(new T.Matrix4().makeBasis(axis, across, new T.Vector3().crossVectors(axis, across)))
  const handle = new T.Mesh(grip, blue)
  handle.position.set(x - .002, y + .276, z + .017)
  handle.name = 'Dipper grip'
  g.add(handle)
}

function gripOutline() {
  // The moulded grip flares at the cup and around the hanging eye.
  const outline = new T.Shape()
  outline.moveTo(0, -.018)
  outline.quadraticCurveTo(.036, -.009, .067, -.01)
  outline.lineTo(.155, -.014)
  outline.absarc(.155, 0, .014, -Math.PI / 2, Math.PI / 2, false)
  outline.lineTo(.067, .01)
  outline.quadraticCurveTo(.036, .009, 0, .018)
  outline.closePath()
  const eye = new T.Path()
  eye.absarc(.155, 0, .006, 0, Math.PI * 2, true)
  outline.holes.push(eye)
  return outline
}

let dipper: T.Material
function dipperFinish() {
  if (dipper) return dipper
  const map = canvasMap(384, 192, c => {
    const blue = c.createLinearGradient(0, 0, 0, 192)
    blue.addColorStop(0, '#285676')
    blue.addColorStop(.18, '#214662')
    blue.addColorStop(.26, '#366988')
    blue.addColorStop(.4, '#5286a4')
    blue.addColorStop(.5, '#6995ac')
    blue.addColorStop(.6, '#3c7394')
    blue.addColorStop(.7, '#32688a')
    blue.addColorStop(1, '#23485d')
    c.fillStyle = blue
    c.fillRect(0, 0, 384, 192)
    const r = random(881)
    for (let i = 0; i < 600; i++) {
      const x = r() * 384
      const y = i < 230 ? 90 + r() * 15 : r() * 192
      c.strokeStyle = i % 4 ? '#d2edf749' : '#1f425059'
      c.lineWidth = .2 + r() * .45
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 1, y + .5, x + r() ** 3 * 9, y + (r() - .5) * 4)
      c.stroke()
    }
  })
  dipper = new T.MeshPhongMaterial({ map, specular: '#9aaebd', shininess: 20 })
  return dipper
}
