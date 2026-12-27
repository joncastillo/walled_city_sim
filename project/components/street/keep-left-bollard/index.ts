import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// A yellow keep-left bollard with a white head carrying a blue disc and arrow, facing +z. Origin on the road.
function dirt(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < 500; i++) { c.fillStyle = r() < .6 ? '#2a1f1040' : '#fff8d830'; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 7) }
  const foot = c.createLinearGradient(0, h * .65, 0, h)
  foot.addColorStop(0, '#2a1f1000'); foot.addColorStop(1, '#2a1f10c8')
  c.fillStyle = foot; c.fillRect(0, h * .65, w, h * .35)
}

export function keepLeftBollard() {
  const g = new T.Group()
  const yellow = new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(256, 256, c => { c.fillStyle = '#d29b16'; c.fillRect(0, 0, 256, 256); dirt(c, 256, 256, 41) }) })
  const white = new T.MeshStandardMaterial({ roughness: .4, map: canvasMap(128, 128, c => { c.fillStyle = '#d8d5c6'; c.fillRect(0, 0, 128, 128); dirt(c, 128, 128, 43) }) })
  const body = new T.Mesh(new RoundedBoxGeometry(.3, .58, .22, 4, .06), yellow)
  body.position.y = .29
  const head = new T.Mesh(new RoundedBoxGeometry(.34, .36, .2, 4, .05), white)
  head.position.y = .76
  const face = new T.MeshStandardMaterial({ transparent: true, alphaTest: .5, roughness: .35, map: canvasMap(256, 256, c => {
    c.fillStyle = '#1c4e9e'; c.beginPath(); c.arc(128, 128, 120, 0, Math.PI * 2); c.fill()
    // The arrow points down and to the left.
    c.strokeStyle = c.fillStyle = '#eceadd'; c.lineWidth = 30; c.lineCap = 'butt'
    c.beginPath(); c.moveTo(182, 72); c.lineTo(100, 156); c.stroke()
    c.beginPath(); c.moveTo(60, 196); c.lineTo(68, 100); c.lineTo(156, 188); c.fill()
    const r = random(5)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? '#00000030' : '#ffffff28'; c.fillRect(8 + r() * 240, 8 + r() * 240, 1 + r() * 5, 1 + r() * 3) }
  }) })
  const disc = new T.Mesh(new T.PlaneGeometry(.27, .27), face)
  disc.position.set(0, .76, .102)
  g.add(body, head, disc, contactShadow(.62, .5))
  return g
}
