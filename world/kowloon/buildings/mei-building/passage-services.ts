// What is fixed or laid in the 1 / F passage besides the meters and the shrine: the sills under its three doors, a
// mat before each home and the water pipes slung under the ceiling. All inferred.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { scan } from '../../../../materials/scans'
import type { Add, Passage } from './passage-slabs'

// Coir matting: cut bristles in rows, flattened and black with grit where shoes land, inside a bound edge.
function coirMap(seed: number) {
  return canvasMap(256, 160, c => {
    const r = random(seed)
    c.fillStyle = '#5c4528'; c.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 5200; i++) {
      const x = r() * 256, y = r() * 160, k = .6 + r() * .8
      c.strokeStyle = `rgb(${128 * k},${98 * k},${56 * k})`; c.lineWidth = 1
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 6, y + (r() - .5) * 6); c.stroke()
    }
    const trodden = c.createRadialGradient(128, 80, 6, 128, 80, 100)
    trodden.addColorStop(0, 'rgba(22,16,10,.65)'); trodden.addColorStop(1, 'rgba(22,16,10,0)')
    c.fillStyle = trodden; c.fillRect(0, 0, 256, 160)
    // The binding has frayed through in places.
    for (let i = 0; i < 420; i++) {
      const t = r(), edge = i % 4, deep = 3 + r() * 5
      c.fillStyle = r() < .82 ? `rgba(46,32,20,${.5 + r() * .5})` : 'rgba(132,104,62,.8)'
      if (edge < 2) c.fillRect(t * 256 - 6, edge ? 160 - deep - r() * 3 : r() * 3, 8 + r() * 10, deep)
      else c.fillRect(edge === 2 ? r() * 3 : 256 - deep - r() * 3, t * 160 - 6, deep, 8 + r() * 10)
    }
    // Where soles turn, the pile has worn down to the backing.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${r() < .5 ? '34,24,14' : '96,82,58'},${.3 + r() * .4})`
      c.fillRect(92 + (r() - .5) * 90 * r() + 30 * r(), 76 + (r() - .5) * 74 * r(), 2 + r() * 5, 1 + r() * 2)
    }
  })
}

export function passageServices(add: Add, at: Passage) {
  const { floor, ceiling, west, east, north, south } = at
  const r = random(233)

  // Sills of worn hardwood across the wall's thickness, the middle of each rubbed pale.
  const sill = new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#80634a', roughness: .6 })
  const worn = new T.MeshStandardMaterial({ ...scan('wood_table_001'), color: '#b0977a', roughness: .45 })
  const nail = new T.MeshStandardMaterial({ color: '#3c3128', roughness: .55, metalness: .7 })
  const threshold = (from: number, to: number, across: number, deep: number, alongX: boolean) => {
    const mid = (from + to) / 2, long = to - from
    const put = (length: number, high: number, wide: number, u: number, y: number, v: number, material: T.Material) =>
      add(new T.BoxGeometry(alongX ? length : wide, high, alongX ? wide : length), material, alongX ? u : v, y, alongX ? v : u)
    put(long, .016, deep, mid, floor + .008, across, sill)
    put(long * .5, .002, deep * .7, mid - .03, floor + .0165, across, worn)
    for (const end of [from + .035, to - .035]) for (const side of [-.28, .28]) put(.009, .003, .009, end, floor + .017, across + side * deep, nail)
  }
  threshold(at.frontDoor.from, at.frontDoor.to, south + .045, .11, true)
  threshold(at.sideDoor.from, at.sideDoor.to, west - .045, .11, false)
  threshold(at.stairDoor.from, at.stairDoor.to, north - .06, .12, true)

  // A mat before each home, neither of them square to its door.
  const bristle = new T.MeshStandardMaterial({ color: '#4a3820', roughness: 1 })
  const mat = (x: number, z: number, turn: number, seed: number) => {
    const map = coirMap(seed)
    const top = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 1 })
    const wide = .5, deep = .31
    add(new T.BoxGeometry(wide, .011, deep), bristle, x, floor + .0095, z).rotation.y = turn
    add(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), top, x, floor + .0154, z).rotation.y = turn
    // Loose ends of coir round the binding.
    for (let i = 0; i < 70; i++) {
      const long = i % 2 === 0, side = r() < .5 ? -1 : 1
      const u = long ? (r() - .5) * wide : side * wide / 2, v = long ? side * deep / 2 : (r() - .5) * deep
      const tuft = add(new T.BoxGeometry(long ? .0025 : .016, .0022, long ? .016 : .0025), bristle,
        x + u * Math.cos(turn) + v * Math.sin(turn), floor + .007 + r() * .006, z - u * Math.sin(turn) + v * Math.cos(turn))
      tuft.rotation.y = turn + (r() - .5) * .8
    }
  }
  mat((at.frontDoor.from + at.frontDoor.to) / 2 + .03, south - .2, .07, 5)
  mat(west + .19, (at.sideDoor.from + at.sideDoor.to) / 2 - .02, Math.PI / 2 - .09, 9)

  // Two galvanised water pipes on strap hangers along the south wall, rusted at their sockets, and a black hose
  // somebody has since tied under them.
  const iron = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#aeb0aa', roughness: .5, metalness: .65 })
  const rust = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#8a5434', roughness: .8, metalness: .35 })
  const hose = new T.MeshStandardMaterial({ color: '#211f1c', roughness: .42 })
  const tap = new T.MeshStandardMaterial({ color: '#8d2a1e', roughness: .5, metalness: .4 })
  const long = east - west
  const along = (radius: number, length: number, material: T.Material, x: number, y: number, z: number) =>
    add(new T.CylinderGeometry(radius, radius, length, 14).rotateZ(Math.PI / 2), material, x, y, z)
  const runs = [[.021, south - .075, ceiling - .07, 1.21], [.014, south - .14, ceiling - .062, .93]]
  for (const [radius, z, y, joint] of runs) {
    along(radius, long, iron, (west + east) / 2, y, z)
    for (let x = west + joint * .6; x < east - .1; x += joint) {
      along(radius + .006, .055, rust, x, y, z)
      for (const end of [-.038, .038]) along(radius + .0015, .012, rust, x + end, y, z)
    }
    // Flanges where they pass through the walls, with the mortar pushed in round them.
    for (const x of [west + .006, east - .006]) along(radius + .016, .012, rust, x, y, z)
    for (let x = west + .34; x < east - .15; x += .87) {
      add(new T.TorusGeometry(radius + .002, .0032, 6, 20).rotateY(Math.PI / 2), rust, x, y, z)
      const drop = ceiling - y - radius
      add(new T.BoxGeometry(.016, drop, .004), rust, x, ceiling - drop / 2, z)
      add(new T.BoxGeometry(.045, .006, .026), rust, x, ceiling - .006, z)
      add(new T.SphereGeometry(.0055, 8, 6), nail, x + .013, ceiling - .01, z)
    }
  }
  // A stop valve on the larger pipe, its red wheel turned down where it can be reached from a stool.
  const [radius, z, y] = runs[0], valve = west + long * .7
  along(radius + .012, .085, rust, valve, y, z)
  add(new T.CylinderGeometry(.009, .009, .075, 10), rust, valve, y - .055, z)
  add(new T.TorusGeometry(.034, .0055, 8, 24).rotateX(Math.PI / 2), tap, valve, y - .092, z)
  for (const turn of [0, Math.PI / 2]) add(new T.BoxGeometry(.068, .005, .008), tap, valve, y - .092, z).rotation.y = turn + .4
  const points: T.Vector3[] = []
  for (let i = 0, x = west; i <= 8; i++, x = west + long * i / 8) {
    points.push(new T.Vector3(Math.max(west + .008, Math.min(east - .008, x)), ceiling - .105 - (i % 2) * (.035 + r() * .045), south - .1 - r() * .025))
  }
  add(new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'centripetal'), 96, .0085, 8), hose, 0, 0, 0)
  // The twists of wire that hold it up.
  for (const point of points.filter((_, i) => i % 2 === 0 && i > 0 && i < 8)) {
    const up = ceiling - .09 - point.y
    add(new T.CylinderGeometry(.0012, .0012, up, 5), iron, point.x, point.y + up / 2, point.z)
    add(new T.TorusGeometry(.01, .0016, 5, 14).rotateY(Math.PI / 2), iron, point.x, point.y, point.z)
  }
}
