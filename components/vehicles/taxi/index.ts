import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, glow, rod, type XYZ } from '../../../engine/objects'
import { drape } from '../../../engine-project/drape'
import { canvasMap } from '../../../materials/canvas-map'
import { streetReflection } from '../../../materials/shop-reflection'

const files = import.meta.glob<string>('./paint/*.webp', { eager: true, query: '?url', import: 'default' })

export function taxi(bodyColor?: string, bare = false) {
  const g = new T.Group()
  const envMap = streetReflection()
  const red = new T.MeshPhysicalMaterial({ color: bodyColor ?? '#a52218', roughness: .34, metalness: .2, clearcoat: .8, clearcoatRoughness: .14, envMap, envMapIntensity: .7 })
  const chrome = new T.MeshStandardMaterial({ color: '#c4c3bd', roughness: .22, metalness: 1, envMap, envMapIntensity: .9 })
  const glass = new T.MeshStandardMaterial({ color: '#1b2a2b', roughness: .08, metalness: .2, envMap, envMapIntensity: 1 })
  const trim = '#211f1a'
  function rounded(at: XYZ, size: XYZ, finish: T.Material, radius = 0.04) {
    const panel = new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), finish)
    panel.position.set(...at)
    g.add(panel)
  }
  rounded([0, 0.58, 0], [4.46, 0.61, 1.67], red, 0.09)
  rounded([-1.72, 0.866, 0], [1.01, 0.13, 1.62], red)
  const cabin = new T.BoxGeometry(2.92, 0.59, 1.57)
  const p = cabin.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, p.getX(i) * 0.62 - 0.1)
      p.setZ(i, p.getZ(i) * 0.84)
    }
  }
  cabin.computeVertexNormals()
  const windows = new T.Mesh(cabin, glass)
  windows.position.set(-0.16, 1.115, 0)
  g.add(windows)
  rounded([-0.26, 1.413, 0], [1.91, 0.085, 1.39], bodyColor ? red : chrome)
  if (!bodyColor) {
    const label = canvasMap(256, 80, (c) => {
      c.fillStyle = '#ede5c6'
      c.fillRect(0, 0, 256, 80)
      c.fillStyle = '#a3170e'
      c.font = 'bold 73px Arial'
      c.fillText('TAXI', 42, 67)
    })
    box(g, [-0.19, 1.53, 0], [0.18, 0.15, 0.46], new T.MeshBasicMaterial({ map: label }))
  }
  for (const s of [-1, 1]) {
    for (const [a, b] of [[-1.61, -1.16], [-0.23, -0.23], [1.29, 0.64]])
      rod(g, [a, 0.84, s * 0.78], [b, 1.408, s * 0.665], a < -1 ? 0.063 : 0.032, chrome)
    box(g, [0, 0.84, 0.821 * s], [4.21, 0.015, 0.024], chrome)
    box(g, [0, 0.51, 0.838 * s], [4.31, 0.037, 0.015], trim)
    for (const x of [-1.27, -0.22, 0.92]) {
      box(g, [x, 0.593, 0.836 * s], [0.007, 0.52, 0.004], '#471612')
      if (x < 0) box(g, [x + 0.16, 0.764, 0.85 * s], [0.154, 0.034, 0.034], chrome)
    }
    for (const x of [-1.42, 1.39]) {
      const hub = (a: number, b: number, radius: number, finish: string | T.Material) =>
        rod(g, [x, 0.31, a * s], [x, 0.31, b * s], radius, finish, 32)
      hub(0.721, 0.84, 0.362, '#231d1c')
      hub(0.704, 0.879, 0.31, '#171613')
      hub(0.879, 0.89, 0.196, chrome)
      hub(0.89, 0.901, 0.135, '#585650')
      hub(0.901, 0.92, 0.09, chrome)
    }
    rounded([s * 2.22, 0.404, 0], [0.16, 0.125, 1.665], chrome)
    box(g, [s * 2.305, 0.411, 0], [0.015, 0.054, 1.59], trim)
    box(g, [s * 2.316, 0.4, 0], [0.012, 0.117, 0.428], s === 1 ? '#f2eee5' : '#e1b934')
    box(g, [2.229, 0.68, s * 0.563], [0.047, 0.178, 0.369], glow('#ffedc6', 1.4))
    box(g, [-2.23, 0.69, s * 0.59], [0.039, 0.19, 0.371], '#74170e')
    rod(g, [0.96, 0.873, s * 0.738], [0.96, 0.961, s * 0.929], 0.024, trim)
    rounded([0.96, 0.99, s * 0.94], [0.13, 0.12, 0.19], chrome)
  }
  box(g, [2.234, 0.68, 0], [0.018, 0.199, 0.707], trim)
  for (let i = 0; i < 5; i++) box(g, [2.246, 0.6 + i * 0.04, 0], [0.011, 0.01, 0.69], chrome)
  details(g, chrome, envMap, !bodyColor)
  // Private cars share the shape, each with its own paintings.
  if (bare) return g
  const car = drape(g, files, !bodyColor ? 'taxi' : bodyColor === '#40586c' ? 'blue' : 'beige')
  fittings(car, chrome, red, bodyColor)
  return car
}

// Parts added over the painting, so the profile reads as a car and not a painted block.
function fittings(g: T.Object3D, chrome: T.Material, body: T.Material, bodyColor?: string) {
  const black = new T.MeshLambertMaterial({ color: '#1b1a17' })
  for (const s of [-1, 1]) {
    for (const x of [-1.42, 1.39]) {
      // A rolled lip round each wheel arch, five wheel nuts and a flap behind the tyre.
      const lip = new T.Mesh(new T.TorusGeometry(.387, .013, 5, 24, Math.PI), body)
      lip.position.set(x, .31, s * .842)
      g.add(lip)
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * .4, at = (z: number): XYZ => [x + .058 * Math.cos(a), .31 + .058 * Math.sin(a), s * z]
        rod(g, at(.918), at(.93), .012, chrome, 6)
      }
      box(g, [x - .44, .24, s * .74], [.025, .27, .2], black)
    }
    rod(g, [1.27, .925, s * .14], [1.0, 1.12, s * .5], .007, black, 5)
    rod(g, [1.04, 1.085, s * .34], [.93, 1.175, s * .57], .011, black, 5)
    // Gutters along the roof edge.
    rod(g, [-1.17, 1.412, s * .7], [.66, 1.412, s * .7], .014, chrome, 6)
  }
  const plate = (ground: string, text: string) => new T.MeshLambertMaterial({ map: canvasMap(256, 56, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 256, 56)
    c.strokeStyle = '#181713'
    c.lineWidth = 3
    c.strokeRect(2, 2, 252, 52)
    c.fillStyle = '#181713'
    c.font = 'bold 40px Arial'
    c.textAlign = 'center'
    c.fillText(text, 128, 43)
  }) })
  const number = !bodyColor ? 'CK 4127' : bodyColor === '#40586c' ? 'BX 2086' : 'DN 7543'
  for (const [s, ground] of [[1, '#e9e6da'], [-1, '#dcae2b']] as const) {
    const sign = new T.Mesh(new T.PlaneGeometry(.424, .11), plate(ground, number))
    sign.position.set(s * 2.326, .4, 0)
    sign.rotation.y = s * Math.PI / 2
    g.add(sign)
  }
  rod(g, [-2.06, .27, -.52], [-2.36, .27, -.52], .033, chrome, 10)
  rod(g, [-2.362, .27, -.52], [-2.355, .27, -.52], .022, black, 10)
  // The blue saloon carries an aerial and a boot rack, the beige one a sun visor and a fog lamp pair.
  if (bodyColor === '#40586c') {
    rod(g, [-1.75, .93, .72], [-1.98, 1.66, .72], .006, chrome, 5)
    for (const z of [-.45, 0, .45]) rod(g, [-2.12, .985, z], [-1.4, .985, z], .012, chrome, 6)
    for (const x of [-2.05, -1.47]) for (const z of [-.45, .45]) rod(g, [x, .91, z], [x, .985, z], .012, chrome, 6)
    for (const x of [-2.12, -1.4]) rod(g, [x, .985, -.45], [x, .985, .45], .012, chrome, 6)
  } else if (bodyColor) {
    box(g, [.8, 1.425, 0], [.24, .022, 1.34], black).rotation.z = -.16
    for (const s of [-1, 1]) rod(g, [2.27, .3, s * .46], [2.34, .3, s * .46], .07, '#d9d3bc', 12)
  }
}

// Fittings that stand off the body: arches, wipers, plates, exhaust, mud flaps and the fare flag lamp.
function details(g: T.Group, chrome: T.Material, envMap: T.Texture, cab: boolean) {
  const rubber = new T.MeshStandardMaterial({ color: '#141312', roughness: .85 })
  const lens = (color: string) => new T.MeshStandardMaterial({ color, roughness: .12, metalness: .3, envMap })
  for (const s of [-1, 1]) {
    for (const x of [-1.42, 1.39]) {
      const arch = new T.Mesh(new T.TorusGeometry(.392, .022, 6, 24, Math.PI), rubber)
      arch.position.set(x, .31, s * .84)
      g.add(arch)
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3
        rod(g, [x + Math.cos(a) * .165, .31 + Math.sin(a) * .165, s * .888], [x + Math.cos(a) * .165, .31 + Math.sin(a) * .165, s * .896], .016, rubber, 10)
      }
    }
    box(g, [-1.83, .2, s * .75], [.025, .24, .2], rubber)
    box(g, [2.254, .68, s * .563], [.008, .15, .33], lens('#d9e2df'))
    box(g, [2.251, .68, s * .777], [.012, .15, .085], lens('#d8861c'))
    box(g, [-2.252, .735, s * .59], [.008, .085, .33], lens('#a3180f'))
    box(g, [-2.252, .635, s * .59], [.008, .085, .33], lens('#c9721a'))
    rod(g, [1.33, .875, s * .32], [1.19, 1.02, s * .05], .008, rubber, 5)
    box(g, [1.205, 1.008, s * .17], [.012, .018, .42], rubber)
  }
  rod(g, [-2.34, .27, -.5], [-2.0, .27, -.5], .036, chrome, 12)
  rod(g, [-2.345, .27, -.5], [-2.34, .27, -.5], .027, rubber, 12)
  rod(g, [-1.55, .92, .6], [-1.75, 1.55, .6], .004, chrome, 5)
  // Hong Kong plates: white to the front, yellow to the rear.
  for (const [x, yaw, ground] of [[2.329, Math.PI / 2, '#eceae2'], [-2.329, -Math.PI / 2, '#e0b030']] as const) {
    const plate = new T.Mesh(new T.PlaneGeometry(.42, .11), new T.MeshStandardMaterial({ roughness: .4, map: canvasMap(256, 64, c => {
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 64)
      c.fillStyle = '#17140f'
      c.textAlign = 'center'
      c.font = 'bold 48px Arial'
      c.fillText(cab ? 'CK 3817' : 'DE 5206', 128, 49)
      c.fillStyle = '#3a2c1a30'
      for (let i = 0; i < 260; i++) c.fillRect((i * 71) % 256, 40 + (i * 37) % 24, 2 + i % 5, 2)
    }) }))
    plate.position.set(x, .41, 0)
    plate.rotation.y = yaw
    g.add(plate)
  }
}
