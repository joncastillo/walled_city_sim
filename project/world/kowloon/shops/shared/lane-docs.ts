import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { ledger } from '../../../../components/props/ledger'
import { tinLid } from '../../../../components/props/biscuit-tin'
import { enamelMug } from '../../../../components/props/enamel-mug'
import { sweetJar } from '../../../../components/props/sweet-jar'
import { abacus } from '../../../../components/props/abacus'

// Narration names for the two fitted shop models. They arrive merged by material, so one mesh can hold many things.
// split() cuts such a mesh into one mesh per thing, sharing the same vertices.

// Which thing a triangle belongs to, from its middle: room position and texture position (both from the model).
type Pick = (at: T.Vector3, u: number, v: number) => string

function split(room: T.Group, mesh: T.Mesh, pick: Pick) {
  const source = mesh.geometry, place = source.getAttribute('position'), uv = source.getAttribute('uv')
  const index = source.index?.array ?? Array.from({ length: place.count }, (_, i) => i)
  const toRoom = room.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const parts = new Map<string, number[]>(), at = new T.Vector3(), corner = new T.Vector3()
  for (let i = 0; i < index.length; i += 3) {
    let u = 0, v = 0
    at.set(0, 0, 0)
    for (let k = 0; k < 3; k++) {
      const n = index[i + k]
      at.add(corner.fromBufferAttribute(place, n))
      if (uv) { u += uv.getX(n) / 3; v += uv.getY(n) / 3 }
    }
    const id = pick(at.divideScalar(3).applyMatrix4(toRoom), u, v)
    const list = parts.get(id) ?? []
    list.push(index[i], index[i + 1], index[i + 2])
    parts.set(id, list)
  }
  if (parts.size === 1) { tag(mesh, parts.keys().next().value!); return }
  for (const [id, list] of parts) {
    const geometry = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
    geometry.setIndex(list)
    const part = mesh.clone(false)
    part.geometry = geometry
    mesh.parent!.add(tag(part, id))
  }
  mesh.removeFromParent()
}

function meshes(room: T.Group) {
  room.updateWorldMatrix(true, true)
  const found: { mesh: T.Mesh, name: string }[] = []
  room.traverse(o => {
    const mesh = o as T.Mesh
    if (mesh.isMesh && !(mesh as T.SkinnedMesh).isSkinnedMesh) found.push({ mesh, name: (mesh.material as T.Material).name })
  })
  return found
}

// Cut a thing modelled into Wah Sing's merged meshes out of a box standing on the counter, and stand the shared
// component there instead. Positions are from tools-project/blender/wah-sing/build.py, turned into the room.
const counterTop = .922
function swap(room: T.Group, id: string, x: number, z: number, size: [number, number, number], made: T.Object3D) {
  const box = new T.Box3(new T.Vector3(x - size[0] / 2, counterTop - .0015, z - size[2] / 2),
    new T.Vector3(x + size[0] / 2, counterTop + size[1], z + size[2] / 2))
  const at = new T.Vector3(), corner = new T.Vector3()
  for (const { mesh } of meshes(room)) {
    const source = mesh.geometry, place = source.getAttribute('position'), index = source.index?.array
    if (!index) continue
    const toRoom = room.matrixWorld.clone().invert().multiply(mesh.matrixWorld), keep: number[] = []
    for (let i = 0; i < index.length; i += 3) {
      at.set(0, 0, 0)
      for (let k = 0; k < 3; k++) at.add(corner.fromBufferAttribute(place, index[i + k]))
      if (!box.containsPoint(at.divideScalar(3).applyMatrix4(toRoom))) keep.push(index[i], index[i + 1], index[i + 2])
    }
    if (keep.length === index.length) continue
    mesh.geometry = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(source.attributes)) mesh.geometry.setAttribute(name, attribute)
    mesh.geometry.setIndex(keep)
  }
  made.position.set(x, counterTop, z)
  room.add(tag(made, id))
}

// The model's round tins are open drums with flat grey ends. Press a lid on each, found from its label.
function lidTins(room: T.Group, id: string) {
  room.updateWorldMatrix(true, true)
  const toRoom = room.matrixWorld.clone().invert(), links = new Map<string, string>(), points = new Map<string, T.Vector3>()
  // Corners that share a triangle belong to one label.
  const root = (key: string): string => links.get(key) === key ? key : root(links.get(key)!)
  room.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || mesh.userData.doc !== id || !mesh.geometry.index) return
    const place = mesh.geometry.getAttribute('position'), matrix = toRoom.clone().multiply(mesh.matrixWorld), index = mesh.geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      const keys = [0, 1, 2].map(k => {
        const at = new T.Vector3().fromBufferAttribute(place, index[i + k]).applyMatrix4(matrix), key = at.toArray().map(v => v.toFixed(3)).join()
        if (!links.has(key)) { links.set(key, key); points.set(key, at) }
        return key
      })
      for (const key of keys.slice(1)) links.set(root(key), root(keys[0]))
    }
  })
  const tins = new Map<string, T.Box3>()
  for (const [key, at] of points) {
    const top = root(key)
    if (!tins.has(top)) tins.set(top, new T.Box3())
    tins.get(top)!.expandByPoint(at)
  }
  for (const box of tins.values()) {
    const size = box.getSize(new T.Vector3()), radius = Math.max(size.x, size.z) / 2 - .0012
    if (radius < .02 || radius > .1 || size.y < .03) continue
    const lid = tinLid(radius), centre = box.getCenter(new T.Vector3())
    lid.position.set(centre.x, centre.y + size.y / .76 / 2, centre.z)
    room.add(tag(lid, id))
  }
}

// Pixel boxes in Wah Sing's 2048 atlas, laid out by tools-project/blender/wah-sing/labels.py.
const packets = ['golden-cup', 'minta', 'kenso', 'pearl', 'harbour', 'lucky-soap', 'crown', 'royal-joss']
const tins = ['condensed-milk', 'fried-dace', 'malt-drink', 'peanut-oil', 'soy-sauce', 'orange-soda', 'jasmine-tea', 'biscuit-tin']
const snacks = ['prawn-crackers', 'preserved-plum', 'roast-peanuts', 'dried-squid']
const atlas: [string, number, number, number, number][] = [
  ...packets.map((id, i) => ['shop-' + id, (i % 4) * 512, Math.floor(i / 4) * 256, 512, 256] as [string, number, number, number, number]),
  ...tins.map((id, i) => ['shop-' + id, (i % 4) * 512, 512 + Math.floor(i / 4) * 256, 512, 256] as [string, number, number, number, number]),
  ...snacks.map((id, i) => ['shop-' + id, i * 384, 1024, 384, 512] as [string, number, number, number, number]),
  // The carton label shares pixels with the scroll, so it is looked up first.
  ['shop-cracker-carton', 420, 1940, 512, 100],
  ['shop-wrapping-paper', 1536, 1024, 512, 256], ['shop-cold-drinks-card', 1536, 1280, 512, 128],
  ['shop-drink-prices', 1536, 1408, 512, 128], ['shop-wahsing-calendar', 0, 1536, 400, 512],
  ['shop-blessing-scroll', 420, 1536, 172, 512], ['shop-wahsing-clock', 640, 1536, 400, 400],
  ['shop-switches', 1080, 1536, 208, 400], ['shop-newspaper', 1300, 1536, 512, 384],
  ['shop-receipts', 1830, 1536, 200, 384], ['shop-thermos', 1300, 1920, 512, 128],
]
const cell = (u: number, v: number) => atlas.find(([, x, y, w, h]) =>
  u * 2048 >= x && u * 2048 < x + w && v * 2048 >= y && v * 2048 < y + h)?.[0] ?? 'shop-wahsing-odds'

// The small things on the counter, by where they stand in the room.
const counter: [string, number, number][] = [
  ['shop-wahsing-telephone', .22, 2.03], ['shop-abacus', -.16, 1.91], ['shop-enamel-mug', -.42, 1.88],
  ['shop-sweet-jar', -.1, 2.22], ['shop-account-books', -.55, 2.18], ['shop-thermos', -.8, 2.19],
]
function loose(at: T.Vector3) {
  if (at.y < .9) return at.z > 1.7 && at.z < 2.4 && Math.abs(at.x + .3) < .8 ? 'shop-wahsing-counter' : 'shop-wahsing-floor-stock'
  if (at.y < 1.35) {
    const near = counter.find(([, x, z]) => Math.hypot(at.x - x, at.z - z) < .17)
    if (near) return near[0]
  }
  return 'shop-wahsing-odds'
}

const byMaterial: [RegExp, string][] = [
  [/sign_store/, 'shop-wahsing-sign'], [/walls/, 'shop-wahsing-walls'], [/steel|glass/, 'shop-wahsing-fridge'],
  [/_top/, 'shop-wahsing-counter'], [/glow/, 'shop-tube-light'], [/Diffuse/, 'shop-wahsing-shelves'],
  [/mahogany/, 'shop-wahsing-shelves'],
]

// The two posters are painted into the wall texture, so each gets an unseen sheet for a tap to land on.
function poster(room: T.Group, id: string, x: number, y: number, z: number, turn: number) {
  const sheet = new T.Mesh(new T.PlaneGeometry(.48, .64), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  sheet.position.set(x, y, z)
  sheet.rotation.y = turn
  room.add(tag(sheet, id))
}

export function nameWahSing(room: T.Group) {
  for (const { mesh, name } of meshes(room)) {
    if (/atlas/.test(name)) split(room, mesh, (_, u, v) => cell(u, v))
    else if (name === 'shop_vcol') split(room, mesh, loose)
    // The telephone's steel dial was joined to the fridge's steel.
    else if (/steel/.test(name)) split(room, mesh, at => at.y > .9 && at.y < 1.15 && Math.hypot(at.x - .22, at.z - 2.03) < .17 ? 'shop-wahsing-telephone' : 'shop-wahsing-fridge')
    else tag(mesh, byMaterial.find(([like]) => like.test(name))?.[1] ?? 'shop-wahsing-odds')
  }
  swap(room, 'shop-abacus', -.16, 1.91, [.39, .05, .172], abacus(13, 43))
  const book = ledger(.165, .215, .024, 3)
  book.rotation.y = -.1 + Math.PI / 2
  swap(room, 'shop-account-books', -.55, 2.18, [.235, .03, .18], book)
  lidTins(room, 'shop-biscuit-tin')
  const mug = enamelMug()
  mug.rotation.y = 2.9
  swap(room, 'shop-enamel-mug', -.435, 1.88, [.135, .11, .1], mug)
  swap(room, 'shop-sweet-jar', -.1, 2.22, [.16, .225, .16], sweetJar(3))
  poster(room, 'shop-poster-carp', 1.575, 1.68, 1.44, -Math.PI / 2)
  poster(room, 'shop-poster-orange', -1.575, 1.66, .84, Math.PI / 2)
}

const clinic: [RegExp, string][] = [
  [/clinic_sign/, 'shop-dentist-sign'], [/clinic_side/, 'shop-dentist-side-sign'], [/clinic_name2/, 'shop-dentist-name-board'],
  [/clinic_number/, 'shop-dentist-number'], [/clinic_calendar/, 'shop-dentist-calendar'], [/clinic_chart0/, 'shop-chart-hygiene'],
  [/clinic_chart1/, 'shop-chart-tooth'], [/clinic_chart2/, 'shop-chart-brushing'], [/clinic_card/, 'shop-false-teeth-card'],
  [/clinic_certificate/, 'shop-dentist-certificate'], [/clinic_pricelist/, 'shop-dentist-price-list'],
  [/clinic_packet/, 'shop-dentist-packets'], [/clinic_paper/, 'shop-dentist-papers'], [/clinic_plaster/, 'shop-dentist-casts'],
  [/clinic_(vinyl|foot)/, 'shop-dentist-chair'], [/clinic_enamel/, 'shop-dentist-equipment'], [/clinic_(lens)|glow/, 'shop-dentist-lamp'],
  [/clinic_dial/, 'shop-dentist-dial'], [/clinic_mirror/, 'shop-dentist-mirror'], [/clinic_(basin|post)/, 'shop-standpipe'],
  [/clinic_cloth/, 'shop-dentist-cloths'], [/clinic_paving/, 'shop-dentist-doorstep'], [/glass|glint|frost|clinic_frame/, 'shop-dentist-window'],
  [/clinic_|Diffuse/, 'shop-dentist-front'],
]

// The framed papers on the clinic wall share one sheet of print (positions read from the texture).
const papers: [string, number, number, number, number][] = [
  ['shop-dentist-certificate', 0, 270, 78, 375], ['shop-dentist-price-list', 78, 270, 155, 375],
  ['shop-dentist-calendar', 155, 270, 235, 375], ['shop-dentist-scroll', 235, 270, 278, 375],
  ['shop-dentist-clock', 280, 270, 360, 350], ['shop-switches', 360, 270, 400, 350],
  ['shop-false-teeth-card', 250, 200, 400, 262], ['shop-dentist-packets', 0, 0, 400, 270],
]

export function nameDentist(room: T.Group) {
  for (const { mesh, name } of meshes(room)) {
    if (/atlas/.test(name)) split(room, mesh, (_, u, v) => papers.find(([, x0, y0, x1, y1]) =>
      u * 400 >= x0 && u * 400 < x1 && v * 400 >= y0 && v * 400 < y1)?.[0] ?? 'shop-dentist-fittings')
    else tag(mesh, clinic.find(([like]) => like.test(name))?.[1] ?? 'shop-dentist-fittings')
  }
}
