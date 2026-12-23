import * as T from 'three'
import { box, paint, rod } from '../../../../engine/objects'
export { telephone } from '../../../../components/props/telephone'

// A penny gumball machine: cast foot, red enamel body with a chrome coin plate, glass globe and lid.
export function dispenser(g: T.Group, x: number, y: number, z: number) {
  const red = new T.MeshStandardMaterial({ color: '#a32a18', roughness: .28, metalness: .2 })
  const chrome = new T.MeshStandardMaterial({ color: '#c0bba9', roughness: .24, metalness: .85 })
  const dark = '#241d15'
  const turned = (profile: [number, number][], material: T.Material | string, base = 0) => {
    const m = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 36), typeof material === 'string' ? paint(material) : material)
    m.position.set(x, y + base, z)
    g.add(m)
    return m
  }
  turned([[0, 0], [.136, 0], [.14, .008], [.132, .022], [.115, .03], [0, .03]], '#432f27')
  turned([[0, .03], [.116, .03], [.12, .04], [.108, .06], [.102, .13], [.108, .205], [.122, .222], [.124, .236], [.11, .244], [0, .244]], red)
  for (const [at, radius] of [[.046, .114], [.232, .123]]) {
    const band = new T.Mesh(new T.TorusGeometry(radius, .0055, 8, 40).rotateX(Math.PI / 2), chrome)
    band.position.set(x, y + at, z)
    g.add(band)
  }
  // Coin plate with slot, turning key and delivery flap.
  box(g, [x, y + .145, z - .108], [.092, .13, .016], chrome)
  box(g, [x, y + .187, z - .117], [.008, .03, .004], dark)
  rod(g, [x, y + .145, z - .114], [x, y + .145, z - .134], .024, chrome, 24)
  box(g, [x, y + .145, z - .141], [.062, .013, .014], chrome)
  box(g, [x, y + .072, z - .112], [.07, .048, .012], dark)
  const flap = box(g, [x, y + .07, z - .124], [.062, .04, .006], chrome)
  flap.rotation.x = -.35
  for (const dx of [-.035, .035]) for (const dy of [.1, .192]) rod(g, [x + dx, y + dy, z - .114], [x + dx, y + dy, z - .119], .0045, dark, 8)
  const glass = new T.MeshPhongMaterial({ color: '#c8e6db', transparent: true, opacity: .2,
    shininess: 130, depthWrite: false, specular: 0xffffff })
  const globe = new T.Mesh(new T.SphereGeometry(.152, 36, 26), glass)
  globe.position.set(x, y + .371, z)
  g.add(globe)
  const sweet = new T.SphereGeometry(.0255, 16, 12)
  const colours = ['#be3629', '#e19533', '#e5d7ae', '#539474'].map(color => new T.MeshStandardMaterial({ color, roughness: .22 }))
  for (let row = 0; row < 4; row++) {
    const count = [10, 13, 15, 14][row]
    for (let j = 0; j < count; j++) {
      const a = (j + row * .5) * Math.PI * 2 / count
      const r = [.078, .111, .123, .112][row] + .004 * Math.sin(j * 7 + row)
      const ball = new T.Mesh(sweet, colours[(j * 3 + row * 2 + (j >> 2)) % 4])
      ball.position.set(x + r * Math.cos(a), y + .277 + .046 * row + .006 * Math.sin(j * 5), z + r * Math.sin(a))
      g.add(ball)
    }
  }
  turned([[0, .502], [.072, .502], [.098, .508], [.096, .52], [.07, .536], [.03, .546], [0, .548]], red)
  turned([[0, .546], [.012, .546], [.01, .556], [.018, .566], [.012, .576], [0, .578]], chrome)
}
