import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../engine/objects'
import { textureURL } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { reclaimed } from '../../../materials/reclaimed'
import { bakedMap } from '../../../materials/pbr/maps'
import { contactShadow } from '../../vehicles/contact-shadow'
import { grainHeap, heapHeight, type Grain } from './grain-heap'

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

let worn: T.Material | undefined, pale: T.Material | undefined, tin: T.MeshStandardMaterial | undefined, iron: T.MeshStandardMaterial | undefined, cardBack: T.Material | undefined

// The shop's scoop: an aluminium trough for long grain, a round measuring tin for sticky rice.
// It lies half buried in the hollow it has dug.
function riceScoop(grain: Grain, radius: number, base: number, seed: number) {
  const g = new T.Group(), x = radius * .3, z = radius * .36
  tin ??= new T.MeshStandardMaterial({ color: '#c6c8c0', metalness: .35, roughness: .36, envMapIntensity: .9, emissive: '#121410', side: T.DoubleSide })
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
export function riceBarrel(name: string, price: string, radius = .19, height = .56) {
  const g = new T.Group(), wood = reclaimed(3), r = random(Math.round(radius * 9000) + name.charCodeAt(0))
  const grain: Grain = name.includes('\u{7cef}') ? 'sticky' : 'long', seed = grain === 'long' ? 3 : 8
  // Coopered staves: narrow at foot and mouth, full in the belly, the rim worn pale by the scoop.
  const staves = 18, belly = (y: number) => radius * (.93 + .085 * Math.sin(Math.PI * y / height * .84 + .2))
  worn ??= new T.MeshStandardMaterial({ color: '#8a6a45', roughness: .8 })
  for (let i = 0; i < staves; i++) {
    const a = i / staves * Math.PI * 2
    // No two staves stand quite level at the rim.
    const tall = height - r() * .012, wide = radius * Math.PI * 2 / staves * .99
    const stave = box(g, [0, tall / 2, 0], [.017, tall, wide], wood)
    const shaped = new T.BoxGeometry(.017, tall, wide, 1, 10, 1), at = shaped.attributes.position, uv = shaped.attributes.uv
    for (let k = 0; k < at.count; k++) {
      const y = at.getY(k) + tall / 2
      at.setXYZ(k, at.getX(k) + belly(y), at.getY(k), at.getZ(k) * belly(y) / radius)
      // The grain runs up the stave, each cut from a different part of the board.
      uv.setXY(k, uv.getY(k) * .5 + i * .137, uv.getX(k) * .09 + i * .071)
    }
    shaped.computeVertexNormals()
    stave.geometry = shaped
    stave.rotation.y = -a
    const lip = box(g, [Math.cos(a) * belly(tall), tall + .002, Math.sin(a) * belly(tall)], [.014, .004, wide * belly(tall) / radius * .94], worn)
    lip.rotation.y = -a
  }
  iron ??= new T.MeshStandardMaterial({ color: '#6e5238', metalness: .3, roughness: .66, envMapIntensity: .5 })
  // Each band lies flat on every stave, so it has as many sides as the tub.
  const flat = (y: number) => (belly(y) + .0102) / Math.cos(Math.PI / staves)
  for (const y of [.09, height - .08]) {
    // Flat iron bands, riveted where they lap.
    const hoop = new T.Mesh(new T.CylinderGeometry(flat(y + .012), flat(y - .012), .024, staves, 1, true), iron)
    hoop.position.y = y
    g.add(hoop)
    const out = flat(y) - .001
    for (const a of [1.45, 1.75]) rod(g, [Math.cos(a) * out, y, Math.sin(a) * out], [Math.cos(a) * (out + .005), y, Math.sin(a) * (out + .005)], .0045, iron, 8)
  }
  // Grains that missed the buyer's bag, caught on the rim and lying round the foot.
  pale ??= new T.MeshLambertMaterial({ color: grain === 'long' ? '#e6dcc0' : '#f4f1e6' })
  const spilt = new T.BoxGeometry(.007, .0022, .0026)
  for (let i = 0; i < 90; i++) {
    const onRim = i < 24, a = onRim ? .4 + r() * 2.3 : .2 + r() * 2.8
    const d = onRim ? belly(height) + (r() - .5) * .012 : belly(0) + .012 + r() ** 2 * .1
    const piece = new T.Mesh(spilt, pale)
    piece.position.set(Math.cos(a) * d, onRim ? height + .003 : .004, Math.sin(a) * d)
    piece.rotation.set(0, r() * 3, (r() - .5) * .3)
    g.add(piece)
  }
  const base = height - .03, heap = grainHeap(grain, belly(base) - .009, seed)
  heap.position.y = base
  g.add(heap, riceScoop(grain, belly(base) - .009, base, seed))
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
  g.add(contactShadow(radius * 2.5, radius * 2.5, .003))
  return g
}

// A moulded plastic crate of 24 bottles, stacking every .25 m on its four corner posts. Base at the origin, front +Z.
export function beerCrate(color: string, name: string, filled = true) {
  const g = new T.Group(), w = .42, d = .29, wall = .212, thick = .009
  const shell = shellFor(color)
  const part = (geo: T.BufferGeometry, x: number, y: number, z: number, yaw = 0) => {
    const mesh = new T.Mesh(geo, shell)
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    g.add(mesh)
    return mesh
  }
  // Long sides: a foot band, a name panel flanked by slots and a thick top rim. Ends: slots and a hand hold.
  const long = panel(w - .03, wall, [[-.166, .032, .034, .15], [-.124, .032, .034, .15], [.124, .032, .034, .15], [.166, .032, .034, .15],
    [-.07, .112, .05, .07], [0, .112, .05, .07], [.07, .112, .05, .07]], thick)
  const short = panel(d - .03, wall, [[-.078, .032, .05, .1], [0, .032, .05, .1], [.078, .032, .05, .1], [0, .16, .13, .034]], thick)
  for (const s of [-1, 1]) {
    part(long, 0, 0, s * (d / 2 - thick / 2) - thick / 2)
    part(short, s * (w / 2 - thick / 2) - thick / 2, 0, 0, Math.PI / 2)
    part(new RoundedBoxGeometry(w - .024, .014, .016, 2, .005), 0, wall - .004, s * (d / 2 - .006))
    part(new RoundedBoxGeometry(.016, .014, d - .024, 2, .005), s * (w / 2 - .006), wall - .004, 0)
    part(new RoundedBoxGeometry(w - .024, .018, .014, 2, .005), 0, .011, s * (d / 2 - .005))
    part(new RoundedBoxGeometry(.014, .018, d - .024, 2, .005), s * (w / 2 - .005), .011, 0)
    for (const t of [-1, 1]) part(new RoundedBoxGeometry(.028, .25, .028, 3, .01), s * (w / 2 - .013), .125, t * (d / 2 - .013))
  }
  part(new T.BoxGeometry(w - .02, .012, d - .02), 0, .008, 0)
  // The pocket dividers that keep the bottles apart.
  for (let i = 1; i < 6; i++) part(new T.BoxGeometry(.003, .075, d - .02), (i - 3) * .066, .05, 0)
  for (let i = 1; i < 4; i++) part(new T.BoxGeometry(w - .02, .075, .003), 0, .05, (i - 2) * .066)
  // The name is printed on the moulded panel, rubbed pale in places.
  const sign = new T.Mesh(new T.PlaneGeometry(.19, .07), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 96, c => {
    c.fillStyle = '#efe4c8'
    c.textAlign = 'center'
    c.font = 'bold 66px "KaiTi",serif'
    c.fillText(name, 128, 70)
    c.globalCompositeOperation = 'destination-out'
    const r = random(name.charCodeAt(0))
    for (let i = 0; i < 90; i++) c.fillRect(40 + r() * 176, 14 + r() * 70, 1 + r() * 9, 1 + r() * 2)
  }) }))
  sign.position.set(0, .062, d / 2 + .0012)
  g.add(sign)
  if (filled) name === '\u{6c7d}\u{6c34}' ? popBottles(g) : bottles(g, name)
  return g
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

// Faded plastic with scratches and the grime that gathers low down. Extruded walls map in metres.
const shells = new Map<string, T.Material>()
function shellFor(color: string) {
  let found = shells.get(color)
  if (found) return found
  const map = canvasMap(256, 256, c => {
    const r = random(color.charCodeAt(1) + color.charCodeAt(3))
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? 'rgba(225,215,195,.035)' : 'rgba(30,22,14,.12)'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 4 + r() * 26, 3 + r() * 14, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 260; i++) {
      const x = r() * 256, y = r() * 256
      c.strokeStyle = i % 4 ? 'rgba(240,232,214,.28)' : 'rgba(20,14,8,.35)'
      c.lineWidth = .5 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 7); c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3, 3)
  found = new T.MeshPhongMaterial({ map, shininess: 30, specular: '#3a3630' })
  shells.set(color, found)
  return found
}

// Returnable pop bottles for a soft drinks crate: waisted, mostly orange with some cola and lime, a gap of clear
// glass in the neck, crown corks and the bottler's paper band.
let pop: T.BufferGeometry[] | undefined, popGlass: T.Material | undefined, popLabel: T.Material | undefined
function popBottles(g: T.Group) {
  pop ??= ['#c9620c', '#2a0f06', '#6e8a1c'].map(liquid => {
    const shape = new T.LatheGeometry([[0, .004], [.022, 0], [.027, .006], [.029, .022], [.027, .052], [.0236, .088], [.027, .12],
      [.029, .14], [.0285, .16], [.022, .178], [.014, .196], [.0118, .214], [.0117, .2145], [.0112, .236], [.0137, .238], [.0137, .245],
      [.011, .247], [0, .247]].map(([a, b]) => new T.Vector2(a, b)), 18)
    const at = shape.attributes.position, shade = new Float32Array(at.count * 3), wet = new T.Color(liquid), dry = new T.Color('#8fa596')
    for (let i = 0; i < at.count; i++) (at.getY(i) < .21425 ? wet : dry).toArray(shade, i * 3)
    shape.setAttribute('color', new T.BufferAttribute(shade, 3))
    return shape
  })
  if (!popGlass) {
    const made = glossy({ color: '#ffffff', shininess: 90 }, .18).clone() as T.MeshPhongMaterial
    made.vertexColors = true
    popGlass = made
  }
  if (!popLabel) {
    const file = 'prop-soda-label.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    popLabel = new T.MeshStandardMaterial({ map, roughness: .7 })
  }
  cap ??= crownCork()
  const glass: T.BufferGeometry[] = [], paper: T.BufferGeometry[] = [], corks: T.BufferGeometry[][] = [[], [], []]
  for (let i = 0; i < 24; i++) {
    const x = (i % 6 - 2.5) * .066, z = (Math.floor(i / 6) - 1.5) * .066, flavour = [0, 0, 0, 1, 0, 2, 1, 0][(i * 5) % 8]
    glass.push(pop[flavour].clone().translate(x, .016, z))
    corks[flavour].push(cap.clone().rotateY(i * 2.4).translate(x, .26, z))
    if (Math.abs(i % 6 - 2.5) > 2 || Math.abs(Math.floor(i / 6) - 1.5) > 1)
      paper.push(new T.CylinderGeometry(.0294, .0294, .034, 20, 1, true, i * 1.7).translate(x, .158, z))
  }
  const lay = (parts: T.BufferGeometry[], material: T.Material) => {
    if (!parts.length) return
    g.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach(one => one.dispose())
  }
  lay(glass, popGlass)
  lay(paper, popLabel)
  lay(corks[0], flat('#c4661a', 60))
  lay(corks[1], flat('#a82a1e', 60))
  lay(corks[2], flat('#cfcab8', 60))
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
function bottles(g: T.Group, name: string) {
  beer ??= glossy({ color: '#3a1d0c' }, .22)
  body ??= new T.LatheGeometry([[0, 0], [.024, 0], [.028, .006], [.029, .012], [.029, .138], [.0275, .152], [.022, .17], [.0145, .188], [.0122, .204],
    [.0115, .236], [.0135, .238], [.0135, .244], [.0115, .246], [0, .246]].map(([a, b]) => new T.Vector2(a, b)), 18)
  cap ??= crownCork()
  const beerCrate = name === '\u7345\u738b'
  if (!label) {
    const file = 'prop-beer-label.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    label = new T.MeshStandardMaterial({ map, roughness: .75 })
  }
  const glass: T.BufferGeometry[] = [], gold: T.BufferGeometry[] = [], steel: T.BufferGeometry[] = [], paper: T.BufferGeometry[] = [], bands: T.BufferGeometry[] = []
  for (let i = 0; i < 24; i++) {
    const x = (i % 6 - 2.5) * .066, z = (Math.floor(i / 6) - 1.5) * .066, turn = i * 2.4
    glass.push(body.clone().translate(x, .016, z))
    ;(i % 5 ? gold : steel).push(cap.clone().rotateY(turn).translate(x, .259, z))
    // Only the outer bottles show their paper through the slots.
    if (Math.abs(i % 6 - 2.5) > 2 || Math.abs(Math.floor(i / 6) - 1.5) > 1) {
      // Labels sit a little crooked, facing outward or turned part way.
      const out = Math.atan2(x, z) + Math.sin(i * 5.1) * .7
      if (beerCrate) paper.push(new T.CylinderGeometry(.0294, .0294, .07, 18, 1, true, out - 1.9, 3.8).translate(x, .1, z))
      else bands.push(new T.CylinderGeometry(.0294, .0294, .045, 18, 1, true).translate(x, .1, z))
    }
  }
  const lay = (parts: T.BufferGeometry[], material: T.Material) => {
    if (!parts.length) return
    g.add(new T.Mesh(mergeGeometries(parts), material))
    parts.forEach(one => one.dispose())
  }
  lay(glass, beer)
  lay(gold, flat('#b8933a', 60))
  lay(steel, flat('#98948a', 60))
  lay(paper, label)
  lay(bands, flat('#cdbd8e', 6))
}

const flats = new Map<string, T.Material>()
function flat(color: string, shininess: number) {
  if (!flats.has(color)) flats.set(color, new T.MeshPhongMaterial({ color, shininess }))
  return flats.get(color)!
}
