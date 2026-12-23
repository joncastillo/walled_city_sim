import * as T from 'three'
import { preserve } from './preserves'
import { bakeliteTelephone } from '../../../../components/props/telephone/bakelite'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { wearMap } from '../../../../components/props/workshop-goods'
import { reclaimed } from '../../../../materials/reclaimed'

// Extra stock on Wah Sing's counter, after cutouts goods-1 (preserve jars) and goods-2 (cigarette cabinet), P15.
// Room frame: the street is at -z and +x is on the viewer's left. Brands are invented.
let seed = 71
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const g = c.getContext('2d')!
  draw(g)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4
  return map
}
// Grime settles low and in blotches; rubbed spots go pale.
function wear(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < .65 ? `rgba(60,42,22,${.03 + rnd() * .1})` : `rgba(235,225,200,${.04 + rnd() * .1})`
    g.beginPath(); g.ellipse(x + rnd() * w, y + h * Math.sqrt(rnd()), 1 + rnd() * rnd() * w * .08, 1 + rnd() * rnd() * h * .08, rnd() * 3, 0, 7); g.fill()
  }
}
function words(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string) {
  g.fillStyle = colour; g.font = `700 ${size}px "PMingLiU", "Noto Serif TC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, x, y)
}
// Printed things carry a little of their own colour, as the shop's model does, standing in for bounce light.
const paint = (map: T.Texture, roughness = .7) => new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
const flat = (color: string, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, map: wearMap(), roughness, metalness })

function add(to: T.Object3D, geo: T.BufferGeometry, mat: T.Material | T.Material[], x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z); to.add(mesh)
  return mesh
}
const merged = (to: T.Object3D, parts: T.BufferGeometry[], mat: T.Material) => add(to, mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))!, mat)

// P15: big clear jars of preserved fruit with red screw lids and a paper label.
function jars(room: T.Group) {
  const glass = new T.MeshStandardMaterial({ color: '#cfdad4', roughness: .06, metalness: .1, transparent: true, opacity: .2, depthWrite: false })
  const lid = flat('#8e1a10', .38, .35)
  for (const [x, z, r, h, kind, name] of [[-.6, 1.93, .082, .2, 'plum', '話梅'], [-.79, 1.93, .082, .2, 'peel', '陳皮'], [.38, 1.93, .056, .15, 'hawthorn', '山楂']] as const) {
    const y = .924, from = room.children.length
    const heap = preserve(kind, r - .004, h * .68, rnd)
    heap.position.set(x, y, z)
    room.add(heap)
    const body = [[0, 0], [r * .92, 0], [r, .015], [r, h * .84], [r * .72, h * .95], [r * .72, h]].map(([a, b]) => new T.Vector2(a, b))
    add(room, new T.LatheGeometry(body, 18), glass, x, y, z)
    const ribs: T.BufferGeometry[] = [new T.CylinderGeometry(r * .8, r * .8, .034, 20).translate(x, y + h + .014, z)]
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; ribs.push(new T.BoxGeometry(.004, .03, .004).translate(x + Math.sin(a) * r * .8, y + h + .012, z + Math.cos(a) * r * .8)) }
    merged(room, ribs, lid)
    const label = canvas(128, 96, g => {
      g.fillStyle = '#e4d8b4'; g.fillRect(0, 0, 128, 96); g.strokeStyle = '#9c2a18'; g.lineWidth = 5; g.strokeRect(6, 6, 116, 84)
      words(g, name, 64, 50, 40, '#8c2014'); wear(g, 0, 0, 128, 96, 60)
    })
    add(room, new T.CylinderGeometry(r + .0015, r + .0015, h * .36, 12, 1, true, Math.PI - .65, 1.3), paint(label), x, y + h * .42, z)
    for (const part of room.children.slice(from)) part.userData.doc = 'shop-jar-' + kind
  }
}

// P15: the glazed cigarette cabinet on the counter, six shelves of packs under a painted header.
function rack(room: T.Group) {
  const brands = [['金龍', '#8f1d17', '#e8c66a'], ['海灣', '#e6e2d4', '#1d4a78'], ['松鶴', '#2f5c3e', '#e9e2c8'], ['好運', '#d9b04a', '#7c160f'], ['銀星', '#b9bdc0', '#232a55']]
  const atlas = canvas(512, 128, g => brands.forEach(([name, back, ink], i) => {
    const x = i * 102.4
    g.fillStyle = back; g.fillRect(x, 0, 102, 128); g.fillStyle = ink; g.fillRect(x, 92, 102, 10); g.fillRect(x, 108, 102, 4)
    g.beginPath(); g.arc(x + 51, 30, 14, 0, 7); g.fill()
    words(g, name, x + 51, 66, 34, ink); wear(g, x, 0, 102, 128, 25)
  }))
  const group = new T.Group()
  group.position.set(.3, .924, 2.27); group.rotation.y = .12
  group.userData.doc = 'shop-cigarette-cabinet'
  room.add(group)
  const wood: T.BufferGeometry[] = [new T.BoxGeometry(.4, .62, .012).translate(0, .31, .045)]
  for (const s of [-1, 1]) wood.push(new T.BoxGeometry(.014, .62, .09).translate(s * .2, .31, 0))
  const packs: T.BufferGeometry[] = []
  for (let row = 0; row < 6; row++) {
    const y = row * .1, z = -.012, brand = (row * 2 + 1) % 5
    wood.push(new T.BoxGeometry(.4, .008, .075).translate(0, y + .004, z + .016))
    for (let i = 0; i < 7; i++) {
      if (rnd() < .1) continue
      const kind = i < 2 ? brand : i < 5 ? (brand + 2) % 5 : (brand + 4) % 5, pack = new T.BoxGeometry(.049, .082, .022), uv = pack.getAttribute('uv')
      for (let k = 0; k < uv.count; k++) uv.setX(k, (kind + uv.getX(k)) / 5)
      pack.rotateZ((rnd() - .5) * .05).translate(-.165 + i * .055, y + .05, z + .008)
      packs.push(pack)
    }
  }
  const head = canvas(512, 96, g => {
    g.fillStyle = '#d8ceae'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#8f1d17'; g.fillRect(0, 76, 512, 20)
    words(g, '各國香煙', 256, 40, 56, '#8f1d17'); wear(g, 0, 0, 512, 96, 140)
  })
  add(group, new T.PlaneGeometry(.414, .078).rotateY(Math.PI), paint(head, .45), 0, .665, -.05)
  wood.push(new T.BoxGeometry(.42, .09, .09).translate(0, .665, -.004))
  merged(group, wood, reclaimed(3))
  merged(group, packs, paint(atlas, .4))
  const pane = new T.MeshStandardMaterial({ color: '#d8e4e0', roughness: .05, transparent: true, opacity: .1, depthWrite: false })
  add(group, new T.PlaneGeometry(.39, .61).rotateY(Math.PI), pane, 0, .31, -.047)
}

// The exported model's telephone had a broken dial; the shared bakelite one stands in its place.
function telephone(store: T.Group) {
  const old: T.Object3D[] = []
  store.traverse(o => { if (o.userData.doc === 'shop-wahsing-telephone') old.push(o) })
  for (const o of old) o.removeFromParent()
  const phone = bakeliteTelephone()
  phone.position.set(.22, .924, 2.04)
  // Turned to the customer: shop telephones were lent out for calls.
  phone.rotation.y = Math.PI - .45
  phone.userData.doc = 'shop-wahsing-telephone'
  return phone
}

// The model's plug sits on the bottom row of switches. It is moved down the flex, clear of the switch plate.
function plug(store: T.Group) {
  const toStore = store.matrixWorld.clone().invert(), at = new T.Vector3(), done = new Set<T.BufferAttribute>()
  store.updateWorldMatrix(true, true)
  toStore.copy(store.matrixWorld).invert()
  store.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'shop_vcol') return
    const place = mesh.geometry.getAttribute('position') as T.BufferAttribute
    if (done.has(place)) return
    done.add(place)
    const toRoom = toStore.clone().multiply(mesh.matrixWorld), back = toRoom.clone().invert()
    for (let i = 0; i < place.count; i++) {
      at.fromBufferAttribute(place, i).applyMatrix4(toRoom)
      if (Math.hypot(at.x + .52, at.y - 1.37) > .04 || at.z < 3.66 || at.z > 3.74) continue
      at.y -= .13
      at.applyMatrix4(back)
      place.setXYZ(i, at.x, at.y, at.z)
    }
    place.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
  })
}

export function laneStore(store: T.Group) {
  seed = 71
  const stock = new T.Group()
  stock.add(telephone(store))
  plug(store)
  jars(stock); rack(stock)
  return stock
}
