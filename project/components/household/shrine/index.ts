import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { onceLoaded } from '../../../materials/painted'
import { shopFinish } from '../../../materials/shop-finish'

// A small household shrine on a wall shelf: a lacquered hood over a red paper tablet, a brass censer with burning
// sticks, three cups of tea, mandarins and a red bulb. Metres. The origin is the middle of the shelf's back edge,
// facing +z. It uses no real light, only glowing parts.
const columns = ['\u{4e94}\u{65b9}\u{4e94}\u{571f}\u{9f8d}\u{795e}', '\u{524d}\u{5f8c}\u{5730}\u{4e3b}\u{8ca1}\u{795e}']

let tablet: T.MeshStandardMaterial | undefined
function paper() {
  if (tablet) return tablet
  const gold = (c: CanvasRenderingContext2D) => {
    c.strokeStyle = '#e3b84a'
    c.lineWidth = 6
    c.strokeRect(14, 14, 228, 356)
    c.fillStyle = '#f1cb5c'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 48px "KaiTi", "Noto Serif CJK TC", serif'
    columns.forEach((text, i) => [...text].forEach((ch, row) => c.fillText(ch, 160 - i * 66, 55 + row * 55)))
  }
  const map = canvasMap(256, 384, c => {
    c.fillStyle = '#a3241c'
    c.fillRect(0, 0, 256, 384)
    gold(c)
    onceLoaded('redpaper', sheet => {
      c.drawImage(sheet, 0, 0, 256, 384)
      gold(c)
      map.needsUpdate = true
    })
  })
  return tablet = new T.MeshStandardMaterial({ map, roughness: .7, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
}

export function shrine() {
  const g = new T.Group()
  const wood = shopFinish('rosewood', .45, 0, '#b8a096'), lacquer = shopFinish('redpaper', .32, 0, '#b89890', .2)
  const brass = shopFinish('oldbrass', .34, .85), peel = shopFinish('orangepeel', .5, 0, '#ffffff', 1.5)
  const china = new T.MeshStandardMaterial({ map: shopFinish('mugenamel', .2).map, color: '#e8ece4', roughness: .18 })
  const ash = new T.MeshStandardMaterial({ map: shopFinish('tinplate', 1).map, color: '#b9b4aa', roughness: 1 })
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const block = (finish: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(new T.BoxGeometry(w, h, d), finish, x, y, z)
  block(wood, .5, .022, .18, 0, 0, .09)
  for (const x of [-.19, .19]) block(wood, .016, .07, .11, x, -.046, .055)
  // The hood: a back, two cheeks and a stepped red cap.
  block(lacquer, .21, .31, .008, 0, .167, .004)
  for (const x of [-.108, .108]) block(lacquer, .012, .31, .07, x, .167, .035)
  block(lacquer, .25, .022, .095, 0, .333, .047)
  block(brass, .254, .005, .097, 0, .319, .047)
  block(lacquer, .2, .02, .075, 0, .353, .037)
  add(new T.PlaneGeometry(.19, .285), paper(), 0, .165, .0086)
  add(new T.SphereGeometry(.013, 12, 10), new T.MeshBasicMaterial({ color: '#ff5a3c' }), -.082, .29, .045)
  rod(g, [-.082, .322, .045], [-.082, .298, .045], .006, brass, 8)
  // A brass censer on three feet, filled with ash.
  const bowl = [[0, .014], [.024, .014], [.036, .024], [.041, .042], [.038, .058], [.043, .064], [.037, .065], [.034, .056]]
  add(new T.LatheGeometry(bowl.map(([x, y]) => new T.Vector2(x, y)), 24), brass, 0, 0, .12)
  for (let i = 0; i < 3; i++)
    rod(g, [Math.cos(i * 2.1) * .024, .01, .12 + Math.sin(i * 2.1) * .024], [Math.cos(i * 2.1) * .021, .018, .12 + Math.sin(i * 2.1) * .021], .005, brass, 8)
  add(new T.CircleGeometry(.0345, 24), ash, 0, .058, .12).rotation.x = -Math.PI / 2
  const stick = new T.MeshStandardMaterial({ map: wood.map, color: '#d08050', roughness: .8 })
  const ember = new T.MeshBasicMaterial({ color: '#ff8a3c' })
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .012, lean = (i - 1) * .11 + (i === 2 ? .05 : 0), long = .15 - i * .008
    rod(g, [x, .056, .12], [x + Math.sin(lean) * long, .056 + Math.cos(lean) * long, .12], .0014, stick, 5)
    add(new T.SphereGeometry(.0028, 6, 5), ember, x + Math.sin(lean) * long, .056 + Math.cos(lean) * long, .12)
  }
  const cup = [[0, .001], [.009, .001], [.01, 0], [.017, .026], [.0155, .026], [.009, .006], [0, .006]]
  const porcelain = new T.LatheGeometry(cup.map(([x, y]) => new T.Vector2(x, y)), 16)
  for (const x of [-.1, -.062, .065]) add(porcelain, china, x, .011, .148)
  // Two mandarins with a third on top.
  const fruit = new T.SphereGeometry(.03, 20, 14).scale(1, .86, 1)
  for (const [i, [x, y, z]] of ([[.15, .037, .09], [.208, .037, .11], [.178, .083, .098]] as const).entries()) {
    add(fruit, peel, x, y, z).rotation.y = i * 2
    rod(g, [x, y + .024, z], [x + .002, y + .031, z], .0035, wood, 6)
  }
  rod(g, [-.18, .012, .12], [-.18, .05, .12], .018, lacquer, 16)
  rod(g, [-.18, .05, .12], [-.18, .056, .12], .02, brass, 16)
  return g
}
