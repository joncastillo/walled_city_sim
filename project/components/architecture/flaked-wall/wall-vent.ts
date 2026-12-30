import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { aged } from '../../../materials/oxidation'
import { timber } from './door-post'

// P34 bay, in metres. Keep the frame clear of the lifted paint and the paper below the sill.
export function wallVent(wall: T.Object3D, seed: number) {
  const vent = new T.Group()
  vent.position.set(-.3, .57, 0)
  wall.add(vent)

  const block = (m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 1, .0012), m)
    mesh.position.set(x, y, z)
    vent.add(mesh)
    return mesh
  }
  // Grain runs up the long axis. Turn the stock for rails and blades.
  const wood = (offset: number, tint: string) => {
    const map = timber(seed + offset, 768)
    return new T.MeshStandardMaterial({ map, color: new T.Color(tint).multiplyScalar(2.4),
      bumpMap: map, bumpScale: .32, roughness: .73 })
  }
  const upright = wood(0, '#a4aca1'), rail = wood(1, '#a9afa6')
  const blades = [wood(2, '#eee4cc'), wood(3, '#d8d3bc'), wood(4, '#e5ddc6')]
  const iron = aged('#564537'), tin = aged('#765b45')
  const pane = new T.MeshStandardMaterial({ color: '#45483f', roughness: .36 })
  const shadow = new T.MeshStandardMaterial({ color: '#161612', roughness: .97 })

  // Three 18 mm stiles. Leave a fine joint either end of each crosspiece.
  for (const x of [-.138, 0, .138]) block(upright, .018, .27, .056, x, 0, .04)
  for (const side of [-1, 1]) {
    const x = side * .069
    for (const y of [-.126, .01, .126]) {
      block(rail, .018, .1194, .055, x, y, .0395).rotation.z = Math.PI / 2
    }
    // Two separate lights per side. The bars sit in front of the tilted blades
    // and stop at the rails. Even at full tilt the blade front stays behind z=.046.
    for (const upper of [false, true]) {
      const bottom = upper ? .019 : -.117, top = upper ? .117 : .001
      const y = (bottom + top) / 2, height = top - bottom - .0006
      block(upper && side < 0 ? pane : shadow, .119, height, .004, x, y, .014)
      for (const dx of [-.032, .032]) {
        const bar = new T.Mesh(new T.CylinderGeometry(.0036, .0036, height, 10), iron)
        bar.position.set(x + dx, y, .054)
        vent.add(bar)
      }
      for (let i = 0; i < 3; i++) {
        const tilt = .66 + side * .025 + i * .022
        const blade = block(blades[(i + (side > 0 ? 1 : 0)) % 3], .028, .119, .006, x, y + (i - 1) * height / 3, .033)
        blade.rotation.set(-tilt, 0, Math.PI / 2)
      }
    }
  }

  // Recess the heads just inside the stiles' width. Rust collects in the slot.
  const head = new T.CylinderGeometry(.0034, .0037, .0014, 10)
  for (const x of [-.138, 0, .138]) for (const y of [-.126, .01, .126]) {
    const screw = new T.Mesh(head, iron)
    screw.rotation.x = Math.PI / 2
    screw.position.set(x, y, .0688)
    vent.add(screw)
    block(shadow, .005, .0007, .0003, x, y, .0698).rotation.z = x * 31 + y * 13
  }

  // A folded sheet, with a downturned drip clear of the head rail.
  // Draw its section in depth and height, then run it across the opening.
  const section = new T.Shape()
  section.moveTo(.011, .154)
  section.lineTo(.119, .122)
  section.lineTo(.119, .111)
  section.lineTo(.117, .111)
  section.lineTo(.117, .1205)
  section.lineTo(.011, .152)
  section.closePath()
  const hood = new T.ExtrudeGeometry(section, { depth: .34, bevelEnabled: false })
  hood.translate(0, 0, -.17).rotateY(-Math.PI / 2)
  vent.add(new T.Mesh(hood, tin))
  for (const side of [-1, 1]) {
    // A pair of tapered cheeks under the slope, outside the stiles.
    const cheek = new T.Shape()
    cheek.moveTo(.012, .1512)
    cheek.lineTo(.108, .1227)
    cheek.lineTo(.012, .082)
    cheek.closePath()
    const brace = new T.ExtrudeGeometry(cheek, { depth: .003, bevelEnabled: false })
    brace.translate(0, 0, -.0015).rotateY(-Math.PI / 2)
    const mesh = new T.Mesh(brace, tin)
    mesh.position.x = side * .155
    vent.add(mesh)
  }
  block(wood(5, '#f0e4ca'), .02, .32, .077, 0, -.1454, .0505).rotation.z = Math.PI / 2
}
