import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

let bands: T.MeshStandardMaterial | undefined
let iron: T.MeshStandardMaterial | undefined
let amber: T.MeshStandardMaterial | undefined

function paintedBands() {
  return bands ??= new T.MeshStandardMaterial({ roughness: .48, map: canvasMap(192, 1536, c => {
    const r = random(88)
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? '#dfdcd0' : '#242320'
      c.fillRect(0, i * 192, 192, 192)
    }
    // Thin runs below chipped paint, with most of the grit down at the kerb.
    for (let i = 0; i < 1350; i++) {
      const x = 5 + r() * 182, y = 1536 * (1 - r() ** 2)
      const size = .25 + r() ** 4 * 2.8
      if (size > 2.3) {
        const run = c.createLinearGradient(x, y, x, y + 44)
        run.addColorStop(0, '#8651286a')
        run.addColorStop(1, '#86512800')
        c.fillStyle = run
        c.fillRect(x, y, size * .65, 44)
      }
      c.fillStyle = r() < .35 ? '#6c41269c' : r() < .6 ? '#23190866' : '#d8c7a754'
      c.beginPath()
      c.ellipse(x, y, size, size * (.3 + r()), r() * Math.PI, 0, 2 * Math.PI)
      c.fill()
    }
    const foot = c.createLinearGradient(0, 1260, 0, 1536)
    foot.addColorStop(0, '#39271000')
    foot.addColorStop(.86, '#39271044')
    foot.addColorStop(1, '#281d13bc')
    c.fillStyle = foot
    c.fillRect(0, 1260, 192, 276)
  }) })
}

function casting() {
  return iron ??= new T.MeshStandardMaterial({
    roughness: .61, metalness: .28, vertexColors: true,
    map: canvasMap(256, 128, c => {
      const r = random(19)
      c.fillStyle = '#444341'
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 5400; i++) {
        c.fillStyle = r() < .18 ? '#9b562a99' : r() < .5 ? '#e2d6bc38' : '#120f0860'
        c.fillRect(r() * 256, r() * 128, .5 + r() * 2, .5 + r() * 1.3)
      }
    }),
  })
}

function lens() {
  if (amber) return amber
  const map = canvasMap(384, 128, c => {
    const r = random(7)
    const tint = c.createLinearGradient(0, 0, 0, 128)
    tint.addColorStop(0, '#874819')
    tint.addColorStop(.22, '#ffc448')
    tint.addColorStop(.52, '#ffe189')
    tint.addColorStop(.9, '#ffaf37')
    tint.addColorStop(1, '#9c4c13')
    c.fillStyle = tint
    c.fillRect(0, 0, 384, 128)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = r() < .65 ? '#60381832' : '#ffefd538'
      c.fillRect(r() * 384, r() ** 2 * 128, .4 + r() * 1.5, .7)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  amber = new T.MeshStandardMaterial({
    color: '#fbab26', map, emissive: '#ffb134', emissiveMap: map, roughness: .29,
  })
  return amber
}

// Radius, elevation in metres and optional brightness for rubbed edges and recessed joints.
type Ring = [number, number, number?]
function turned(profile: Ring[], sides = 40) {
  const points = profile.map(([radius, y]) => new T.Vector2(radius, y))
  const shape = new T.LatheGeometry(points, sides)
  // Give long sections more texture space than narrow bevels.
  const distance = [0]
  for (let j = 1; j < points.length; j++) {
    distance.push(distance[j - 1] + points[j].distanceTo(points[j - 1]))
  }
  const colors = []
  for (let i = 0; i <= sides; i++) {
    for (let j = 0; j < profile.length; j++) {
      const shade = profile[j][2] ?? 1
      colors.push(shade, shade, shade)
      shape.attributes.uv.setY(i * profile.length + j, distance[j] / distance[distance.length - 1])
    }
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shape
}

// Origin at pavement level. The sizes, cast profiles and flash timing are estimates.
// Preview both posts at the city4 kerb on Tung Tau Tsuen Road.
export function belishaBeacon() {
  const g = new T.Group()
  const metal = casting()
  const shaft = .043, foot = .14, shoulder = 2.29
  // One open shell from the flange to the shaft. Leave room under it for the contact shadow.
  g.add(new T.Mesh(turned([
    [.086, .002, .32], [.089, .005, .6], [.089, .023], [.088, .026, 1.6], [.085, .028],
    [.059, .028, .54], [.056, .031], [.054, .038], [.05, .111], [.05, .116, .5],
    [.054, .119], [.054, .134], [.053, .137, 1.7], [.05, foot], [shaft, foot, .4],
  ]), metal))
  const washer = turned([[.011, .028], [.011, .030], [.010, .031, 1.8], [0, .031]], 16)
  const bolt = turned([[.009, .031, .5], [.009, .041], [.007, .043, 2], [0, .043]], 6)
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + .6
    for (const part of [washer, bolt]) {
      const mesh = new T.Mesh(part, metal)
      mesh.position.set(.072 * Math.cos(angle), 0, .072 * Math.sin(angle))
      mesh.rotation.y = angle + i * .21
      g.add(mesh)
    }
  }
  g.add(new T.Mesh(turned([[shaft, foot], [shaft, shoulder]]), paintedBands()))

  // Cut the sphere at both seats. Matching rings leave no hidden caps or intersecting glass.
  const globe: Ring[] = []
  const bottom = Math.acos(.13 / .15), top = Math.acos(-.14 / .15)
  for (let i = 0; i <= 26; i++) {
    const a = bottom + (top - bottom) * i / 26
    globe.push([.15 * Math.sin(a), 2.5 - .15 * Math.cos(a)])
  }
  g.add(new T.Mesh(turned([
    [shaft, shoulder], [.051, shoulder], [.054, 2.294, 1.6], [.054, 2.305], [.051, 2.308, .55],
    [.052, 2.313], [.068, 2.344], [.074, 2.35], [.086, 2.352], [.089, 2.355, 1.8],
    [.089, 2.363], [.086, 2.366], [.078, 2.366, .36], [.078, 2.37, .4], globe[0],
  ]), metal))
  const lamp = new T.Mesh(turned(globe), lens())
  // Both lamps follow the same clock. Soften the rise and decay of the filament.
  lamp.onBeforeRender = () => {
    const phase = Math.sin(performance.now() * Math.PI / 500)
    lamp.material.emissiveIntensity = .055 + 1.35 * T.MathUtils.smoothstep(phase, -.45, .45)
  }
  g.add(lamp)
  g.add(new T.Mesh(turned([
    globe[globe.length - 1], [.057, 2.641, .5], [.058, 2.644], [.056, 2.647, 1.6],
    [.031, 2.655], [.014, 2.656], [.011, 2.663], [0, 2.665],
  ]), metal))
  g.add(contactShadow(.42, .42, .001))
  return g
}
