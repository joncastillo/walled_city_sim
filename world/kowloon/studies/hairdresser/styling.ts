import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { layout } from './layout'
import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'

function rollers(g: T.Group) {
  const x = -layout.depth + .19
  const z = .99
  const rim = [[0, .891], [.116, .891], [.13, .902], [.142, .963], [.134, .963], [.122, .909], [0, .909]]
  const tray = new T.Mesh(new T.LatheGeometry(rim.map(([r, y]) => new T.Vector2(r, y)), 24), nickel)
  tray.position.set(x, 0, z)
  g.add(tray)
  const rng = random(75)
  for (let i = 0; i < 10; i++) {
    const a = 2.4 * i
    const cx = x + .03 * Math.sqrt(i) * Math.cos(a)
    const cz = z + .03 * Math.sqrt(i) * Math.sin(a)
    const end = .98 + .035 * rng()
    const dx = .024 * Math.cos(a), dz = .024 * Math.sin(a)
    rod(g, [cx, .91, cz], [cx + dx, end, cz + dz], .019, ['#aa251a', '#c68b65', '#502822'][i % 3], 10)
    rod(g, [cx + dx, end, cz + dz], [cx + dx, end + .002, cz + dz], .013, '#37201a', 10)
  }
}

export function styling(g: T.Group) {
  rollers(g)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#f5e8d3'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#58719a'
    for (const x of [9, 16, 100, 116]) c.fillRect(x, 0, x === 16 || x === 100 ? 12 : 3, 128)
    c.fillStyle = '#58433026'
    for (let y = 0; y < 128; y += 2) c.fillRect(0, y, 128, 1)
  })
  const cloth = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  const geo = new T.PlaneGeometry(1, 1, 26, 14)
  const pos = geo.getAttribute('position')
  // The striped towel folds over the padded back, clear of the headrest.
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) + .5
    const a = Math.PI * Math.max(0, Math.min(1, (v - .42) / .32))
    const drop = Math.max(0, .42 - v, v - .74) * .85
    const fold = .012 * Math.cos(21 * u + v) + .006 * Math.sin(36 * u - v)
    pos.setXYZ(i, layout.chairX + .288 - .052 * ((.146 + u * .189) / .269) ** 2 + (.093 + fold) * Math.cos(a) - .18 * drop,
      1.043 + .086 * Math.sin(a) - drop + .009 * u, layout.seats[1] + .146 + u * .189)
  }
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, cloth))
}
