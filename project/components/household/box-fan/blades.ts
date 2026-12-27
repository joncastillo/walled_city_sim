import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const bead = new T.MeshStandardMaterial({ color: '#d0d4cc', roughness: .3, metalness: .45 })

let skin: T.MeshStandardMaterial | undefined
// Pale painted aluminium, so the blades still read in a dim corner: dust on the leading edge, grease by the hub.
function bladeSkin() {
  return skin ??= new T.MeshStandardMaterial({ roughness: .4, metalness: .28, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    const r = random(631)
    c.fillStyle = '#a9c1c2'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,245,.1)' : 'rgba(46,44,32,.1)'
      c.fillRect(r() * 256, r() * 256, 2, 2)
    }
    for (let i = 0; i < 700; i++) {
      // The dust clings in a fuzzy band where the edge cuts the air.
      c.fillStyle = `rgba(92,78,54,${.12 + r() * .3})`
      c.fillRect(r() * 256, 46 + (r() - .5) * r() * 70, 2 + r() * 4, 1 + r() * 3)
    }
    const hub = c.createLinearGradient(0, 0, 110, 0)
    hub.addColorStop(0, 'rgba(66,48,24,.55)')
    hub.addColorStop(1, 'rgba(66,48,24,0)')
    c.fillStyle = hub
    c.fillRect(0, 0, 110, 256)
  }) })
}

// One broad paddle blade with its root inside the hub, twisted more at the root than at the tip.
function bladeParts(length: number) {
  const s = new T.Shape()
  s.moveTo(length * .12, -length * .07)
  s.bezierCurveTo(length * .45, -length * .36, length * .95, -length * .34, length, -length * .02)
  s.bezierCurveTo(length * 1.01, length * .36, length * .6, length * .46, length * .12, length * .08)
  const outline = s.getPoints(14)
  outline.push(new T.Vector2(length * .12, 0))
  const lift = (x: number, y: number) => y * (.55 - .3 * x / length)
  // Rings from the middle of the blade out to its outline, so the twist curves smoothly.
  const middle = new T.Vector2(length * .56, length * .02), rings = 5, n = outline.length
  const at: number[] = [], uv: number[] = [], index: number[] = []
  const add = (x: number, y: number) => {
    at.push(x, y, lift(x, y))
    uv.push(x / length, y / length + .5)
  }
  add(middle.x, middle.y)
  for (let k = 1; k <= rings; k++) for (const p of outline) add(middle.x + (p.x - middle.x) * k / rings, middle.y + (p.y - middle.y) * k / rings)
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    index.push(0, 1 + i, 1 + j)
    for (let k = 1; k < rings; k++) {
      const a = 1 + (k - 1) * n, b = 1 + k * n
      index.push(a + i, b + i, b + j, a + i, b + j, a + j)
    }
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sheet.setIndex(index)
  sheet.computeVertexNormals()
  // The rolled edge catches what light there is.
  const curve = new T.CatmullRomCurve3(outline.map(p => new T.Vector3(p.x, p.y, lift(p.x, p.y))), true, 'centripetal')
  return { sheet, edge: new T.TubeGeometry(curve, 64, .0013, 5, true) }
}

export function blades(rotor: T.Group, length: number) {
  const { sheet, edge } = bladeParts(length)
  for (let i = 0; i < 4; i++) for (const [shape, finish] of [[sheet, bladeSkin()], [edge, bead]] as const) {
    const m = new T.Mesh(shape, finish)
    m.rotation.z = i * Math.PI / 2 + .4
    m.position.z = .014
    rotor.add(m)
  }
}
