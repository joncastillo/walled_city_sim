import * as T from 'three'
import { box, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { cottonFace } from '../../../../components/household/rooftop-washing'

// The inferred casement behind the washing. Dimensions in metres from the centre of the opening.
const half = .31, height = .66, stile = .02, rail = .014
const width = half - stile, pitch = (height + rail) / 3

function drawnCurtain(frame: T.Group) {
  const map = canvasMap(128, 384, c => {
    const r = random(4381)
    c.fillStyle = '#aa9272'
    c.fillRect(0, 0, 128, 384)
    for (let i = 0; i < 128; i++) {
      c.fillStyle = i % 2 ? 'rgba(64,42,26,.14)' : 'rgba(255,240,216,.12)'
      c.fillRect(i, 0, 1, 384)
    }
    for (const x of [120, 124]) {
      c.fillStyle = '#725940'
      for (let y = 0; y < 384; y += 4) c.fillRect(x, y, 1, 2 + r())
    }
    const dirt = c.createLinearGradient(0, 330, 0, 384)
    dirt.addColorStop(0, 'rgba(55,38,22,0)')
    dirt.addColorStop(1, 'rgba(55,38,22,.55)')
    c.fillStyle = dirt
    c.fillRect(0, 330, 128, 54)
  })
  const cloth = new T.PlaneGeometry(1, 1, 40, 16)
  const { position, uv } = cloth.attributes
  const shade = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i)
    const gather = Math.exp(-((v - .62) ** 2) / .05)
    const wave = Math.sin(31 * u + v * (1.5 + Math.sin(9 * u)) + .5 * Math.sin(11 * u))
    const span = .208 + .028 * v - .074 * gather
    const hem = (.006 * wave + .012 * u) * v ** 5
    position.setXYZ(i, -half + .001 + u * span, height * (.5 - v) + hem + .007 * v, .031 + wave * (.011 - .005 * gather))
    shade.fill(.72 + .23 * wave - .12 * gather, 3 * i, 3 * i + 3)
  }
  cloth.setAttribute('color', new T.BufferAttribute(shade, 3))
  cloth.computeVertexNormals()
  frame.add(new T.Mesh(cloth, cottonFace(map)))
}

// Give each pane its own dirt along the bottom putty line. Keep the glass clear between streaks.
function glazing(r: () => number) {
  const map = canvasMap(384, 432, c => {
    c.fillStyle = 'rgba(108,140,146,.22)'
    c.fillRect(0, 0, 384, 432)
    for (const y of [144, 288, 432]) {
      const dust = c.createLinearGradient(0, y - 23, 0, y)
      dust.addColorStop(0, 'rgba(82,66,44,0)')
      dust.addColorStop(1, 'rgba(82,66,44,.68)')
      c.fillStyle = dust
      c.fillRect(0, y - 23, 384, 23)
    }
    for (let i = 0; i < 500; i++) {
      const x = r() * 384, bottom = 144 * (1 + i % 3)
      const rise = r() * r() * 118, length = 1 + r() * (i % 9 ? 3 : 24)
      c.fillStyle = 'rgba(156,143,118,' + (.08 + r() * .32) + ')'
      c.fillRect(x, bottom - rise, 1 + r() * 2, -length)
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .19, side: T.DoubleSide })
}

export function cageWindow(o: T.Object3D, timber: T.Material, r: () => number) {
  const frame = new T.Group()
  frame.position.set(-.98, 1.51, 0)
  o.add(frame)
  const recess = new T.Mesh(new T.PlaneGeometry(2 * half, height), new T.MeshStandardMaterial({ color: '#152022' }))
  recess.position.z = .014
  frame.add(recess)
  drawnCurtain(frame)

  const glass = glazing(r)
  for (const side of [-1, 1]) {
    const centre = side * (half - width / 2)
    box(frame, [side * (half + .02), 0, .04], [.039, height, .05], timber)
    box(frame, [side * stile / 2, 0, .054], [stile - .001, height, .02], timber)
    box(frame, [0, side * (height / 2 + .0165), .04], [.7, .032, .05], timber)
    for (const y of [-pitch / 2, pitch / 2]) box(frame, [centre, y, .054], [width, rail, .018], timber)
    for (let row = 0; row < 3; row++) {
      const pane = new T.PlaneGeometry(width - .001, pitch - rail - .001)
      const uv = pane.attributes.uv
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) + (side > 0 ? 1 : 0)) / 2, (uv.getY(i) + row) / 3)
      }
      const mesh = new T.Mesh(pane, glass)
      mesh.position.set(centre, (row - 1) * pitch, .049)
      frame.add(mesh)
    }
  }
  box(frame, [0, -.373, .046], [.76, .018, .062], timber)
}
