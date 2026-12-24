import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/surfaces'

// The enamel bucket left under the running tap, with the wet it throws round itself.
export const bucketAt = { x: -.53, z: -.45, water: .166, radius: .112 }

function blueEnamel() {
  return canvasMap(512, 256, c => {
    const r = random(262)
    c.fillStyle = '#3d7398'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 3 ? 'rgba(14,22,28,.18)' : 'rgba(196,214,220,.16)'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1 + r() * r() * 34)
    }
    const low = c.createLinearGradient(0, 140, 0, 256)
    low.addColorStop(0, 'rgba(40,30,18,0)')
    low.addColorStop(1, 'rgba(40,30,18,.75)')
    c.fillStyle = low
    c.fillRect(0, 140, 512, 116)
    // Enamel chips show black iron ringed in rust, mostly at the rim and foot.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = i % 3 === 0 ? r() * 256 : i % 3 === 1 ? r() ** 3 * 30 : 256 - r() ** 3 * 34
      const size = 1.5 + r() ** 3 * 10
      for (const [tone, part] of [['rgba(138,78,34,.75)', 1], ['#1f1b18', .6]] as const) {
        c.fillStyle = tone
        c.beginPath()
        for (let k = 0; k < 8; k++) {
          const a = k * .785, d = size * part * (.55 + r() * .6)
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .8)
        }
        c.fill()
      }
    }
  })
}

function wetPaving() {
  const map = canvasMap(256, 256, c => {
    const r = random(77)
    for (let i = 0; i < 90; i++) {
      const a = r() * 6.3, d = r() ** .8 * 92, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d
      const radius = i < 70 ? 12 + r() * 24 : 2 + r() * 5, pool = c.createRadialGradient(x, y, 0, x, y, radius)
      pool.addColorStop(0, 'rgba(22,28,26,.3)')
      pool.addColorStop(1, 'rgba(22,28,26,0)')
      c.fillStyle = pool
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .05,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

export function standpipeBucket(g: T.Group) {
  const { x, z, water } = bucketAt
  const enamelled = new T.MeshStandardMaterial({ map: blueEnamel(), roughness: .3, side: T.DoubleSide })
  const rim = new T.MeshStandardMaterial({ color: '#1f2b38', roughness: .35, metalness: .2 })
  // A turned wall: rolled foot, two pressed ribs and a flared lip.
  const wall = [[0, .012], [.096, .012], [.101, 0], [.108, .006], [.109, .02], [.114, .075], [.118, .082], [.116, .09],
    [.124, .165], [.128, .172], [.126, .18], [.131, .208]].map(([r, y]) => new T.Vector2(r, y))
  const body = new T.Mesh(new T.LatheGeometry(wall, 40), enamelled)
  body.position.set(x, 0, z)
  g.add(body)
  const lip = new T.Mesh(new T.TorusGeometry(.131, .0065, 8, 48), rim)
  lip.rotation.x = Math.PI / 2
  lip.position.set(x, .209, z)
  g.add(lip)
  const surface = new T.Mesh(new T.CircleGeometry(.123, 40), new T.MeshStandardMaterial({ color: '#3a5a5e', transparent: true, opacity: .38, roughness: .03, depthWrite: false }))
  surface.rotation.x = -Math.PI / 2
  surface.position.set(x, water - .002, z)
  g.add(surface)
  // The wire bail rests back against the lip, with a wooden grip.
  for (const side of [-1, 1]) {
    const ear = new T.Mesh(new T.TorusGeometry(.012, .0035, 6, 16), rim)
    ear.rotation.y = Math.PI / 2
    ear.position.set(x + side * .133, .196, z)
    g.add(ear)
  }
  wire(g, [[x - .136, .196, z], [x - .145, .165, z - .06], [x - .095, .112, z - .13], [x, .092, z - .152],
    [x + .095, .112, z - .13], [x + .145, .165, z - .06], [x + .136, .196, z]], .0034, rim)
  wire(g, [[x - .036, .095, z - .1505], [x, .092, z - .153], [x + .036, .095, z - .1505]], .0095, new T.MeshStandardMaterial({ color: '#8a6438', roughness: .7 }))
  const wet = new T.Mesh(new T.PlaneGeometry(.78, .66), wetPaving())
  wet.rotation.x = -Math.PI / 2
  wet.position.set(x + .02, .005, z - .04)
  g.add(wet)
}

// Water beads gathered under the unions of the supply rail, ready to fall.
export function railDrips(g: T.Group, spots: [number, number, number][]) {
  const bead = new T.SphereGeometry(.0048, 10, 8)
  const wet = new T.MeshStandardMaterial({ color: '#c4d6d8', roughness: .02, metalness: .4, transparent: true, opacity: .7 })
  for (const [x, y, z] of spots) {
    const drop = new T.Mesh(bead, wet)
    drop.scale.y = 1.6
    drop.position.set(x, y - .006, z)
    g.add(drop)
  }
}

// Bend a hose run round the bucket: push its low points out past the wall.
export function clearOfBucket(points: [number, number, number][]) {
  return points.map(([x, y, z]): [number, number, number] => {
    const dx = x - bucketAt.x, dz = z - bucketAt.z, away = Math.hypot(dx, dz), keep = .18
    if (y > .26 || away >= keep) return [x, y, z]
    const scale = keep / (away || 1)
    return [bucketAt.x + dx * scale, y, bucketAt.z + dz * scale]
  })
}
