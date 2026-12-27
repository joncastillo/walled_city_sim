import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { shopReflection } from '../../../materials/shop-reflection'

// An enamelled iron wash basin hung on a nail by its rim, its foot to the room. The wall is at x = 0, the room is
// towards +x and the origin is the middle of the basin. A plain household pattern; sizes are inferred.
const grounds = ['#a9b4ac', '#b9b29a', '#8f3a2e']
const rim = .17

// The outside, from the middle of the sunk base to the rim: [radius, distance from the wall].
const profile: [number, number][] = [[.001, .074], [.05, .0745], [.088, .075], [.094, .084], [.101, .086], [.108, .081],
  [.122, .073], [.14, .056], [.151, .037], [.156, .022], [.159, .016], [.166, .013], [.17, .01]]

const made = new Map<string, T.MeshStandardMaterial>()
// Chips through to the black iron, rimmed with rust, gathered where the ware is knocked: 'bands' gives each height
// (0 to 1 up the canvas) and how many chips it takes. The second map leaves them matt against the glaze.
function enamel(key: string, ground: string, h: number, bands: [number, number, number][], seed: number) {
  let material = made.get(key)
  if (material) return material
  const chips: { x: number, y: number, size: number, shape: number[] }[] = []
  const r = random(seed)
  for (const [at, spread, count] of bands) for (let i = 0; i < count; i++) chips.push({
    x: r() * 1024, y: (1 - at + (r() - .5) * spread) * h, size: 1.5 + r() * r() * r() * 13,
    shape: Array.from({ length: 11 }, () => .45 + r() * .8),
  })
  const patch = (c: CanvasRenderingContext2D, chip: typeof chips[number], grow: number, colour: string) => {
    c.fillStyle = colour; c.beginPath()
    chip.shape.forEach((d, k) => {
      const a = k / chip.shape.length * Math.PI * 2, far = chip.size * d * grow
      c.lineTo(chip.x + Math.cos(a) * far * 1.3, chip.y + Math.sin(a) * far)
    })
    c.fill()
  }
  const map = canvasMap(1024, h, c => {
    const q = random(seed + 7)
    c.fillStyle = ground; c.fillRect(0, 0, 1024, h)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 3 ? 'rgba(90,72,40,.035)' : 'rgba(255,252,232,.045)'
      c.beginPath(); c.ellipse(q() * 1024, q() * h, 6 + q() * 40, 3 + q() * 14, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(56,42,24,${.08 + q() * .22})`; c.fillRect(q() * 1024, q() * h, 1, 1) }
    // Hair cracks in the glaze.
    c.strokeStyle = 'rgba(52,38,22,.22)'; c.lineWidth = .7
    for (let i = 0; i < 26; i++) {
      let x = q() * 1024, y = q() * h
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 6; k++) c.lineTo(x += (q() - .5) * 16, y += q() * 7)
      c.stroke()
    }
    // The sunk base closes on the lathe's pole, where any mark would be drawn out into a pinwheel.
    const base = c.createLinearGradient(0, h * .72, 0, h * .86)
    base.addColorStop(0, ground + '00'); base.addColorStop(1, ground)
    c.fillStyle = base; c.fillRect(0, h * .72, 1024, h * .28)
    for (const chip of chips) {
      patch(c, chip, 1.7, 'rgba(128,72,26,.3)')
      patch(c, chip, 1.2, '#7a4a20')
      patch(c, chip, .78, '#1f1913')
    }
  })
  const roughnessMap = canvasMap(1024, h, c => {
    c.fillStyle = '#343434'; c.fillRect(0, 0, 1024, h)
    for (const chip of chips) patch(c, chip, 1.2, '#c8c8c8')
  })
  roughnessMap.colorSpace = T.NoColorSpace
  material = new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, metalness: .05, side: T.DoubleSide,
    envMap: shopReflection(), envMapIntensity: .7 })
  made.set(key, material)
  return material
}

let shell: T.BufferGeometry | undefined, bead: T.BufferGeometry | undefined

export function hungBasin(seed: number) {
  const g = new T.Group(), kind = seed % grounds.length
  // The lathe turns about y: tip it so that the axis points out of the wall.
  shell ??= new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 64).rotateZ(-Math.PI / 2)
  bead ??= new T.TorusGeometry(rim, .0065, 10, 64).rotateY(Math.PI / 2)
  const v = (i: number) => i / (profile.length - 1)
  const body = enamel('body' + kind, grounds[kind], 256, [[v(4), .03, 34], [v(11), .08, 14], [.55, .7, 5]], 311 + kind)
  const lip = enamel('lip' + kind, '#27395c', 32, [[.5, 1, 30]], 97 + kind)
  for (const [geometry, material, x] of [[shell, body, 0], [bead, lip, .01]] as const) {
    const m = new T.Mesh(geometry, material)
    m.position.x = x
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  // Turned a little on its nail, so that no two hang with the same chips uppermost.
  for (const m of g.children) m.rotation.x = random(seed * 17 + 5)() * Math.PI * 2
  rod(g, [0, .179, 0], [.028, .184, 0], .004, '#4a3a2a', 6)
  wire(g, [[.012, .168, -.02], [.022, .19, 0], [.012, .168, .02]], .0018, '#8a877c')
  return g
}
