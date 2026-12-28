import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { metal } from '../../../../../../../components/household/fittings'
import { vesselFinish } from '../../../../../../../components/plumbing/wash-fittings/index'
import { canvasMap } from '../../../../../../../materials/canvas-map'

const edge = .032
const segments = 64
const clearance = .00004

// Use the rolledBasin section up to the drain seat. Its usual centre is
// solid. Leave the throat visible through the slots in 1A.
export function drainedBasin(g: T.Group, x: number, y: number, z: number) {
  const base = y - .133
  function fit(name: string, geometry: T.BufferGeometry, finish: T.Material, height = 0) {
    const mesh = new T.Mesh(geometry, finish)
    mesh.name = name
    mesh.position.set(x, base + height, z)
    g.add(mesh)
  }
  function spin(section: [number, number][]) {
    return new T.LatheGeometry(section.map(([r, h]) => new T.Vector2(r, h)), segments)
  }
  const bowl = spin([
    [.029, -.144], [.082, -.141], [.108, -.13], [.126, -.112], [.138, -.058],
    [.143, 0], [.164, 0], [.17, .005], [.17, .01], [.165, .014],
    [.141, .014], [.134, .011], [.13, .002], [.122, -.076], [.112, -.105],
    [.098, -.116], [.08, -.122], [edge, -.13],
  ])
  // Keep the same material bands as the full 20-point section.
  const uv = bowl.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 17 / 19)
  fit('Rolled basin and rim', bowl, vesselFinish(true), .133)

  // An open sleeve meets the underside and clears the start of the trap.
  fit('Waste collar', spin([
    [.0245, -.012], [.0245, -.034], [.028, -.034], [.029, -.033], [.029, -.011],
  ]), metal('#888c86'))

  const steel = scouredSteel()
  const lip = spin([
    [edge, .003], [.0314, .0028], [.0309, .003], [.0306, .00365],
    [.03, .00395], [.025, .00425], [.024, .0041], [.023, .0036],
    [.0216, .0022], [.0209, .0012], [.0209, 0], [.0197, 0],
  ])
  fit('Strainer flange', planarUV(lip), steel)
  fit('Waste throat', spin([
    [.0197, 0], [.0197, -.002], [.018, -.006], [.016, -.0108], [0, -.0108],
  ]), new T.MeshPhongMaterial({ color: '#191914', specular: '#080805' }))

  const plate = new T.Shape()
  plate.absarc(0, 0, .02045, 0, Math.PI * 2, false)
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    const slot = new T.Path()
    slot.absellipse(.014 * Math.cos(angle), .014 * Math.sin(angle), .005, .0033, 0, Math.PI * 2, true, angle)
    plate.holes.push(slot)
  }
  const bevel = .00018
  const grate = new T.ExtrudeGeometry(plate, {
    depth: .0011, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12,
  })
  grate.rotateX(-Math.PI / 2)
  fit('Pierced waste plate', planarUV(grate), steel, bevel + clearance)

  const top = clearance + .0011 + 2 * bevel
  fit('Brass screw seat', spin([
    [.0048, 0], [.0048, .00045], [.00455, .0007], [0, .0007],
  ]), metal('#695635'), top)
  // Two rounded halves leave a driver slot down to the tarnished seat.
  const brass = metal('#a78b52')
  for (const side of [0, Math.PI]) {
    const cap = new T.Shape()
    cap.absarc(0, 0, .0043, .16, Math.PI - .16, false)
    cap.closePath()
    const half = new T.ExtrudeGeometry(cap, {
      depth: .00065, bevelSize: .00019, bevelThickness: .00019, bevelSegments: 2,
    })
    half.rotateX(-Math.PI / 2).rotateY(side + .48)
    fit('Slotted screw head', planarUV(half), brass, top + .0007 + .00019 + clearance)
  }
}

function planarUV(geometry: T.BufferGeometry) {
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / (2 * edge), .5 - position.getZ(i) / (2 * edge))
  }
  return geometry
}

function scouredSteel() {
  const rand = random(117)
  const map = canvasMap(512, 512, c => {
    c.translate(256, 256)
    const tone = c.createRadialGradient(0, 0, 0, 0, 0, 256)
    const bands: [number, string][] = [
      [0, '#524936'], [.15, '#655a45'], [.2, '#89877b'], [.45, '#969994'],
      [.73, '#747974'], [.815, '#474439'], [.87, '#737974'], [.94, '#adb0a9'],
      [.966, '#86867a'], [.99, '#4a4030'], [1, '#575244'],
    ]
    for (const [at, color] of bands) tone.addColorStop(at, color)
    c.fillStyle = tone
    c.fillRect(-256, -256, 512, 512)
    for (let i = 0; i < 3100; i++) {
      const a = rand() * Math.PI * 2
      c.beginPath()
      c.arc(rand() * 12 - 6, rand() * 12 - 6, 35 + rand() * 214, a, a + rand() ** 3 * .94)
      c.strokeStyle = i % 2 ? '#f7ffff27' : '#271b101f'
      c.lineWidth = .3 + rand() * .7
      c.stroke()
    }
    // Scale collects in the two joints where the scourer misses.
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2
      const r = rand() < .5 ? 168 : 250
      for (let j = 0; j < 20; j++) {
        c.fillStyle = j % 3 ? '#633a1650' : '#eedcb749'
        const radius = r - rand() ** 2 * 11
        const angle = a + rand() * .08
        c.fillRect(radius * Math.cos(angle), radius * Math.sin(angle), 1 + rand() * 2, 1 + rand())
      }
    }
  })
  return new T.MeshPhongMaterial({ map, specularMap: map, specular: '#b9bcb7', shininess: 46 })
}
