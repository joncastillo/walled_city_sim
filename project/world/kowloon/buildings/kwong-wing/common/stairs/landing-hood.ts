import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { scan } from '../../../../../../materials/scans'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { landingHood } from '../../plan'

// The thin hood over the top rail is held up by the slanted strip
// visible against the mesh. Its depth and fixings are inferred.
export function topHood(g: T.Group, head: number, transom: number) {
  const finish = canvasMap(512, 512, c => {
    const rand = random(3789)
    c.fillStyle = '#cdcfc8'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 790; i++) {
      const x = rand() * 512, y = rand() * 512, r = 2 + rand() ** 3 * 30
      const spot = c.createRadialGradient(x, y, 0, x, y, r)
      spot.addColorStop(0, i % 2 ? '#58493927' : '#fffde967')
      spot.addColorStop(1, '#9f968400')
      c.fillStyle = spot
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 5600; i++) {
      const x = rand() * 512, y = rand() * 512
      c.fillStyle = i % 4 ? '#fffce95a' : '#4932208c'
      c.fillRect(x, y, 1 + rand() ** 3 * 3, .4 + rand() ** 3 * 1.3)
    }
    // The sheet uses the middle of the map. Water collects at the return.
    for (let i = 0; i < 370; i++) {
      const x = rand() * 512, y = 320 - rand() ** 3 * 6
      c.fillStyle = i % 4 ? '#573a214f' : '#f6eed493'
      c.fillRect(x, y, .3 + rand() ** 3 * 6, .3 + rand())
    }
    for (const y of [48, 464]) {
      const x = y === 48 ? 255 : 259
      const rust = c.createRadialGradient(x, y, 6, x - 2, y + 3, y === 48 ? 25 : 16)
      rust.addColorStop(0, '#592d13f2')
      rust.addColorStop(.5, '#82421198')
      rust.addColorStop(1, '#64382100')
      c.fillStyle = rust
      c.fillRect(x - 28, y - 24, 56, 56)
      for (let i = 0; i < 42; i++) {
        c.fillStyle = '#5c32151e'
        c.fillRect(x - 10 + rand() * 20, y, 1 + rand() * 3, rand() ** 2 * (y === 48 ? 90 : 24))
      }
    }
  })
  const zinc = new T.MeshStandardMaterial({
    ...scan('rusty_metal_02', finish), color: '#b3bab7', roughness: .84, metalness: .36,
    normalScale: new T.Vector2(.39, .39),
  })
  foldedSheet(g, head, zinc)
  support(g, head, transom, zinc)
}

function foldedSheet(g: T.Group, head: number, zinc: T.Material) {
  const { width, depth } = landingHood
  // Section in depth and height. Bend 2 mm stock around a 1 mm inside radius.
  const section = new T.Shape()
  const back = .0003, bend = depth - .003
  section.moveTo(back, .0023)
  section.lineTo(bend, .0023)
  section.absarc(bend, -.0007, .003, Math.PI / 2, 0, true)
  section.lineTo(depth, -.016)
  section.absarc(bend, -.016, .003, 0, -Math.PI / 2, true)
  section.lineTo(depth - .011, -.019)
  section.lineTo(depth - .011, -.017)
  section.lineTo(bend, -.017)
  section.absarc(bend, -.016, .001, -Math.PI / 2, 0, false)
  section.lineTo(depth - .002, -.0007)
  section.absarc(bend, -.0007, .001, 0, Math.PI / 2, false)
  section.lineTo(back, .0003)
  const sheet = new T.ExtrudeGeometry(section, { depth: width, bevelEnabled: false, curveSegments: 3 })
  const { position, uv, normal } = sheet.attributes
  for (let i = 0; i < position.count; i++) {
    const z = position.getX(i), y = position.getY(i)
    const run = y < -.016 ? .016 + depth - z : z - depth - y
    const u = normal.getZ(i) ? z : position.getZ(i)
    uv.setXY(i, u / width, 1 - 310 / 512 - (normal.getZ(i) ? -y : run) / width)
  }
  sheet.rotateY(-Math.PI / 2)
  const hood = new T.Mesh(sheet, zinc)
  hood.position.set(width / 2, head, 0)
  g.add(hood)
}

function support(g: T.Group, head: number, transom: number, zinc: T.Material) {
  // Each end has a flat 14 mm seat just clear of the rail or drip edge.
  const foot = new T.Vector3(-.248, transom + .016, .0518)
  const top = new T.Vector3(-.298, head - .0155, landingHood.depth + .0018)
  const rise = top.y - foot.y
  const tab = .014, thickness = .003
  const strip = new T.BoxGeometry(.031, 3, thickness, 1, 3, 1)
  const { position, uv, normal } = strip.attributes
  const scale = 416 / (512 * (rise + tab))
  for (let i = 0; i < position.count; i++) {
    // Remap the four rows of one solid strip to the cuts and fold lines.
    const row = position.getY(i)
    const anchor = row > 0 ? top : foot
    const y = anchor.y + (Math.abs(row) - .5) * Math.sign(row) * tab
    const x = position.getX(i), z = position.getZ(i)
    const across = normal.getX(i) ? z : x
    const along = normal.getY(i) ? z : 0
    uv.setXY(i, .5 + across * scale, 48 / 512 + (y - foot.y + tab / 2 + along) * scale)
    position.setXYZ(i, x + anchor.x, y, z + anchor.z)
  }
  strip.computeVertexNormals()
  g.add(new T.Mesh(strip, zinc))

  const washer = new T.MeshStandardMaterial({ color: '#694733', metalness: .46, roughness: .78 })
  const steel = new T.MeshStandardMaterial({ color: '#918575', metalness: .62, roughness: .54 })
  for (const p of [foot, top]) {
    const y = p.y + (p === foot ? -1 : 1) * tab / 2
    const z = p.z + thickness / 2 + .0001
    const ring = new T.Mesh(new T.CylinderGeometry(.0058, .006, .001, 16), washer)
    ring.rotation.x = Math.PI / 2
    ring.position.set(p.x, y, z + .0005)
    // A bevel catches the light on the exposed corners of the hex head.
    const hex = new T.CylinderGeometry(.0043, .0043, .003, 6, 2)
    const rim = hex.attributes.position
    for (let i = 0; i < rim.count; i++) {
      if (rim.getY(i) > 0) rim.setXYZ(i, rim.getX(i) * .84, rim.getY(i), rim.getZ(i) * .84)
      else if (rim.getY(i) === 0) rim.setY(i, .0009)
    }
    const bolt = new T.Mesh(hex.toNonIndexed(), steel)
    bolt.geometry.computeVertexNormals()
    bolt.rotation.set(Math.PI / 2, p === foot ? .21 : .72, 0)
    bolt.position.set(p.x, y, z + .0026)
    g.add(ring, bolt)
  }
}
