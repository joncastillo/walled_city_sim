import * as T from 'three'
import { random, rod } from '../../../../../../../../engine/objects'
import { metal } from '../../../../../../../components/household/fittings'
import { chipped, scuffs, softBox } from '../../../../../../../components/household/worn-kit'
import { canvasMap } from '../../../../../../../materials/canvas-map'

const axis = -.046

// Keep the shared lamp switch. The phosphor is duller near the electrodes,
// especially at one end, and a little dust settles on the upper arc.
function phosphor(tube: T.MeshBasicMaterial) {
  const map = canvasMap(64, 512, c => {
    const fade = c.createLinearGradient(0, 0, 0, 512)
    fade.addColorStop(0, '#716859')
    fade.addColorStop(.018, '#aaa595')
    fade.addColorStop(.065, '#faf8ef')
    fade.addColorStop(.95, '#fffef6')
    fade.addColorStop(.99, '#d2cdbd')
    fade.addColorStop(1, '#918a7d')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 512)
    const r = random(108)
    for (let x = 0; x < 64; x++) {
      const up = -Math.cos(2 * Math.PI * (x + .5) / 64)
      c.fillStyle = 'rgba(65,49,29,' + (.045 + .16 * Math.max(0, up) ** 2) + ')'
      c.fillRect(x, 0, 1, 512)
      for (let i = 0; i < 24; i++) {
        c.fillStyle = up > 0 ? '#52462e20' : '#75644909'
        c.fillRect(x, r() * 512, 1, 1)
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    color: '#abaeaa', map, roughness: .23,
    emissive: tube.color, emissiveMap: map, emissiveIntensity: .62,
    userData: { lamp: true },
  })
}

// A single moulded holder with a round toe below the tube centre.
function holderShape() {
  const s = new T.Shape()
  s.moveTo(-.017, .021)
  s.lineTo(.017, .021)
  s.lineTo(.017, 0)
  s.absarc(0, 0, .017, 0, -Math.PI, true)
  s.closePath()
  const body = new T.ExtrudeGeometry(s, {
    depth: .022, bevelThickness: .001, bevelSize: .001, bevelSegments: 3, curveSegments: 10,
  })
  const uv = body.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 18)
  return body
}

// Estimated 1A fitting in metres. Ceiling at zero, length along local Z.
export function flatATube(tube: T.MeshBasicMaterial) {
  const g = new T.Group()
  g.name = '1A fluorescent batten'
  const shell = new T.MeshStandardMaterial({ color: '#e4dec9', map: scuffs(), roughness: .42, metalness: .16 })
  const edge = chipped('#b9b29b')
  softBox(g, [0, -.0105, 0], [.065, .019, .797], shell, .002, .18)
  softBox(g, [0, -.022, 0], [.072, .0036, .8], shell, .001, .16)

  for (const side of [-1, 1]) {
    softBox(g, [side * .034, -.026, 0], [.003, .004, .795], edge, .001, .12)
  }
  fitTube(g, tube, .8, edge)
  return g
}

// Keep the end hardware full size on shorter battens. Cover underside at -23.8 mm.
export function fitTube(g: T.Group, tube: T.MeshBasicMaterial, length: number, edge: T.Material) {
  const ceramic = new T.MeshStandardMaterial({ color: '#d8cba8', map: scuffs(), roughness: .29 })
  const steel = metal('#908a7c')
  const inset = .4 - length / 2
  const glassEnd = .357 - inset
  const glass = new T.Mesh(new T.CylinderGeometry(.013, .013, glassEnd * 2, 32, 1, true), phosphor(tube))
  glass.rotation.x = Math.PI / 2
  glass.position.y = axis
  g.add(glass)

  // Turn the crimp and shoulder in one piece. Leave a hairline at the socket.
  const collar = new T.LatheGeometry([
    [0, .3571], [.013, .3571], [.0137, .3576], [.0137, .359], [.0133, .3595],
    [.0133, .366], [.013, .3666], [.0133, .3672], [.0133, .369], [.012, .3705], [0, .3705],
  ].map(([r, z]) => new T.Vector2(r, z - inset)), 32)
  const holder = holderShape()
  for (const side of [-1, 1]) {
    const cap = new T.Mesh(collar, steel)
    cap.rotation.x = side * Math.PI / 2
    cap.position.y = axis
    g.add(cap)
    const socket = new T.Mesh(holder, ceramic)
    socket.rotation.y = side < 0 ? Math.PI : 0
    socket.position.set(0, axis, side * (.375 - inset))
    g.add(socket)
    rod(g, [0, axis, side * (.3707 - inset)], [0, axis, side * (.3738 - inset)], .0145, edge, 24)
    for (const x of [-.025, .025]) {
      const z = side * (.381 - inset)
      rod(g, [x, -.024, z], [x, -.025, z], .0046, steel, 20)
      rod(g, [x, -.0252, z], [x, -.0274, z], .0033, edge, 6)
    }
  }
}
