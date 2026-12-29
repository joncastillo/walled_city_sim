// Open security grille with a recessed fanlight. Local +X faces the lane.
// The opening starts at the interior face and the top of the masonry sill.
import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { windowGlass1A } from './window-glass-1a'
import { windowBars1A } from './window-bars-1a'

let pane: T.MeshStandardMaterial | undefined
function pressedGlass() {
  if (pane) return pane
  const r = random(803)
  const map = canvasMap(256, 96, c => {
    const sky = c.createLinearGradient(0, 0, 0, 96)
    sky.addColorStop(0, '#4e5c57')
    sky.addColorStop(.25, '#a5af9f')
    sky.addColorStop(.9, '#81897c')
    sky.addColorStop(1, '#534e40')
    c.fillStyle = sky
    c.fillRect(0, 0, 256, 96)
    for (let x = 0; x < 256; x += 5) {
      c.fillStyle = '#352e262a'
      c.fillRect(x, 0, 2, 96)
      c.fillStyle = '#ffffef40'
      c.fillRect(x + 2, 0, 1, 96)
    }
    for (let i = 0; i < 950; i++) {
      c.fillStyle = i % 4 ? '#443b3129' : '#fffee827'
      c.fillRect(r() * 256, 96 * (1 - r() ** 2), 1 + r() ** 4 * 5, 1 + r() ** 9 * 21)
    }
  })
  pane = new T.MeshStandardMaterial({ map, roughness: .33, bumpMap: map, bumpScale: .002, side: T.DoubleSide })
  return pane
}

// A canted cement cap. Break the exposed arris in shallow chips, leaving
// the bedding face flat so it seats on the full length of the old sill.
function cap(half: number, seed: number) {
  const r = random(seed), xyz: number[] = [], tint: number[] = [], indices: number[] = []
  const steps = 56
  for (let i = 0; i <= steps; i++) {
    const chip = r() ** 6, z = (2 * i / steps - 1) * (half + .06)
    const edge = .22 - chip * .009
    for (const [x, y, light] of [[.144, 0, .64], [.144, .028, .86], [edge - .005, .018, 1],
      [edge, .013 - chip * .006, .79 - chip * .34], [.22, 0, .6]]) {
      xyz.push(x, y, z)
      tint.push(light, light * .93, light * .8)
    }
    const a = i * 5
    if (i) for (let j = a; j < a + 5; j++) {
      const k = a + (j - a + 1) % 5
      indices.push(j - 5, j, k, j - 5, k, k - 5)
    }
  }
  for (let i = 1; i < 4; i++) {
    const end = steps * 5
    indices.push(0, i, i + 1, end, end + i + 1, end + i)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, cement)
}

const cement = new T.MeshStandardMaterial({ color: '#ac9f87', roughness: .96, vertexColors: true })

export function windowFrame(width: number, height: number, seed: number, flat?: '1A') {
  const group = new T.Group(), half = width / 2, inside = half - .046
  const frame = aged(['#65766d', '#725b41', '#53655f'][seed % 3]), trim = aged('#a1997f')
  const transom = height - .29
  group.name = 'Barred window and ribbed fanlight'
  // Stepped jambs, with a lighter glazing bead on the inside.
  for (const side of [-1, 1]) {
    box(group, [.031, height / 2, side * (half - .023)], [.048, height, .046], frame)
    box(group, [.0035, height / 2, side * (half - .012)], [.007, height, .024], trim)
    box(group, [.031, height / 2 + side * (height / 2 - .022), 0], [.048, .044, 2 * inside], frame)
  }
  box(group, [.031, transom, 0], [.048, .038, 2 * inside], frame)
  const bottom = transom + .019, top = height - .044, step = inside * 2 / 3
  for (let i = 0; i < 3; i++) {
    const a = -inside + i * step, b = a + step - (i < 2 ? .022 : 0)
    const pane = flat === '1A'
      ? windowGlass1A(b - a, top - bottom, i)
      : new T.Mesh(new T.PlaneGeometry(b - a, top - bottom), pressedGlass())
    pane.position.set(.033, (bottom + top) / 2, (a + b) / 2)
    pane.rotation.y = Math.PI / 2
    group.add(pane)
    if (i < 2) box(group, [.031, (bottom + top) / 2, b + .011], [.04, top - bottom, .022], frame)
  }
  if (flat === '1A') windowBars1A(group, width, height, transom)
  else standardBars(group, width, height, transom, trim)
  if (flat !== '1A') group.add(cap(half, seed))
  return group
}

function standardBars(group: T.Group, width: number, height: number, transom: number, trim: T.Material) {
  const iron = aged('#554439')
  // A horizontal strap behind the pickets ties into the two masonry reveals.
  for (const y of [.17, transom]) box(group, [.092, y, 0], [.012, .024, width], iron)
  for (let i = 0; i < 8; i++) {
    const z = width * ((i + .5) / 8 - .5)
    rod(group, [.075, 0, z], [.075, height, z], .011, iron, 8)
    if (i === 0 || i === 7)
      for (const y of [.17, transom]) rod(group, [.098, y, z], [.104, y, z], .009, trim, 6)
  }
}
