import * as T from 'three'
import { box } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

const panel = .13, pitch = .11

// White sheet with a daisy and a dash cut out of it, as on folding gates in Greg Girard's Walled City photographs.
function cutouts() {
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#000'
    for (let i = 0; i < 10; i++) {
      c.save()
      c.translate(64, 52)
      c.rotate(i * Math.PI / 5)
      c.beginPath()
      c.ellipse(0, -17, 5.5, 12, 0, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
    c.beginPath()
    c.arc(64, 52, 6, 0, Math.PI * 2)
    c.fill()
    c.fillRect(58, 100, 12, 5)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// A folding gate on a rail, in the plane z = 0, starting at x = 0 and standing on the floor.
// `reach` is its width when drawn flat and `drawn` is how much of that it covers (0.2 is bunched, 1 is shut).
export function flowerGate(reach: number, height: number, drawn: number, tone = '#cfc8b4') {
  const g = new T.Group()
  const count = Math.round(reach / pitch)
  const spacing = Math.max(.02, Math.min(.98 * panel, drawn * pitch))
  const angle = Math.acos(Math.min(1, spacing / panel))
  const alpha = cutouts()
  alpha.repeat.set(1, Math.max(1, Math.round(height / .26)))
  const sheet = new T.MeshStandardMaterial({
    color: tone, roughness: .8, metalness: .1, side: T.DoubleSide, alphaMap: alpha, alphaTest: .5,
  })
  for (let i = 0; i < count; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(panel, height), sheet)
    m.position.set(spacing * (i + .5), height / 2 + .05, 0)
    m.rotation.y = i % 2 ? angle : -angle
    g.add(m)
  }
  const rail = aged('#4a463e')
  box(g, [spacing * count / 2, height + .08, 0], [spacing * count + .1, .05, .05], rail)
  box(g, [spacing * count / 2, .03, 0], [spacing * count + .1, .03, .05], rail)
  return g
}

// A flat perforated strip for a door jamb, 0.22 m wide, facing +Z.
export function jambStrip(height: number, tone = '#d9d3c0') {
  const alpha = cutouts()
  alpha.repeat.set(1, Math.max(1, Math.round(height / .26)))
  return new T.Mesh(new T.PlaneGeometry(.22, height), new T.MeshStandardMaterial({
    color: tone, roughness: .85, side: T.DoubleSide, alphaMap: alpha, alphaTest: .5,
  }))
}
