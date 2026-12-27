// Separate details for the bath, dining corner and seamstress's table.
import * as T from 'three'
import { rod, wire } from '../../../../../../../engine/objects'
import { bend, metal, soft, turned } from '../../../../../../components/household/fittings'
import { cotton } from './bedding'
import { finish } from './bunk'

function bathing(g: T.Group) {
  g.clear()
  const plastic = new T.MeshStandardMaterial({ color: '#ae3a27', roughness: .37 })
  turned(g, 'Bath with turned lip', [0, 0, 0], [
    [0, 0], [.279, 0], [.289, .006], [.313, .135], [.338, .283],
    [.356, .286], [.36, .297], [.355, .307], [.335, .307], [.328, .299],
    [.279, .025], [.27, .015], [0, .015],
  ], plastic, 44)
  for (const h of [.264, .273]) {
    const radius = .289 + (h - .006) * .177
    const hoop = new T.Mesh(new T.TorusGeometry(radius, .003, 5, 40), plastic)
    hoop.position.y = h
    hoop.rotation.x = Math.PI / 2
    g.add(hoop)
  }
  const water = new T.CircleGeometry(.309, 44)
  const surface = new T.Mesh(water, new T.MeshStandardMaterial({ color: '#647d75', roughness: .19, metalness: .24 }))
  surface.position.y = .198
  surface.rotation.x = -Math.PI / 2
  g.add(surface)
  // A plastic dipper riding on the water.
  turned(g, 'Dipper', [-.06, .195, 0], [[0, 0], [.06, 0], [.083, .06],
    [.079, .065], [.073, .061], [.055, .006], [0, .006]], '#ede4bd', 24)
  soft(g, 'Thumb grip', [.11, .251, 0], [.19, .011, .033], .005, '#ede4bd')
  // Damp towel folded over the curved lip, falling down on both sides.
  const towel = new T.PlaneGeometry(1, 1, 16, 20)
  const { position: p, uv } = towel.attributes
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), a = (u - .5) * .53 - .39
    const span = Math.max(0, Math.min(1, (v - .48) * 5))
    const y = .306 - Math.max(0, .48 - v) * .33 - Math.max(0, v - .68) * .28
      + Math.sin(span * Math.PI) * .001
    const radius = .369 - .052 * span + .006 * Math.cos(u * 24) + (y - .31) * .15
    p.setXYZ(i, Math.sin(a) * radius, y, -Math.cos(a) * radius)
    uv.setXY(i, u * .44, v * .8)
  }
  towel.computeVertexNormals()
  const cloth = cotton('checks').clone()
  cloth.side = T.DoubleSide
  g.add(new T.Mesh(towel, cloth))
}

function tea(g: T.Group) {
  // Retain the original folding legs and meal positions under the sitter's hands.
  for (const o of g.children.slice(1)) g.remove(o)
  const rim = metal('#b3aa94')
  const formica = new T.MeshStandardMaterial({ color: '#a53223', roughness: .54 })
  turned(g, 'Formica', [0, .66, 0], [[0, 0], [.315, 0], [.319, .006], [.319, .032],
    [.312, .035], [0, .035]], formica, 42)
  turned(g, 'Crimped edging', [0, .66, 0], [[.318, .002], [.321, .004], [.321, .03], [.318, .033]], rim, 42)
  const porcelain = '#e8e1cb', blue = '#324c79'
  for (const [x, z] of [[.11, .06], [.05, -.12], [-.14, -.08]]) {
    turned(g, 'Rice bowl', [x, .695, z], [[0, 0], [.021, 0], [.022, .006], [.034, .014],
      [.042, .033], [.039, .033], [.036, .026], [.022, .01], [0, .008]], porcelain)
    rod(g, [x, .723, z], [x, .725, z], .041, blue, 22)
    rod(g, [x, .725, z], [x, .726, z], .037, '#9c572a', 22)
  }
  turned(g, 'Teapot', [-.08, .695, .05], [[0, 0], [.035, 0], [.048, .023], [.052, .063],
    [.046, .089], [.028, .094], [.028, .105], [0, .105]], porcelain, 28)
  bend(g, 'Spout', [[-.041, .739, .05], [-.01, .752, .05], [.004, .78, .05], [.023, .79, .05]], .012, porcelain)
  bend(g, 'Handle', [[-.124, .775, .05], [-.162, .786, .05], [-.158, .741, .05], [-.126, .725, .05]], .007, porcelain)
  rod(g, [-.08, .8, .05], [-.08, .812, .05], .012, blue, 16)
  for (const x of [.15, .165]) rod(g, [x, .699, -.09], [x + .062, .699, .116], .004, '#dec08b', 8)
}

function sewing(g: T.Group) {
  for (const mesh of g.children) {
    if (!(mesh instanceof T.Mesh)) continue
    if (mesh.geometry.type === 'PlaneGeometry') {
      const cloth = cotton('calico').clone()
      cloth.side = T.DoubleSide
      mesh.material = cloth
    }
    if (mesh.geometry.type === 'BoxGeometry' && mesh.geometry.parameters.width === .82)
      mesh.material = finish('wood')
  }
  // Loose spools on the far end, out of the treadle belt's path.
  for (const [index, colour] of ['#b74531', '#dee0c7', '#405e70', '#916438'].entries()) {
    const x = .318 + index % 2 * .052, z = -.152 + Math.floor(index / 2) * .055
    const h = .056 + .01 * (index % 3)
    rod(g, [x, .76, z], [x, .76 + h, z], .011, '#d7bf89')
    rod(g, [x, .766, z], [x, .754 + h, z], .02, colour, 16)
    for (const y of [.76, .755 + h]) rod(g, [x, y, z], [x, y + .006, z], .023, '#c6a973', 16)
  }
  wire(g, [[.318, .80, -.152], [.29, .765, -.09], [.278, .765, -.05]], .0008, '#a13327')
}

export function housework(g: T.Object3D, name: string) {
  if (!(g instanceof T.Group)) return
  if (name === 'tub') bathing(g)
  if (name === 'table') tea(g)
  if (name === 'machine') sewing(g)
}
