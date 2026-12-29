import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { partFinishes } from '.'

// Board coordinates in metres. Work in millimetres inside each assembly.
function assembly(parent: T.Group, x: number, y: number, z: number, scale = 1) {
  const g = new T.Group()
  g.position.set(x, y + .00005, z)
  g.scale.setScalar(scale * .001)
  parent.add(g)
  return g
}

// Folded shield with a punched opening. The two halves of the adjuster
// stand above a darker slot floor, below the rolled edge of the hole.
export function coilCan(parent: T.Group, x: number, y: number, z: number, color: string) {
  const g = assembly(parent, x, y, z)
  const shell = new T.Shape()
  shell.moveTo(-5, -5)
  shell.lineTo(5, -5)
  shell.lineTo(5, 5)
  shell.lineTo(-5, 5)
  shell.closePath()
  const bore = new T.Path()
  bore.absarc(0, 0, 3.4, 0, Math.PI * 2, true)
  shell.holes.push(bore)
  const metal = shopFinish('tinplate', .39, .72, '#bfc1b8', .12)
  const shield = new T.ExtrudeGeometry(shell, {
    depth: 11.1, bevelSize: .24, bevelThickness: .24, bevelSegments: 2, curveSegments: 10,
  })
  shield.rotateX(-Math.PI / 2).translate(0, 1.24, 0)
  g.add(new T.Mesh(shield, metal))
  const base = new T.Mesh(new RoundedBoxGeometry(10, .94, 10, 1, .16), partFinishes().mica)
  base.position.y = .47
  g.add(base)
  rod(g, [0, 1, 0], [0, 10.95, 0], 3.06, '#211d19', 20)

  const half = new T.Shape()
  const angle = Math.asin(.42 / 2.85)
  half.absarc(0, 0, 2.85, angle, Math.PI - angle, false)
  half.closePath()
  const cut = new T.ExtrudeGeometry(half, {
    depth: .82, bevelSize: .06, bevelThickness: .06, bevelSegments: 1, curveSegments: 8,
  })
  cut.rotateX(-Math.PI / 2)
  const paint = new T.MeshStandardMaterial({ color, roughness: .54 })
  for (const turn of [0, Math.PI]) {
    const side = new T.Mesh(cut, paint)
    side.rotation.y = turn + x * 63
    side.position.y = 11.05
    g.add(side)
  }
}

// A stack of punched steel frames around the taped bobbin. Leave a
// narrow window either side and let the winding project fore and aft.
export function transformer(parent: T.Group, x: number, y: number, z: number, scale: number, tape: string) {
  const g = assembly(parent, x, y, z, scale)
  const frame = new T.Shape()
  frame.moveTo(-9.4, .1)
  frame.lineTo(9.4, .1)
  frame.lineTo(9.4, 15.9)
  frame.lineTo(-9.4, 15.9)
  frame.closePath()
  const window = new T.Path()
  window.moveTo(-6.3, 2.4)
  window.lineTo(-6.3, 13.6)
  window.lineTo(6.3, 13.6)
  window.lineTo(6.3, 2.4)
  window.closePath()
  frame.holes.push(window)
  const sheet = new T.ExtrudeGeometry(frame, {
    depth: .64, bevelSize: .08, bevelThickness: .08, bevelSegments: 1,
  })
  const steel = shopFinish('iron', .56, .58, '#737278', .14)
  for (let i = 0; i < 9; i++) {
    const layer = new T.Mesh(sheet, i % 3 === 1 ? partFinishes().plate : steel)
    layer.position.z = (i - 4) * .83 - .32
    g.add(layer)
  }
  const flange = new RoundedBoxGeometry(11.6, .7, 17.4, 1, .22)
  for (const height of [2.98, 13.02]) {
    const lip = new T.Mesh(flange, partFinishes().mica)
    lip.position.y = height
    g.add(lip)
  }
  const wrap = shopFinish('manila', .43, 0, tape, .09)
  const coil = new T.Mesh(new RoundedBoxGeometry(11, 9.22, 16.7, 2, 2), wrap)
  coil.position.y = 8
  g.add(coil)
}
