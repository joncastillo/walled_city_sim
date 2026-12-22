// The clinic's own furniture. Evidence: the herb drawer cabinet, couch drape and wall chart of the private
// reference batch (modern or undated photos), and the white fittings of the dentist's surgery (U10). Each piece
// has its back to -Z and stands on y 0, like the shared furniture.
import * as T from 'three'
import { roomProps } from '../room-props'
import { b1Part } from '../../architecture/b1-parts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

type V3 = [number, number, number]
const flat = new Map<string, T.MeshStandardMaterial>()
const skin = (color: string, roughness = .7, metalness = 0) => {
  const key = color + roughness + metalness
  if (!flat.has(key)) flat.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }))
  return flat.get(key)!
}
const steel = () => skin('#a9aca6', .32, .7), brass = () => skin('#a9853f', .35, .75)
const linen = () => skin('#d5d0c0', .92), teal = () => skin('#5f8f8a', .9), enamel = () => skin('#d6d3c4', .35)
const glass = () => flat.get('glass') ?? (flat.set('glass', new T.MeshStandardMaterial({ color: '#b9cbc4', roughness: .08, transparent: true, opacity: .22, depthWrite: false })), flat.get('glass')!)

let lacquered: T.Material | undefined
// Old red-brown lacquer over wood: a grain of long streaks, darkened and rubbed pale in patches.
function lacquer() {
  if (lacquered) return lacquered
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size * Math.PI * 2
    const grain = .5 + .25 * Math.sin(u * 23 + 3 * Math.sin(v * 2 + Math.sin(u * 5))) + .25 * Math.sin(u * 61 + v * 3)
    const cloud = .5 + .5 * Math.sin(u * 2 + 2 * Math.sin(v * 3)) * Math.sin(v * 2 + Math.sin(u * 4))
    const rub = Math.max(0, Math.sin(u * 3 + 1) * Math.sin(v * 5 + 2 * u) - .55)
    const color = [66 + 32 * grain - 20 * cloud + 80 * rub, 32 + 18 * grain - 10 * cloud + 58 * rub, 21 + 9 * grain - 6 * cloud + 36 * rub]
    data.set([...color.map(c => Math.min(255, Math.max(0, c))), 255], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return lacquered = new T.MeshStandardMaterial({ map, roughness: .36 })
}

function piece() {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, finish: T.Material, at: V3) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(...at)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const box = (at: V3, size: V3, finish: T.Material, round = 0) =>
    add(round ? new RoundedBoxGeometry(...size, 2, round) : new T.BoxGeometry(...size), finish, at)
  const drum = (at: V3, radius: number, height: number, finish: T.Material, top = radius, sides = 12) =>
    add(new T.CylinderGeometry(top, radius, height, sides), finish, at)
  const rod = (from: V3, to: V3, radius: number, finish: T.Material) => {
    const a = new T.Vector3(...from), along = new T.Vector3(...to).sub(a)
    const mesh = drum([0, 0, 0], radius, along.length(), finish, radius, 6)
    mesh.position.copy(a).addScaledVector(along, .5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.normalize())
  }
  return { g, add, box, drum, rod }
}

// A lettered picture on a flat panel. Without a canvas (the building check) it stays plain paper.
function lettered(key: string, width: number, height: number, plain: string, draw: (c: CanvasRenderingContext2D) => void) {
  if (typeof document === 'undefined') return skin(plain, .85)
  if (!flat.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    const c = canvas.getContext('2d')!
    c.fillStyle = plain; c.fillRect(0, 0, width, height)
    draw(c)
    // Age spots, so no paper is clean.
    for (let i = 0; i < width * height / 500; i++) {
      c.fillStyle = 'rgba(110,80,40,' + (.04 + (i % 7) * .012) + ')'
      c.fillRect((i * 97.3) % width, (i * 57.7) % height, 1 + i % 3, 1 + i % 2)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    flat.set(key, new T.MeshStandardMaterial({ map, roughness: .85 }))
  }
  return flat.get(key)!
}
const made: Record<string, T.MeshStandardMaterial> = {}

// The couch with its drape and towel is modelled in Blender (tools-project/blender/b1/couch.py).
function couch() {
  const { g, box } = piece()
  if (!b1Part(g, 'couch')) box([0, .37, 0], [1.78, .74, .71], skin('#5a3a2c', .6))
  return g
}

// The apothecary cabinet is modelled in Blender (tools-project/blender/b1/herb-cabinet.py). Here are its jars, and a
// plain block where the mesh is not loaded, as in the walking check.
function herbCabinet() {
  const { g, box, drum } = piece()
  if (!b1Part(g, 'herb-cabinet')) box([0, .607, -.012], [.85, 1.214, .39], skin('#1c1411', .34))
  // The jars are modelled with the other small things (tools-project/blender/b1/clinic-small.py).
  b1Part(g, 'cabinet-jars')
  return g
}

// A film of dust and finger marks on old glass, thickest at the foot.
function grimed() {
  if (made.grime) return made.grime
  const size = 128, data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size * Math.PI * 2, v = j / size
    const smear = Math.max(0, Math.sin(u * 3 + 4 * Math.sin(v * 9 + Math.sin(u))) * Math.sin(v * 13 + u * 2))
    data.set([150, 140, 112, Math.min(255, 14 + 46 * smear + 110 * Math.max(0, .22 - v) * 4)], (j * size + i) * 4)
  }
  const map = new T.DataTexture(data, size, size)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return made.grime = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .5 })
}

// The shelving and glazed case are modelled in Blender (tools-project/blender/b1/medcab.py).
function medcab() {
  const { g, box } = piece()
  if (!b1Part(g, 'medcab')) box([0, 1.615, .11], [.9, 1.13, .21], skin('#a89d7c', .55))
  return g
}

function needleTray() {
  const { g, box } = piece()
  if (!b1Part(g, 'needlecart')) box([0, .4, 0], [.46, .8, .36], enamel())
  b1Part(g, 'needles')
  return g
}

function desk() {
  const { g, box, drum, rod } = piece()
  const wood = lacquer()
  box([0, .755, 0], [1.05, .04, .56], wood, .008)
  box([0, .779, 0], [.98, .006, .5], glass())
  for (const x of [-.49, .49]) for (const z of [-.245, .245]) box([x, .368, z], [.05, .735, .05], wood, .006)
  box([.32, .53, 0], [.3, .4, .5], wood, .006)
  box([0, .5, -.245], [.96, .42, .016], wood)
  for (let i = 0; i < 3; i++) {
    const y = .665 - i * .128
    box([.32, y, .256], [.27, .116, .012], wood, .003)
    box([.32, y, .268], [.08, .014, .014], brass(), .004)
  }
  // Pulse cushion, the case book, brush pot and abacus.
  box([-.04, .808, .1], [.17, .05, .09], skin('#8c2f28', .9), .022)
  const book = box([-.3, .79, .07], [.22, .016, .16], skin('#e2d8bb', .9), .003)
  book.rotation.y = .14
  box([-.3, .7995, .07], [.004, .002, .155], skin('#6d5a3a', .9)).rotation.y = .14
  for (let i = 0; i < 9; i++) box([-.375 + i * .019, .7992, .06], [.002, .001, .12 - (i % 3) * .02], skin('#2a241c', .9)).rotation.y = .14
  drum([-.4, .83, -.15], .032, .1, skin('#31475f', .25))
  for (let i = 0; i < 4; i++) rod([-.4, .85, -.15], [-.43 + i * .02, .99 + (i % 2) * .02, -.17 + i * .012], .004, skin('#8a6a3c', .6))
  box([.12, .795, -.13], [.3, .022, .13], skin('#2e1a10', .4), .003)
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) drum([-.006 + i * .026, .809, -.175 + k * .03], .008, .008, skin('#120c09', .3))
  // Thermos, mug and physic bottles; the thermos stands at the end away from the south window.
  b1Part(g, 'desk-bottles')
  return g
}

// The acupoint wall chart, after the photographed one: a back view, half skeleton and half channels, with ear,
// head, hand and foot insets, on browned paper in a thin metal frame.
// The framed chart is modelled in Blender (tools-project/blender/b1/bodychart.py); a plain board stands in without it.
function chart() {
  const { g, box } = piece()
  if (!b1Part(g, 'bodychart')) box([0, 1.55, .01], [.474, .898, .02], skin('#d9caa2', .5))
  return g
}

// The tear-off calendar and the framed pictures over the herb cabinet.
function bits() {
  const { g } = piece()
  b1Part(g, 'calendar')
  b1Part(g, 'portraits')
  return g
}

// The doctor's coat and a towel on their pegs.
function coat() {
  const { g } = piece()
  if (b1Part(g, 'coat')) return g
  return roomProps.get('coat')?.clone() ?? g
}
export const clinicProps: Record<string, () => T.Object3D> = {
  clinicBits: bits, clinicCoat: coat,
  clinicCouch: couch, herbCabinet, clinicMedcab: medcab, needleCart: needleTray, clinicDesk: desk, meridianChart: chart,
}
