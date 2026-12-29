import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// The clinic trough has a wet film at .009 m (lane-clinic.ts). Keep the wave troughs above it.
export const poolLevel = .0105
const runLength = .215

// One surface from the impact to the mortar. Coordinates in the plan are x,z, so clockwise faces point up.
function surface(hit: T.Vector3, edge: T.Vector2[], width: number, depth: number, low: boolean) {
  const sides = low ? 16 : 36, rings = low ? 12 : 24
  const point = (x: number, z: number) => new T.Vector2(x, z)
  const rim = [point(0, 0), point(0, depth), point(width, depth), point(width, 0)]
  const centre = point(runLength, .19)
  const origin = point(hit.x, hit.z).sub(centre)
  const hole = edge.map(v => v.clone().sub(origin))
  const circle = Array.from({ length: sides }, (_, i) => {
    const a = i * 2 * Math.PI / sides
    return point(centre.x + .068 * Math.cos(a), centre.y + .068 * Math.sin(a))
  })
  const indices = T.ShapeUtils.triangulateShape(rim, [hole, circle]).flat().reverse()
  const points = [...rim, ...hole, ...circle].map(v => new T.Vector3(v.x, 0, v.y))
  // Join the wave crests to the still water at the same vertices. The inner lip rises around a shallow dimple.
  for (let j = rings - 1; j >= 0; j--) {
    const first = points.length, outer = first - sides, t = j / rings
    for (let i = 0; i < sides; i++) {
      const a = i * 2 * Math.PI / sides, next = (i + 1) % sides
      const phase = t * 21 + .65 * Math.sin(3 * a + t * 4) + .3 * Math.sin(7 * a)
      const wave = .001 * Math.sin(phase - 1.6) * (1 - t) * (.74 + .26 * Math.cos(4 * a + t * 6))
      if (j) {
        const p = centre.clone().lerp(circle[i], t)
        points.push(new T.Vector3(p.x, wave, p.y))
        indices.push(first + i, first + next, outer + next, first + i, outer + next, outer + i)
      } else indices.push(first, outer + next, outer + i)
    }
  }
  points.push(new T.Vector3(centre.x, -.0008, centre.y))
  const geometry = new T.BufferGeometry().setFromPoints(points)
  geometry.setIndex(indices)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(p => [p.x / width, 1 - p.z / depth]), 2))
  geometry.computeVertexNormals()
  return { geometry, origin, centre }
}

// Wet concrete shows through the pool. Use the same footprint for darkening and for the change in shine.
function finish(width: number, depth: number, centre: T.Vector2, base: T.Vector2) {
  const size = 512
  const paint = (shine: boolean) => canvasMap(size, size, c => {
    const r = random(5523)
    c.scale(size / width, size / depth)
    if (shine) {
      c.fillStyle = '#cecece'
      c.fillRect(0, 0, width, depth)
    }
    const spot = (x: number, z: number, radius: number, colour: string, strength: number, core: number) => {
      const fade = c.createRadialGradient(x, z, core * radius, x, z, radius)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour + '00')
      c.globalAlpha = strength
      c.fillStyle = fade
      c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
    }
    const damp = shine ? '#888888' : '#372b1c', wet = shine ? '#161616' : '#1b201b'
    const { x, y: z } = centre
    spot(x, z, .145, damp, .36, .48)
    spot(x, z, .089, wet, .52, .72)
    // Water finds a narrow course west over the rough cement.
    let drift = 0
    for (let i = 0; i < 33; i++) {
      drift += (r() - .43) * .008
      const radius = (.018 + r() * .008) * (1 - i / 45)
      spot(x - .006 * i, z + drift, radius * 1.8, damp, .12, .45)
      spot(x - .006 * i, z + drift, radius, wet, .24, .76)
    }
    for (let i = 0; i < 150; i++) {
      const a = r() * 2 * Math.PI, d = .066 + r() ** 2 * .11
      const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
      spot(px, pz, .001 + r() ** 4 * .016, wet, .22 + r() * .31, .63)
    }
    // Rust leaches out at the repair. Keep the darkest shade tight against its broken edge.
    spot(base.x, base.y, .107, damp, .44, .38)
    if (!shine) {
      spot(base.x, base.y, .078, '#100e09', .66, .48)
      // Soften the shadow at the two corners of the post.
      c.save()
      c.translate(width, base.y - .1)
      c.scale(1, 3.4)
      spot(0, 0, .052, '#100e09', .42, .12)
      c.restore()
      // Broken lines of suds collect at the slow edge of the flow.
      for (let i = 0; i < 100; i++) {
        const a = 2.1 + r() * 1.45, d = .077 + .007 * Math.sin(6 * a) + r() ** 3 * .012
        spot(x + d * Math.cos(a), z + d * Math.sin(a), .0006 + r() ** 3 * .002, '#d6ceae', .36, .42)
      }
      c.globalAlpha = 1
      c.globalCompositeOperation = 'destination-out'
      for (const [dx, dz, start] of [[.018, 0, 0], [0, .035, 0], [0, -.042, depth]]) {
        const fade = c.createLinearGradient(0, start, dx, start + dz)
        fade.addColorStop(0, '#000')
        fade.addColorStop(1, '#0000')
        c.fillStyle = fade
        c.fillRect(0, 0, width, depth)
      }
    }
  })
  const map = paint(false), roughnessMap = paint(true)
  for (const m of [map, roughnessMap]) m.wrapS = m.wrapT = T.ClampToEdgeWrapping
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, transparent: true, depthWrite: false })
}

export function standpipePool(hit: T.Vector3, edge: T.Vector2[], side: number, back: number, face: number, low: boolean) {
  const width = face - .001 - hit.x + runLength, depth = .46
  const { geometry, origin, centre } = surface(hit, edge, width, depth, low)
  const base = new T.Vector2(side, back).sub(origin)
  const pool = new T.Mesh(geometry, finish(width, depth, centre, base))
  pool.position.set(origin.x, poolLevel, origin.y)
  pool.receiveShadow = true
  return pool
}
