import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { random, wire, type XYZ } from '../../../../engine/objects'

// A short-sleeved cotton top on a wire hanger. Origin at the axis of
// the 36 mm drying pole. Dimensions are metres, with the pole along X.
export function hangingShirt(color: string, seed: number) {
  const garment = new T.Group(), r = random(seed)
  garment.name = 'Cotton shirt and wire hanger'
  const width = .15 + r() * .023, length = .51 + r() * .075
  const phase = r() * 6.28, skew = (r() - .5) * .043
  const dye = new T.Color(color), rib = dye.clone().lerp(new T.Color('#e0d9c5'), seed % 2 ? .44 : .08)
  const pattern = seed % 3
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: T.DoubleSide })
  // Sweep the body and cuffs around elliptical rings. Leave the hem and
  // sleeves open, and turn the neckline down into a shadowed rib.
  function panel(rows: number, sides: number, pos: (a: number, v: number) => XYZ, sleeve = false) {
    const points: number[] = [], colors: number[] = [], faces: number[] = []
    for (let row = 0; row <= rows; row++) {
      for (let i = 0; i < sides; i++) {
        const v = row / rows, a = i / sides * 2 * Math.PI
        const [x, y, z] = pos(a, v)
        const fold = Math.sin(7*a + phase + v*1.9) + .35*Math.sin(13*a - v*2.8)
        const crease = .003 * Math.sin(v*15 + a*4) + .012 * fold * v
        points.push(x, y, z + crease)
        const trim = row === rows || (!sleeve && row < 2)
        const stripe = pattern === 1 && row % 5 === 3 || pattern === 2 && !sleeve && (row === 8 || row === 10)
        const tint = trim ? rib : stripe ? dye.clone().lerp(rib, .72) : dye
        const shade = (.84 + .12 * fold + .055 * Math.sin(3*a-v*7)) * (row === 0 ? .46 : 1)
        colors.push(tint.r*shade, tint.g*shade, tint.b*shade)
        if (row === 0) continue
        const k = row * sides + i, j = row * sides + (i+1) % sides
        faces.push(k-sides, j-sides, k, k, j-sides, j)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    garment.add(new T.Mesh(geo, cloth))
  }
  panel(32, 32, (a, v) => {
    const c = Math.cos(a), s = Math.sin(a)
    if (v < .085) return [c * (.061 + v*.14), -.093 - .021*Math.max(0,s) - Math.abs(v-.031)*.32, s*.024]
    const t = (v - .094) / .906
    const w = width * (1 - .12*Math.sin(t*3) + .025*Math.cos(t*7+phase))
    return [c*w + skew*t, -.112 - .022*Math.abs(c)*(1-t) - t*length + .011*t*Math.cos(a*3+phase),
      s*(.026+.013*Math.sin(t*3)) + t*.014*Math.cos(2*a+phase)]
  })
  for (const side of [-1,1]) panel(10, 16, (a,v) => {
    const span = .059 - .012*v
    return [side*(width-.03 + .095*v + span*Math.cos(a)*.84),
      -.17 - .145*v + span*Math.cos(a)*.52, .032*Math.sin(a)]
  }, true)
  const panels = new T.Group()
  panels.add(...garment.children.slice())
  garment.add(panels)
  suspend(panels, 2 * width + .15, length + .112, .14)
  const hanger = '#625e4c'
  wire(garment, [[-.15,-.136,0],[-.08,-.112,0],[0,-.087,0],[.08,-.112,0],[.15,-.136,0]], .0026, hanger)
  wire(garment, [[0,-.087,0],[0,-.043,0],[0,-.013,-.022],[0,.013,-.017],
    [0,.020,0],[0,.013,.017],[0,-.009,.022]], .0024, hanger)
  return garment
}
