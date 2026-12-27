import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { rubble, stoneFinish, wornSill } from '../../props/worn-stone'
import { chalkCode } from '../../signs/chalk-writing'

// A louvred iron door with a chalk-numbered middle panel, and the barred fixed screen beside it (P23).
// It faces +z, stands on y = 0; the door is centred on x = 0 and the screen lies to its left.
export type LouvreDoor = { height?: number, door?: number, screen?: number, seed?: number }

// Blue-green paint over iron: rust breaks through in ragged islands, an orange stain creeps round each and runs
// down below it. A second sheet holds the relief (red) and the shine (green): paint lips up, rust sits low and dull.
function iron(seed: number, base: string, rust = 1, w = 256, h = 512, mark?: (c: CanvasRenderingContext2D) => void) {
  const mask = new Uint8ClampedArray(w * h * 4)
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
    const grid = Array.from({ length: 41 * 41 }, () => r())
    const noise = (x: number, y: number) => { const xi = Math.floor(x) % 40, yi = Math.floor(y) % 40, fx = x % 1, fy = y % 1, a = grid[yi * 41 + xi], b = grid[yi * 41 + xi + 1], d = grid[(yi + 1) * 41 + xi], e = grid[(yi + 1) * 41 + xi + 1]; return (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy }
    const px = c.getImageData(0, 0, w, h), run = new Float32Array(w)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const n = noise(x / 34, y / 58) * .62 + noise(x / 9, y / 13) * .26 + noise(x / 3, y / 3) * .12, i = (y * w + x) * 4
      // Sound paint on the blades breaks through less often than the old coat on the frame.
      const cut = .675 + .05 * Math.max(0, 1 - rust) - .1 * rust * (y / h) + (noise(x / 1.6, y / 1.6) - .5) * .045
      let high = 150 + (r() - .5) * 14, shine = 118 + noise(x / 17, y / 23) * 50
      if (n > cut) {
        const deep = Math.min(1, (n - cut) * 9), pit = (r() - .5) * 34, hot = Math.max(0, noise(x / 5, y / 5) - .55) * 2
        // Old brown scale, ochre where it is fresh, nearly black in the pits; the paint's edge fades into it.
        const scale = noise(x / 13 + 7, y / 17 + 3), soft = Math.min(1, .45 + (n - cut) * 40), black = noise(x / 2.2, y / 2.2) > .7 ? .55 : 1
        const red = (112 - deep * 52 + scale * 30 + hot * 34) * black + pit, green = (68 - deep * 32 + scale * 16 + hot * 17) * black + pit * .65, blue = (43 - deep * 19 + scale * 6) * black + pit * .4
        px.data[i] += (red - px.data[i]) * soft; px.data[i + 1] += (green - px.data[i + 1]) * soft; px.data[i + 2] += (blue - px.data[i + 2]) * soft
        high = 112 + pit * 1.6 + hot * 40 - deep * 24; shine = 240
        run[x] = Math.min(1, run[x] + .09)
      } else {
        const halo = Math.max(0, (n - cut + .07) / .07)
        // A run thins as it falls, and only some columns carry it far.
        run[x] *= .965 + .03 * noise(x / 2.5, 7.5)
        const stain = Math.min(.8, halo * halo * .75 + run[x] * noise(x / 3.5, y / 90) * .7) * Math.min(1, rust)
        px.data[i] += (138 - px.data[i]) * stain; px.data[i + 1] += (80 - px.data[i + 1]) * stain; px.data[i + 2] += (40 - px.data[i + 2]) * stain
        // Paint lifts in a pale lip just short of the break.
        if (n > cut - .022) { const chip = 20 + r() * 34; px.data[i] += chip; px.data[i + 1] += chip; px.data[i + 2] += chip * .8; high = 225 }
      }
      mask[i] = high; mask[i + 1] = shine; mask[i + 3] = 255
    }
    c.putImageData(px, 0, 0)
    mark?.(c)
  })
  const data = canvasMap(w, h, c => {
    const sheet = c.createImageData(w, h)
    sheet.data.set(mask)
    c.putImageData(sheet, 0, 0)
  })
  data.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: data, bumpScale: 2.2, roughnessMap: data, roughness: 1, metalness: .25 })
}

// Cast concrete that repeats without a seam: every blot is drawn again across the edges of the sheet.
function concrete(seed: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = '#8b857a'; c.fillRect(0, 0, 512, 512)
    const wrap = (x: number, y: number, R: number, draw: (x: number, y: number) => void) => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -R && x + dx < 512 + R && y + dy > -R && y + dy < 512 + R) draw(x + dx, y + dy)
    }
    const blot = (colour: string, x: number, y: number, R: number) => wrap(x, y, R, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, colour); g.addColorStop(1, 'rgba(90,82,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    })
    for (let i = 0; i < 110; i++) blot(['rgba(42,34,24,.34)', 'rgba(188,180,162,.28)', 'rgba(70,74,60,.24)'][i % 3], r() * 512, r() * 512, 8 + r() * r() * 110)
    for (let i = 0; i < 9000; i++) { c.fillStyle = ['rgba(30,26,20,.45)', 'rgba(226,220,204,.3)', 'rgba(96,78,58,.4)'][i % 3]; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2) }
    // Blow holes left in the casting.
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() * 512, R = .8 + r() * r() * r() * 7
      wrap(x, y, R + 2, (x, y) => {
        c.fillStyle = 'rgba(214,206,188,.55)'; c.beginPath(); c.ellipse(x, y + R * .45, R, R * .8, 0, 0, 7); c.fill()
        c.fillStyle = 'rgba(32,26,18,.8)'; c.beginPath(); c.ellipse(x, y, R, R * .75, 0, 0, 7); c.fill()
      })
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: .9 })
}

// A cast post with its corners knocked off: the arrises are bitten back unevenly, more at barrow height.
function post(o: T.Object3D, at: [number, number, number], [w, h, d]: [number, number, number], finish: T.Material, seed: number) {
  const r = random(seed)
  const geometry = new T.BoxGeometry(w, h, d, 19, 180, 16), p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  const bites = Array.from({ length: 26 }, (_, i) => [i % 4, (i < 14 ? r() * .45 - .5 : r() - .5) * h, .02 + r() * .07, .006 + r() * .016])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const corner = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)
    let cut = .004 + .0015 * Math.sin(y * 71 + corner * 2) + .001 * Math.sin(y * 193 + corner)
    for (const [c, by, long, deep] of bites) if (c === corner) cut += deep * Math.max(0, 1 - Math.abs(y - by) / long) * (.75 + .25 * Math.sin(y * 260 + c))
    const reach = cut * 1.6, near = Math.max(0, 1 - Math.max(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / reach)
    const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i))
    uv.setXY(i, (ax > .5 ? z + .31 : x + at[0]) / .5, (Math.abs(n.getY(i)) > .5 && az < .5 ? z : y + at[1]) / .5)
    p.setXYZ(i, x - Math.sign(x) * cut * near, y, z - Math.sign(z) * cut * near)
  }
  geometry.computeVertexNormals()
  const m = new T.Mesh(geometry, finish)
  m.position.set(...at)
  o.add(m)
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
  const frame = iron(seed, '#44667a', .6), slat = iron(seed + 1, '#5c8694', .2, 512, 128), dark = new T.MeshStandardMaterial({ color: '#07090b', roughness: 1 })
  // Door: stiles, rails, two banks of blades over a black backing and the chalked panel between them.
  slab([0, height / 2, -.05], [door, height, .02], dark)
  for (const s of [-1, 1]) slab([s * (door / 2 - .035), (height + .03) / 2, 0], [.07, height - .03, .07], frame, [.3, 1])
  for (const y of [.076, .82, 1.6, height - .04]) slab([0, y, 0], [door, y < .1 ? .088 : .09, .072], frame, [.9, .1])
  // Each blade is one pressed strip, its lower edge rolled outward, none hung quite true and some knocked in.
  const profile = [[.044, 0], [.036, .001], [-.033, 0], [-.042, .003], [-.0455, .009], [-.042, .013]]
  const section = new T.Shape([...profile.map(([y, z]) => new T.Vector2(z + .0025, y)), ...[...profile].reverse().map(([y, z]) => new T.Vector2(z - .0025, y))])
  const blade = (y: number) => {
    const long = door - .125, geometry = new T.ExtrudeGeometry(section, { depth: long, steps: 24, bevelEnabled: false })
    geometry.rotateY(-Math.PI / 2).translate(long / 2, 0, 0)
    const p = geometry.attributes.position, uv = geometry.attributes.uv, u = r() * .6, v = r() * .2
    const at = (r() - .5) * long, dent = r() < .35 ? .006 + r() * .007 : .0012, sag = r() * .003
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), h = p.getY(i), middle = 1 - (2 * x / long) ** 2
      uv.setXY(i, u + (x / long + .5) * .4, v + (h / .09 + .5) * .75)
      p.setXYZ(i, x, h - sag * middle, p.getZ(i) - dent * Math.exp(-(((x - at) / .04) ** 2)) * Math.max(0, .5 - h / .09))
    }
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, slat)
    m.position.set((r() - .5) * .006, y, .022)
    m.rotation.set(-.62 + (r() - .5) * .16, 0, (r() - .5) * .025)
    o.add(m)
  }
  for (const [from, to] of [[.125, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) blade(from + (i + .5) * (to - from) / n)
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
  post(o, [door / 2 + .13, height / 2 + .2, .02], [.19, height + .4, .16], concrete(seed + 21), seed + 23)
  // Steel jambs close the slots either side of the leaf: the hinges hang on one, the hasp and latch on the other.
  slab([door / 2 + .018, (height + .1) / 2, .001], [.031, height + .098, .062], frame, [.12, 1])
  slab([-door / 2 - .0135, (height + .1) / 2, -.001], [.022, height + .098, .062], frame, [.1, 1])
  // A barred vent fills the head between the leaf and the lintel.
  slab([0, height + .052, -.05], [door, .094, .016], dark)
  slab([0, height + .018, .002], [door, .022, .05], frame, [.9, .04])
  slab([0, height + .086, .002], [door, .024, .05], frame, [.9, .04])
  const vent = iron(seed + 11, '#4a4540', 1.3, 64, 128)
  for (let x = -door / 2 + .04; x < door / 2 - .02; x += .055) rod(o, [x, height + .02, .004], [x + (r() - .5) * .008, height + .085, .004], .0065, vent, 10)
  const left = -door / 2 - screen - .06, right = -door / 2 - .06
  slab([(left + right) / 2, height / 2, -.09], [screen, height, .02], dark)
  for (const x of [left, right]) slab([x, (height + .098) / 2, .03], [.07, height + .098, .07], frame, [.3, 1])
  const barPaint = iron(seed + 12, '#66757a', .8, 64, 512), barRusted = iron(seed + 13, '#6a5148', 1.8, 64, 512)
  for (let x = left + .09, i = 0; x < right - .05; x += .085, i++) {
    const radius = i % 4 ? .012 : .022, lean = (r() - .5) * .012
    rod(o, [x, .7, .005], [x + lean, height + .097, .005], radius, i % 3 ? barPaint : barRusted, 14)
    // A weld collar where each bar passes the middle rail and the foot of the screen.
    for (const y of [.748, 1.722]) rod(o, [x + lean * (y - .7) / (height - .6), y - .006, .005], [x + lean * (y - .7) / (height - .6), y + .006, .005], radius + .004, barRusted, 14)
  }
  for (const y of [.72, 1.75, height + .05]) slab([(left + right) / 2, y, .03], [screen, .045, .03], frame, [.9, .06])
  // A small shutter grid behind the bars, and the chalked plate under them.
  for (let y = 1.3; y < 2.1; y += .06) slab([right - .26, y, -.05], [.34, .022, .02], slat, [.4, .4])
  for (const x of [right - .43, right - .09]) slab([x, 1.69, -.044], [.024, .84, .028], frame, [.1, .4])
  slab([(left + right) / 2, .34, .02], [screen - .05, .68, .04], iron(seed + 4, '#3c5c70', .4, 320, 256, c => chalkCode(c, 'W6/17', 146, 92, 42, -.2, random(seed + 73))))
  rod(o, [left, .72, .077], [right, .93, .077], .012, rusty, 12)
  // An orange bloom runs down the jamb past the upper louvres.
  const bloom = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, map: canvasMap(64, 512, c => {
    const q = random(seed + 61)
    // Thin runs from a few weeping spots, each fading as it falls, and the crumbs of scale round their heads.
    for (let i = 0; i < 46; i++) {
      const x = 32 + (q() - .5) * (q() - .5) * 90, y = q() * q() * 330, long = 30 + q() * 170, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, i % 3 ? 'rgba(112,54,26,.7)' : 'rgba(156,94,48,.55)'); g.addColorStop(1, 'rgba(112,54,26,0)')
      c.fillStyle = g; c.fillRect(x, y, .8 + q() * q() * 5, long)
      for (let k = 0; k < 16; k++) { c.fillStyle = k % 3 ? 'rgba(92,42,20,.75)' : 'rgba(48,24,14,.8)'; c.fillRect(x + (q() - .5) * q() * 30, y + (q() - .5) * q() * 44, 1 + q() * 2.4, 1 + q() * 3) }
    }
  }) })
  const jamb = new T.Mesh(new T.PlaneGeometry(.066, 1.2), bloom); jamb.position.set(door / 2 - .035, height - .68, .0378); o.add(jamb)
  // Rust blooms down the middle of the screen, and dirt and scraps gather at the threshold.
  rod(o, [left + .28, .76, .04], [left + .28, 1.45, .04], .026, barRusted, 16)
  for (const y of [.79, 1.42]) slab([left + .28, y, .036], [.076, .022, .046], rusty, [.5, .1])
  // Grit, broken render and torn paper trodden against the foot of the screen.
  const grit = [stoneFinish('#3a3026', .9), stoneFinish('#6f6b60', .85)]
  const scrap = new T.MeshStandardMaterial({ color: '#6f6957', roughness: .9, side: T.DoubleSide })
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
  for (const y of [.117, .863, 1.643]) for (let x = -door / 2 + .08; x < door / 2 - .1; x += .12 + r() * .1) edge(x + .04, y, .037, .03 + r() * .07, .006)
  for (const [from, to] of [[.125, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const y = from + (i + .5) * (to - from) / n, long = (door - .14) * (.35 + r() * .65)
      edge((r() - .5) * (door - .14 - long), y - .035, .05, long, .006)
    }
  }
  // Paint lifts in curled flakes where the wet gets under it: thickest at the foot, a few about the lock.
  const skin = new T.MeshStandardMaterial({ color: '#35586c', roughness: .55, metalness: .25, side: T.DoubleSide })
  const under = new T.MeshStandardMaterial({ color: '#6a4a38', roughness: .85, side: T.DoubleSide })
  const flake = (x: number, y: number, z: number) => {
    const size = .003 + r() * r() * .012, geometry = new T.CircleGeometry(size, 11), p = geometry.attributes.position
    const curl = size * (.3 + r() * .6), narrow = .35 + r() * .4
    // Torn edges: every other corner is bitten in.
    for (let i = 1; i < p.count - 1; i++) {
      const k = (i % 2 ? .45 : .9) + r() * .5, px = p.getX(i) * k * narrow, py = p.getY(i) * k
      p.setXYZ(i, px, py, curl * Math.max(0, -py / size) ** 2)
    }
    // The last vertex of a circle repeats the first.
    p.setXYZ(p.count - 1, p.getX(1), p.getY(1), p.getZ(1))
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, r() < .4 ? under : skin)
    m.position.set(x, y, z + r() * .0006)
    m.rotation.z = (r() - .5) * 1.1
    o.add(m)
  }
  for (let i = 0; i < 46; i++) flake(left + .06 + r() * (screen - .12), .04 + r() * r() * .4, .0412)
  for (let i = 0; i < 14; i++) flake((r() - .3) * (door - .18), .88 + r() * r() * .2, .0082)
  for (let i = 0; i < 18; i++) flake((i % 2 ? -1 : 1) * (door / 2 - .035) + (r() - .5) * .034, .15 + r() * r() * .6, .0362)
  // Rivet heads at the joints, two butt hinges on the post side, and a hasp with its padlock.
  for (const y of [.076, .82, 1.6, height - .04]) for (const x of [-door / 2 + .035, -.09, .09, door / 2 - .035]) rod(o, [x, y, .034], [x, y, .046], .011, rubbed, 8)
  const hingeIron = iron(seed + 14, '#56666c', .9, 64, 64)
  for (const y of [.42, height - .4]) {
    for (const k of [-1, 0, 1]) rod(o, [door / 2 + .004, y + k * .045 - .02, .045], [door / 2 + .004, y + k * .045 + .02, .045], .016, k ? hingeIron : rusty, 12)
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
  const lintel = wornSill(span, .13, .15, seed + 5, concrete(seed + 25))
  lintel.position.set(mid, height + .1, .02)
  o.add(lintel)
  const sill = wornSill(door + .1, .028, .15, seed + 7, stoneFinish('#86817a', .6))
  sill.rotation.y = Math.PI
  sill.position.set(0, 0, .045)
  o.add(sill)
}
