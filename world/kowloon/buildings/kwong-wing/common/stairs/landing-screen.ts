import * as T from 'three'
import { box, random, rod, type XYZ } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'

// P38, viewed from the stair turn. The opening and paper share the
// narrower left leaf. The enclosure behind the screen is inferred.
// Metres above the landing, with the backing wall at local z = 0.
export function landingScreen(clearance: number, notice: T.Material) {
  const g = new T.Group()
  g.rotation.y = -Math.PI / 2
  const sill = .105, head = clearance - .064, height = head - sill
  const half = .418, split = -.026
  const mid = sill + height * .5, transom = sill + height * .754
  const upright = .022, rail = .018

  // The sheet sits behind the lips of the frame. Butt the cross rails
  // into each upright and leave the ledge in contact with the wall.
  const cover = screenEnamel(g, 2 * half + upright, split, sill, height)
  box(g, [0, sill - .021, .038], [2 * half + .048, .042, .076], '#b4ad99')
  for (const x of [-half, half])
    cover([x, sill + height / 2, .027], [upright, height, .054])
  cover([split, (sill + transom) / 2, .027], [upright, transom - sill, .054])

  const panel = grille(g)
  panel(0, transom, 2 * half - upright, head - transom, true)
  cover([0, head - rail / 2, .037], [2 * half - upright, rail, .026])
  cover([0, transom + rail / 2, .037], [2 * half - upright, rail, .026])
  for (const [start, end] of [[-half, split], [split, half]]) {
    const x = (start + end) / 2, width = end - start - upright
    const top = start < split ? mid : transom
    cover([x, (sill + top) / 2, .012], [width, top - sill, .024])
    if (start < split) panel(x, mid, width, transom - mid, false)
    for (const y of [sill + rail / 2, sill + height * .25, mid])
      cover([x, y, .037], [width, rail, .026])
  }
  box(g, [-.198, mid - .124, .025], [.27, .212, .002], notice).rotation.z = .034
  return g
}

// The lit backing is recessed behind the mullions. Wires sit in front
// of those bars with one 13 mm pitch across the two openings.
function grille(g: T.Group) {
  const metal = new T.MeshStandardMaterial({ color: '#625842', roughness: .67, metalness: .23 })
  return (x: number, base: number, width: number, height: number, upper: boolean) => {
    const map = canvasMap(256, 128, c => {
      const rand = random(upper ? 91 : 13)
      c.fillStyle = upper ? '#cd9e71' : '#eed39e'
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 24; i++) {
        const u = rand() * 256, v = rand() * 128
        const patch = c.createRadialGradient(u, v, 0, u, v, 57)
        patch.addColorStop(0, i % 2 ? '#66472b55' : '#fff8d86e')
        patch.addColorStop(1, '#b8805300')
        c.fillStyle = patch
        c.fillRect(u - 57, v - 57, 114, 114)
      }
    })
    const y = base + height / 2
    box(g, [x, y, .002], [width, height, .004], new T.MeshBasicMaterial({ map }))
    const brace = base + height * (upper ? .39 : .73)
    for (const at of upper ? [-.18, .152] : [x + .025])
      box(g, [at, y, .009], [.012, height, .01], metal)
    box(g, [x, brace, .016], [width, .012, .004], metal)

    const left = x - width / 2, right = x + width / 2, top = base + height
    const pitch = .013
    for (let u = left + pitch / 2; u < right; u += pitch)
      rod(g, [u, base, .0195], [u, top, .0195], .0015, metal, 4)
    for (let v = base + pitch / 2; v < top; v += pitch)
      rod(g, [left, v, .0225], [right, v, .0225], .0015, metal, 4)
  }
}

// A single coat over both leaves. Small chips cluster beside the rails,
// leaving the large areas of olive paint intact as in P38.
function screenEnamel(g: T.Group, width: number, split: number, sill: number, height: number) {
  const size = tier === 'high' ? 512 : 256
  const surface = (relief: boolean) => canvasMap(size, size, c => {
    c.scale(size / 512, size / 512)
    const rand = random(3809)
    c.fillStyle = relief ? '#cdcdcd' : '#78896e'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 72; i++) {
      const x = rand() * 512, y = rand() * 512, r = rand() * 87 + 14
      if (relief) continue
      const wash = c.createRadialGradient(x, y, 0, x, y, r)
      wash.addColorStop(0, i % 2 ? '#463d2d20' : '#dedcc81a')
      wash.addColorStop(1, '#66724800')
      c.fillStyle = wash
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 4600; i++) {
      const across = rand() < .55
      const seam = across ? Math.floor(rand() * 5) * 128 : [5, 256 + split * 512 / width, 507][i % 3]
      const along = rand() * 512, offset = (rand() - .5) * 28
      const x = across ? along : seam + offset, y = across ? seam + offset : along
      const r = .4 + rand() ** 3 * 1.7
      c.fillStyle = relief ? '#60585291' : ['#4435279a', '#27302099', '#ebd9ae6d'][i % 3]
      c.fillRect(x, y, r * (across ? 2 : 1), r * (across ? 1 : 2))
    }
    const pixels = c.getImageData(0, 0, size, size)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const pit = rand() < .015
      const tone = (rand() - .5) * 29 - (pit ? 62 : 0)
      for (let k = i; k < i + 3; k++) pixels.data[k] += tone
    }
    c.putImageData(pixels, 0, 0)
  })
  const map = surface(false), wear = surface(true)
  wear.colorSpace = T.NoColorSpace
  const enamel = new T.MeshStandardMaterial({
    map, bumpMap: wear, bumpScale: .0015, roughnessMap: wear, roughness: .86, metalness: .12,
  })
  return (at: XYZ, dimensions: XYZ) => {
    const { position, normal, uv } = box(g, at, dimensions, enamel).geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const z = position.getZ(i)
      const x = position.getX(i) + at[0] + normal.getX(i) * z
      const y = position.getY(i) + at[1] + normal.getY(i) * z
      uv.setXY(i, .5 + x / width, (y - sill) / height)
    }
  }
}
