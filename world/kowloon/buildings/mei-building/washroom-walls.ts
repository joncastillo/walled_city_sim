// Above and over the glazed dado of an upstairs wash room: limewash gone yellow, black mould under the slab, a damp
// tide along the capping and patches fallen to the render; mildew, cracked and lost tiles below. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

function limewash(wide: number, tall: number, seed: number) {
  const r = random(seed), w = Math.round(wide * 360), h = Math.round(tall * 360)
  const flakes = Array.from({ length: 5 }, () => {
    const x = r() * w, y = r() < .5 ? r() * h * .3 : h - r() * h * .3, size = 12 + r() ** 2 * 60, path = new Path2D()
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, k = .6 + r() * .7
      path.lineTo(x + Math.cos(a) * size * k, y + Math.sin(a) * size * .65 * k)
    }
    path.closePath()
    return path
  })
  const paint = (c: CanvasRenderingContext2D, bump: boolean) => {
    c.fillStyle = bump ? '#909090' : '#b9b095'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w * h / 1400; i++) {
      c.fillStyle = r() < .5 ? '#3a2c1410' : '#fff8e014'
      c.beginPath(); c.ellipse(r() * w, r() * h, 4 + r() * 30, 4 + r() * 40, 0, 0, 7); c.fill()
    }
    for (const flake of flakes) {
      c.save()
      c.translate(0, 2.5)
      c.fillStyle = '#1a130c90'
      c.fill(flake)
      c.translate(0, -2.5)
      c.fillStyle = bump ? '#3c3c3c' : '#77705f'
      c.fill(flake)
      c.restore()
    }
    if (bump) return
    for (let i = 0; i < wide * 2600; i++) {
      // Mould crowds under the slab and into the corners.
      const x = r() < .3 ? (r() < .5 ? r() ** 2 * 50 : w - r() ** 2 * 50) : r() * w
      c.fillStyle = r() < .7 ? '#16180f90' : '#3f4a2c60'
      c.beginPath(); c.arc(x, r() ** 3.5 * h, .4 + r() ** 5 * 3, 0, 7); c.fill()
    }
    const tide = c.createLinearGradient(0, h, 0, h - 110)
    tide.addColorStop(0, '#3a2a10b0'); tide.addColorStop(.6, '#6a4c2055'); tide.addColorStop(1, '#6a4c2000')
    c.fillStyle = tide
    c.fillRect(0, h - 110, w, 110)
    for (let i = 0; i < wide * 9; i++) {
      const x = r() * w, long = 30 + r() ** 2 * h * .8, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#53340e88'); run.addColorStop(1, '#53340e00')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 7, long)
    }
  }
  const map = canvasMap(w, h, c => paint(c, false))
  const bumpMap = canvasMap(w, h, c => paint(c, true))
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.4, roughness: .93 })
}

// Scum on the lower tiles, clear higher up.
let scum: T.Material | undefined
function mildew() {
  scum ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .7, map: canvasMap(256, 256, c => {
    const r = random(808), f = c.createLinearGradient(0, 256, 0, 90)
    f.addColorStop(0, '#2a2410c0'); f.addColorStop(.35, '#4a401c45'); f.addColorStop(1, '#4a401c00')
    c.fillStyle = f
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .6 ? '#14150c99' : '#7a5a2266'
      c.beginPath(); c.arc(r() * 256, 256 - r() ** 3 * 230, .5 + r() ** 3 * 3, 0, 7); c.fill()
    }
  }) })
  return scum
}

// Where a tile has come away: the bed it left, with a shard or two still holding in the corners.
function broken(r: () => number) {
  const corners = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
  const points = corners.map(([x, y]) => new T.Vector2(x * (.073 - r() * r() * .034), y * (.073 - r() * r() * .034)))
  return new T.ShapeGeometry(new T.Shape(points))
}

type Room = { west: number, east: number, north: number, south: number, vent: { from: number, to: number } }

export function washWalls(g: T.Object3D, t: Room, floor: number, seed: number) {
  const west = t.west + .05, east = t.east - .05, north = t.north + .05, south = t.south
  const tile = 1.364, ceiling = 2.52, wide = east - west, deep = south - north, r = random(seed + 3)
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number, turn: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, floor + y, z)
    mesh.rotation.y = turn
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    g.add(mesh)
  }
  // Each wall as [length, turn, the middle of its foot, the point 'u' along it from its left end as seen].
  const walls = [
    [wide, Math.PI, (u: number, off: number) => [east - u, south - off]],
    [deep, Math.PI / 2, (u: number, off: number) => [west + off, south - u]],
    [deep, -Math.PI / 2, (u: number, off: number) => [east - off, north + u]],
  ] as const
  for (const [i, [long, turn, at]] of walls.entries()) {
    const finish = limewash(long, ceiling - tile, seed * 7 + i)
    const piece = (a: number, b: number, low: number, high: number) => {
      const shape = new T.PlaneGeometry(b - a, high - low), uv = shape.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (a + uv.getX(k) * (b - a)) / long, (low - tile + uv.getY(k) * (high - low)) / (ceiling - tile))
      const [x, z] = at((a + b) / 2, .003)
      add(shape, finish, x, (low + high) / 2, z, turn)
    }
    if (i) piece(0, long, tile, ceiling)
    else {
      // The south wall is cut round the vent.
      const a = east - t.vent.to, b = east - t.vent.from
      piece(0, a, tile, ceiling); piece(b, long, tile, ceiling); piece(a, b, tile, 1.7); piece(a, b, 2.05, ceiling)
    }
    const [x, z] = at(long / 2, .0065)
    add(new T.PlaneGeometry(long, .5), mildew(), x, .25, z, turn)
    // One tile gone to the grey bed, another cracked across.
    const u = .12 + r() * (long - .24), [lx, lz] = at(u, .0075), up = .076 + Math.floor(1 + r() * 6) * .152
    if (i === seed % 3) add(broken(r), new T.MeshStandardMaterial({ color: '#6b6556', roughness: 1 }), lx, up, lz, turn)
    else {
      const line = new T.PlaneGeometry(.0022, .19)
      line.rotateZ(.5 + r())
      add(line, new T.MeshStandardMaterial({ color: '#221c14', roughness: 1 }), lx, up, lz, turn)
    }
  }
}
