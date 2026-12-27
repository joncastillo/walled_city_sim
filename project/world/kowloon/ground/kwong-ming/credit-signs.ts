import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { notice } from '../../shops/shared/notices'
import { tag } from '../../../../../engine/tag'
import { lot as meiLot, meiStarts } from '../../buildings/mei-building/site'
import { lot as wingLot, door as wingDoor } from '../../buildings/kwong-wing/site'

// A modern credit, not a 1989 sign: which AI system alone built each building, so that the two can be compared.
// Sprayed on the wall by each street door: the maker's mark and the model's name under it (owner, 2026-12-25).
const size = { width: .62, height: .8 }
type Draw = (c: CanvasRenderingContext2D) => void

// The Anthropic mark and the OpenAI knot, each drawn in a 256 square.
const anthropicMark: Draw = c => {
  const path = (points: [number, number][]) => { points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath() }
  c.beginPath()
  path([[30, 190], [78, 62], [110, 62], [158, 190], [125, 190], [115, 162], [72, 162], [62, 190]])
  path([[82, 135], [94, 100], [106, 135]])
  c.fill('evenodd')
  c.beginPath(); path([[136, 62], [169, 62], [226, 190], [193, 190]]); c.fill()
}
const openaiKnot: Draw = c => {
  c.lineWidth = 13
  c.translate(128, 122)
  for (let k = 0; k < 6; k++) {
    c.save(); c.rotate(k * Math.PI / 3)
    c.beginPath(); c.moveTo(-32, 4); c.lineTo(-32, -52); c.arc(-2, -52, 30, Math.PI, Math.PI * 1.84); c.stroke()
    c.restore()
  }
  c.translate(-128, -122)
}

function sprayed(ink: string, mark: Draw, name: string, seed: number) {
  const w = 496, h = 640
  const map = canvasMap(w, h, c => {
    c.strokeStyle = c.fillStyle = ink
    c.lineCap = c.lineJoin = 'round'
    // The soft edge of a spray can.
    c.shadowColor = ink; c.shadowBlur = 10
    c.save(); c.translate(w / 2 - 205, 6); c.scale(1.6, 1.6); mark(c); c.restore()
    // The name, leaning as a quick hand writes it, gone over once more a little off.
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'italic 900 128px "Arial Black", Impact, Arial, sans-serif'
    c.save(); c.translate(w / 2, 470); c.rotate(-.07)
    c.fillText(name, 0, 0, w - 50)
    c.globalAlpha = .45; c.fillText(name, 5, 4, w - 50)
    c.restore()
    c.beginPath(); c.lineWidth = 9; c.moveTo(60, 566); c.quadraticCurveTo(w / 2, 540, w - 70, 548); c.stroke()
    // Overspray round the edges and three runs of paint.
    c.shadowBlur = 0
    for (let i = 0; i < 420; i++) {
      const a = i * 2.4 + seed, d = 150 + (i * 37) % 150
      c.globalAlpha = .1 + (i % 5) * .06
      c.fillRect(w / 2 + Math.cos(a) * d * .78, 300 + Math.sin(a) * d, 2 + i % 3, 2 + i % 3)
    }
    c.globalAlpha = .7
    for (const [x, y, long] of [[150 + seed * 3, 548, 62], [318 - seed, 552, 38], [236, 300, 46]]) c.fillRect(x, y, 5, long)
  })
  // A little of its own colour keeps it readable in the dark lane.
  const face = new T.MeshStandardMaterial({ map, roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .09 })
  const mesh = new T.Mesh(new T.PlaneGeometry(size.width, size.height), face)
  // Lit live, so adding it leaves the baked light maps as they are.
  mesh.userData.excludeFromBake = true
  mesh.rotation.y = Math.PI / 2
  return mesh
}

// The call for helpers, sprayed under Astra's mark.
function helpWanted(width: number, height: number) {
  const map = canvasMap(496, 240, c => {
    c.fillStyle = c.shadowColor = '#e8c04a'
    c.shadowBlur = 8
    c.textAlign = 'center'; c.textBaseline = 'middle'
    c.translate(248, 120); c.rotate(-.03)
    c.font = '900 50px "Arial Black", Impact, Arial, sans-serif'
    c.fillText('NEEDS MORE WORKERS', 0, -44, 470)
    c.font = 'italic 900 80px "Arial Black", Impact, Arial, sans-serif'
    c.fillText('HELP NEEDED', 0, 40, 470)
    // Two runs of paint.
    c.shadowBlur = 0; c.globalAlpha = .7
    c.fillRect(-150, 72, 4, 40); c.fillRect(96, 72, 4, 26)
  })
  const face = new T.MeshStandardMaterial({ map, roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
  const mesh = new T.Mesh(new T.PlaneGeometry(width, height), face)
  mesh.userData.excludeFromBake = true
  mesh.rotation.y = Math.PI / 2
  return mesh
}

export function creditSigns(g: T.Group) {
  const signs = [
    // Smaller than Astra's, to sit on the narrow pier between the stair door and the salon's door.
    { key: 'credit-mei', mesh: sprayed('#d8261c', anthropicMark, 'Sonnet', 11), x: meiLot.east, z: meiStarts.meiDoor.z + 1.23, y: 1.3, scale: .82,
      text: "Mei's building was built only with Anthropic Claude Sonnet." },
    { key: 'credit-wing', mesh: sprayed('#e8e6dc', openaiKnot, 'Astra', 23), x: wingLot.east + .21, z: wingDoor.to + .55, y: .9, scale: 1,
      text: 'Kwong Wing, Building 2, was built only with OpenAI ChatGPT Astra.' },
    { key: 'credit-help', mesh: helpWanted(.6, .29), x: wingLot.east + .21, z: wingDoor.to + .55, y: .34, scale: 1,
      text: 'Needs more workers. Help needed.' },
  ]
  for (const { key, mesh, x, y, z, scale, text } of signs) {
    mesh.scale.set(scale, scale, 1)
    mesh.position.set(x + .012, y, z)
    const high = key === 'credit-help' ? .29 : size.height
    notice(g, mesh, key, text, size.width * scale, high * scale)
    g.add(tag(mesh, key))
  }
}
