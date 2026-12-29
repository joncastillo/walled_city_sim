import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// An electrician's screwdriver, standing on its tip at the origin and running up +Y. Metres.
// `long` is the shank, `grip` the handle's radius. `worn` (0 to 1) blackens the flutes and finger waist and scuffs
// the butt. Safe to batch: finishes are shared.
export type Screwdriver = { long?: number, grip?: number, color?: string, cross?: boolean, worn?: number }
const made = new Map<string, T.Material>()
function finish(key: string, make: () => T.Material) {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
const steel = () => finish('steel', () => new T.MeshStandardMaterial({
  color: '#d8dad2', roughness: .32, metalness: .72, vertexColors: true,
}))

// Finger polish on the high spots, dull scratches and knocks near the butt.
let wear: T.Texture | undefined
function gripWear() {
  return wear ??= canvasMap(256, 256, c => {
    const r = random(304)
    c.fillStyle = '#888'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 6; i++) {
      const x = i * 256 / 6
      c.fillStyle = '#595959'
      c.fillRect(x - 9, 70, 18, 100)
    }
    c.fillRect(247, 70, 9, 100)
    for (let i = 0; i < 950; i++) {
      const x = r() * 256, y = r() ** 1.6 * 256
      c.strokeStyle = i % 3 ? 'rgba(255,255,255,.65)' : 'rgba(45,45,45,.45)'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 9 - 4, y + r() * 5)
      c.stroke()
    }
  })
}

const acetate = (color: string, worn: boolean) => finish('grip' + color + worn, () => {
  const roughnessMap = worn ? gripWear() : null
  if (roughnessMap) roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    color, roughness: worn ? .68 : .16, roughnessMap, metalness: .05, envMapIntensity: 1.2, vertexColors: worn,
  })
})

// The turned handle: a collar, a waist for the finger, a swelling palm and a domed butt, cut with six flutes.
function handle(radius: number, length: number, worn: number) {
  const profile = [
    [.62, 0], [.7, .04], [.68, .13], [.9, .16], [.92, .18], [.86, .24], [.74, .34],
    [.8, .46], [1, .66], [1.02, .78], [1, .82], [.94, .88], [.76, .905], [.68, .91],
    [.68, .93], [.74, .935], [.72, .953], [.6, .98], [.36, .996], [0, 1],
  ]
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * radius, y * length)), 36)
  const at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), up = at.getY(i) / length
    const cut = up > .2 && up < .86 ? 1 - .2 * Math.max(0, Math.cos(Math.atan2(z, x) * 6)) ** 3 : 1
    geo.attributes.uv.setY(i, up)
    at.setX(i, x * cut)
    at.setZ(i, z * cut)
  }
  geo.computeVertexNormals()
  // The lathe duplicates its closing meridian. Match the highlights across it.
  const normal = geo.attributes.normal, offset = at.count - profile.length
  for (let i = 0; i < profile.length; i++) {
    const n = new T.Vector3().fromBufferAttribute(normal, i)
    n.add(new T.Vector3().fromBufferAttribute(normal, offset + i)).normalize()
    for (const j of [i, offset + i]) normal.setXYZ(j, n.x, n.y, n.z)
  }
  if (worn) {
    const r = random(Math.round(radius * 1e5 + length * 1e4)), tint = new Float32Array(at.count * 3)
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), up = at.getY(i) / length
      const flute = up > .2 && up < .86 ? Math.max(0, Math.cos(Math.atan2(z, x) * 6)) : 0
      // Dirt packs the flutes, fingers darken the waist and knocks leave the butt pale and dull.
      const dirt = worn * (.6 * flute + (up > .12 && up < .5 ? .3 : 0) + r() * .18)
      const scuff = up > .86 ? worn * r() * .9 : 0
      if (up > .907 && up < .932) tint.set([.085, .08, .075], i * 3)
      else tint.set([1 - dirt * .7 + scuff * .5, 1 - dirt * .75 + scuff, 1 - dirt * .8 + scuff], i * 3)
    }
    tint.copyWithin(offset * 3, 0, profile.length * 3)
    geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  }
  return geo
}

// One continuous skin from the working edge to the rolled lip of the ferrule.
// Each section gives height, half width, half depth and brightness in the steel.
function shaft(long: number, grip: number, cross: boolean, worn: number) {
  const radius = grip * .28, sides = 36
  const points: number[] = [], colors: number[] = [], indices: number[] = []
  function ring(y: number, width: number, depth: number, light: number, recess = 0) {
    const start = points.length / 3
    for (let i = 0; i < sides; i++) {
      const angle = i * Math.PI * 2 / sides
      // Four tapered wings with dirt retained in the ground valleys.
      const cut = recess * [0, .04, .41, .56, .64, .64, .56, .41, .04][i % 9]
      const x = Math.cos(angle), z = Math.sin(angle)
      const flat = (v: number) => Math.tanh(v * 2) / Math.tanh(2)
      const blade = width !== depth
      points.push(width * (blade ? flat(x) : x) * (1 - cut), y, depth * (blade ? flat(z) : z) * (1 - cut))
      const value = 1 - worn * (1 - light + cut * .32)
      colors.push(value, value ** 1.1, value ** 1.25)
      if (start) {
        const a = start + i, b = start + (i + 1) % sides
        indices.push(a - sides, a, b, a - sides, b, b - sides)
      }
    }
  }
  const r = radius
  if (cross) {
    ring(0, .22 * r, .22 * r, .86)
    ring(.45 * r, .56 * r, .56 * r, .45, .72)
    ring(1.8 * r, r, r, .53, 1)
    ring(3.5 * r, r, r, .63, .38)
    ring(4.4 * r, r, r, .8)
  } else {
    ring(0, 1.18 * r, .14 * r, .94)
    ring(.22 * r, 1.23 * r, .18 * r, .56)
    ring(2.8 * r, 1.28 * r, .36 * r, .68)
    ring(5.6 * r, r, r, .83)
  }
  ring(long - .003, r, r, .76)
  ring(long - .002, r, r, .31)
  const lip = grip * .62
  ring(long - .002, lip * .92, lip * .92, .48)
  ring(long - .0014, lip, lip, .91)
  ring(long + .005, lip, lip, .71)
  ring(long + .0056, lip * .95, lip * .95, .29)
  ring(long + .0062, lip, lip, .94)
  ring(long + .009, lip, lip, .57)
  const centre = points.length / 3
  points.push(0, 0, 0)
  colors.push(.62, .59, .55)
  for (let i = 0; i < sides; i++) indices.push(centre, i, (i + 1) % sides)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function screwdriver({ long = .09, grip = .0125, color = '#b3271e', cross = false, worn = 0 }: Screwdriver = {}) {
  const g = new T.Group(), tall = grip * 6.6
  g.add(new T.Mesh(shaft(long, grip, cross, worn), steel()))
  const hand = new T.Mesh(handle(grip, tall, worn), acetate(color, worn > 0))
  hand.position.y = long + .009
  g.add(hand)
  return g
}
