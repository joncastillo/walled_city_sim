import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

function blade(length: number, tail: number, width: number, tip: number) {
  const s = new T.Shape()
  s.moveTo(-width * .7, -tail)
  s.lineTo(width * .7, -tail)
  s.lineTo(width / 2, 0)
  s.lineTo(tip / 2, length - tip)
  s.lineTo(0, length)
  s.lineTo(-tip / 2, length - tip)
  s.lineTo(-width / 2, 0)
  return s
}

// The counterweight and needle are stamped from one sheet.
function sweep(r: number) {
  const s = new T.Shape()
  const neck = .00145, weight = .0058, join = Math.acos(neck / weight)
  s.moveTo(0, r * .84)
  s.lineTo(.0006, r * .83)
  s.lineTo(neck, 0)
  s.absarc(0, -r * .2, weight, join, Math.PI - join, true)
  s.lineTo(-neck, 0)
  s.lineTo(-.0006, r * .83)
  s.closePath()
  return s
}

// Cache one narrow strip per hand. The higher hands cast softer shadows.
const shadows = new Map<string, T.MeshBasicMaterial>()
function shadowStrip(shape: T.Shape, r: number, lift: number) {
  const width = .032, height = .144, offset = .032
  const pixels = 3000
  const cacheKey = `${r}/${lift}`
  let material = shadows.get(cacheKey)
  if (!material) {
    const map = canvasMap(width * pixels, height * pixels, c => {
      c.filter = 'blur(' + lift * 600 + 'px)'
      c.fillStyle = '#24170d'
      c.beginPath()
      for (const p of shape.getPoints()) c.lineTo((width / 2 + p.x) * pixels, (height / 2 + offset - p.y) * pixels)
      c.closePath()
      c.fill()
    })
    material = new T.MeshBasicMaterial({ map, transparent: true, opacity: .32, depthWrite: false })
    shadows.set(cacheKey, material)
  }
  return new T.Mesh(new T.PlaneGeometry(width, height).translate(0, offset, 0), material)
}

export function clockHands(g: T.Group, r: number) {
  const hand = (shape: T.Shape, lift: number, tone: string) => {
    const mesh = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .0004, bevelEnabled: false }),
      new T.MeshStandardMaterial({ color: tone, roughness: .42, metalness: .25 }))
    mesh.position.z = .02 + lift
    const shadow = shadowStrip(shape, r, lift)
    shadow.position.set(lift * .58, -lift * .72, .02 + lift * .08)
    g.add(mesh, shadow)
    return (angle: number) => { mesh.rotation.z = shadow.rotation.z = angle }
  }
  const hours = hand(blade(r * .54, r * .13, .0095, .0062), .003, '#17120e')
  const minutes = hand(blade(r * .8, r * .17, .0068, .0032), .005, '#17120e')
  const seconds = hand(sweep(r), .007, '#b3261c')

  // Open-ended sleeves meet the pressed hands at each level. The cap has a recessed pin.
  const brass = new T.MeshStandardMaterial({ color: '#c39a55', metalness: .53, roughness: .32 })
  function turned(profile: number[][], material = brass) {
    const points = profile.map(([radius, z]) => new T.Vector2(radius, z))
    g.add(new T.Mesh(new T.LatheGeometry(points, 32).rotateX(Math.PI / 2), material))
  }
  turned([[.007, .0207], [.007, .0222], [.0062, .0229], [.003, .023]])
  turned([[.003, .0234], [.003, .025]])
  turned([[.0026, .0254], [.0013, .027]])
  turned([[.0013, .0274], [.0058, .0276], [.006, .028], [.006, .0294], [.0055, .0301], [.0048, .0304],
    [.0025, .0304], [.002, .0299], [.002, .0295]])
  turned([[.00195, .0296], [.0018, .0302], [.0013, .0306], [0, .0307]],
    new T.MeshStandardMaterial({ color: '#433931', roughness: .4 }))

  return (h: number, m: number, s: number) => {
    seconds(-s * Math.PI / 30)
    minutes(-m * Math.PI / 30)
    hours(-(h % 12 + m / 60) * Math.PI / 6)
  }
}
