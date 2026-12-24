import { artMap } from '../../../materials/painted'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'

let meat: T.CanvasTexture | undefined
// Belly in section: rind, layers of white fat and pink lean.
const layers = () => meat ??= canvasMap(256, 256, c => {
  // Lower half of the sheet: the layered side. Upper half: the marbled top.
  let seed = 517
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  c.fillStyle = '#a84e4a'; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 40; i++) {
    c.strokeStyle = `rgba(236,214,198,${.3 + r() * .4})`; c.lineWidth = .6 + r() * 3
    const x = r() * 256, y = r() * 118
    c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 18, y + r() * 16 - 8, x + 30, y + r() * 24 - 12, x + 45 + r() * 30, y + r() * 16 - 8); c.stroke()
  }
  for (const [y, h, ink] of [[128, 12, '#d9b294'], [140, 22, '#eadbcb'], [190, 14, '#e6d2c2'], [236, 14, '#e8d6c6']] as const) {
    c.fillStyle = ink; c.beginPath(); c.moveTo(0, y)
    for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + r() * 7)
    for (let x = 256; x >= 0; x -= 16) c.lineTo(x, y + h + r() * 9)
    c.fill()
  }
  for (let i = 0; i < 700; i++) {
    c.fillStyle = r() < .5 ? 'rgba(120,30,30,.35)' : 'rgba(240,215,200,.35)'
    c.beginPath(); c.ellipse(r() * 256, r() * 256, 1 + r() * 9, .6 + r() * 2, (r() - .5) * .5, 0, 7); c.fill()
  }
})

// A raw slab of pork, w by d metres, sagging on whatever it lies on (its underside at y = 0).
export function porkCut(w: number, d: number, h: number, turn: number) {
  const geometry = new RoundedBoxGeometry(w, h, d, 6, h * .42), at = geometry.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const lump = Math.sin(x * 40 + turn) * Math.sin(z * 55 - turn) * .5 + Math.sin((x + z) * 90 + turn * 3) * .2
    at.setXYZ(i, x * (1 + lump * .09), (y + h / 2) * (1 + lump * .35) * (1 - .3 * (x / w) ** 2 * 2), z * (1 - lump * .08))
  }
  geometry.computeVertexNormals()
  const normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    const top = Math.abs(normal.getY(i)) > .6, along = Math.abs(normal.getX(i)) > .7 ? at.getZ(i) / d : at.getX(i) / w
    uv.setXY(i, along + .5, top ? .56 + (at.getZ(i) / d + .5) * .42 : .02 + Math.min(1, at.getY(i) / h) * .46)
  }
  const m = new T.Mesh(geometry, new T.MeshPhysicalMaterial({ map: layers(), roughness: .42, clearcoat: .4, clearcoatRoughness: .35 }))
  m.rotation.y = turn
  m.castShadow = m.receiveShadow = true
  return m
}

// A Chinese cleaver lying flat along x: broad blade, ground edge, round wooden handle.
export function cleaver() {
  const g = new T.Group()
  const steel = new T.MeshStandardMaterial({ color: '#9a9d9e', roughness: .3, metalness: .85 })
  // Dark patina toward the spine and a bright ground edge.
  const patina = new T.MeshStandardMaterial({ map: artMap('bladesteel'), roughness: .38, metalness: .55 })
  const wood = new T.MeshStandardMaterial({ color: '#5a3418', roughness: .6 })
  const blade = new T.Shape()
  blade.moveTo(-.095, -.045); blade.lineTo(.09, -.05); blade.quadraticCurveTo(.104, -.046, .102, -.03)
  blade.lineTo(.098, .044); blade.lineTo(-.095, .044)
  blade.holes.push(new T.Path().absarc(.078, .026, .007, 0, Math.PI * 2, true))
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const m = new T.Mesh(geometry, material)
    m.castShadow = true
    g.add(m)
  }
  const flat = new T.ExtrudeGeometry(blade, { depth: .002, bevelThickness: .0016, bevelSize: .0015, bevelSegments: 1 })
  const at = flat.attributes.position, uv = flat.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) + .097) / .201, (at.getY(i) + .052) / .098)
  add(flat.rotateX(-Math.PI / 2).translate(0, .002, 0), patina)
  add(new T.CylinderGeometry(.014, .016, .105, 14).rotateZ(Math.PI / 2).translate(-.15, .012, -.02), wood)
  add(new T.CylinderGeometry(.0165, .0165, .012, 14).rotateZ(Math.PI / 2).translate(-.102, .012, -.02), steel)
  return g
}
