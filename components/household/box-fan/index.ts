import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Painted pressed casing: sun-yellowed patches, grease and dust settled on top, chips at the corners.
const casings = new Map<string, T.MeshStandardMaterial>()
function casing(tone: string) {
  if (!casings.has(tone)) {
    const map = canvasMap(256, 256, c => {
      let seed = 71
      const r = () => (seed = seed * 48271 % 2147483647) / 2147483647
      c.fillStyle = tone
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 220; i++) {
        c.fillStyle = ['#6a3e1416', '#2a1c0c14', '#e8dcb012'][i % 3]
        c.beginPath()
        c.ellipse(r() * 256, r() * 256, 4 + r() * 22, 3 + r() * 16, r() * 3, 0, 7)
        c.fill()
      }
      for (let i = 0; i < 600; i++) {
        c.fillStyle = i % 3 ? '#1a120850' : '#efe6c840'
        c.fillRect(r() * 256, r() * r() * 256, 1 + r() * 2, 1 + r() * 2)
      }
      for (let i = 0; i < 60; i++) {
        c.fillStyle = i % 2 ? '#4a2a12b0' : '#8a867aa0'
        const corner = (v: number) => i % 3 ? (v < .5 ? v * 36 : 256 - (v - .5) * 36) : v * 256
        c.fillRect(corner(r()), corner(r()), 1 + r() * 6, 1 + r() * 3)
      }
      const foot = c.createLinearGradient(0, 170, 0, 256)
      foot.addColorStop(0, '#1e140a00')
      foot.addColorStop(1, '#1e140a90')
      c.fillStyle = foot
      c.fillRect(0, 170, 256, 86)
    })
    casings.set(tone, new T.MeshStandardMaterial({ map, roughness: .46, metalness: .15 }))
  }
  return casings.get(tone)!
}

// A square floor fan, switched off. Base at the origin, front faces +Z; 0.16 deep.
export function boxFan(size = .5, tone = '#6f7360') {
  const g = new T.Group(), half = size / 2, mouth = size * .43
  const shell = casing(tone).clone()
  shell.map = shell.map!.clone()
  shell.map.repeat.set(1 / size, 1 / size)
  shell.map.offset.set(.5, .5)
  const steel = new T.MeshStandardMaterial({ color: '#b4b2a4', metalness: .7, roughness: .4 })
  const dark = new T.MeshStandardMaterial({ color: '#1b1a15', roughness: .7 })

  // One pressed frame with rounded corners and a round mouth.
  const edge = half - .006, bend = size * .09, face = new T.Shape()
  face.moveTo(-edge + bend, -edge)
  face.lineTo(edge - bend, -edge)
  face.quadraticCurveTo(edge, -edge, edge, -edge + bend)
  face.lineTo(edge, edge - bend)
  face.quadraticCurveTo(edge, edge, edge - bend, edge)
  face.lineTo(-edge + bend, edge)
  face.quadraticCurveTo(-edge, edge, -edge, edge - bend)
  face.lineTo(-edge, -edge + bend)
  face.quadraticCurveTo(-edge, -edge, -edge + bend, -edge)
  face.holes.push(new T.Path().absarc(0, 0, mouth, 0, Math.PI * 2, true))
  const frame = new T.Mesh(new T.ExtrudeGeometry(face, { depth: .14, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 3, curveSegments: 28 }), shell)
  frame.position.set(0, half, -.072)
  g.add(frame)
  const ring = (radius: number, z: number, gauge: number, material: T.Material) => {
    const hoop = new T.Mesh(new T.TorusGeometry(radius, gauge, 6, 44), material)
    hoop.position.set(0, half, z)
    g.add(hoop)
  }
  ring(mouth + .004, .077, .005, steel)

  // Behind the blades: the motor on its cross stays and the back guard.
  box(g, [0, half, -.074], [mouth * 1.9, mouth * 1.9, .002], dark)
  rod(g, [0, half, -.072], [0, half, -.026], size * .11, dark, 20)
  for (const a of [.785, 2.356, 3.927, 5.498]) rod(g, [0, half, -.062], [Math.cos(a) * mouth, half + Math.sin(a) * mouth, -.062], .006, dark, 6)

  // Five broad pitched blades of blue plastic round a hub.
  const rotor = new T.Group()
  rotor.name = 'fan-rotor'
  rotor.position.y = half
  g.add(rotor)
  const leaf = new T.Shape()
  leaf.moveTo(mouth * .14, -mouth * .1)
  leaf.bezierCurveTo(mouth * .5, -mouth * .38, mouth * .96, -mouth * .34, mouth * .9, mouth * .05)
  leaf.bezierCurveTo(mouth * .84, mouth * .46, mouth * .36, mouth * .42, mouth * .12, mouth * .1)
  const plastic = new T.MeshStandardMaterial({ color: '#5d8088', roughness: .32, side: T.DoubleSide })
  const sheet = new T.ShapeGeometry(leaf, 14)
  const at = sheet.attributes.position
  // Cup and twist each blade about its own length.
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getY(i) * .42 - (at.getY(i) / mouth) ** 2 * size * .03)
  sheet.computeVertexNormals()
  for (let i = 0; i < 5; i++) {
    const blade = new T.Mesh(sheet, plastic)
    blade.rotation.z = i * Math.PI * .4 + .35
    rotor.add(blade)
  }
  rod(rotor, [0, 0, -.026], [0, 0, .028], size * .075, plastic, 24)

  // The front guard: hoops, bent spokes and the maker's boss.
  for (let i = 1; i < 6; i++) ring(mouth * i / 6 + .008, .072 - (i / 6) ** 4 * .004, .0015, steel)
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9, point = (d: number, z: number): [number, number, number] => [Math.cos(a) * mouth * d, half + Math.sin(a) * mouth * d, z]
    rod(g, point(.14, .082), point(.66, .076), .0017, steel, 5)
    rod(g, point(.66, .076), point(1, .072), .0017, steel, 5)
  }
  rod(g, [0, half, .066], [0, half, .088], size * .07, shell, 24)
  rod(g, [0, half, .088], [0, half, .091], size * .045, steel, 24)

  // Carrying handle, timer and speed knobs, and two bar feet.
  const grip = size * .17
  for (const s of [-1, 1]) rod(g, [s * grip, size - .008, 0], [s * grip * .85, size + .03, 0], .007, steel, 10)
  rod(g, [-grip * .85, size + .03, 0], [grip * .85, size + .03, 0], .011, dark, 12)
  for (const s of [-1, 1]) {
    const x = s * (half - size * .11), y = size * .105
    rod(g, [x, y, .074], [x, y, .08], size * .048, steel, 20)
    rod(g, [x, y, .08], [x, y, .097], size * .033, dark, 18)
    box(g, [x, y + size * .017, .098], [.004, size * .03, .002], '#d8d0b8')
    box(g, [s * half * .66, .008, 0], [.035, .016, .19], dark)
  }
  return g
}
