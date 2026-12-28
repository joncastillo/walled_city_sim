import { redBrush } from './red-brush'
import red from './red-brush.webp'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { soft, turned } from '../../../../../../../components/household/fittings'
import { tier } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'

export function toothbrush(g: T.Group, cx: number, base: number, cz: number, side: number, bay: number) {
  // Lean from the floor of the tumbler to the inside edge of its rolled lip.
  const brush = new T.Group()
  brush.position.set(cx, base + .006, cz + side * .013)
  brush.rotation.x = side * Math.atan(.232)
  g.add(brush)
  const teal = bay === 0 && side > 0
  if (teal) brush.rotation.y = .28
  if (bay === 2) {
    brush.rotation.y = -.3
    if (side < 0) {
      // Lift the tilted end just clear of the enamel floor.
      brush.position.y += .00013
      return redBrush(brush)
    }
  }
  const redB = bay === 1 && side < 0
  if (redB) brush.rotation.y = -.4
  else if (bay === 1) brush.rotation.y = .32
  const map = bay === 0 && side < 0 ? redGrip() : canvasMap(256, 256, c => {
    const scratch = random(208 + bay + side)
    c.fillStyle = side < 0 ? '#934434' : '#266969'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 560; i++) {
      c.fillStyle = i % 4 ? '#e5c79e42' : '#3023155c'
      const x = scratch() * 256
      const y = teal && i < 260 ? 36 + scratch() * 57 : scratch() * 256
      c.fillRect(x, y, .3 + scratch(), 1 + scratch() ** 4 * (teal ? 6 : 18))
    }
  })
  const plastic = new T.MeshPhongMaterial({
    map, shininess: 26, specular: teal ? '#9c937f' : '#736753',
  })
  const grip = turned(brush, 'Brush handle', [0, 0, 0], [
    [0, 0], [.002, .0005], [.004, .002], [.005, .006], [.0055, .035],
    [.005, .07], [.0043, .088], [.003, .125], [.0028, .144], [.0032, .148], [.0046, .152], [.0052, .155], [0, .159],
  ], plastic, 20)
  grip.scale.x = .66
  soft(brush, 'Toothbrush head', [0, .167, 0], [.005, .031, .011], .0024, plastic)
  const r = random(812 + bay * 3 + side)
  const bristle = new T.MeshPhongMaterial({ color: '#dfd4b9', shininess: 12, specular: '#554c40' })
  // Keep the same rows on low graphics with fewer, thicker fibers per tuft.
  const low = tier === 'low'
  const strands: T.BufferGeometry[] = []
  for (let row = 0; row < 9; row++) for (let col = -1; col <= 1; col++) {
    const length = .009 + r() * .001
    const start = new T.Vector3(-.0023, .155 + .003 * row, .003 * col + (redB ? .0002 * Math.sin(row * 4) : 0))
    for (let i = 0; i < (low ? 4 : bay === 0 ? 16 : 22); i++) {
      const a = i * 2.4
      const offset = new T.Vector3(0, Math.sin(a), Math.cos(a)).multiplyScalar(Math.sqrt(i) * (low ? .00046 : .000255))
      const foot = start.clone().add(offset)
      const tip = foot.clone().addScaledVector(offset, redB ? .62 : bay === 1 ? .74 + .14 * Math.sin(row) : .83)
      tip.x -= length + r() * .001
      tip.y += (row - 4) * .00015 + (r() - .5) * .0004
      tip.z += col * .00055 + (r() - .5) * .00045
      const strand = new T.CylinderGeometry(low ? .00048 : .00024, low ? .00045 : .00022, foot.distanceTo(tip), low ? 4 : 5, low ? 1 : 2)
      if (!low) {
        // Offset the middle ring of each five-sided strand, including the UV seam.
        const pos = strand.getAttribute('position')
        for (let j = 6; j < 12; j++) pos.setX(j, pos.getX(j) - .00022 * col)
        strand.computeVertexNormals()
      }
      const axis = tip.clone().sub(foot).normalize()
      strand.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis))
      const middle = foot.lerp(tip, .5)
      strand.translate(middle.x, middle.y, middle.z)
      strands.push(strand)
    }
  }
  const fibers = new T.Mesh(mergeGeometries(strands), bristle)
  fibers.name = 'Nylon brush tufts'
  brush.add(fibers)
}

// P-H3-Image seed 237 from the red toothbrush plastic UV guide.
function redGrip() {
  const map = new T.TextureLoader().load(red)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
