import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Local X runs along the gate, Z points out. The pressed ribs and fittings
// are provisional. The road notes identify the vehicle type only.
function gate(width: number, offset: number) {
  const profile = new T.Shape()
  profile.moveTo(0, .777)
  profile.lineTo(-.021, .777)
  for (const y of [.875, 1.075]) {
    profile.lineTo(-.021, y - .046)
    profile.lineTo(-.035, y - .031)
    profile.lineTo(-.037, y - .024)
    profile.lineTo(-.037, y + .024)
    profile.lineTo(-.035, y + .031)
    profile.lineTo(-.021, y + .046)
  }
  profile.lineTo(-.021, 1.19)
  profile.lineTo(0, 1.19)
  profile.closePath()
  const panel = new T.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false })
  panel.rotateY(Math.PI / 2).translate(-width / 2, 0, 0)
  // Keep the bottom of the paint map at the sill, including on the returns.
  const { position, uv } = panel.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    uv.setXY(i, offset + (x + z * .6) / 2.85, (position.getY(i) - .773 + z * .09) / .43)
  }
  return panel
}

export function dropSides(truck: T.Group, paint: T.Material, iron: T.Material, steel: T.Material) {
  const straps: T.BufferGeometry[] = [], bright: T.BufferGeometry[] = []
  function fit(width: number, hinges: number[], x: number, z: number, angle: number, offset: number) {
    const place = (part: T.BufferGeometry) => {
      const geometry = part.index ? part.toNonIndexed() : part
      return geometry.rotateY(angle).translate(x, 0, z)
    }
    truck.add(new T.Mesh(place(gate(width, offset)), paint))
    bright.push(place(new RoundedBoxGeometry(width, .03, .05, 1, .005).translate(0, 1.207, .022)))
    straps.push(place(new T.BoxGeometry(width, .041, .03).translate(0, .7545, .026)))
    for (const u of hinges) {
      straps.push(place(new RoundedBoxGeometry(.058, .388, .016, 1, .004).translate(u, .993, .047)))
      // Short outer knuckles on the sill flank the moving central sleeve.
      for (const dx of [-.05, 0, .05]) {
        const sleeve = new T.CylinderGeometry(.021, .021, dx ? .028 : .068, 12)
        straps.push(place(sleeve.rotateZ(Math.PI / 2).translate(u + dx, .776, .064)))
      }
      for (const dx of [-.068, .068]) {
        const end = new T.CylinderGeometry(.014, .014, .006, 10)
        bright.push(place(end.rotateZ(Math.PI / 2).translate(u + dx, .776, .064)))
      }
      for (const y of [.835, 1.147]) {
        const nut = new T.CylinderGeometry(.012, .012, .008, 6)
        bright.push(place(nut.rotateX(Math.PI / 2).translate(u, y, .06)))
      }
    }
  }

  // The wooden deck ends at |z| = .83. Leave clearance for the wheel arch
  // below the sill and for the timber stakes above the rolled top edge.
  fit(2.48, [-1.11, 0, 1.11], -1.3, .832, 0, .48)
  fit(2.48, [-1.11, 0, 1.11], -1.3, -.832, Math.PI, .57)
  fit(1.65, [-.61, .61], -.05, 0, Math.PI / 2, .35)
  for (const side of [-1, 1]) {
    straps.push(new RoundedBoxGeometry(.055, .442, .05, 1, .004).translate(-.03, 1, side * .852))
  }
  truck.add(new T.Mesh(mergeGeometries(straps), iron), new T.Mesh(mergeGeometries(bright), steel))
}
