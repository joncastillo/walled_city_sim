// The dark cupboard seen through the packing bay door in city2. Joinery and bundle shapes are inferred.
// Metres from the floor, doors facing +Z.
import { T, place, crinkled } from './kit'
import { lacquer, softBox } from '../../../../components/household/worn-kit'
import { aged } from '../../../../materials/oxidation'
import { asCloth } from '../../../../materials/grain'

const top = 1.659

function doors(g: T.Group) {
  const frame = lacquer('#624b2d', .48), inset = lacquer('#493b23', .62)
  // Turned pull with a broad mounting plate, narrow stem and rubbed lip.
  const profile = [
    [0, 0], [.014, 0], [.015, .001], [.014, .003], [.007, .004], [.005, .009],
    [.006, .012], [.012, .015], [.013, .018], [.011, .021], [.007, .022], [0, .023],
  ]
  const pull = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 16)
  const brass = aged('#948059')
  for (const side of [-1, 1]) {
    const door = place(g, new T.Group(), side * .089, .845, .157)
    for (const x of [-.071, .071]) softBox(door, [x, 0, 0], [.032, 1.47, .02], frame, .002)
    for (const y of [-.69, 0, .69]) softBox(door, [0, y, 0], [.109, .09, .02], frame, .002)
    for (const y of [-.345, .345]) softBox(door, [0, y, -.003], [.109, .599, .01], inset, .003)
    place(door, new T.Mesh(pull, brass), -side * .071, .055, .0105).rotation.x = Math.PI / 2
  }
}

// Leave the top open. The upper pan rests across the rim of the smaller one.
function pan(g: T.Group, y: number, width: number, depth: number, yaw: number) {
  const tray = place(g, new T.Group(), -.084, y, -.01, yaw)
  const tin = aged('#51463a')
  softBox(tray, [0, .0015, 0], [width, .003, depth], tin, .001)
  for (const s of [-1, 1]) {
    softBox(tray, [0, .022, s * (depth / 2 - .0015)], [width, .037, .003], tin, .001)
    softBox(tray, [s * (width / 2 - .0015), .022, 0], [.003, .037, depth - .007], tin, .001)
  }
}

function bundle(g: T.Group) {
  // Draw the folds into a circular neck so the binding follows the cloth all the way round.
  const profile = [
    [0, 0], [.048, 0], [.065, .006], [.073, .022], [.071, .046], [.06, .07],
    [.037, .089], [.016, .099], [.016, .106], [.031, .119], [.024, .125], [0, .122],
  ]
  const cloth = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 48)
  const p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), angle = Math.atan2(x, z)
    const fold = .07 * Math.sin(7 * angle + y * 29) + .04 * Math.cos(11 * angle - y * 18)
    const k = 1 + fold * (y > .098 && y < .107 ? 0 : 1)
    p.setXYZ(i, x * k, y + (y > .11 ? fold * .05 : 0), z * k)
  }
  cloth.computeVertexNormals()
  const fabric = asCloth(new T.MeshStandardMaterial({ color: '#413744', map: crinkled(), roughness: .94 }))
  const sack = place(g, new T.Mesh(cloth, fabric), .108, top + .0006, .014)
  const tie = new T.TorusGeometry(.018, .0016, 8, 24)
  const cord = asCloth(new T.MeshStandardMaterial({ color: '#af956e', map: crinkled(), roughness: .86 }))
  place(sack, new T.Mesh(tie, cord), 0, .1025, 0).rotation.x = Math.PI / 2
}

export function workshopCupboard() {
  const g = new T.Group()
  const body = lacquer('#48391e', .56), feet = lacquer('#382b1b', .72)
  for (const x of [-.165, .165]) for (const z of [-.125, .125]) {
    softBox(g, [x, .03, z], [.04, .058, .04], feet, .003)
  }
  softBox(g, [0, .8435, -.002], [.38, 1.567, .296], body)
  softBox(g, [0, top - .0155, 0], [.404, .031, .322], body, .006)
  doors(g)
  pan(g, top + .0006, .178, .164, 0)
  pan(g, top + .0417, .193, .18, .055)
  bundle(g)
  return g
}
