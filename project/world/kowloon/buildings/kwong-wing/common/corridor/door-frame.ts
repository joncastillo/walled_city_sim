import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { sawnTimber } from '../../../../../../materials/service-finishes'

// Inferred section in mm from the passage plaster and the clear opening.
// Cut the stop, quirk and round bead in the same stock, including the head.
type Point = [number, number]
const section: Point[] = [
  [-17, 0], [31, 0], [32.5, .5], [33, 2], [33, 11], [34, 12],
  [117, 12], [119, 13], [120, 15], [120, 47], [118, 49.5],
  [-18, 49.5], [-20, 47.5], [-20, 42], [-18, 41], [-18, 39.5],
  [-21, 39.5], [-23.5, 38.8], [-25.3, 37], [-26, 34.5], [-25.3, 32],
  [-23.5, 30.2], [-21, 29.5], [-18, 29.5], [-18, 28], [-20, 27],
  [-20, 3], [-19.2, .9],
]
const cap: Point[] = [
  [-.6, 50], [-.6, 70], [-2.6, 72], [-22, 72], [-24, 70],
  [-24, 67], [-26.8, 65], [-28, 62], [-27.2, 59], [-25, 57],
  [-21, 56], [-20, 55], [-20, 51], [-19, 50],
]

// Rubbed varnish over sawn grain. Fine splits follow the fibres.
function varnish() {
  const grain = sawnTimber('#936848').map!
  const map = canvasMap(1024, 384, c => {
    const r = random(12091)
    c.fillStyle = '#744b35'
    c.fillRect(0, 0, 1024, 384)
    c.globalAlpha = .48
    c.drawImage(grain.image, 0, 0, 1024, 384)
    c.globalAlpha = 1
    for (let i = 0; i < 3000; i++) {
      const x = r() * 1024, y = r() * 384, length = 1 + 95 * r() ** 4
      c.strokeStyle = i % 3 ? 'rgba(41,20,9,.28)' : 'rgba(238,185,120,.32)'
      c.lineWidth = .25 + r() * .85
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y + r() * 1.8 - .9)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .32, roughnessMap: map, roughness: .95, vertexColors: true,
  })
}

function moulding(profile: Point[], length: number, offset: number, side = 0) {
  const points = profile.map(([x, y]) => new T.Vector2(x, side ? -side * y : y))
  const shape = new T.Shape(points)
  const geometry = new T.ExtrudeGeometry(shape, {
    depth: length, steps: side ? 24 : 1, bevelEnabled: false,
  })
  const { position, normal, uv } = geometry.attributes
  const colour = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  // Unroll the section so grain follows each length and wraps around the bead.
  const run = [0]
  for (let i = 1; i < points.length; i++) run.push(run[i - 1] + points[i].distanceTo(points[i - 1]))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = Math.abs(position.getY(i)), along = position.getZ(i)
    // A mitre follows the rebate all the way through. Leave half a mm at the joint.
    let cut = along
    if (side && along === length) cut += y
    if (!side && profile === section) cut += (along ? -1 : 1) * (49.5 - y)
    position.setZ(i, cut)
    const end = Math.abs(normal.getZ(i)) > .9
    const index = profile.findIndex(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < .001)
    if (end) uv.setXY(i, x / 250, y / 250)
    else {
      const closing = index === 0 && (profile === cap ? normal.getY(i) !== 0 : normal.getX(i) !== 0)
      const width = closing ? run[run.length - 1] + points[0].distanceTo(points[points.length - 1]) : run[index]
      uv.setXY(i, cut / 875 + offset, width / 225 + offset)
    }

    const groove = x === -18 && y >= 28 && y <= 41
    const edge = x < -23 || y < 3 && (x < -16 || x > 30)
    const damp = side ? Math.exp(-along / 105) : 0
    const rub = side && edge ? Math.exp(-(((along - 1040) / 185) ** 2)) : 0
    const shade = (groove ? .48 : end ? .64 : edge ? 1.18 : 1) * (1 - .52 * damp)
    colour.setXYZ(i, shade + .55 * rub, shade + .37 * rub, shade + .22 * rub)
  }
  geometry.computeVertexNormals()
  geometry.setAttribute('color', colour)
  return geometry.scale(.001, .001, .001)
}

// Preview from wingHall1. Origin at the underside of the head, facing -X.
export function doorFrame1A() {
  const frame = new T.Group()
  frame.name = '1A / Door frame'
  const wood = varnish()
  for (const side of [-1, 1]) {
    const post = new T.Mesh(moulding(section, 2048.5, side * .24, side), wood)
    post.rotation.x = -Math.PI / 2
    post.position.set(0, -2.049, side * .42)
    frame.add(post)
  }
  const head = new T.Mesh(moulding(section, 939, .13), wood)
  head.position.z = -.4695
  const crown = new T.Mesh(moulding(cap, 980, .73), wood)
  crown.position.z = -.49
  frame.add(head, crown)
  return frame
}
