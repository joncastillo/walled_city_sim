import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { rubble, stoneFinish, wornSill } from '../../props/worn-stone'
import { chalkCode } from '../../signs/chalk-writing'

// A louvred iron door with a chalk-numbered middle panel, and the barred fixed screen beside it (P23).
// It faces +z, stands on y = 0; the door is centred on x = 0 and the screen lies to its left.
export type LouvreDoor = { height?: number, door?: number, screen?: number, seed?: number }

// Blue-green paint over iron, rust bleeding through in streaks.
function iron(seed: number, base: string, rust = 1, w = 256, h = 512, mark?: (c: CanvasRenderingContext2D) => void) {
  const map = canvasMap(w, h, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = r() * h, R = 5 + r() * r() * w * .3, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(8,10,14,.45)', 'rgba(150,190,205,.2)', 'rgba(126,58,26,' + .45 * rust + ')'][i % 3]); g.addColorStop(1, 'rgba(40,40,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? 'rgba(8,8,10,.3)' : 'rgba(140,66,28,' + r() * .5 * rust + ')'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 10 + r() * r() * h * .3) }
    for (let i = 0; i < w * h / 160; i++) { c.fillStyle = i % 2 ? 'rgba(6,6,8,.45)' : 'rgba(180,205,215,.2)'; c.fillRect(r() * w, r() * h, 1.5, 1.5) }
    // Rust islands with hard, ragged edges, cut from layered value noise, and paler paint lifting round them.
    const grid = Array.from({ length: 41 * 41 }, () => r())
    const noise = (x: number, y: number) => { const xi = Math.floor(x) % 40, yi = Math.floor(y) % 40, fx = x % 1, fy = y % 1, a = grid[yi * 41 + xi], b = grid[yi * 41 + xi + 1], d = grid[(yi + 1) * 41 + xi], e = grid[(yi + 1) * 41 + xi + 1]; return (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy }
    const px = c.getImageData(0, 0, w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = noise(x / 34, y / 58) * .62 + noise(x / 9, y / 13) * .26 + noise(x / 3, y / 3) * .12, i = (y * w + x) * 4
      const cut = .66 - .1 * rust * (y / h)
      if (n > cut) { const deep = Math.min(1, (n - cut) * 9); const pit = (r() - .5) * 34; px.data[i] = 112 - deep * 52 + pit; px.data[i + 1] = 54 - deep * 28 + pit * .6; px.data[i + 2] = 30 - deep * 14 + pit * .3 }
      else if (n > cut - .035) { const k = (n - cut + .035) / .035, chip = r(); px.data[i] += 40 * k * chip; px.data[i + 1] += 30 * k * chip; px.data[i + 2] += 18 * k * chip }
    }
    c.putImageData(px, 0, 0)
    mark?.(c)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .55, metalness: .35 })
}

export function louvreDoor(o: T.Object3D, { height = 2.45, door = .62, screen = .8, seed = 31 }: LouvreDoor = {}) {
  const r = random(seed)
  // Each part has rounded arrises and takes its own window of the paint sheet, so no two rust alike.
  const slab = (at: [number, number, number], size: [number, number, number], finish: T.Material, window?: [number, number]) => {
    const round = Math.min(.006, Math.min(...size) * .3)
    const geometry = new RoundedBoxGeometry(...size, 2, round)
    if (window) {
      const uv = geometry.attributes.uv, [w, h] = window, u = r() * (1 - w), v = r() * (1 - h)
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h)
    }
    const m = new T.Mesh(geometry, finish)
    m.position.set(...at)
    o.add(m)
    return m
  }
  // Concrete keeps one grain size on every face, half a metre to the sheet.
  const cast = (at: [number, number, number], size: [number, number, number], finish: T.Material) => {
    const m = slab(at, size, finish), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, uv = m.geometry.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + at[0], y = p.getY(i) + at[1], z = p.getZ(i) + at[2]
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
      uv.setXY(i, (ax > ay && ax > az ? z : x) / .5, (ay > ax && ay > az ? z : y) / .5)
    }
    return m
  }
  const frame = iron(seed, '#44667a', .6), slat = iron(seed + 1, '#5c8694', .2, 1024, 64), dark = new T.MeshStandardMaterial({ color: '#07090b', roughness: 1 })
  // Door: stiles, rails, two banks of blades over a black backing and the chalked panel between them.
  slab([0, height / 2, -.05], [door, height, .02], dark)
  for (const s of [-1, 1]) slab([s * (door / 2 - .035), height / 2, 0], [.07, height, .07], frame, [.3, 1])
  for (const y of [.05, .82, 1.6, height - .04]) slab([0, y, 0], [door, .09, .072], frame, [.9, .1])
  for (const [from, to] of [[.11, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const blade = slab([(r() - .5) * .006, from + (i + .5) * (to - from) / n, .002], [door - .12, .088, .016], slat, [.34, 1])
      blade.position.z = .024
      blade.rotation.set(-.62 + (r() - .5) * .14, 0, (r() - .5) * .02)
    }
  }
  slab([0, 1.21, -.008], [door - .12, .7, .03], iron(seed + 2, '#3a5868', .5, 256, 384, c => {
    const q = random(seed + 71)
    chalkCode(c, 'B1/6A', 124, 72, 52, -.14, q); chalkCode(c, 'W5+68', 122, 252, 56, -1.34, q)
  }))
  const worn = new T.MeshStandardMaterial({ color: '#8d9290', roughness: .34, metalness: .7 })
  const rusty = iron(seed + 8, '#5a4636', 1.4, 64, 128)
  // A lever handle on a long back plate, two screws and a keyhole.
  slab([-door / 2 + .1, 1.24, .012], [.045, .17, .012], rusty)
  for (const y of [1.17, 1.31]) rod(o, [-door / 2 + .1, y, .016], [-door / 2 + .1, y, .023], .006, worn, 10)
  rod(o, [-door / 2 + .1, 1.205, .016], [-door / 2 + .1, 1.205, .022], .008, dark, 10)
  rod(o, [-door / 2 + .1, 1.25, .018], [-door / 2 + .1, 1.25, .062], .013, worn, 12)
  rod(o, [-door / 2 + .1, 1.25, .058], [-door / 2 + .19, 1.245, .058], .0095, worn, 12)
  const knob = new T.Mesh(new T.SphereGeometry(.0115, 12, 8), worn)
  knob.position.set(-door / 2 + .19, 1.245, .058)
  o.add(knob)
  // The concrete post the door shuts against, and the screen beside it.
  const stone = stoneFinish('#8d8779', .85)
  cast([door / 2 + .13, height / 2 + .2, .02], [.19, height + .4, .16], stone)
  const left = -door / 2 - screen - .06, right = -door / 2 - .06
  slab([(left + right) / 2, height / 2, -.09], [screen, height, .02], dark)
  for (const x of [left, right]) slab([x, (height + .098) / 2, .03], [.07, height + .098, .07], frame, [.3, 1])
  for (let x = left + .09, i = 0; x < right - .05; x += .085, i++) rod(o, [x, .7, .005], [x + (r() - .5) * .012, height + .1, .005], i % 4 ? .012 : .022, i % 3 ? '#66757a' : '#8a5238')
  for (const y of [.72, 1.75, height + .05]) slab([(left + right) / 2, y, .03], [screen, .045, .03], frame, [.9, .06])
  // A small shutter grid behind the bars, and the chalked plate under them.
  for (let y = 1.3; y < 2.1; y += .06) slab([right - .26, y, -.05], [.34, .022, .02], slat, [.4, .4])
  for (const x of [right - .43, right - .09]) slab([x, 1.69, -.044], [.024, .84, .028], frame, [.1, .4])
  slab([(left + right) / 2, .34, .02], [screen - .05, .68, .04], iron(seed + 4, '#3c5c70', .4, 320, 256, c => chalkCode(c, 'W6/17', 214, 92, 58, -.33, random(seed + 73))))
  rod(o, [left, .72, .077], [right, .93, .077], .012, rusty, 12)
  // An orange bloom runs down the jamb past the upper louvres.
  const bloom = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, map: canvasMap(64, 512, c => {
    const q = random(seed + 61)
    for (let i = 0; i < 70; i++) { const x = 32 + (q() - .5) * 34, y = q() * q() * 470, R = 4 + q() * 20, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(140,66,32,.5)' : 'rgba(176,112,66,.35)'); g.addColorStop(1, 'rgba(120,50,20,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
  }) })
  const jamb = new T.Mesh(new T.PlaneGeometry(.1, 1.2), bloom); jamb.position.set(door / 2 - .02, height - .68, .042); o.add(jamb)
  // Rust blooms down the middle of the screen, and dirt and scraps gather at the threshold.
  rod(o, [left + .28, .76, .04], [left + .28, 1.45, .04], .026, '#4a2014')
  // Grit, broken render and torn paper trodden against the foot of the screen.
  const grit = [stoneFinish('#3a3026', .9), stoneFinish('#6f6b60', .85)]
  const scrap = new T.MeshStandardMaterial({ color: '#8f8a76', roughness: .9, side: T.DoubleSide })
  for (let i = 0; i < 90; i++) {
    const x = left + r() * (-door / 2 - .09 - left), z = .07 + r() * r() * .05
    if (i % 9) {
      const lump = rubble(.006 + r() * r() * .022, seed + i, grit[i % 4 ? 0 : 1])
      lump.position.set(x, lump.userData.sink + .001, z)
      lump.rotation.y = r() * 6
      o.add(lump)
    } else {
      const sheet = new T.PlaneGeometry(.04 + r() * .05, .03 + r() * .03, 4, 3), p = sheet.attributes.position
      for (let k = 0; k < p.count; k++) p.setZ(k, r() * .014)
      sheet.computeVertexNormals()
      const paper = new T.Mesh(sheet.rotateX(-Math.PI / 2), scrap)
      paper.position.set(x, .004, z + .02)
      paper.rotation.y = r() * 6
      o.add(paper)
    }
  }
  // Paint has rubbed to bright steel on the arrises and the lip of each blade, so the iron reads in the dim lane.
  const rubbed = new T.MeshStandardMaterial({ color: '#66777a', roughness: .38, metalness: .65 })
  const edge = (x: number, y: number, z: number, w: number, h: number) => slab([x, y, z], [Math.max(.003, w * (w < h ? .6 : 1)), Math.max(.003, h * (h < w ? .6 : 1)), .003], rubbed)
  for (const x of [-door / 2 + .004, -door / 2 + .066, door / 2 - .066, door / 2 - .004, left + .032, right + .032]) {
    for (let y = .1 + r() * .2; y < height - .2; y += .2 + r() * .45) edge(x, y, x < -door / 2 ? .068 : .037, .006, .05 + r() * .22)
  }
  for (const y of [.093, .863, 1.643]) for (let x = -door / 2 + .08; x < door / 2 - .1; x += .12 + r() * .1) edge(x + .04, y, .037, .03 + r() * .07, .006)
  for (const [from, to] of [[.11, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const y = from + (i + .5) * (to - from) / n, long = (door - .14) * (.35 + r() * .65)
      edge((r() - .5) * (door - .14 - long), y - .035, .05, long, .006)
    }
  }
  // Rivet heads at the joints, two butt hinges on the post side, and a hasp with its padlock.
  for (const y of [.05, .82, 1.6, height - .04]) for (const x of [-door / 2 + .035, -.09, .09, door / 2 - .035]) rod(o, [x, y, .034], [x, y, .046], .011, rubbed, 8)
  for (const y of [.42, height - .4]) {
    for (const k of [-1, 0, 1]) rod(o, [door / 2 + .004, y + k * .045 - .02, .045], [door / 2 + .004, y + k * .045 + .02, .045], .016, k ? '#6a7478' : '#8a5a40', 10)
    edge(door / 2 - .04, y, .039, .07, .09)
  }
  slab([-door / 2 + .02, 1.02, .042], [.14, .034, .008], rubbed)
  const shackle = new T.Mesh(new T.TorusGeometry(.022, .006, 8, 14, Math.PI), rubbed)
  shackle.position.set(-door / 2 + .065, 1.0, .055)
  o.add(shackle)
  slab([-door / 2 + .065, .965, .055], [.06, .07, .028], iron(seed + 9, '#9c7c42', .7, 64, 64))
  rod(o, [-door / 2 + .065, .952, .068], [-door / 2 + .065, .952, .071], .007, dark, 10)
  // A cast lintel over both leaves, and a granite sill worn hollow in the doorway.
  const end = door / 2 + .033, span = end - (left - .035), mid = (end + left - .035) / 2
  const lintel = wornSill(span, .13, .15, seed + 5, stoneFinish('#948d7e', .85))
  lintel.position.set(mid, height + .1, .02)
  o.add(lintel)
  const sill = wornSill(door + .1, .07, .15, seed + 7, stoneFinish('#86817a', .6))
  sill.rotation.y = Math.PI
  sill.position.set(0, 0, .045)
  o.add(sill)
}
