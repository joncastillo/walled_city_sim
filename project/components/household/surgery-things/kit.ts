// Shared finishes and pieces for the 7/F clinic's furnishings: the printed labels, cartons and bottles that carry
// them, and the soft shade and grime that tie a thing to the wall or board it touches. Stock and names are invented.
import * as T from 'three'
import { textureURL } from '../../../../engine/quality'
import { pictureInView, picturesInView } from '../../../../engine/view-pictures'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import labelSheet from './pictures/labels.webp'

export function picture(name: string, source: string) {
  const file = 'surgery-things/' + name, url = textureURL(file, source)
  const map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// The sheet of sixteen labels, four to a row (tools-project/textures/surgery-pictures.py).
const printed = () => material('surg-labels', () => new T.MeshStandardMaterial({ map: picture('labels.webp', labelSheet), roughness: .72 }))

// Squeeze a shape's own picture coordinates into one label of the sheet.
function onLabel(shape: T.BufferGeometry, cell: number) {
  const uv = shape.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cell % 4 + .02 + uv.getX(i) * .96) / 4, 1 - (Math.floor(cell / 4) + .98 - uv.getY(i) * .96) / 4)
  return shape
}

// A card box standing on `at`, its printed face forward. The face closes the box itself, so nothing lies over it.
export function carton(p: Parts, at: XYZ, [w, h, d]: XYZ, cell: number, turn = 0, card = '#c9b98f') {
  const whole = new T.BoxGeometry(w, h, d).toNonIndexed()
  const slice = (from: number, to: number) => {
    const part = new T.BufferGeometry()
    for (const name of ['position', 'normal', 'uv']) {
      const source = whole.getAttribute(name)
      part.setAttribute(name, new T.BufferAttribute((source.array as Float32Array).slice(from * source.itemSize, to * source.itemSize), source.itemSize))
    }
    return part
  }
  // Six vertices a face, in the order +x -x +y -y +z -z.
  const rest = slice(0, 24), back = slice(30, 36), front = onLabel(slice(24, 30), cell)
  for (const [shape, finish] of [[rest, flat(card, .85)], [back, flat(card, .85)], [front, printed()]] as const)
    p.add(finish, shape.rotateY(turn), [at[0], at[1] + h / 2, at[2]])
}

export const glassFinish = (color: string) => material('surg-glass' + color, () =>
  new T.MeshStandardMaterial({ color, roughness: .09, metalness: .25 }))

// A medicine bottle standing on `at`: rounded shoulder, neck and ribbed screw cap. The label takes the place of a band
// of the wall, as wide as `spread` radians of it, so the two never lie on each other.
export function bottle(p: Parts, at: XYZ, r: number, h: number, cell: number, color = '#5a2c0c', cap = '#25221d', turn = 0, spread = 2.5) {
  const glass = glassFinish(color), low = h * .16, high = h * .58
  const lathe = (points: [number, number][], from = 0, length = Math.PI * 2) =>
    new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), Math.max(6, Math.round(length * 4)), from, length)
  p.add(glass, lathe([[0, 0], [r * .86, 0], [r, r * .16], [r, low]]), at)
  p.add(glass, lathe([[r, low], [r, high]], turn + spread / 2, Math.PI * 2 - spread), at)
  p.add(printed(), onLabel(lathe([[r, low], [r, high]], turn - spread / 2, spread), cell), at)
  p.add(glass, lathe([[r, high], [r, h * .68], [r * .86, h * .75], [r * .44, h * .81], [r * .42, h * .88]]), at)
  p.add(flat(cap, .4, .25), lathe([[0, h * .87], [r * .5, h * .87], [r * .52, h * .9], [r * .48, h * .915], [r * .52, h * .93], [r * .5, h], [0, h]]), at)
}

// A soft, ragged patch of dirt or shade lying flat: on a board (facing up) or on the wall (facing the room).
export function shade(color: string, strength: number, w: number, h: number, upright = true, seed = 3) {
  const finish = material(`surg-shade${color}${strength}${seed}`, () => new T.MeshStandardMaterial({ color, transparent: true, depthWrite: false, roughness: 1,
    polygonOffset: true, polygonOffsetFactor: -2, opacity: strength, map: texture(128, 128, seed, (c, r) => {
      for (let i = 0; i < 40; i++) {
        const x = 64 + (r() - .5) * 74, y = 64 + (r() - .5) * 74, d = 8 + r() * 24
        const g = c.createRadialGradient(x, y, 0, x, y, d)
        g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
      }
    }) }))
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), finish)
  if (!upright) mesh.rotation.x = -Math.PI / 2
  mesh.renderOrder = 1
  return mesh
}

// Old paint on timber or iron: brushed, browned at the edges and chipped through.
export const painted = (color: string, seed = 17) => material('surg-paint' + color + seed, () => {
  const map = texture(512, 256, seed, (c, r, w, h) => {
    c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 2) { c.fillStyle = `rgba(90,70,40,${r() * .1})`; c.fillRect(0, y, w, 1) }
    age(c, r, w, h, .8)
    for (let i = 0; i < 70; i++) {
      // Chips gather along the edges.
      const x = r() * w, y = r() < .6 ? (r() < .5 ? r() * 14 : h - r() * 14) : r() * h
      c.fillStyle = r() < .6 ? '#5a4026' : '#2e2418'
      c.beginPath(); c.ellipse(x, y, 1 + r() * r() * 9, 1 + r() * 3, r() - .5, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ color, map, roughness: .5 })
})
