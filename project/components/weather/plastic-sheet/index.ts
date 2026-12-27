import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { reclaimed } from '../../../materials/reclaimed'
import { onceLoaded } from '../../../materials/painted'

// Clear sheeting nailed under a batten, with brittle tape at the top and over its tears.
// Origin at the middle of the top edge, front faces +Z. Scale the returned sheet in Y to roll it up.
export function plasticSheet(width: number, height: number, seed = 7) {
  const model = new T.Group(), mend = random(seed)
  const tape = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, turn: number) => {
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.fillStyle = '#d9c48a58'
    c.fillRect(-w / 2, -h / 2, w, h)
    for (let i = 0; i < w * h / 9; i++) {
      c.fillStyle = i % 3 ? '#f3e2ac5c' : '#5d40204a'
      c.fillRect((mend() - .5) * w, (mend() - .5) * h, 1 + mend() * 5, 1)
    }
    c.restore()
  }
  const map = canvasMap(384, 256, c => {
    c.fillStyle = '#dde4db24'
    c.fillRect(0, 0, 384, 256)
    const r = random(seed + 26)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 4 ? '#ddefec57' : '#4854523c'
      c.fillRect(r() * 384, r() * 256, .4 + r(), .6 + r() ** 9 * 16)
    }
    const mends = () => { for (const [x, y, turn] of [[92, 118, .5], [104, 139, -.35], [287, 74, 1.25]]) tape(c, x, y, 30, 8, turn) }
    mends()
    // The weathered film itself: creases, water marks and dirt along the hem.
    onceLoaded('polythene', film => {
      c.clearRect(0, 0, 384, 256)
      c.drawImage(film, 0, 0, 384, 256)
      mends()
      map.needsUpdate = true
    })
  })
  box(model, [0, -.004, .018], [width + .05, .034, .016], reclaimed(1))
  const nails = Math.round(width / .3)
  for (let i = 0; i < nails; i++) {
    const x = ((i + .5) / nails - .5) * width, y = -.004 + .006 * (i % 2)
    rod(model, [x, y, .024], [x, y, .0295], .005, '#4d4a45', 8)
  }
  const patch = new T.MeshPhongMaterial({ map: canvasMap(128, 64, c => tape(c, 64, 32, 128, 64, 0)), transparent: true, depthWrite: false, shininess: 60 })
  for (const [along, drop, turn] of [[-.49, -.03, .2], [-.18, -.035, -.12], [.17, -.03, .09], [.485, -.04, -.25]]) {
    const strip = new T.Mesh(new T.PlaneGeometry(.052, .15), patch)
    strip.rotation.z = turn
    strip.position.set(along * width, drop, .03)
    model.add(strip)
  }
  const cloth = new T.PlaneGeometry(width, height, Math.round(width * 32), 13), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) - height / 2
    p.setXYZ(i, u, v + .012 * Math.cos(u * 15), .019 * Math.sin(29 * u + v) + .012 * Math.sin(57 * u - v))
  }
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: 1.2, transparent: true, side: T.DoubleSide, depthWrite: false, shininess: 53, specular: 0x58584e }))
  model.add(sheet)
  // A lath rolled into the hem holds it down; it rides up with the sheet.
  const hem = rod(sheet, [-width / 2, -height + .012, .004], [width / 2, -height + .012, .004], .009, reclaimed(1), 8)
  hem.name = 'rain-sheet-hem'
  return { model, sheet }
}
