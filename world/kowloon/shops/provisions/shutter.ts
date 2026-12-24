import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { scan } from '../../../../materials/scans'
import { aged } from '../../../../materials/oxidation'

// The shutter rolled up for the day: the slats wound on their drum under a tin hood, the last few hanging in
// their channels, and the bottom bar with its lifts, lock and padlock. In the front's frame, street toward -X.
const west = .17, east = 1.074, wide = east - west, middle = (west + east) / 2

export function shopShutter(g: T.Group) {
  const maps = scan('painted_metal_shutter')
  const steel = new T.MeshStandardMaterial({ ...maps, color: new T.Color('#86a294').multiplyScalar(3), roughness: .8, metalness: .25, envMapIntensity: .4, side: T.DoubleSide })
  const iron = aged('#4d554c'), rust = aged('#6d4a30')
  // A sheet along the shop front following `profile` (x, y pairs), with picture coordinates in metres.
  const sheet = (profile: [number, number][], finish: T.Material, from = west, to = east) => {
    const geometry = new T.PlaneGeometry(1, 1, 24, profile.length - 1), at = geometry.attributes.position, uv = geometry.attributes.uv
    let run = 0
    for (let row = 0; row < profile.length; row++) {
      if (row) run += Math.hypot(profile[row][0] - profile[row - 1][0], profile[row][1] - profile[row - 1][1])
      for (let col = 0; col <= 24; col++) {
        const i = row * 25 + col, z = to + (from - to) * col / 24
        at.setXYZ(i, profile[row][0], profile[row][1], z)
        uv.setXY(i, z / 2, run / 2)
      }
    }
    geometry.computeVertexNormals()
    g.add(new T.Mesh(geometry, finish))
  }
  // Curved slats, each hooked into the next.
  const slats: [number, number][] = []
  for (let n = 0; n < 6; n++) for (let k = 0; k <= 6; k++)
    slats.push([1.456 - .013 * Math.sin(Math.PI * k / 6) ** .6, 2.178 - (n + k / 6) * .0535])
  sheet(slats, steel)
  for (let n = 1; n < 6; n++) box(g, [1.4545, 2.178 - n * .0535, middle], [.004, .005, wide], '#1c211d')
  // The wound drum, its turns showing as ridges, and the hood bent over it.
  const drum: [number, number][] = []
  for (let i = 0; i <= 112; i++) {
    const a = i / 112 * Math.PI * 2, reach = .078 + .007 * Math.abs(Math.sin(a * 7))
    drum.push([1.53 - Math.cos(a) * reach, 2.245 + Math.sin(a) * reach])
  }
  sheet(drum, steel)
  const hood: [number, number][] = []
  for (let i = 0; i <= 14; i++) { const a = .1 + i / 14 * 1.75; hood.push([1.53 - Math.cos(a) * .108, 2.248 + Math.sin(a) * .108]) }
  hood.unshift([1.4235, 2.232])
  sheet(hood, steel, west - .02, east + .02)
  rod(g, [1.4235, 2.232, west - .02], [1.4235, 2.232, east + .02], .006, iron, 8)
  for (const z of [west - .014, east + .014]) {
    const plate = new T.Mesh(new T.CylinderGeometry(.104, .104, .008, 24), iron)
    plate.rotation.x = Math.PI / 2
    plate.position.set(1.53, 2.248, z)
    g.add(plate)
    rod(g, [1.53, 2.248, z - .016], [1.53, 2.248, z + .016], .018, rust, 10)
    // Guide channel the slats run in.
    const side = z < middle ? 1 : -1, edge = z + side * .012
    box(g, [1.437, 1.99, edge], [.008, .4, .026], iron)
    box(g, [1.466, 1.99, edge], [.008, .4, .026], iron)
    for (const y of [1.83, 2.0, 2.15]) rod(g, [1.433, y, edge], [1.428, y, edge], .006, rust, 8)
  }
  // Bottom bar: angle iron, a rubber lip, two lifting handles, the lock and the padlock on its hasp.
  box(g, [1.445, 1.838, middle], [.05, .048, wide + .01], iron)
  box(g, [1.445, 1.81, middle], [.022, .009, wide], '#17150f')
  for (const z of [middle - .27, middle + .27])
    wire(g, [[1.42, 1.842, z - .05], [1.398, 1.828, z - .038], [1.398, 1.828, z + .038], [1.42, 1.842, z + .05]], .0062, rust)
  box(g, [1.416, 1.84, middle], [.009, .034, .075], rust)
  rod(g, [1.412, 1.84, middle], [1.406, 1.84, middle], .009, '#b59a58', 12)
  const brass = new T.MeshStandardMaterial({ color: '#c4a454', roughness: .35, metalness: .6, envMapIntensity: 1, emissive: '#2a2008' })
  wire(g, [[1.415, 1.828, .93], [1.415, 1.798, .93], [1.415, 1.788, .943], [1.415, 1.798, .956], [1.415, 1.816, .956]], .0055, '#c4c2b4')
  box(g, [1.415, 1.776, .943], [.02, .04, .048], brass)
  rod(g, [1.404, 1.778, .943], [1.402, 1.778, .943], .006, '#17120c', 8)
  // Rust weeps from the slat joints and the bar.
  const streak = random(905), run = new T.MeshLambertMaterial({ color: '#70381c', transparent: true, opacity: .75 })
  for (let i = 0; i < 34; i++) {
    const h = .008 + streak() ** 2 * .05, z = west + .03 + streak() * (wide - .06), joint = 1 + Math.floor(streak() * 5)
    box(g, [1.4425, 2.178 - joint * .0535 - h / 2 - .003, z], [.0012, h, .002 + streak() * .006], run)
  }
  const hours = shelfTag('\u665a\u5341\u4e00\u9ede\u6536', 'OPEN 7 - 11', .24)
  hours.position.set(1.436, 2.01, .62)
  hours.rotation.y = -Math.PI / 2
  g.add(hours)
  for (const z of [.51, .73]) box(g, [1.4345, 2.068, z], [.002, .022, .04], '#b89a58')
}
