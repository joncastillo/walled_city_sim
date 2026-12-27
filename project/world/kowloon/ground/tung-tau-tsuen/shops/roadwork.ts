import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/surfaces'

// A flat mark painted over a surface without fighting it for depth.
export function decal(g: T.Object3D, map: T.Texture, x: number, y: number, z: number, w: number, d: number, yaw = 0) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), finishFor(map))
  mesh.rotation.set(-Math.PI / 2, 0, yaw)
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}
const finishes = new Map<T.Texture, T.Material>()
function finishFor(map: T.Texture) {
  if (!finishes.has(map)) finishes.set(map, new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  return finishes.get(map)!
}

function speckle(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, tones: string[]) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[Math.floor(r() * tones.length)]
    c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5)
  }
}

// Trench repairs, manhole covers, drips under parked cars and grit along both kerbs, east of x `from`. West of it
// the road wears components/street/road-wear (street-wear.ts).
export function roadWear(g: T.Group, curb: number, farCurb: number, run: number, from: number) {
  oilDrips(g, curb, farCurb, run, from)
  const lay = (...mark: Parameters<typeof decal>) => { if (mark[2] >= from) decal(...mark) }
  const r = random(919)
  const patch = canvasMap(256, 128, c => {
    const edge: [number, number][] = []
    for (let x = 8; x < 248; x += 12) edge.push([x, 10 + r() * 7])
    for (let y = 16; y < 112; y += 12) edge.push([244 + r() * 7, y])
    for (let x = 246; x > 8; x -= 12) edge.push([x, 111 + r() * 7])
    for (let y = 108; y > 16; y -= 12) edge.push([7 + r() * 7, y])
    c.beginPath()
    for (const [x, y] of edge) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = '#5a574e78'
    c.fill()
    c.strokeStyle = '#2a282090'
    c.lineWidth = 2.5
    c.stroke()
    c.save()
    c.clip()
    speckle(c, r, 256, 128, 2600, ['#96928560', '#2b2a2570', '#6a665c60'])
    c.restore()
  })
  const lid = canvasMap(256, 256, c => {
    const disc = (radius: number, fill: string) => {
      c.beginPath()
      c.arc(128, 128, radius, 0, Math.PI * 2)
      c.fillStyle = fill
      c.fill()
    }
    disc(127, '#201f1b')
    disc(118, '#5b564a')
    disc(108, '#2b2924')
    disc(102, '#4a4437')
    c.save()
    c.beginPath()
    c.arc(128, 128, 92, 0, Math.PI * 2)
    c.clip()
    for (let y = 36; y < 228; y += 24) for (let x = 36 + (y / 24 % 2) * 12; x < 228; x += 24) {
      c.fillStyle = '#76705d'
      c.fillRect(x, y, 15, 7)
      c.fillStyle = '#25231d'
      c.fillRect(x, y + 7, 15, 3)
    }
    c.restore()
    for (const x of [62, 194]) { c.fillStyle = '#15140f'; c.fillRect(x - 9, 122, 18, 11) }
    speckle(c, r, 256, 256, 500, ['#8a5a3060', '#18171360'])
  })
  const oil = canvasMap(256, 128, c => {
    for (let i = 0; i < 46; i++) {
      const x = 40 + r() * 176, y = 30 + r() * 68, size = 3 + 24 * r() ** 2
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, '#0d0b08a0')
      fade.addColorStop(1, '#0d0b0800')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const grit = canvasMap(1024, 128, c => {
    const shade = c.createLinearGradient(0, 0, 0, 128)
    shade.addColorStop(0, '#1a150da0')
    shade.addColorStop(1, '#1a150d00')
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = ['#6d645090', '#2c261cb0', '#80765e70', '#453a28a0'][i % 4]
      c.beginPath()
      c.arc(r() * 1024, 128 * r() ** 2.4, .6 + r() * r() * 2.2, 0, Math.PI * 2)
      c.fill()
    }
  })
  for (const [x, z, w, d] of [[-21, -5.1, 3.4, 1.15], [-8.4, -8.6, 2.1, 1.5], [1.8, -5.6, 5.2, .72], [13.5, -9.1, 2.6, 1.3], [22.5, -6, 1.6, 1.1]])
    lay(g, patch, x, .0004 + .0001 * w, z, w, d, (r() - .5) * .05)
  for (const [x, z] of [[-17.4, -8.3], [-4.6, -5.3], [9.2, -8.9], [18.8, -4.7]]) lay(g, lid, x, .0014, z, .68, .68, r() * 3)
  for (const [x, z] of [[-18.5, -9.4], [-6.3, -4.6], [6.9, -4.5], [14.8, -4.6], [2.4, -9.3]]) lay(g, oil, x, .0011, z, 2.1, 1.05, (r() - .5) * .3)
  for (let x = -run / 2 + 2; x < run / 2; x += 4) {
    lay(g, grit, x, .0008, curb - .19, 4, .38)
    lay(g, grit, x, .0008, farCurb + .19, 4, .38, Math.PI)
  }
}

// Sump drips down the middle of each lane and by the parking kerb, with a faint rainbow rim on some.
function oilDrips(g: T.Group, curb: number, farCurb: number, run: number, from: number) {
  let seed = 7
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const map = canvasMap(128, 128, c => {
    for (let i = 0; i < 26; i++) {
      const x = 64 + (r() - .5) * (i ? 90 : 0), y = 64 + (r() - .5) * (i ? 44 : 0), size = i ? 1.5 + r() * r() * 11 : 26
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, '#0b0a08d0')
      blot.addColorStop(.7, '#14110c90')
      blot.addColorStop(.85, i % 5 ? '#14110c30' : '#4a5a7050')
      blot.addColorStop(1, '#14110c00')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const finish = new T.MeshPhongMaterial({ map, transparent: true, depthWrite: false, opacity: .48, shininess: 60, specular: '#3a3a38', polygonOffset: true, polygonOffsetFactor: -2 })
  const lane = (curb - farCurb) / 4
  const count = 16
  const drips = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), finish, count)
  const at = new T.Object3D()
  for (let i = 0; i < count; i++) {
    at.position.set(from + r() * (run / 2 - 1 - from), .0045 + i * .00001, farCurb + lane * (i % 2 ? 1 : 3) + (r() - .5) * .5)
    at.scale.set(.3 + r() * r() * 1.3, 1, .2 + r() * r() * .6)
    at.rotation.y = (r() - .5) * .5
    at.updateMatrix()
    drips.setMatrixAt(i, at.matrix)
  }
  g.add(drips)
}
