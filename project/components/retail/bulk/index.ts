import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { bakedMap } from '../../../materials/pbr/maps'
import { contactShadow } from '../../vehicles/contact-shadow'
import { grainHeap, heapHeight, type Grain } from './grain-heap'
import { beerFrame } from './beer-frame'
import { tub } from './tub'

const maps = import.meta.glob<string>(['./textures/rice-*.webp', './textures/prop-beer-label.webp', './textures/prop-soda-label.webp'], { eager: true, query: '?url', import: 'default' })

let beer: T.Material | undefined

// Price slips with a painted picture, by the rice they name. Others are lettered here.
const slips: Record<string, string> = { '\u{7d72}\u{82d7}\u{7c73}': 'silk', '\u{7cef}\u{7c73}': 'glutinous' }
const slipFinishes = new Map<string, T.Material>()

function slipFinish(name: string, price: string) {
  const key = name + price
  let made = slipFinishes.get(key)
  if (made) return made
  const map = slips[name] ? bakedMap(maps, 'rice-strip-' + slips[name], true) : canvasMap(64, 256, c => {
    c.fillStyle = '#efdc8a'
    c.fillRect(0, 0, 64, 256)
    c.fillStyle = '#2b1d15'
    c.textAlign = 'center'
    c.font = 'bold 38px "KaiTi",serif'
    for (const [i, letter] of [...name].entries()) c.fillText(letter, 32, 46 + i * 42)
    c.fillStyle = '#b3231b'
    c.font = 'bold 30px Georgia,serif'
    c.fillText(price, 32, 238, 60)
  })
  made = new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .06 })
  slipFinishes.set(key, made)
  return made
}

let pale: T.Material | undefined, tin: T.MeshStandardMaterial | undefined, cardBack: T.Material | undefined

// Soft aluminium after years of use: scratched along its length, greyed in patches where hands and rice have rubbed.
function aluminium() {
  const map = canvasMap(256, 256, c => {
    const r = random(233)
    c.fillStyle = '#b9bab2'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? '#77786f26' : '#e8e8de22'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 4 + r() * 26, 3 + r() * 14, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#f2f2ea50' : '#4c4c4444'
      c.fillRect(r() * 256, r() * 256, .6 + r(), 3 + r() * 22)
    }
  })
  return new T.MeshStandardMaterial({ map, metalness: .65, roughness: .4, envMapIntensity: .9, emissive: '#121410', side: T.DoubleSide })
}

// The shop's scoop: an aluminium trough for long grain, a round measuring tin for sticky rice.
// It lies half buried in the hollow it has dug.
function riceScoop(grain: Grain, radius: number, base: number, seed: number) {
  const g = new T.Group(), x = radius * .3, z = radius * .36
  tin ??= aluminium()
  g.position.set(x, base + heapHeight(x, z, radius, seed) + (grain === 'long' ? .012 : .003), z)
  const part = (geometry: T.BufferGeometry, at: [number, number, number], turn: [number, number, number] = [0, 0, 0]) => {
    const mesh = new T.Mesh(geometry, tin)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    g.add(mesh)
  }
  if (grain === 'long') {
    // A rounded trough, open above and toward the mouth, closed at the handle end.
    part(new T.CylinderGeometry(.036, .036, .11, 20, 1, true, -Math.PI / 2, Math.PI), [0, .022, 0], [Math.PI / 2, 0, 0])
    part(new T.CircleGeometry(.036, 20, Math.PI, Math.PI), [0, .022, .055])
    // A rolled lip along both sides, a short strap and a turned wooden grip.
    for (const side of [-1, 1]) part(new T.CylinderGeometry(.0028, .0028, .11, 8), [side * .036, .022, 0], [Math.PI / 2, 0, 0])
    part(new T.BoxGeometry(.014, .004, .034), [0, .018, .07])
    part(new T.CylinderGeometry(.012, .01, .065, 12), [0, .018, .112], [Math.PI / 2, 0, 0])
    g.rotation.set(-.22, .9, .05, 'YXZ')
  } else {
    part(new T.CylinderGeometry(.036, .034, .072, 24, 1, true), [0, .026, 0])
    part(new T.CircleGeometry(.034, 24), [0, -.01, 0], [-Math.PI / 2, 0, 0])
    part(new T.TorusGeometry(.036, .0028, 6, 28), [0, .062, 0], [Math.PI / 2, 0, 0])
    part(new T.TorusGeometry(.0355, .0016, 5, 28), [0, .022, 0], [Math.PI / 2, 0, 0])
    g.rotation.set(.45, 0, -.3)
  }
  return g
}

// An open wooden barrel heaped with rice, with a price slip. Base at the origin.
export function riceBarrel(name: string, price: string, radius = .19, height = .56, finish?: 'worn') {
  const g = new T.Group(), r = random(Math.round(radius * 9000) + name.charCodeAt(0))
  const grain: Grain = name.includes('\u{7cef}') ? 'sticky' : 'long', seed = grain === 'long' ? 3 : 8
  const cask = tub(radius, height, seed * 977, finish === 'worn'), { belly } = cask
  g.add(cask.model)
  // Grains that missed the buyer's bag, caught on the rim and lying round the foot.
  pale ??= new T.MeshLambertMaterial({ color: grain === 'long' ? '#e6dcc0' : '#f4f1e6' })
  const spilt = new T.OctahedronGeometry(1).scale(.0037, .0011, .0013)
  const placed: T.Vector3[] = []
  for (let i = 0; i < 90; i++) {
    const onRim = i < 24, a = onRim ? .4 + r() * 2.3 : .2 + r() * 2.8, rim = cask.rimAt(a)
    const d = onRim ? rim.radius + (r() - .5) * .009 : belly(0) + .012 + r() ** 2 * .1
    const piece = new T.Mesh(spilt, pale)
    // Those on the rim lie flat on it; those on the floor rest just clear of the contact shadow.
    const at = onRim ? rim.angle : a
    piece.position.set(Math.cos(at) * d, onRim ? rim.y + .0012 : .0043, Math.sin(at) * d)
    piece.rotation.y = r() * 3
    if (finish === 'worn') {
      // Keep each kernel on the narrow worn lip or in the clear floor area in front.
      const { x, z } = piece.position
      if (onRim ? Math.abs(d - rim.radius) > .002 : Math.abs(x) > radius || z < .09) continue
      if (placed.some(p => p.distanceToSquared(piece.position) < .0075 ** 2)) continue
      placed.push(piece.position)
    }
    g.add(piece)
  }
  const base = height - .03, heap = grainHeap(grain, belly(base) - .0105, seed)
  heap.position.y = base
  g.add(heap, riceScoop(grain, belly(base) - .0105, base, seed))
  // The slip is pushed into the rice behind the peak and has curled with the damp.
  const card = new T.PlaneGeometry(.065, .26, 1, 10), at = card.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, (at.getY(i) / .13) ** 2 * .009)
  card.computeVertexNormals()
  const slip = new T.Group()
  slip.add(new T.Mesh(card, slipFinish(name, price)))
  cardBack ??= new T.MeshLambertMaterial({ color: '#b9a46c', side: T.BackSide })
  const back = new T.Mesh(card, cardBack)
  back.position.z = -.0006
  slip.add(back)
  slip.position.set(-radius * .22, base + .18, -radius * .12)
  slip.rotation.set(-.07, .06, grain === 'long' ? .045 : -.06)
  g.add(slip)
  g.add(contactShadow(radius * 2.5, radius * 2.5, finish === 'worn' ? .0023 : .003))
  return g
}

// A moulded plastic crate of 24 bottles, stacking every .25 m on its four corner posts. Base at the origin, front +Z.
// `pockets` fills a soft drink crate row by row from -Z, six to a row from -X: F a full capped bottle, E a returned
// empty without its cork, - nothing. Pockets left off the end are full.
export function beerCrate(color: string, name: string, filled = true, pockets = '') {
  const g = new T.Group(), w = .42, d = .29, wall = .212, thick = .009
  const isBeer = name === '\u7345\u738b'
  const shell = shellFor(color, isBeer), nth = crates++
  const part = (geo: T.BufferGeometry, x: number, y: number, z: number, yaw = 0) => {
    const mesh = new T.Mesh(geo, shell)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    wearMap(geo, x, y, z, yaw, nth * .37)
    g.add(mesh)
    return mesh
  }
  const rib = (sx: number, sy: number, sz: number, x: number, y: number, z: number) =>
    part(new RoundedBoxGeometry(sx, sy, sz, 1, Math.min(sx, sy, sz) * .4), x, y, z)
  // Long sides: a foot band, a name panel flanked by slots and a thick top rim. Ends: slots and a hand hold.
  const inset = isBeer ? .0384 : .03
  const sidePanel = (span: number, openings: number[][]) => isBeer
    ? panel(span - inset, .1804, openings.map(([x, y, w, h]) => [x, y - .0203, w, h]), thick)
    : panel(span - inset, wall, openings, thick)
  const long = sidePanel(w, [
    [-.166, .032, .034, .15], [-.124, .032, .034, .15], [.124, .032, .034, .15], [.166, .032, .034, .15],
    [-.07, .112, .05, .07], [0, .112, .05, .07], [.07, .112, .05, .07],
  ])
  const short = sidePanel(d, [[-.078, .032, .05, .1], [0, .032, .05, .1], [.078, .032, .05, .1], [0, .16, .13, .034]])
  if (isBeer) beerFrame(part, long, short)
  else {
    // Half the moulded thickness of a panel, so its outer face lands on the crate's own width and depth.
    const half = (thick - .003) / 2
    for (const s of [-1, 1]) {
      part(long.clone(), 0, 0, s * (d / 2 - thick / 2) - half)
      part(short.clone(), s * (w / 2 - thick / 2) - half, 0, 0, Math.PI / 2)
      // End rails sit half a millimetre off the side rails, so no two faces lie in one plane at the corners.
      part(new RoundedBoxGeometry(w - .024, .014, .016, 2, .005), 0, wall - .004, s * (d / 2 - .006))
      part(new RoundedBoxGeometry(.016, .014, d - .024, 2, .005), s * (w / 2 - .006), wall - .0045, 0)
      part(new RoundedBoxGeometry(w - .024, .018, .014, 2, .005), 0, .011, s * (d / 2 - .005))
      part(new RoundedBoxGeometry(.014, .018, d - .024, 2, .005), s * (w / 2 - .005), .0105, 0)
      for (const t of [-1, 1]) {
        // The corner posts leave room for the round of the corner bottle.
        part(new RoundedBoxGeometry(.026, .2492, .026, 3, .01), s * (w / 2 - .014), .125, t * (d / 2 - .0135))
        // Stiffening ribs: two between the end slots and one between each pair of side slots.
        rib(.0026, .122, .006, s * (w / 2 + .0006), .08, t * .039)
        rib(.005, .176, .0026, t * .145, .109, s * (d / 2 + .0006))
      }
      // The ledge moulded under the upper openings of each side.
      rib(.196, .005, .003, 0, .103, s * (d / 2 + .0008))
      // And the lip round each hand hold.
      for (const y of [.156, .197]) rib(.004, .005, .14, s * (w / 2 + .001), y, 0)
    }
    // The lower edge of the frame round the printed name, and its two sides.
    rib(.196, .004, .003, 0, .025, d / 2 + .0008)
    for (const s of [-1, 1]) rib(.004, .073, .003, s * .097, .064, d / 2 + .0006)
    part(new T.BoxGeometry(w - .02, .012, d - .02), 0, .008, 0)
    // The pocket dividers that keep the bottles apart.
    for (let i = 1; i < 6; i++) part(new T.BoxGeometry(.003, .075, d - .02), (i - 3) * .066, .05, 0)
    for (let i = 1; i < 4; i++) part(new T.BoxGeometry(w - .02, .075, .003), 0, .05, (i - 2) * .066)
  }
  long.dispose()
  short.dispose()
  // The name is printed on the moulded panel, rubbed pale in places.
  const soda = name === '\u{6c7d}\u{6c34}'
  const print = soda ? sodaPrint(name, nth) : canvasMap(256, 96, c => {
    c.textAlign = 'center'
    c.font = 'bold 66px "KaiTi",serif'
    // The letters stand a little proud: a shadow under each, a lit edge above, then the tired ink.
    for (const [ink, lift] of [['rgba(10,8,4,.6)', 3], ['rgba(255,250,235,.5)', -1.5], ['#d9cda9', 0]] as const) {
      c.fillStyle = ink
      c.fillText(name, 128 + lift / 2, 70 + lift)
    }
    c.globalCompositeOperation = 'destination-out'
    const r = random(name.charCodeAt(0) + nth)
    // Scratched through along the way crates are dragged, and worn thin in patches.
    for (let i = 0; i < 130; i++) c.fillRect(40 + r() * 176, 14 + r() * 70, 1 + r() * 12, .6 + r() * 1.6)
    for (let i = 0; i < 14; i++) {
      c.fillStyle = 'rgba(0,0,0,.35)'
      c.beginPath(); c.ellipse(50 + r() * 156, 20 + r() * 56, 4 + r() * 16, 3 + r() * 9, r() * 3, 0, 7); c.fill()
    }
  })
  const sign = new T.Mesh(new T.PlaneGeometry(.19, .07),
    new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: print }))
  sign.position.set(0, .063, d / 2 + .0006)
  g.add(sign)
  if (filled) soda ? popBottles(g, pockets) : bottles(g, isBeer, isBeer ? nth : 0)
  return g
}

// Thin ink on the flat panel. Rubs expose the same plastic as the rest of the wall.
function sodaPrint(name: string, nth: number) {
  return canvasMap(768, 288, c => {
    const r = random(name.charCodeAt(0) + nth)
    c.textAlign = 'center'
    c.font = 'bold 198px "KaiTi",serif'
    c.fillStyle = '#dfd2ac'
    c.fillText(name, 384, 210)
    c.globalCompositeOperation = 'destination-out'
    // Feather the edges of rubbed patches so the strokes stay continuous at walking distance.
    for (let i = 0; i < 24; i++) {
      const x = 182 + r() * 404, y = 54 + r() * 190, radius = 16 + r() * 48
      const fade = c.createRadialGradient(x, y, 0, x, y, radius)
      fade.addColorStop(0, 'rgba(0,0,0,.26)')
      fade.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = fade
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    // A scrape leaves a few parallel tracks with tapered ends.
    for (let i = 0; i < 22; i++) {
      const x = 160 + r() * 412, y = 45 + r() * 200, slope = (r() - .5) * .32
      for (let j = 0; j < 3; j++) {
        const start = x + r() * 18, row = y + r() * 10, length = 8 + r() * 55
        c.fillStyle = 'rgba(0,0,0,.65)'
        c.beginPath()
        c.moveTo(start, row)
        c.lineTo(start + length, row + length * slope)
        c.lineTo(start + length * .35, row + length * .35 * slope + 1 + r() * 2)
        c.fill()
      }
    }
  })
}

// A flat moulded wall with rounded openings [x, foot, width, height], from x = -width/2 and y = 0.
function panel(width: number, height: number, openings: number[][], thick: number) {
  const rounded = (path: T.Path, x: number, y: number, w: number, h: number, r: number) => {
    path.moveTo(x + r, y)
    path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r)
    path.lineTo(x + w, y + h - r); path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r)
    path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y)
    return path
  }
  const face = rounded(new T.Shape(), -width / 2, 0, width, height, .008) as T.Shape
  for (const [x, y, w, h] of openings) face.holes.push(rounded(new T.Path(), x - w / 2, y, w, h, .012))
  return new T.ExtrudeGeometry(face, { depth: thick - .003, bevelEnabled: true, bevelThickness: .0015, bevelSize: .0015, bevelOffset: -.0015, bevelSegments: 2, curveSegments: 4 })
}

let crates = 0

// Lay the wear picture over one moulding in the crate's own space: half a metre across, the stacking height up.
// Only the picture coordinates change, so a baked light map still finds the same boxes.
function wearMap(geo: T.BufferGeometry, x: number, y: number, z: number, yaw: number, shift: number) {
  const at = geo.attributes.position, normal = geo.attributes.normal, uv = geo.attributes.uv
  const cos = Math.cos(yaw), sin = Math.sin(yaw)
  for (let i = 0; i < at.count; i++) {
    const px = x + at.getX(i) * cos + at.getZ(i) * sin, pz = z - at.getX(i) * sin + at.getZ(i) * cos
    const nx = normal.getX(i) * cos + normal.getZ(i) * sin, up = Math.abs(normal.getY(i)) > .7
    const across = !up && Math.abs(nx) > .7 ? pz + .25 : px
    uv.setXY(i, across * 2 + .5 + shift, (y + at.getY(i)) / .25 + (up ? pz * .2 : 0))
  }
}

// Faded plastic: paled by sun, scraped white along the rails where crates slide over one another, with grime that
// gathers low down and runs left by the wet.
const shells = new Map<string, T.Material>()
function shellFor(color: string, isBeer: boolean) {
  const key = isBeer ? color + '-beer' : color
  let found = shells.get(key)
  if (found) return found
  // About a millimetre to a pixel; the top row of the picture is the top of the posts.
  const map = canvasMap(512, 256, c => {
    const r = random(color.charCodeAt(1) + color.charCodeAt(3))
    c.fillStyle = color
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 130; i++) {
      c.fillStyle = i % 3 ? 'rgba(215,205,185,.05)' : 'rgba(30,22,14,.1)'
      c.beginPath(); c.ellipse(r() * 512, r() * 256, 5 + r() * 34, 4 + r() * 18, r() * 3, 0, 7); c.fill()
    }
    const grime = c.createLinearGradient(0, 256, 0, 150)
    grime.addColorStop(0, 'rgba(32,24,14,.7)')
    grime.addColorStop(.35, 'rgba(32,24,14,.3)')
    grime.addColorStop(1, 'rgba(32,24,14,0)')
    c.fillStyle = grime
    c.fillRect(0, 150, 512, 106)
    for (let i = 0; i < 55; i++) {
      c.fillStyle = 'rgba(25,18,10,.14)'
      c.fillRect(r() * 512, 40 + r() * 150, 1 + r() * 3, 14 + r() * 60)
    }
    const scratch = (x: number, y: number, long: number, ink: string, width: number) => {
      c.strokeStyle = ink
      c.lineWidth = width
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + (r() - .5) * long * .25); c.stroke()
    }
    for (let i = 0; i < 420; i++) scratch(r() * 512, r() * 256, (r() - .5) * 34,
      i % 4 ? 'rgba(235,228,208,.25)' : 'rgba(20,14,8,.35)', .4 + r())
    // The rails: the top one at .215 m, the foot, and the post heads.
    for (const [row, spread, many] of [[36, 10, 200], [244, 10, 120], [4, 5, 90]])
      for (let i = 0; i < many; i++) scratch(r() * 512, row + (r() - .5) * spread, 2 + r() * 16, 'rgba(232,224,204,.4)', .5 + r() * 1.6)
    // Chips and grit.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? 'rgba(18,13,8,.45)' : 'rgba(225,216,196,.4)'
      c.fillRect(r() * 512, 256 - r() ** 2 * 256, .6 + r() * 1.8, .6 + r() * 1.8)
    }
  })
  if (isBeer) {
    // Rubbed rails catch a broader streak of light than the dirt in the recesses.
    const sheen = canvasMap(512, 256, c => {
      const r = random(835)
      c.fillStyle = '#777'
      c.fillRect(0, 0, 512, 256)
      for (const row of [5, 43, 245]) {
        for (let i = 0; i < 300; i++) {
          c.fillStyle = 'rgba(255,255,255,.22)'
          c.fillRect(r() * 512, row + (r() - .5) * 11, 3 + r() * 32, 1 + r() * 2)
        }
      }
      for (let i = 0; i < 1600; i++) {
        c.fillStyle = 'rgba(25,25,25,.35)'
        c.fillRect(r() * 512, 256 - r() ** 2 * 256, 1 + r() * 4, 1 + r() * 2)
      }
    })
    sheen.colorSpace = T.NoColorSpace
    found = new T.MeshPhongMaterial({ map, bumpMap: sheen, bumpScale: .065, specularMap: sheen, shininess: 46, specular: '#515049' })
  } else {
    found = new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: .4, shininess: 38, specular: '#3a3630' })
  }
  shells.set(key, found)
  return found
}

// Returnable pop bottles for a soft drinks crate: waisted and fluted, mostly orange with some cola and lime, the
// drink seen through the glass, a clear gap in the neck, crown corks and the bottler's paper band.
let popShell: T.BufferGeometry | undefined, popDrinks: T.BufferGeometry[] | undefined, popDregs: T.BufferGeometry[] | undefined
let popGlass: T.Material | undefined, popDrink: T.Material | undefined, popLabel: T.Material | undefined
const popFlavours = ['#c9620c', '#2a0f06', '#6e8a1c']

function painted(shape: T.BufferGeometry, colour: (y: number) => T.Color) {
  const at = shape.attributes.position, shade = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) colour(at.getY(i)).toArray(shade, i * 3)
  shape.setAttribute('color', new T.BufferAttribute(shade, 3))
  return shape
}
const turned = (profile: number[][], sides: number) => new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), sides)

// The bottle's glass, open at the mouth. Twelve flutes run round the lower body, and years of knocking against its
// neighbours have rubbed a milky ring at the shoulder and the heel.
function popBottle() {
  const sides = 24, profile = [[0, .004], [.022, 0], [.027, .006], [.0284, .012], [.0288, .016], [.029, .022], [.027, .052],
    [.0236, .088], [.027, .12], [.0288, .134], [.029, .14], [.0289, .146], [.0285, .16], [.022, .178], [.014, .196],
    [.0118, .214], [.0112, .236], [.0137, .238], [.0137, .245], [.0118, .247], [.0092, .2465], [.0088, .232]]
  const shape = turned(profile, sides), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), side = Math.floor(i / profile.length)
    if (y > .02 && y < .1 && side % 2) at.setXYZ(i, at.getX(i) * .955, y, at.getZ(i) * .955)
  }
  shape.computeVertexNormals()
  // The first and last columns are one line on the bottle, so they share their normals.
  const normal = shape.attributes.normal, n = new T.Vector3(), m = new T.Vector3()
  for (let j = 0; j < profile.length; j++) {
    const last = sides * profile.length + j
    n.fromBufferAttribute(normal, j).add(m.fromBufferAttribute(normal, last)).normalize()
    normal.setXYZ(j, n.x, n.y, n.z)
    normal.setXYZ(last, n.x, n.y, n.z)
  }
  const clear = new T.Color('#2f4a40'), rubbed = new T.Color('#9aa59c')
  return painted(shape, y => (y > .133 && y < .147) || (y > .011 && y < .017) ? rubbed : clear)
}

function popBottles(g: T.Group, pockets: string) {
  popShell ??= popBottle()
  popDrinks ??= popFlavours.map(colour => {
    const wet = new T.Color(colour)
    return painted(turned([[0, .007], [.022, .006], [.025, .012], [.0264, .022], [.0247, .052], [.0214, .088], [.0248, .12],
      [.0266, .14], [.0262, .16], [.02, .178], [.012, .196], [.0098, .213], [0, .2125]], 18), () => wet)
  })
  // The last mouthful left in a returned bottle.
  popDregs ??= popFlavours.map(colour => {
    const stale = new T.Color(colour).multiplyScalar(.6)
    return painted(turned([[0, .006], [.022, .005], [.0245, .0095], [0, .009]], 18), () => stale)
  })
  if (!popGlass) {
    // The glass adds its own glints to what lies behind it and dims that only a little.
    const made = glossy({ color: '#ffffff', shininess: 110, specular: '#b4b4aa', opacity: .24, transparent: true, depthWrite: false,
      combine: T.AddOperation, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }, .2)
    made.vertexColors = true
    popGlass = made
  }
  if (!popDrink) {
    const made = glossy({ color: '#ffffff', shininess: 40 }, .05)
    made.vertexColors = true
    popDrink = made
  }
  if (!popLabel) {
    const file = 'prop-soda-label.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    popLabel = new T.MeshStandardMaterial({ map, roughness: .7 })
  }
  cap ??= crownCork()
  const glass: T.BufferGeometry[] = [], drink: T.BufferGeometry[] = [], paper: T.BufferGeometry[] = [], corks: T.BufferGeometry[][] = [[], [], []]
  for (let i = 0; i < 24; i++) {
    const held = pockets[i] ?? 'F'
    if (held === '-') continue
    // Each bottle has a little play in its pocket.
    const x = (i % 6 - 2.5) * .066 + Math.sin(i * 7.3) * .0016, z = (Math.floor(i / 6) - 1.5) * .066 + Math.cos(i * 4.1) * .0016
    const flavour = [0, 0, 0, 1, 0, 2, 1, 0][(i * 5) % 8]
    glass.push(popShell.clone().rotateY(i * 1.3).translate(x, .016, z))
    drink.push((held === 'E' ? popDregs : popDrinks)[flavour].clone().translate(x, .016, z))
    if (held !== 'E') corks[flavour].push(cap.clone().rotateY(i * 2.4).translate(x, .26, z))
    if (Math.abs(i % 6 - 2.5) > 2 || Math.abs(Math.floor(i / 6) - 1.5) > 1)
      paper.push(new T.CylinderGeometry(.0294, .0294, .034, 20, 1, true, i * 1.7).translate(x, .158, z))
  }
  const lay = (parts: T.BufferGeometry[], material: T.Material) => {
    if (!parts.length) return
    g.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach(one => one.dispose())
  }
  lay(drink, popDrink)
  lay(paper, popLabel)
  lay(corks[0], flat('#c4661a', 60))
  lay(corks[1], flat('#a82a1e', 60))
  lay(corks[2], flat('#cfcab8', 60))
  lay(glass, popGlass)
}

// A crown cork: a domed top over a crimped skirt.
function crownCork() {
  const made = new T.LatheGeometry([[.0148, 0], [.0138, .004], [.0125, .007], [.007, .0085], [0, .009]].map(([a, b]) => new T.Vector2(a, b)), 42)
  const at = made.attributes.position
  for (let i = 0; i < at.count; i++) if (at.getY(i) < .001) {
    const k = 1 - .11 * (Math.round(Math.atan2(at.getX(i), at.getZ(i)) / (Math.PI * 2) * 42) & 1)
    at.setXYZ(i, at.getX(i) * k, 0, at.getZ(i) * k)
  }
  made.computeVertexNormals()
  return made
}

let cap: T.BufferGeometry | undefined, body: T.BufferGeometry | undefined, label: T.Material | undefined
// A returnable beer bottle in brown glass: dark where the beer stands, warmer in the empty neck, and scuffed pale at
// the shoulder and heel where it has knocked its neighbours through many rounds.
function beerBottle() {
  const profile = [[0, .004], [.022, 0], [.027, .004], [.0288, .009], [.029, .012], [.029, .017], [.029, .022], [.029, .13], [.029, .134], [.029, .138],
    [.0282, .146], [.0262, .156], [.022, .17], [.0172, .182], [.0145, .19], [.0128, .2], [.0122, .208], [.0118, .22], [.0115, .234],
    [.0137, .236], [.0137, .242], [.0128, .2435], [.012, .246], [.0092, .246], [0, .244]]
  const full = new T.Color('#2b1204'), neck = new T.Color('#70390c'), rubbed = new T.Color('#75583a')
  return painted(turned(profile, 24), y => (y > .132 && y < .136) || (y > .015 && y < .019) ? rubbed : y > .205 ? neck : full)
}

// Bottles are sized to stand under the crate stacked on them, caps and all.
const squat = .925, seat = .0142

function bottles(g: T.Group, beerCrate: boolean, variant: number) {
  if (!beer) {
    const made = glossy({ color: '#ffffff', shininess: 130, specular: '#b0a080' }, .16)
    made.vertexColors = true
    beer = made
  }
  body ??= beerBottle().scale(1, squat, 1)
  cap ??= crownCork()
  if (!label) {
    const file = 'prop-beer-label.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    label = new T.MeshStandardMaterial({ map, roughness: .75 })
  }
  const glass: T.BufferGeometry[] = [], gold: T.BufferGeometry[] = [], steel: T.BufferGeometry[] = [], paper: T.BufferGeometry[] = [], bands: T.BufferGeometry[] = []
  const marks: T.BufferGeometry[] = [], collars: T.BufferGeometry[] = []
  const crown = seat + .244 * squat
  for (let i = 0; i < 24; i++) {
    // Each bottle has a little play in its pocket.
    const phase = i + variant * 2.73
    const x = (i % 6 - 2.5) * .066 + Math.sin(phase * 7.3) * .0016
    const z = (Math.floor(i / 6) - 1.5) * .066 + Math.cos(phase * 4.1) * .0016
    const turn = phase * 2.4
    glass.push(body.clone().translate(x, seat, z))
    ;(i % 5 ? gold : steel).push(cap.clone().rotateY(turn).scale(1, squat, 1).translate(x, crown, z))
    // The maker's roundel stamped on each gilt crown.
    if (i % 5) marks.push(new T.CircleGeometry(.0068, 14).rotateX(-Math.PI / 2).translate(x, crown + .009 * squat + .0002, z))
    // The neck paper shows above the crate's rails.
    if (beerCrate) collars.push(new T.CylinderGeometry(.0121, .0128, .017, 24, 1, true).translate(x, seat + .214 * squat, z))
    // Only the outer bottles show their paper through the slots.
    if (Math.abs(i % 6 - 2.5) > 2 || Math.abs(Math.floor(i / 6) - 1.5) > 1) {
      // Labels sit a little crooked, facing outward or turned part way.
      const out = Math.atan2(x, z) + Math.sin(phase * 5.1) * .7, high = seat + .084 * squat + Math.sin(phase * 3.7) * .0015
      if (beerCrate) paper.push(new T.CylinderGeometry(.0295, .0295, .065, 24, 1, true, out - 1.9, 3.8).translate(x, high, z))
      else bands.push(new T.CylinderGeometry(.0295, .0295, .042, 24, 1, true).translate(x, high, z))
    }
  }
  const lay = (parts: T.BufferGeometry[], material: T.Material) => {
    if (!parts.length) return
    g.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach(one => one.dispose())
  }
  lay(glass, beer)
  lay(gold, flat('#b8933a', 90))
  lay(steel, flat('#8a7f6c', 25))
  lay(marks, flat('#8c2418', 50))
  lay(collars, flat('#9a2b1c', 12))
  lay(paper, label)
  lay(bands, flat('#cdbd8e', 6))
}

const flats = new Map<string, T.Material>()
function flat(color: string, shininess: number) {
  if (!flats.has(color)) flats.set(color, new T.MeshPhongMaterial({ color, shininess }))
  return flats.get(color)!
}
