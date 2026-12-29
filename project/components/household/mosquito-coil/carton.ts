import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
let label: T.Texture | undefined
const finishes = new Map<number, [T.Material, T.Material]>()

function materials(tone: number) {
  const kept = finishes.get(tone)
  if (kept) return kept
  if (!label) {
    const file = 'prop-coil-box.webp'
    label = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    label.colorSpace = T.SRGBColorSpace
    label.anisotropy = 4
  }
  const color = ['#ffffff', '#e4d9c2', '#cfc6b4'][tone]
  const r = random(165 + tone)
  // Fibres show through the green ink first on the long folds and at the corners.
  const board = canvasMap(256, 64, c => {
    c.fillStyle = '#21603a'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 2 ? 'rgba(239,215,152,.12)' : 'rgba(9,22,13,.22)'
      c.fillRect(r() * 256, r() * 64, .5 + r() * 2, .7)
    }
    for (let i = 0; i < 90 + tone * 35; i++) {
      const x = r() ** 2 * 128, y = r() ** 3 * 2
      c.fillStyle = i % 3 ? 'rgba(190,161,104,.48)' : 'rgba(237,218,164,.8)'
      c.fillRect(r() < .5 ? x : 256 - x, r() < .5 ? y : 63 - y, 1 + r() * 4, .8)
    }
  })
  const card = new T.MeshStandardMaterial({ map: board, color, roughness: .86 })
  const print = new T.MeshStandardMaterial({ map: label, color, roughness: .61 + tone * .06 })
  const pair: [T.Material, T.Material] = [card, print]
  finishes.set(tone, pair)
  return pair
}

// Split the shell at the folds so the street can batch each finish separately.
// Each triangle belongs to just one mesh, including the rounded shoulders.
function shell(seed: number) {
  const body = new RoundedBoxGeometry(.128, .1274, .032, 1, .0011)
  const { position, normal, uv } = body.attributes
  const card: number[] = [], print: number[] = []
  const dent = .0003 + (seed % 5) * .00036
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (x * (seed % 2 ? 1 : -1) > .062 && y > .062 && z > .014) {
      position.setXYZ(i, x - Math.sign(x) * dent, y - dent, z - dent * .4)
    }
  }
  // Turn the whole side including its rounded edges so the grain runs lengthwise.
  for (const { start, count } of body.groups.slice(0, 2)) {
    for (let i = start; i < start + count; i++) uv.setXY(i, uv.getY(i), 1 - uv.getX(i))
  }
  for (let i = 0; i < position.count; i += 3) {
    const face = [i, i + 1, i + 2]
    const panel = face.every(j => Math.abs(normal.getZ(j)) > .99)
    if (panel) {
      for (const j of face) uv.setXY(j, normal.getZ(j) * position.getX(j) / .128 + .5, position.getY(j) / .1274 + .5)
    }
    const indices = panel ? print : card
    indices.push(...face)
  }
  body.translate(0, .0637, 0)
  const part = (indices: number[]) => {
    const geometry = new T.BufferGeometry()
    for (const key of ['position', 'normal', 'uv']) geometry.setAttribute(key, body.attributes[key])
    geometry.setIndex(indices)
    return geometry.toNonIndexed()
  }
  return [part(card), part(print)]
}

// The thumb cut exposes the board below the tuck flap.
function lid() {
  const flap = new T.Shape()
  flap.moveTo(-.0625, .0147)
  flap.lineTo(-.0625, -.012)
  flap.lineTo(-.06, -.0145)
  flap.lineTo(-.007, -.0145)
  flap.absarc(0, -.0145, .007, Math.PI, 0, true)
  flap.lineTo(.06, -.0145)
  flap.lineTo(.0625, -.012)
  flap.lineTo(.0625, .0147)
  flap.closePath()
  const geo = new T.ExtrudeGeometry(flap, { depth: .0005, bevelEnabled: false, curveSegments: 6 })
  const uv = geo.attributes.uv, pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / .125 + .5, pos.getY(i) / .03 + .5)
  geo.clearGroups()
  return geo.rotateX(-Math.PI / 2).translate(0, .1275, 0)
}

// Upright ten-coil packet in metres, base at zero, front towards +Z.
export function coilBox(seed = 0) {
  const g = new T.Group()
  const [card, print] = materials(seed % 3)
  const [edges, panels] = shell(seed)
  g.add(new T.Mesh(edges, card), new T.Mesh(panels, print), new T.Mesh(lid(), card))
  return g
}
