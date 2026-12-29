import * as T from 'three'
import { clamp, fbm, hash, smooth } from '../../materials/lattice-noise'

// Approximate section in metres from the P03 notes. The middle of the wrap faces the road (-Z).
const height = 1.121
const sides = 64
const foot = .157

// Keep the exposed aggregate and the missing piece of the rolled lip together.
function loss(u: number, y: number) {
  if (u < .31 || u > .72 || (y > .09 && y < .39) || (y > .48 && y < .93) || y > 1.03) return 0
  const fracture = fbm(u, y, 42, 56, 91, 3) - .5
  const lip = 1 - ((u - .403 + (y - .98) * .32) / .041) ** 2 - ((y - .981) / .028) ** 2
  const splinter = .54 - ((u - .446) / .035) ** 2 - ((y - .991) / .012) ** 2
  const heel = 1 - Math.abs(u - .61) / .08 - Math.abs(y - .042) / .035
  const strike = 1 - ((u - .525) / .048) ** 2 - ((y - .435 + (u - .525) * .12) / .019) ** 2
  const depth = Math.max(Math.max(lip, splinter) * .016, heel * .01, strike * .006)
  return Math.max(0, depth + fracture * .021)
}

function casting() {
  const profile = [
    [foot, .0005], [foot, .014], [.154, .023], [.144, .037], [.128, .052], [.123, .059], [.121, .07],
  ]
  for (let mm = 90; mm < 940; mm += mm >= 390 && mm < 480 ? 10 : 30) {
    profile.push([.12 - mm * .000004, mm / 1000])
  }
  profile.push(
    [.116, .944], [.117, .95], [.126, .956], [.13, .961], [.131, .971], [.131, .984],
    [.129, .995], [.125, 1], [.113, 1.009], [.11, 1.015], [.105, 1.038], [.094, 1.064],
    [.079, 1.086], [.061, 1.103], [.04, 1.114], [.02, 1.119], [0, height],
  )
  const geo = new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y)), sides)
  const { position, uv, normal } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), [radius, y] = profile[i % profile.length]
    const warp = fbm(u, y, 6, 8, 31, 3) - .5
    const rough = fbm(u, y, 23, 41, 48, 2) - .5
    const fade = Math.min(1, radius / .08)
    const r = y < .02 ? radius : radius + fade * (.004 * warp + .002 * rough - loss(u, y))
    const a = u * Math.PI * 2
    const rise = y < .01 ? 0 : fade * (.003 * warp + .001 * rough)
    position.setXYZ(i, Math.sin(a) * r, y + rise, Math.cos(a) * r)
    uv.setY(i, y / height)
  }
  geo.computeVertexNormals()
  // The UV seam duplicates a meridian. Average its normals for an unbroken highlight.
  const last = sides * profile.length
  for (let i = 0; i < profile.length; i++) {
    const n = new T.Vector3().fromBufferAttribute(normal, i).add(new T.Vector3().fromBufferAttribute(normal, last + i)).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
    normal.setXYZ(last + i, n.x, n.y, n.z)
  }
  for (let i = profile.length - 1; i < position.count; i += profile.length) normal.setXYZ(i, 0, 1, 0)
  return geo
}

// Rubber transfers in broken swathes. The streaks follow the contact, not the grain of the casting.
function rubber(u: number, y: number, grit: number) {
  if (y < .29 || y > .59 || u < .25 || u > .75) return 0
  const h = y + .048 * (u - .5) + grit * .003
  const main = 1 - ((u - .49) / .175) ** 2 - ((h - .433) / .047) ** 2
  const lower = .8 - ((u - .57) / .12) ** 2 - ((h - .349) / .022) ** 2
  const drag = fbm(u, h, 21, 290, 75, 2)
  return clamp(Math.max(main, lower) + drag * .8 - .4) * clamp(.14 + drag + grit * .6)
}

function finish() {
  const width = 384, rows = 768
  const paint = new Uint8ClampedArray(width * rows * 4)
  const relief = new Uint8ClampedArray(paint.length)
  for (let x = 0; x < width; x++) {
    const u = (x + .5) / width
    const edge = .6 + (fbm(u, 0, 24, 1, 12) - .5) * .012 - .024 * smooth(.68, .91, fbm(u, 0, 58, 1, 8))
    const run = smooth(.57, .85, fbm(u, 0, 92, 1, 26))
    for (let row = 0; row < rows; row++) {
      const v = (row + .5) / rows, y = v * height, i = (row * width + x) * 4
      const grain = hash(x, row, 45) - .5
      const grit = fbm(u, v, 65, 99, 7, 3) - .5
      const cloud = fbm(u, v, 8, 13, 18, 3) - .5
      const transfer = rubber(u, y, grit)
      const rim = clamp(1 - Math.abs(y - .98) / .036)
      const splash = clamp(1 - y / .31 + cloud * .32)
      const chip = grit + cloud * .34 + grain * .14 + rim * .16 + splash * .2 + transfer * .27
      const bare = y < .055 + grit * .012 || loss(u, y) > .002 + grit * .006 || chip > .545
      const white = y > edge + grain * .0015
      const dirt = 1 - .44 * splash - .16 * run * clamp((y - .68) / .27) * clamp((.966 - y) * 90)
      const fleck = splash > .08 && grain + grit > .65 ? 38 : 0
      const tone = cloud * 36 + grit * 23 + grain * (bare ? 53 : 13) - fleck
      const smear = transfer * (bare ? .42 : .91)
      const light = dirt * (1 - smear)
      const offset = tone * light + 26 * smear
      paint[i] = (bare ? 134 : white ? 214 : 210) * light + offset
      paint[i + 1] = (bare ? 128 : white ? 209 : 157) * light + offset
      paint[i + 2] = (bare ? 115 : white ? 192 : 28) * light + offset
      paint[i + 3] = 255
      // Red carries height and green carries roughness. Dirt and rubber do not cut into the paint.
      relief[i] = bare ? 88 + grit * 54 + grain * 34 : 156 + grit * 24 + grain * 10
      relief[i + 1] = bare ? 239 : 161 + splash * 44 + cloud * 36 - transfer * 43
      relief[i + 3] = 255
    }
  }
  function texture(data: Uint8ClampedArray) {
    const map = new T.DataTexture(new Uint8Array(data.buffer), width, rows)
    map.wrapS = T.RepeatWrapping
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.anisotropy = 4
    map.needsUpdate = true
    return map
  }
  const map = texture(paint), bumpMap = texture(relief)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .003, roughnessMap: bumpMap })
}

let skin: T.MeshStandardMaterial | undefined

// Match the straight bottom course, including the angular spacing of its vertices.
export function kerbPostStain() {
  return new T.RingGeometry(foot + .0001, .31, sides)
}

// Preview at road-kerb-post on Tung Tau Tsuen Road. Origin at pavement level.
export function castKerbPost() {
  return new T.Mesh(casting(), skin ??= finish())
}
