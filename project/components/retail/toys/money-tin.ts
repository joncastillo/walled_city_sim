import * as T from 'three'
import { random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { pictureMaterial } from '../../../materials/picture-material'

const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let tinPlate: T.MeshStandardMaterial | undefined

// Tinplate gone dull, with rust freckles that gather into patches.
function tarnished() {
  return tinPlate ??= new T.MeshStandardMaterial({ roughness: .42, metalness: .65, envMapIntensity: .8, map: canvasMap(512, 64, c => {
    const r = random(541)
    c.fillStyle = '#aaa595'
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? '#4e473a38' : '#e6e1d030'; c.fillRect(r() * 512, r() * 64, 2 + r() * 18, 1) }
    for (let patch = 0; patch < 13; patch++) {
      const x = r() * 512, y = r() * 64
      for (let i = 0; i < 38; i++) {
        c.fillStyle = ['#7a4520b0', '#9a5f2a90', '#4a2a1690'][i % 3]
        c.beginPath(); c.arc(x + (r() - .5) * r() * 60, y + (r() - .5) * 30, .5 + r() * 2.4, 0, 7); c.fill()
      }
    }
  }) })
}

// Inferred from the old milk-powder tin in the shop. Profiles in mm, measured from the centre of the label.
function turned(profile: number[][], segments = 48) {
  const geometry = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000)), segments)
  // On the pressed ends the grain crosses the face instead of converging on the axis.
  const { position, uv } = geometry.attributes
  // The tarnish strip is eight times wider than it is tall.
  const span = Math.max(...profile.map(([r]) => r)) * .002
  const last = profile.length - 1
  for (let i = 0; i < position.count; i++) {
    const row = i % profile.length
    if ((profile[0][0] === 0 && row <= 1) || (profile[last][0] === 0 && row >= last - 1)) {
      uv.setXY(i, .5 + position.getX(i) / (8 * span), .5 + position.getZ(i) / span)
    }
  }
  return geometry
}

function can(g: T.Group, steel: T.MeshStandardMaterial) {
  // The pressed foot, printed wall, rolled mouth and lining meet along shared rings.
  const foot = turned([[0, -87], [53, -87], [59, -88], [62, -91], [65, -91], [66.8, -90], [67, -87],
    [66.6, -86], [65, -85], [65, -77], [66, -76], [66, -75], [65, -74], [65, -72]])
  // Stagger the tarnish without shifting the shared edge vertices.
  const uv = foot.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + .37)
  const lip = turned([[65, 72], [65, 74], [66, 75], [66, 76], [65, 77], [65, 86], [67, 87],
    [67.4, 89], [66.6, 90.5], [65, 91], [63.5, 90.4], [63, 89], [64.3, 87], [64.3, 86]])
  g.add(new T.Mesh(foot, steel), new T.Mesh(lip, steel))

  const rows = Array.from({ length: 19 }, (_, i) => i * 8 - 72)
  const print = turned(rows.map(h => [65, h]))
  const lining = turned([[64.3, 86], ...rows.slice().reverse().map(h => [64.3, h]),
    [64.3, -84], [62, -86], [0, -86]])
  // Carry the dent through the sheet. Fade it out before the two pressed ribs.
  for (const surface of [print, lining]) {
    const p = surface.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
      const d = Math.hypot(x - .045, z + .047, (y + .035) * 1.18)
      const hit = Math.max(0, 1 - (d / .04) ** 2)
      const scale = 1 - .133 * hit * hit
      p.setXYZ(i, x * scale, y, z * scale)
    }
    surface.computeVertexNormals()
  }
  const label = pictureMaterial(pictures, 'money-tin', .08, { roughness: .42, metalness: .25 })
  const inside = new T.MeshStandardMaterial({ color: '#898273', map: steel.map, roughness: .56, metalness: .58 })
  g.add(new T.Mesh(print, label), new T.Mesh(lining, inside))
}

// Give a tight curl as many samples as a straight length, even on phones.
class BentWire extends T.CatmullRomCurve3 {
  override getUtoTmapping(u: number) {
    return u
  }
}

function wire(g: T.Group, points: XYZ[], radius: number, finish: T.Material) {
  const path = new BentWire(points.map(point => new T.Vector3(...point)))
  g.add(new T.Mesh(new T.TubeGeometry(path, (points.length - 1) * 5, radius, 8), finish))
}

function handle(g: T.Group, steel: T.Material) {
  // The bent ends bear on the undersides of the pins, clear of the wider heads and the rolled lip.
  const pin = turned([[0, 65.1], [7, 65.1], [7, 66], [5, 67.5], [3.4, 68], [3.4, 76],
    [7.5, 76], [7.5, 77], [6, 78], [0, 78.5]], 20)
  const end: XYZ[] = [[.073, .071, .0056]]
  for (let i = 0; i <= 7; i++) {
    const a = i * Math.PI / 6
    end.push([.073, .063 - .0056 * Math.sin(a), .0056 * Math.cos(a)])
  }
  for (const side of [-1, 1]) {
    const stud = new T.Mesh(pin, steel)
    stud.rotation.z = -side * Math.PI / 2
    stud.position.set(0, .063, 0)
    g.add(stud)
  }
  const left: XYZ[] = end.map(([x, y, z]) => [-x, y, z])
  wire(g, [...left.reverse(), [-.073, .098, .004], [-.064, .145, .001], [-.04, .171, 0], [0, .18, 0],
    [.04, .171, 0], [.064, .145, .001], [.073, .098, .004], ...end], .002, steel)
}

// The short end doubles back round the bail and is bound against the standing cord.
function suspension(g: T.Group, drop: number) {
  const cord = new T.MeshLambertMaterial({ color: '#c3b48f' })
  const line = new T.CylinderGeometry(.002, .002, drop - .03, 8, 1, true)
  const run = new T.Mesh(line, cord)
  run.position.y = (.03 - drop) / 2
  g.add(run)
  const loop = new T.Group()
  loop.position.y = -drop
  g.add(loop)
  wire(loop, [[0, .03, 0], [0, .018, 0], [0, .008, .001], [0, 0, .0048], [0, -.0048, 0],
    [0, 0, -.0048], [0, .012, -.0043], [0, .022, -.0043], [.002, .028, -.006]], .002, cord)
  for (let i = 0; i < 3; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(.00525, .0008, 6, 16), cord)
    turn.rotation.x = Math.PI / 2
    turn.position.set(0, .014 + i * .0017, -.00215)
    loop.add(turn)
  }
}

// Only the exposed layer is individual change. Keep the dark mass below it inside the dent.
function change(g: T.Group) {
  const stock = turned([[0, -85.9], [54, -85.9], [54, 0], [61, 25], [61, 61.9], [0, 61.9]])
  const dark = new T.MeshStandardMaterial({ color: '#4c4232', roughness: .63, map: tarnished().map })
  g.add(new T.Mesh(stock, dark))
  const metals = ['#a9a493', '#b08a42'].map(color =>
    new T.MeshStandardMaterial({ color, roughness: .34, metalness: .75, envMapIntensity: .8, map: tarnished().map }))
  const disc = turned([[0, -1], [10.5, -1], [10.9, -.8], [10.9, .8], [10.5, 1], [10, 1], [9.7, .85], [0, .85]], 20)
  const r = random(377)
  for (let row = -2; row <= 2; row++) {
    const width = 5 - Math.abs(row)
    for (let i = 0; i < width; i++) {
      if ((row === -2 && i === 1) || (row === 0 && i === 4)) continue
      const coin = new T.Mesh(disc, metals[r() < .5 ? 0 : 1])
      coin.position.set((i - (width - 1) / 2) * .0225, .063, row * .0195)
      coin.position.x += (r() - .5) * .0004
      coin.position.z += (r() - .5) * .0004
      coin.rotation.y = r() * Math.PI
      g.add(coin)
    }
  }
}

/** Hanging shop tin. Drop in metres from the pulley to the handle. Preview in Keung's shop. */
export function moneyTin(drop = .5) {
  const g = new T.Group(), body = new T.Group()
  body.position.y = -drop - .18
  g.add(body)
  can(body, tarnished())
  handle(body, tarnished())
  change(body)
  suspension(g, drop)
  return g
}
