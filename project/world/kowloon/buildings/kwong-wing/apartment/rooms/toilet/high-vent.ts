import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random, rod } from '../../../../../../../../engine/objects'
import { chipped, softBox } from '../../../../../../../components/household/worn-kit'
import { metal } from '../../../../../../../components/household/fittings'

// U15 records two high vents. Keep the existing five bars and footprint.
// The blade pitch and painted steel surround are estimates for 1B.
export function highVent(parent: T.Group, wall: number, centre: number, z: number, position: 'left' | 'right') {
  const vent = new T.Group()
  vent.name = 'High washroom vent'
  vent.position.set(wall, centre, z)
  parent.add(vent)
  if (position === 'left') return leftGrille(vent)

  const enamel = chipped('#77786b')
  const sill = chipped('#605b4d')
  const head = metal('#615c4e')
  // Leave the corridor wall intact. Set the dark throat behind the blades.
  softBox(vent, [.002, 0, 0], [.003, .179, .199], chipped('#20221f'), .0006, .23)
  for (const side of [-1, 1]) {
    softBox(vent, [.018, 0, side * .094], [.028, .18, .012], enamel, .0012, .21)
    softBox(vent, [.018, side * .084, 0], [.028, .012, .175], side < 0 ? sill : enamel, .0012, .21)
    for (const h of [-.072, .072]) {
      const at = side * .094
      rod(vent, [.0323, h, at], [.034, h, at], .0036, head, 10)
    }
  }
  // Tip the lips down into the room. The inlet valve starts 47 mm off
  // the wall, beyond the front of the frame even at the first vent.
  for (let i = -2; i <= 2; i++) {
    const blade = softBox(vent, [.018, i * .03, 0], [.034, .0024, .175], enamel, .0008, .21)
    blade.rotation.z = -.84
  }

  // Sample different strips of the chipped paint on each blade and jamb.
  for (const part of vent.children) {
    if (!(part instanceof T.Mesh) || part.material === head) continue
    const uv = part.geometry.attributes.uv
    const offset = z + part.position.z + part.position.y * .61
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2 + offset / .105)
    }
  }
}

// Provisional folded steel profile in mm. Looking west from the toilet,
// the grille at positive Z is on the left. Its front lip turns down.
function foldedBlade() {
  const section = new T.Shape()
  section.moveTo(6, 12)
  section.quadraticCurveTo(6, 14, 8, 12)
  section.lineTo(28, -8)
  section.quadraticCurveTo(29.4, -9.4, 29.4, -11.4)
  section.lineTo(29.4, -14)
  section.bezierCurveTo(29.4, -15.4, 27.6, -15.4, 27.6, -14)
  section.lineTo(27.6, -11.4)
  section.quadraticCurveTo(27.6, -10.2, 26.7, -9.3)
  section.lineTo(6, 11.4)
  section.closePath()
  const shape = new T.ExtrudeGeometry(section, { depth: 175.6, bevelEnabled: false, curveSegments: 6 })
  shape.translate(0, 0, -87.8)
  shape.scale(.001, .001, .001)
  return shape
}

// Two raised cheeks leave a real slot above the darker circular seat.
function fixing(vent: T.Group, y: number, z: number, turn: number) {
  const seat = metal('#403c33')
  rod(vent, [.03215, y, z], [.03285, y, z], .0036, seat, 20)
  const cheek = new T.Shape()
  const angle = Math.asin(.45 / 3.25)
  cheek.absarc(0, 0, 3.25, angle, Math.PI - angle, false)
  cheek.closePath()
  const geometry = new T.ExtrudeGeometry(cheek, {
    depth: .58, bevelThickness: .15, bevelSize: .15, bevelSegments: 2, curveSegments: 10,
  })
  geometry.scale(.001, .001, .001)
  for (const rotation of [turn, turn + Math.PI]) {
    const half = new T.Mesh(geometry, metal('#807767'))
    half.rotation.set(rotation, Math.PI / 2, 0)
    half.position.set(.0331, y, z)
    vent.add(half)
  }
}

// Unroll the five blades into separate strips. Dust sits in the back
// bend and small breaks in the paint follow the lower folded edge.
function bladePaint() {
  const map = canvasMap(512, 512, c => {
    const rand = random(1527)
    const shade = c.createLinearGradient(0, 0, 512, 0)
    shade.addColorStop(0, '#464339')
    shade.addColorStop(.08, '#757569')
    shade.addColorStop(.91, '#7a7b6e')
    shade.addColorStop(1, '#454337')
    c.fillStyle = shade
    c.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 5; row++) {
      const lip = row * 102.4 + 9
      for (let i = 0; i < 650; i++) {
        const x = rand() * 512
        const y = lip + rand() * 86
        c.fillStyle = i % 2 ? '#30271c33' : '#eee9ce22'
        c.fillRect(x, y, 1 + rand() * 5, 1 + rand())
      }
      for (let i = 0; i < 24; i++) {
        const x = rand() * 512
        const y = lip + rand() * 6
        const size = 1 + rand() ** 3 * 9
        for (let j = 0; j < 18; j++) {
          c.fillStyle = j < 10 ? '#8f4c2460' : '#38271988'
          c.fillRect(x + (rand() - .5) * size, y + rand() * size * .4, rand() * 3, 1 + rand())
        }
      }
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .0003, metalness: .22, roughness: .53 })
}

function leftGrille(vent: T.Group) {
  // Keep the chips shallow and dull where the enamel has given way.
  function finish(tint: string) {
    const paint = chipped(tint).clone()
    paint.bumpMap = paint.map
    paint.bumpScale = .00025
    paint.roughness = .56
    return paint
  }
  const enamel = finish('#77786b')
  const sill = finish('#605444')
  const throat = new T.MeshStandardMaterial({ color: '#111310', roughness: 1 })
  softBox(vent, [.002, 0, 0], [.003, .179, .199], throat, .0006, .23)
  for (const side of [-1, 1]) {
    const jamb = softBox(vent, [.018, 0, side * .094], [.028, .18, .012], enamel, .0012, .105)
    // Break the repeated chip pattern on opposite jambs.
    const uv = jamb.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + side * .31)
    softBox(vent, [.018, side * .084, 0], [.028, .012, .1756], side < 0 ? sill : enamel, .0012, .105)
    fixing(vent, -.072, side * .094, .7 + side * .45)
    fixing(vent, .072, side * .094, 1.8 + side * .68)
  }

  const blade = foldedBlade()
  const paint = bladePaint()
  for (let row = -2; row <= 2; row++) {
    const geometry = blade.clone()
    const { position, uv } = geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const along = position.getZ(i)
      const across = (position.getX(i) - position.getY(i)) * Math.SQRT1_2
      // Project the pitch from -5 to 31.5 mm into the padded strip.
      const strip = (across + .005) / .0365
      uv.setXY(i, .5 + along / .18, (row + 2.08 + strip * .84) / 5)
    }
    const mesh = new T.Mesh(geometry, paint)
    mesh.position.y = row * .03
    vent.add(mesh)
  }
}
