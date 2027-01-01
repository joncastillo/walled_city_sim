import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { stairLip } from './stair-strip'
import { stairMaps } from './stair-tiles'
import { fbm, grit, indoorSkin, lump, scrap, stone } from './index'

const smooth = T.MathUtils.smoothstep

// Small square tiles gone brown with dirt, with the grooves of a stair nosing along the bottom edge.
function stairTiles(cols: number, rows: number, grooves: boolean, base: string, seed: number) {
  return canvasMap(cols * 16, rows * 16 + (grooves ? 36 : 0), c => {
    const r = random(seed), w = cols * 16, h = c.canvas.height
    c.fillStyle = '#453f31'; c.fillRect(0, 0, w, h)
    const tint = new T.Color(base), one = new T.Color()
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      one.copy(tint).multiplyScalar(.9 + r() * .2)
      c.fillStyle = '#' + one.getHexString(); c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14)
    }
    if (grooves) {
      c.fillStyle = '#' + tint.clone().multiplyScalar(1.15).getHexString(); c.fillRect(0, rows * 16, w, 36)
      for (const y of [6, 16, 26]) { c.fillStyle = '#17150f'; c.fillRect(0, rows * 16 + y, w, 4); c.fillStyle = 'rgba(220,210,180,.3)'; c.fillRect(0, rows * 16 + y + 4, w, 2) }
    }
    // Dirt in patches that run across tiles, then dust grain; the walked part is rubbed pale.
    const image = c.getImageData(0, 0, w, h), d = image.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, dirt = smooth(fbm(x / 90 + seed, y / 60), .42, .66), worn = smooth(fbm(x / 130 + seed * 3, y / 100 + 4), .56, .7)
      const k = (1 - .34 * dirt + .3 * worn) * (.74 + r() * .52)
      d[o] *= k; d[o + 1] *= k; d[o + 2] *= k
    }
    c.putImageData(image, 0, 0)
    // Grey dust settled against the riser behind, black scuffs and a few long stains.
    const dust = c.createLinearGradient(0, 0, 0, h * .55)
    dust.addColorStop(0, 'rgba(150,142,120,.42)'); dust.addColorStop(1, 'rgba(150,142,120,0)')
    if (grooves) { c.fillStyle = dust; c.fillRect(0, 0, w, h) }
    c.filter = 'blur(3px)'
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h
      c.fillStyle = i % 4 ? `rgba(16,12,6,${.15 + r() * .35})` : `rgba(170,160,134,${.1 + r() * .25})`
      c.beginPath(); c.ellipse(x, y, 4 + r() * r() * 30, 3 + r() * r() * 14, (r() - .5) * .7, 0, 7); c.fill()
    }
    c.filter = 'none'
  })
}

// Tiles and a grooved nosing to lay over a step that already exists (P38). The origin is the middle of the
// step's front edge, which faces +Z; the tread runs toward -Z and the riser hangs below.
const treadSkins = new Map<string, T.MeshStandardMaterial>()
export function stairTread(wide: number, run: number, rise: number, variant = 0) {
  const skin = (key: string, rows: number, grooves: boolean) => {
    let made = treadSkins.get(key)
    if (!made) {
      const { map, relief } = stairMaps({ cols: Math.round(wide / .03), rows, seed: 3 + rows + variant, riser: !grooves, grooves })
      made = new T.MeshStandardMaterial({
        map, color: '#cdc9bd', bumpMap: relief, bumpScale: .82, roughnessMap: relief, roughness: 1
      })
      treadSkins.set(key, made)
    }
    return made
  }
  const g = new T.Group(), at = [wide.toFixed(2), Math.round(run / .033), variant].join()
  const tread = new T.Mesh(new T.PlaneGeometry(wide, run), skin('t' + at, Math.round(run / .033), true))
  tread.rotation.x = -Math.PI / 2; tread.position.set(0, .002, -run / 2)
  const riser = new T.Mesh(new T.PlaneGeometry(wide, rise - .02), skin('r' + at, 5, false))
  riser.position.set(0, -rise / 2 - .008, .002)
  g.add(tread, riser)
  let lip = treadSkins.get('lip')
  if (!lip) {
    lip = stone('#aaa28c', .64, 5).clone()
    lip.vertexColors = true
    treadSkins.set('lip', lip)
  }
  g.add(new T.Mesh(stairLip(wide, variant), lip))
  return g
}

// A flight of tiled concrete steps (P38). Origin on the floor at the middle of the first riser; the
// flight climbs toward -Z. The plaster cheek closes its +X side.
export function tiledStair(wide = 1, steps = 4, rise = .17, run = .28, seed = 3, cheek = true) {
  const g = new T.Group(), r = random(seed)
  const body = stone('#3a362c', .6, seed)
  const skin = (map: T.Texture, roughness: number) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness, metalness: .02 })
  const columns = Math.round(wide / .03)
  for (let i = 0; i < steps; i++) {
    const front = -i * run, top = (i + 1) * rise
    box(g, [0, top / 2, front - run / 2 - .006], [wide, top - .006, run], body)
    const riser = new T.Mesh(new T.PlaneGeometry(wide, rise - .022), skin(stairTiles(columns, 5, false, '#55503f', seed + i), .7))
    riser.position.set(0, top - rise / 2 - .011, front - .004)
    g.add(riser)
    const tread = new T.Mesh(new T.PlaneGeometry(wide, run + .022), skin(stairTiles(columns, Math.round(run / .033), true, '#696250', seed + 20 + i), .58))
    tread.rotation.x = -Math.PI / 2; tread.position.set(0, top + .001, front - run / 2 + .011)
    g.add(tread)
    // The rounded nosing, chipped here and there.
    for (let x = -wide / 2; x < wide / 2 - .02;) {
      const long = Math.min(.1 + r() * .3, wide / 2 - x)
      rod(g, [x, top - .011 - r() * .003, front + .016 - r() * .005], [x + long - .004 - (r() < .25 ? .02 : 0), top - .011, front + .016], .011, stone('#77705c', .5, seed + 2), 8)
      x += long
    }
    for (let k = 0; k < 2; k++) { const grit_ = lump(.008 + r() * .016, .008, .012, i * 7 + k, body); grit_.position.set((r() - .5) * wide, top, front - r() * run); g.add(grit_) }
    // Grit banked into the back corner, dry leaf scraps, and the broken corner where the tread meets the cheek.
    for (let k = 0; k < 40; k++) { const s2 = .003 + r() * r() * .012, dust = lump(s2, s2 * .5, s2, i * 41 + k, stone('#565040', .8, seed + 4)); dust.position.set(k < 26 ? (r() - .5) * wide : wide / 2 - r() * r() * .16, top, front - (k < 26 ? run - r() * r() * .06 : r() * run)); g.add(dust) }
    if (i % 2 === 0) { const leaf = scrap('paper', seed * 7 + i); leaf.scale.setScalar(.3); leaf.position.set((r() - .5) * wide * .7, top + .004, front - r() * run * .7); g.add(leaf) }
    if (cheek) for (let k = 0; k < 3; k++) { const s2 = .022 + r() * .03, tile = box(g, [wide / 2 - .015 - r() * .08, top + .006, front - r() * run * .8], [s2, .012, s2 * (.6 + r())], stone('#6c6552', .6, seed + 5)); tile.rotation.set((r() - .5) * .5, r() * 3, (r() - .5) * .5) }
    if (cheek) { const chip = lump(.05 + r() * .04, .06, .08, seed + i * 3, stone('#6a665a', .7, seed + 8)); chip.position.set(wide / 2 - .02, top - .03, front - .03); g.add(chip) }
  }
  if (cheek) {
    // The closed side steps up with the flight (P38), its rendered blocks broken along every edge.
    const skin = new T.MeshStandardMaterial({ map: indoorSkin(1, 1, seed, '#7e796a', .3, 0).map, bumpMap: grit(seed, 3), bumpScale: 3, roughness: .9 })
    const raw = stone('#6e695a', .8, seed + 6)
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * rise + .035, front = -i * run - .02
      box(g, [wide / 2 + .08, top / 2, front - run / 2], [.16, top, run], skin)
      for (let k = 0; k < 34; k++) {
        const s2 = .006 + r() * r() * .026, bit = lump(s2, s2 * .9, s2, 600 + i * 40 + k, k % 3 ? raw : skin)
        const onFront = k < 14
        bit.position.set(wide / 2 + r() * .16, onFront ? top - r() * r() * .1 - .008 : top - .008, onFront ? front + r() * .008 : front - r() * r() * run)
        bit.rotation.set(r(), r() * 3, r())
        g.add(bit)
      }
    }
  }
  return g
}
