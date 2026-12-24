import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../engine/objects'
import { textureURL } from '../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'
import { reclaimed } from '../../../materials/reclaimed'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

let rice: T.Material | undefined, beer: T.Material | undefined

// An open wooden barrel heaped with rice, with a price strip. Base at the origin.
export function riceBarrel(name: string, price: string, radius = .19, height = .56) {
  const g = new T.Group(), wood = reclaimed(3)
  const staves = 18
  for (let i = 0; i < staves; i++) {
    const a = i / staves * Math.PI * 2
    const stave = box(g, [Math.cos(a) * radius, height / 2, Math.sin(a) * radius], [.016, height, radius * Math.PI * 2 / staves * 1.03], wood)
    stave.rotation.y = -a
  }
  for (const y of [.1, height - .1]) {
    const hoop = new T.Mesh(new T.TorusGeometry(radius + .009, .006, 5, 36), new T.MeshLambertMaterial({ color: '#5a4a38' }))
    hoop.rotation.x = Math.PI / 2
    hoop.position.y = y
    g.add(hoop)
  }
  rice ??= pbrFinish(maps, 'prop-rice-heap', { envMapIntensity: .2 })
  const heap = new T.SphereGeometry(radius * .97, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), at = heap.attributes.position, uv = heap.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / .31, at.getZ(i) / .31)
  heap.scale(1, .42, 1)
  const mound = new T.Mesh(heap, rice)
  mound.position.y = height - .05
  g.add(mound)
  const strip = new T.MeshLambertMaterial({ map: canvasMap(64, 256, c => {
    c.fillStyle = '#efdc8a'
    c.fillRect(0, 0, 64, 256)
    c.fillStyle = '#2b1d15'
    c.textAlign = 'center'
    c.font = 'bold 38px "KaiTi",serif'
    for (const [i, letter] of [...name].entries()) c.fillText(letter, 32, 46 + i * 42)
    c.fillStyle = '#b3231b'
    c.font = 'bold 30px Georgia,serif'
    c.fillText(price, 32, 238, 60)
  }) })
  box(g, [0, height + .16, 0], [.066, .26, .002], strip)
  rod(g, [0, height - .04, -.004], [0, height + .28, -.004], .003, '#a88652', 5)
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
  if (filled) bottles(g, name)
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

let cap: T.BufferGeometry | undefined, body: T.BufferGeometry | undefined, label: T.Material | undefined
function bottles(g: T.Group, name: string) {
  beer ??= glossy({ color: '#3a1d0c' }, .22)
  body ??= new T.LatheGeometry([[0, 0], [.024, 0], [.028, .006], [.029, .012], [.029, .138], [.0275, .152], [.022, .17], [.0145, .188], [.0122, .204],
    [.0115, .236], [.0135, .238], [.0135, .244], [.0115, .246], [0, .246]].map(([a, b]) => new T.Vector2(a, b)), 18)
  if (!cap) {
    // A crown cork: a domed top over a crimped skirt.
    cap = new T.LatheGeometry([[.0148, 0], [.0138, .004], [.0125, .007], [.007, .0085], [0, .009]].map(([a, b]) => new T.Vector2(a, b)), 42)
    const at = cap.attributes.position
    for (let i = 0; i < at.count; i++) if (at.getY(i) < .001) {
      const k = 1 - .11 * (Math.round(Math.atan2(at.getX(i), at.getZ(i)) / (Math.PI * 2) * 42) & 1)
      at.setXYZ(i, at.getX(i) * k, 0, at.getZ(i) * k)
    }
    cap.computeVertexNormals()
  }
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
