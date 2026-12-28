import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { tier } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import cream from './cream-cup.webp'

type Point = [number, number]

// Radial sections in mm. The foot stays within the flat 27 mm of ledge
// towards the room. The inside of the roll clears both leaning handles.
const outside: Point = [39.8, 88]
const inside: Point = [38.3, 88]
const body: Point[] = [
  [0, 2], [22, 2], [23.5, 1.8], [24.3, 1.2], [24.8, .45],
  [25.3, .16], [25.8, .08], [26.3, .16], [26.8, .45],
  [27.6, 1.45], [28.5, 2], [30, 2.6], [31.2, 3.5], [32.1, 4.8],
  [32.7, 6.3], [33, 8], [39.7, 86], outside,
]
const roll: Point[] = [
  outside, [39.83, 88.6], [40, 89], [40.9, 89.3], [41.45, 89.75],
  [41.85, 90.4], [42, 91.2], [41.95, 92], [41.65, 92.75],
  [41.15, 93.35], [40.5, 93.7], [39.85, 93.8], [39.25, 93.65],
  [38.8, 93.3], [38.5, 92.7], [38.4, 92], inside,
]
const lining: Point[] = [
  inside, [38.25, 86], [31.5, 10], [31.2, 8.8], [30.5, 7.6],
  [29.4, 6.7], [28, 6.2], [26, 5.99], [0, 5.99],
]

// Placement in metres. Keep the three sections on identical meridians.
// Even the low tier needs enough sides for the handles to clear the bore.
export function creamTumbler(g: T.Group, x: number, base: number, z: number, trim: string) {
  const sides = tier === 'low' ? 24 : 64
  function section(name: string, profile: Point[], material: T.Material, heightUV = false) {
    const points = profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000))
    const geometry = new T.LatheGeometry(points, sides)
    geometry.normalizeNormals()
    const uv = geometry.getAttribute('uv')
    // Follow the curl by distance so chips keep their scale over the crown.
    const distance = [0]
    for (let i = 1; i < points.length; i++) distance.push(distance[i - 1] + points[i].distanceTo(points[i - 1]))
    for (let i = 0; i < uv.count; i++) {
      const j = i % points.length
      uv.setY(i, heightUV ? points[j].y / .092 : distance[j] / distance[distance.length - 1])
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.position.set(x, base, z)
    g.add(mesh)
  }

  // P-H3-Image seed 231 from the 1B enamel body UV guide.
  const map = new T.TextureLoader().load(cream)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = T.RepeatWrapping
  section('Enamel tumbler', body, new T.MeshPhongMaterial({
    map, shininess: 38, specular: '#837d70',
  }), true)
  section('Enamel lip', roll, wornRoll(trim))
  section('Enamel lining', lining, innerGlaze())
}

function wornRoll(trim: string) {
  // Replay the same flakes in the relief and gloss mask. The exposed
  // metal sits below the glaze and loses the bright enamel reflection.
  function finish(mask: boolean) {
    return canvasMap(1024, 48, c => {
      const r = random(188)
      c.fillStyle = mask ? '#ffffff' : trim
      c.fillRect(0, 0, 1024, 48)
      for (let i = 0; i < 13; i++) {
        const x = 16 + r() * 992, y = 15 + r() * 20, width = 1 + r() ** 2 * 9
        for (let j = 0; j < 18; j++) {
          const u = x + (r() - .5) * width, v = y + (r() - .5) * 3
          const size = .45 + r() * 1.4
          c.fillStyle = mask ? '#999' : '#bf9166'
          c.beginPath()
          c.arc(u, v, size + .5, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = mask ? '#333' : j % 4 ? '#392e29' : '#844629'
          c.beginPath()
          c.arc(u, v, size, 0, Math.PI * 2)
          c.fill()
        }
      }
    })
  }
  const wear = finish(true)
  wear.colorSpace = T.NoColorSpace
  return new T.MeshPhongMaterial({
    map: finish(false), bumpMap: wear, bumpScale: .00014, specularMap: wear, shininess: 58, specular: '#938779',
  })
}

function innerGlaze() {
  const map = canvasMap(512, 256, c => {
    const r = random(402)
    // The last quarter covers the flat bottom. Keep the centre uniform
    // where the meridians meet and collect residue around the bend.
    const wash = c.createLinearGradient(0, 0, 0, 256)
    wash.addColorStop(0, '#d6ceb6')
    wash.addColorStop(.23, '#d6ceb6')
    wash.addColorStop(.26, '#c2b494')
    wash.addColorStop(.32, '#d9d1bb')
    wash.addColorStop(1, '#e6dec9')
    c.fillStyle = wash
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 430; i++) {
      const x = r() * 512
      const y = i < 310 ? 66 + 3 * Math.sin(x * Math.PI / 64) + (r() - .5) * 10 : 76 + r() * 164
      c.fillStyle = i % 3 ? '#8e673523' : '#fffbe644'
      c.beginPath()
      c.ellipse(x, y, .3 + r(), .3 + r() ** 3 * 1.7, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshPhongMaterial({ map, shininess: 29, specular: '#756f60' })
}
