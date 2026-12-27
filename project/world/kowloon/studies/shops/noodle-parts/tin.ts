import { T, canvasMap, random } from '../kit'

// A round storage tin with rolled seams, a paper label and a fitted lid. Origin at the middle of its base.
const labels = new Map<string, T.Material>()
let steel: T.Material
export function storeTin(radius: number, height: number, color: string, seed: number) {
  const g = new T.Group(), r = random(seed * 53 + 1)
  steel ??= new T.MeshStandardMaterial({ color: '#8f8a7a', metalness: .75, roughness: .42 })
  let label = labels.get(color)
  if (!label) labels.set(color, label = new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(256, 128, c => {
    const s = random(color.length * 17 + color.charCodeAt(1))
    c.fillStyle = color
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#e4d6ac'
    c.fillRect(0, 14, 256, 8)
    c.fillRect(0, 106, 256, 8)
    for (const x of [64, 192]) {
      c.fillRect(x - 36, 32, 72, 64)
      c.fillStyle = '#7a2418'
      c.font = 'bold 40px "KaiTi","Noto Serif CJK TC",serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(x < 128 ? '\u9e7c' : '\u9e7d', x, 65)
      c.fillStyle = '#e4d6ac'
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = s() < .5 ? '#2a1a0a50' : '#f0e8d028'
      c.fillRect(s() * 256, s() * 128, 1 + s() * 4, 1 + s() * 3)
    }
  }) }))
  const add = (geometry: T.BufferGeometry, material: T.Material, y: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.y = y
    g.add(m)
    return m
  }
  add(new T.CylinderGeometry(radius, radius, height, 28, 1, true), label, height / 2).rotation.y = r() * 6
  add(new T.CircleGeometry(radius, 28).rotateX(-Math.PI / 2), steel, height * .998)
  add(new T.CylinderGeometry(radius * 1.04, radius * 1.04, height * .14, 28), steel, height * .95)
  for (const y of [.004, height * .882]) add(new T.TorusGeometry(radius * 1.02, .0028, 6, 32).rotateX(Math.PI / 2), steel, y)
  add(new T.CylinderGeometry(.008, .011, .01, 12), steel, height * 1.02 + .004)
  return g
}
