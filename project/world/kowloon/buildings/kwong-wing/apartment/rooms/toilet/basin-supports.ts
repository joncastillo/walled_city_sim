import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { soft, turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { aged } from '../../../../../../../materials/oxidation'

// Provisional casting for 1A. Draw the side in mm from the wall and floor.
// The shoe and flared root are part of the stay, with no buried rod ends.
function casting() {
  const side = new T.Shape()
  side.moveTo(-9, 528)
  side.quadraticCurveTo(-18, 531, -24, 539)
  side.lineTo(-141, 676)
  side.quadraticCurveTo(-151, 688, -161, 691)
  side.quadraticCurveTo(-166, 692, -166, 697)
  side.lineTo(-166, 701.5)
  side.lineTo(-114, 701.5)
  side.lineTo(-114, 696)
  side.quadraticCurveTo(-114, 693, -118, 692)
  side.quadraticCurveTo(-133, 689, -122, 676)
  side.lineTo(-23, 561)
  side.quadraticCurveTo(-18, 555, -9, 554)
  side.closePath()
  const geo = new T.ExtrudeGeometry(side, {
    depth: 14, bevelSize: 1, bevelThickness: 1, bevelSegments: 3, curveSegments: 6,
  })
  geo.translate(0, 0, -7)
  // Oblique projection carries the mottling around the narrow bevels.
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    uv.setXY(i, (180 + x + .7 * z) / 192, (y - 512 + .35 * z) / 200)
  }
  return geo.scale(.001, .001, .001)
}

function ironFinish() {
  const map = canvasMap(256, 256, c => {
    const r = random(541)
    const paint = c.createLinearGradient(0, 0, 0, 256)
    paint.addColorStop(0, '#533828')
    paint.addColorStop(.13, '#79705e')
    paint.addColorStop(.7, '#898273')
    paint.addColorStop(1, '#54402e')
    c.fillStyle = paint
    c.fillRect(0, 0, 256, 256)
    // Concentrate broken oxide patches under the wet seat and at the wall.
    for (let i = 0; i < 95; i++) {
      const x = r() * 256, y = r() * 256
      const damp = y < 42 || y > 208
      for (let j = 0; j < 32; j++) {
        c.fillStyle = damp ? '#8c421e53' : '#49382a20'
        c.fillRect(x + (r() - r()) * 12, y + (r() - r()) * 9, r() * 4, r() * 3)
      }
    }
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? '#f6e8c639' : '#291c1550'
      c.fillRect(r() * 256, r() * 256, 1.3, 1)
    }
  })
  return new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: .00018, specular: '#443c32', shininess: 16 })
}

// Wall face, floor and waste centre in metres. View from the 1A toilet door.
export function basinSupports(g: T.Group, wall: number, floor: number, centre: number) {
  const stay = casting(), iron = ironFinish()
  const plate = aged('#756c59'), bolt = aged('#938773'), washer = aged('#5d4837')
  for (const side of [-1, 1]) {
    const z = centre + side * .055
    const arm = new T.Mesh(stay, iron)
    arm.name = 'Basin support shoe and stay'
    arm.position.set(wall, floor, z)
    g.add(arm)
    // Leave 7 mm beside the waste flange and 0.5 mm behind the plate.
    soft(g, 'Basin stay wall plate', [wall - .004, floor + .541, z], [.007, .084, .032], .003, plate)
    for (const h of [.512, .57]) {
      const ring = turned(g, 'Stay washer', [wall - .0077, floor + h, z], [
        [0, 0], [.008, 0], [.008, .0013], [.0076, .0017], [0, .0017],
      ], washer, 20)
      const head = turned(g, 'Stay bolt', [wall - .0095, floor + h, z], [
        [0, 0], [.006, 0], [.006, .004], [.005, .005], [0, .005],
      ], bolt, 6)
      ring.rotation.z = head.rotation.z = Math.PI / 2
      head.rotateY(side * h * 7)
    }
  }
}
