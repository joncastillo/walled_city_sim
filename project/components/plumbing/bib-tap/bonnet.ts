import * as T from 'three'
import { random } from '../../../../engine/objects'
import { brass } from '../../../materials/brass'
import { canvasMap } from '../../../materials/canvas-map'

// Millimetres from the valve centre. The two nuts have round seats and chamfered flats.
// One continuous skin leaves a narrow recess below each nut for the salts to collect in.
const profile: [radius: number, height: number, hex?: boolean][] = [
  [21, 19], [21, 23], [20, 23.6], [19, 23.8], [19, 24.4],
  [20, 24.6], [23.5, 26, true], [23.5, 26.4, true], [23.5, 34, true], [23.5, 34.4, true],
  [20, 35.8], [17, 36], [16.4, 36.6], [14.5, 42], [14.5, 43.6], [13, 44], [13, 44.7],
  [14, 45], [16.5, 46.4, true], [16.5, 46.8, true], [16.5, 57.4, true], [16.5, 57.8, true],
  [14, 59.2], [13, 59.5], [8, 59.5], [6.8, 59],
]
const sides = 72

function casting(body: T.BufferGeometry) {
  // In the unrotated body, +Z points up the spindle. Seat the skirt on the curved casting.
  const seat = new T.Mesh(body, brass())
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1))
  const geometry = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000)), sides)
  const { position, uv } = geometry.attributes
  for (let i = 0; i <= sides; i++) {
    // The distance to a flat is constant. Ease the six sharp corners back a fraction.
    const angle = (i % 12 - 6) * Math.PI / 36
    const scale = Math.min(.986, Math.cos(Math.PI / 6) / Math.cos(angle))
    const foot = i * profile.length
    ray.ray.origin.set(position.getX(foot), -position.getZ(foot), .04)
    const top = ray.intersectObject(seat, false)[0].point.z
    position.setY(foot, top + .00013)
    profile.forEach(([, h, hex], j) => {
      const k = i * profile.length + j
      if (hex) position.setXYZ(k, position.getX(k) * scale, position.getY(k), position.getZ(k) * scale)
      uv.setY(k, ((j === 0 ? top * 1000 : h) - 17) / 44)
    })
  }
  geometry.computeVertexNormals()
  const normal = geometry.attributes.normal
  for (let j = 0; j < profile.length; j++) {
    const other = sides * profile.length + j
    const n = new T.Vector3().fromBufferAttribute(normal, j).add(new T.Vector3().fromBufferAttribute(normal, other)).normalize()
    normal.setXYZ(j, n.x, n.y, n.z)
    normal.setXYZ(other, n.x, n.y, n.z)
  }
  return geometry
}

function patina() {
  const map = canvasMap(384, 132, c => {
    const rng = random(637)
    c.drawImage(brass().map!.image, 0, 0, 384, 132)
    c.fillStyle = 'rgba(48,27,13,.34)'
    c.fillRect(0, 0, 384, 132)
    for (const height of [24, 44.4]) {
      const y = (61 - height) * 3
      const shade = c.createLinearGradient(0, y - 7, 0, y + 8)
      shade.addColorStop(0, 'rgba(30,17,9,0)')
      shade.addColorStop(.5, 'rgba(30,17,9,.84)')
      shade.addColorStop(1, 'rgba(30,17,9,0)')
      c.fillStyle = shade
      c.fillRect(0, y - 7, 384, 15)
      // Broken islands at the joint, with smaller grains washed down the neck.
      for (let i = 0; i < 26; i++) {
        const x = rng() * 384, spread = 2 + rng() * 12
        for (let j = 0; j < 48; j++) {
          const u = x + (rng() - .5) * spread * 2
          const v = y + (rng() - .5) * 5 + rng() ** 4 * spread
          c.fillStyle = ['#305042aa', '#567663bd', '#98a98285', '#34352699'][j % 4]
          const width = .5 + rng() * 2, depth = .6 + rng() * 2
          c.fillRect(u, v, width, depth)
          if (u < 0 || u + width > 384) c.fillRect(u + (u < 0 ? 384 : -384), v, width, depth)
        }
      }
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .18, metalness: .58, roughness: .48 })
}

let finish: T.MeshStandardMaterial | undefined
let shape: T.LatheGeometry | undefined

export function bonnet(body: T.BufferGeometry) {
  shape ??= casting(body)
  finish ??= patina()
  return new T.Mesh(shape.clone(), finish)
}
