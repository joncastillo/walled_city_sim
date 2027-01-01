import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
let label: T.Texture | undefined
const finishes = new Map<number, [T.Material, T.Material]>()

// Red carries the pressed paper relief, green the roughness of scuffed ink.
function paper(tone: number) {
  const r = random(829 + tone)
  const map = canvasMap(256, 256, c => {
    const pixels = c.createImageData(256, 256)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = r() - .5
      pixels.data[i] = 128 + grain * 96
      pixels.data[i + 1] = 185 + grain * 52
      pixels.data[i + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
    // Short stress creases running in from the folds.
    for (let i = 0; i < 14 + tone * 5; i++) {
      const x = r() * 256, y = r() < .5 ? 0 : 256
      const dx = (128 - x) * r() * .23, dy = Math.sign(128 - y) * (4 + r() * 25)
      for (const offset of [0, 1]) {
        c.strokeStyle = offset ? 'rgba(230,220,0,.65)' : 'rgba(22,245,0,.8)'
        c.beginPath()
        c.moveTo(x + offset, y)
        c.quadraticCurveTo(x + offset + dx * .32, y + dy * .6, x + dx, y + dy)
        c.stroke()
      }
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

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
  const grain = paper(tone)
  const print = new T.MeshStandardMaterial({
    map: label, color, roughness: .78 + tone * .07, roughnessMap: grain, bumpMap: grain, bumpScale: .24
  })
  const pair: [T.Material, T.Material] = [card, print]
  finishes.set(tone, pair)
  return pair
}

// Split the shell at the folds so the street can batch each finish separately.
// Each triangle belongs to just one mesh, including the rounded shoulders.
function shell(seed: number, flatFront: boolean) {
  const body = new RoundedBoxGeometry(.128, .1274, .032, 1, .0011)
  const { position, normal, uv } = body.attributes
  const card: number[] = []
  const panels: number[] = [], texels: number[] = [], triangles: number[] = []
  const r = random(473 + seed * 937)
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
    if (!panel) {
      card.push(...face)
      continue
    }

    // Replace both triangles of this face. Interpolate the actual crushed corners
    // so the board draws inward between folds without pulling away at the rim.
    const corner = (j: number) => new T.Vector3().fromBufferAttribute(position, i + j)
    const top = corner(0), bottom = corner(1), right = corner(2), end = corner(4)
    const side = Math.sign(normal.getZ(i))
    const sag = .0006 + r() * .0016
    const inset = .006 + r() * .026
    const trim = .004 + r() * .022
    const steps = side < 0 ? 4 : flatFront ? 1 : 6
    for (let row = 0; row <= steps; row++) {
      const v = row / steps
      const leftEdge = top.clone().lerp(bottom, v), rightEdge = right.clone().lerp(end, v)
      for (let col = 0; col <= steps; col++) {
        const u = col / steps
        const point = leftEdge.clone().lerp(rightEdge, u)
        const bend = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
        point.z -= side * bend * (sag + .0004 * Math.sin(9 * u + 5 * v + seed))
        const j = panels.length / 3
        panels.push(point.x, point.y + .0637, point.z)
        texels.push(inset + u * (1 - 2 * inset), 1 - trim - (1 - 2 * trim) * v)
        if (row && col) {
          const above = j - steps - 1
          triangles.push(above - 1, j - 1, above, j - 1, j, above)
        }
      }
    }
    i += 3
  }
  body.translate(0, .0637, 0)
  body.setIndex(card)
  body.clearGroups()
  const print = new T.BufferGeometry()
  print.setAttribute('position', new T.Float32BufferAttribute(panels, 3))
  print.setAttribute('uv', new T.Float32BufferAttribute(texels, 2))
  print.setIndex(triangles)
  print.computeVertexNormals()
  return [body.toNonIndexed(), print.toNonIndexed()]
}

// The thumb cut exposes the board below the tuck flap.
function lid(seed: number) {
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
  const lift = .00045 + (seed % 4) * .00032
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    uv.setXY(i, x / .125 + .5, y / .03 + .5)
    // The free lip springs up around the notch. Keep the hinge seated.
    const curl = Math.max(0, 1 - Math.abs(x) / .06) * (.0147 - y) / .0292
    pos.setZ(i, pos.getZ(i) + lift * curl)
  }
  geo.computeVertexNormals()
  geo.clearGroups()
  return geo.rotateX(-Math.PI / 2).translate(0, .1275, 0)
}

// Upright ten-coil packet in metres, base at zero, front towards +Z.
export function coilBox(seed = 0, flatFront = false) {
  const g = new T.Group()
  const [card, print] = materials(seed % 3)
  const [edges, panels] = shell(seed, flatFront)
  g.add(new T.Mesh(edges, card), new T.Mesh(panels, print), new T.Mesh(lid(seed), card))
  return g
}
