import * as T from 'three'
import { random, wire } from '../../../../engine/objects'

let foliage: T.Material | undefined
const greens = ['#4f6b3a', '#5c7a40', '#34502c', '#6b8545', '#8a8440'].map(c => new T.Color(c))

// Sections down a blade, from its narrow stalk to the curled tip.
const blade = [
  [0, .018, 0], [.14, .023, .01], [.22, .24, .02], [.39, .35, .04],
  [.61, .29, .02], [.84, .15, -.04], [1, .012, -.16],
]

export function climber(g: T.Group, seed: number) {
  const r = random(seed), points: number[] = [], colors: number[] = [], indices: number[] = []
  function leaf(origin: T.Vector3, along: T.Vector3, across: T.Vector3, size: number) {
    const normal = new T.Vector3().crossVectors(along, across)
    const tint = greens[Math.floor(r() * r() * greens.length)]
    const twist = (r() - .5) * .65, tip = r() ** 5
    for (const [row, [t, width, bend]] of blade.entries()) {
      for (const side of [-1, 0, 1]) {
        const i = points.length / 3
        const lift = width * (Math.abs(side) * .23 + side * twist * t)
        const p = origin.clone().addScaledVector(along, t * size)
          .addScaledVector(across, side * width * size).addScaledVector(normal, (bend + lift) * size)
        points.push(p.x, p.y, p.z)
        const shade = (side === 0 ? 1.22 : .86 + side * .09) * (.76 + t * .37)
        const dry = tip * t ** 4
        colors.push(tint.r * shade + dry * .18, tint.g * shade, tint.b * shade * (1 - dry))
        if (row && side !== -1) indices.push(i - 4, i - 1, i, i - 4, i, i - 3)
      }
    }
  }

  // Sample the actual tube so each stalk starts on its parent, including along the hanging curves.
  function stem(path: [number, number, number][], radius: number) {
    const tube = wire(g, path, radius, '#4a4a2a').geometry as T.TubeGeometry
    // Trim the first ring level just above the soil, even on oblique runners.
    const p = tube.attributes.position
    for (let i = 0; i <= tube.parameters.radialSegments; i++) p.setY(i, .1502)
    return tube.parameters.path
  }
  for (let i = 0; i < 9; i++) {
    const angle = i * 2 * Math.PI / 9, x = Math.cos(angle), z = Math.sin(angle)
    const height = .32 + r() * .08, spread = .055 + r() * .033
    const shoot = stem([[x * .024, .15, z * .024], [x * .045, .24, z * .045], [x * spread, height, z * spread]], .002)
    const radial = new T.Vector3(x, 0, z), lateral = new T.Vector3(-z, 0, x)
    for (let k = 0; k < 6; k++) {
      const t = .36 + k * .125, side = k % 2 ? 1 : -1
      const axis = radial.clone().addScaledVector(lateral, side * .38)
      axis.y = t - .6 + r() * .25
      axis.normalize()
      const across = new T.Vector3(-axis.z, 0, axis.x).normalize()
      leaf(shoot.getPointAt(t).addScaledVector(radial, .0029), axis, across, .046 + r() * .02)
    }
  }

  // Fan over the road side of the rim, then hang clear of the shelf.
  for (let i = -2; i <= 2; i++) {
    const x = i * .05, end = -.14 - r() * .25
    const runner = stem([[x * .38, .15, -.043], [x * .72, .201, -.096], [x, .145, -.144],
      [x * 1.08, .03, -.15], [x, end, -.15 - r() * .025]], .0018)
    const length = runner.getLength()
    for (let k = 0; k * .037 < length - .184; k++) {
      const t = (.183 + k * .037) / length
      const axis = new T.Vector3((k % 2 ? 1 : -1) * .55, -.86, -.8 - r() * .5).normalize()
      const across = new T.Vector3(-axis.y, axis.x, 0).normalize()
      leaf(runner.getPointAt(t).add(new T.Vector3(0, 0, -.0028)), axis, across, .034 + r() * .011)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  foliage ??= new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .62 })
  g.add(new T.Mesh(geometry, foliage))
}
