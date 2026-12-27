import { T, box, rod, wire, random } from '../kit'
import { heap } from './strands'

// What makes the sheeting roller read as running: the sheet of dough fed down between the rolls, the strands
// leaving the cutters, and the belt drive from a motor behind. Same frame as the roller.
export function doughSheet(g: T.Object3D, cast: T.Material) {
  const r = random(229)
  const dough = new T.MeshStandardMaterial({ color: '#e7d29a', roughness: .72, side: T.DoubleSide })
  const path = new T.CatmullRomCurve3([[0, .87, -.55], [0, .852, -.36], [0, .93, -.18], [0, 1.03, .02], [0, 1.012, .15], [0, .93, .185], [0, .83, .25]]
    .map(p => new T.Vector3(...p as [number, number, number])))
  const ribbon = new T.PlaneGeometry(1, 1, 12, 60), at = ribbon.attributes.position
  for (let i = 0; i < at.count; i++) {
    const across = at.getX(i), u = at.getY(i) + .5, p = path.getPoint(u)
    at.setXYZ(i, across * (.7 + .008 * Math.sin(u * 37)), p.y + .0035 * Math.sin(across * 23 + u * 19) + .006, p.z)
  }
  ribbon.computeVertexNormals()
  g.add(new T.Mesh(ribbon, dough))
  // Cut strands leave the grooved rolls, slide over the ledge and hang past the front into a catching tray.
  for (let i = 0; i < 110; i++) {
    const x = -.36 + i * .0066 + r() * .004, sway = () => (r() - .5) * .022
    wire(g, [[x, .665, .23], [x + sway() / 2, .56, .28 + r() * .012], [x + sway(), .475, .36 + r() * .02], [x + sway(), .462, .47 + r() * .04],
      [x + sway(), .4, .545 + r() * .02], [x + sway(), .26 + r() * .05, .6 + r() * .03], [x + sway() * 2, .1 + r() * .05, .66 + r() * .12]], .0022, dough)
  }
  const timber = new T.MeshStandardMaterial({ color: '#4a2f1a', roughness: .6 })
  box(g, [-.02, .05, .72], [.86, .018, .34], timber)
  for (const s of [-1, 1]) {
    box(g, [-.02, .085, .72 + s * .17], [.88, .07, .02], timber)
    box(g, [-.02 + s * .43, .085, .72], [.02, .07, .34], timber)
  }
  heap(g, -.02, .058, .72, .38, .13, .06, 1100, 41)
  // Motor on a timber block behind, and a flat belt up to the pulley on the roll shaft.
  const belt = new T.MeshStandardMaterial({ color: '#2b2118', roughness: .75 })
  const iron = new T.MeshStandardMaterial({ color: '#3b423a', metalness: .55, roughness: .45 })
  box(g, [.45, .04, -.52], [.3, .08, .24], cast)
  rod(g, [.3, .19, -.52], [.56, .19, -.52], .11, iron, 24)
  for (let i = 0; i < 6; i++) rod(g, [.34 + i * .036, .19, -.52], [.352 + i * .036, .19, -.52], .119, iron, 24)
  const pulley = (y: number, z: number, radius: number) => {
    rod(g, [.598, y, z], [.632, y, z], radius, iron, 28)
    rod(g, [.594, y, z], [.645, y, z], .016, cast, 10)
  }
  rod(g, [.55, .19, -.52], [.63, .19, -.52], .014, iron, 8)
  pulley(.19, -.52, .055)
  rod(g, [.53, .9, -.3], [.64, .9, -.3], .016, iron, 8)
  box(g, [.555, .9, -.3], [.04, .09, .09], cast)
  pulley(.9, -.3, .13)
  for (const [from, to] of [[[.19, -.575], [.9, -.43]], [[.19, -.465], [.9, -.17]]]) {
    rod(g, [.615, from[0], from[1]], [.615, to[0], to[1]], .011, belt, 8)
  }
}
