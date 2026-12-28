import { tarnishedBrass } from './shower-pipe'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { metal, turned } from '../../../../../../../components/household/fittings'
import { tier } from '../../../../../../../../engine/quality'

// The three webs, boss and scalloped grip are a single casting.
// Work in millimetres for the die, then convert the mesh to metres.
function casting(low: boolean) {
  const outline = new T.Shape()
  const count = low ? 40 : 90
  for (let i = 0; i < count; i++) {
    const angle = i * 2 * Math.PI / count
    const radius = 31.5 - 1.8 * Math.cos(5 * angle)
    const x = radius * Math.cos(angle), y = radius * Math.sin(angle)
    if (i === 0) outline.moveTo(x, y)
    else outline.lineTo(x, y)
  }
  outline.closePath()
  for (let i = 0; i < 3; i++) {
    const angle = (2 * i + 1) * Math.PI / 3
    const c = Math.cos(angle), s = Math.sin(angle)
    const point = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c]
    const opening = new T.Path()
    opening.moveTo(...point(8, -5))
    opening.quadraticCurveTo(...point(11, 0), ...point(8, 5))
    opening.lineTo(...point(12.5, 16))
    opening.quadraticCurveTo(...point(14, 20), ...point(17, 17))
    opening.bezierCurveTo(...point(26.5, 8), ...point(26.5, -8), ...point(17, -17))
    opening.quadraticCurveTo(...point(14, -20), ...point(12.5, -16))
    opening.closePath()
    outline.holes.push(opening)
  }
  const die = new T.ExtrudeGeometry(outline, {
    depth: 6, bevelThickness: 2, bevelSize: 1.7, bevelSegments: low ? 2 : 3, curveSegments: low ? 4 : 7,
  })
  die.translate(0, 0, -3)
  const { position, uv } = die.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    // Carry the paint over the rim instead of stretching one row down its side.
    const depth = 5 - position.getZ(i)
    uv.setXY(i, .5 + (x + depth * .64) / 72, .5 + (y + depth * .76) / 72)
  }
  die.deleteAttribute('normal')
  const wheel = mergeVertices(die)
  wheel.scale(.001, .001, .001)
  wheel.computeVertexNormals()
  return wheel
}

export function handwheel(g: T.Group) {
  const low = tier === 'low'
  const wheel = new T.Mesh(casting(low), enamel())
  wheel.rotation.x = -Math.PI / 2
  wheel.name = 'Cast stopcock wheel'
  g.add(wheel)
  const bronze = tarnishedBrass()
  // All axial joins are open rings. Only the end of the retaining nut is capped.
  turned(g, 'Wheel retaining nut', [0, 0, 0], [
    [.008, .005], [.008, .0059], [.007, .0062], [.007, .0086], [.006, .0095], [.004, .0095], [.0036, .0091], [0, .0091],
  ], bronze, 6)
  // Use the same ring divisions on both sides of each joint.
  type Ring = [radius: number, height: number, hex?: boolean]
  function fitting(name: string, rings: Ring[], finish: T.Material) {
    const geometry = new T.LatheGeometry(rings.map(([r, h]) => new T.Vector2(r, h)), 24)
    const { position } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      if (!rings[i % rings.length][2]) continue
      const segment = Math.floor(i / rings.length) % 4
      const scale = Math.cos(Math.PI / 6) / Math.cos((segment - 2) * Math.PI / 12)
      position.setXYZ(i, position.getX(i) * scale, position.getY(i), position.getZ(i) * scale)
    }
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, finish)
    mesh.name = name
    g.add(mesh)
    return mesh
  }
  fitting('Bonnet flats', [
    [.017, -.059], [.019, -.058, true], [.019, -.053, true], [.017, -.052, true], [.014, -.052],
  ], bronze)
  fitting('Gland and spindle', [
    [.014, -.052], [.014, -.051], [.013, -.047], [.012, -.046],
    [.013, -.045, true], [.013, -.038, true], [.011, -.037, true], [.008, -.037],
    [.008, -.036], [.0055, -.0355], [.005, -.035], [.005, -.009], [.008, -.008], [.008, -.005],
  ], bronze)
  const body = fitting('Valve bonnet', [
    [.01, -.07], [.015, -.067], [.018, -.064], [.019, -.062], [.019, -.06], [.017, -.059],
  ], metal('#827f70'))
  // Cope the back edge to the riser's polygonal cross section.
  const { position } = body.geometry.attributes
  const step = 2 * Math.PI / (low ? 8 : 16)
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > -.069) continue
    const z = Math.abs(position.getZ(i))
    const angle = (Math.floor(Math.asin(z / .013) / step) + .5) * step
    const depth = (.013 * Math.cos(step / 2) - z * Math.sin(angle)) / Math.cos(angle)
    position.setY(i, -.083 + depth + (low ? .0006 : .00035))
  }
  body.geometry.computeVertexNormals()
}

let green: T.Material
function enamel() {
  if (green) return green
  const map = canvasMap(256, 256, c => {
    const r = random(819)
    const paint = c.createRadialGradient(128, 128, 18, 128, 128, 124)
    paint.addColorStop(0, '#203a35')
    paint.addColorStop(.26, '#345f58')
    paint.addColorStop(.6, '#294d46')
    paint.addColorStop(.8, '#497369')
    paint.addColorStop(1, '#34574c')
    c.fillStyle = paint
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5500; i++) {
      c.fillStyle = i % 2 ? '#8bc4b235' : '#152d2c45'
      c.fillRect(r() * 256, r() * 256, 1, 1)
    }
    // Short tangential chips around the grip and the retaining nut.
    for (let i = 0; i < 94; i++) {
      const angle = r() * Math.PI * 2
      const radius = i < 12 ? 22 + 6 * r() : 112 - 6.4 * Math.cos(angle * 5) - 21 * r() ** 3
      c.save()
      c.translate(128, 128)
      c.rotate(angle)
      for (let j = 0; j < 8; j++) {
        const x = radius + r() * 2, y = r() * 5
        c.fillStyle = '#abc6ac92'
        c.fillRect(x - .7, y, 1, 1.7)
        c.fillStyle = j % 3 ? '#483526' : '#905f3d'
        c.fillRect(x, y, 1.3, 1.7)
      }
      c.restore()
    }
  })
  green = new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: .00012, specular: '#738c7c', shininess: 18 })
  return green
}
