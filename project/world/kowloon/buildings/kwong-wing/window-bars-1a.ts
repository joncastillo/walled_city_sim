// 1A street window, in metres from the inside face of the sill.
// Keep the existing spacing. The collars and rivet profiles are inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

function ironFinish() {
  const r = random(178)
  // One turn of a 22 mm bar, by 36 cm along it. Break up the paint with
  // clusters of pits and smaller flecks of exposed oxide.
  const map = canvasMap(192, 1000, c => {
    c.scale(2, 2)
    c.fillStyle = '#544b41'
    c.fillRect(0, 0, 96, 500)
    for (let i = 0; i < 360; i++) {
      const x = r() * 96, y = r() * 500, size = 1 + 7 * r() ** 4
      c.fillStyle = i % 3 ? '#241b1470' : '#ac592ba0'
      for (let j = 0; j < 20; j++) {
        c.beginPath()
        c.ellipse(x + r() * size, y + r() * size * 1.6, .2 + r(), .3 + r() * 1.3, r() * Math.PI, 0, Math.PI * 2)
        c.fill()
      }
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#ead9a922' : '#21191050'
      c.fillRect(r() * 96, r() * 500, 1, 1 + r() ** 8 * 6)
    }
  })
  return new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .0006, roughness: .72, metalness: .32, vertexColors: true,
  })
}

function picket(height: number, ties: number[], index: number) {
  const r = random(814 + index)
  const profile: T.Vector2[] = []
  function ring(y: number, radius: number) {
    profile.push(new T.Vector2(radius, y))
  }
  // Turn the socket and shaft as one skin, including the return under the lip.
  ring(.0006, 0)
  ring(.0006, .015)
  ring(.003, .016)
  ring(.015, .016)
  ring(.017, .014)
  ring(.018, .011)
  ring(.035 + r() * .04, .011)
  for (const y of ties) {
    ring(y - .032, .011)
    ring(y - .012, .011)
    ring(y - .009, .015)
    ring(y + .009, .015)
    ring(y + .012, .011)
    ring(y + .023, .011)
    if (y === ties[0]) for (const t of [.25, .5, .75]) ring(y + t * (ties[1] - y), .011)
  }
  ring(height - .014, .011)
  ring(height - .012, .015)
  ring(height - .0006, .015)
  ring(height - .0006, 0)

  const geometry = new T.LatheGeometry(profile, 16)
  const { position, uv } = geometry.attributes
  const colors = [], offset = r(), bow = (r() - .5) * .007
  const wear = .5 + r() * .5
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    // Flatten the lane side of each collar against the back of the strap.
    if (ties.some(t => Math.abs(t - y) < .012))
      position.setX(i, Math.min(.013, position.getX(i)))
    if (y > ties[0] && y < ties[1])
      position.setZ(i, position.getZ(i) + bow * Math.sin(Math.PI * (y - ties[0]) / (ties[1] - ties[0])))
    uv.setXY(i, uv.getX(i) + offset, y / .36 + offset)
    const damp = Math.max(0, 1 - y / .09)
    const joint = ties.some(t => Math.abs(t - y) < .013)
    const rust = wear * (joint ? .65 : damp) * (.7 + .3 * Math.cos(3 * uv.getX(i) * Math.PI * 2))
    colors.push(1 + rust, 1 - rust * .4, 1 - rust * .65)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  // Average the two normals along the UV seam.
  const normals = geometry.attributes.normal
  for (let i = 0; i < profile.length; i++) {
    const end = i + position.count - profile.length
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(end, n.x, n.y, n.z)
  }
  return geometry
}

export function windowBars1A(group: T.Group, width: number, height: number, transom: number) {
  const iron = ironFinish(), ties = [.17, transom]
  const head = new T.LatheGeometry([
    new T.Vector2(.009, 0), new T.Vector2(.009, .0015),
    new T.Vector2(.006, .004), new T.Vector2(0, .005),
  ], 12)
  head.rotateZ(-Math.PI / 2)
  const { position, uv } = head.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 + position.getZ(i) / .069, .5 + position.getY(i) / .36)
  const rivet = iron.clone()
  rivet.vertexColors = false
  rivet.color.setRGB(1.6, 1.5, 1.4)
  rivet.metalness = .55
  rivet.roughness = .56
  for (const y of ties) {
    const strap = new RoundedBoxGeometry(.012, .024, width - .0012, 2, .0015)
    const { position, uv } = strap.attributes
    const colors = []
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), h = position.getY(i), z = position.getZ(i)
      uv.setXY(i, (h + x) / .069, (z + x) / .36 + y)
      const edge = h > .011 ? 1.35 : 1
      colors.push(edge, edge * (y < .2 ? .8 : 1), edge * (y < .2 ? .67 : 1))
    }
    strap.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const rail = new T.Mesh(strap, iron)
    rail.position.set(.0924, y, 0)
    group.add(rail)
  }
  for (let i = 0; i < 8; i++) {
    const z = width * ((i + .5) / 8 - .5)
    const bar = new T.Mesh(picket(height, ties, i), iron)
    bar.position.set(.073, 0, z)
    group.add(bar)
    if (i === 0 || i === 7) for (const y of ties) {
      const pin = new T.Mesh(head, rivet)
      pin.position.set(.0987, y, z)
      group.add(pin)
    }
  }
}
