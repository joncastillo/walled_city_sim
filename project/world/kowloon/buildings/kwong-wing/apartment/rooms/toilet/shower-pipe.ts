import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random, rod } from '../../../../../../../../engine/objects'
import * as T from 'three'
import { tier } from '../../../../../../../../engine/quality'
import { metal, turned } from '../../../../../../../components/household/fittings'

let pipe: T.BufferGeometry
function riserShape() {
  if (pipe) return pipe
  const path = new T.CurvePath<T.Vector3>()
  const point = (x: number, h: number) => new T.Vector3(-x, h, 0)
  path.add(new T.LineCurve3(point(0, .95), point(0, 1.96)))
  path.add(new T.QuadraticBezierCurve3(point(0, 1.96), point(0, 2.014), point(.054, 2.014)))
  path.add(new T.LineCurve3(point(.054, 2.014), point(.197, 2.014)))
  path.add(new T.QuadraticBezierCurve3(point(.197, 2.014), point(.221, 2.014), point(.221, 1.99)))
  path.add(new T.LineCurve3(point(.221, 1.99), point(.221, 1.982)))
  const low = tier === 'low'
  pipe = new T.TubeGeometry(path, low ? 60 : 144, .013, low ? 8 : 16)
  return pipe
}

export function showerPipe(g: T.Group, x: number, y: number, z: number) {
  const riser = new T.Mesh(riserShape(), riserFinish())
  riser.name = 'Shower riser'
  riser.position.set(x, y, z)
  g.add(riser)
  pipeFittings(g, x, y, z)
}

function pipeFittings(g: T.Group, x: number, y: number, z: number) {
  const steel = metal('#888479')
  const brass = tarnishedBrass()
  for (const h of [1.0595, 1.1445, 1.8595, .95, 1.91]) {
    const band = turned(g, 'Riser ferrule', [x, y + h, z], [
      [.013, -.0095], [.016, -.0095], [.0175, -.0085], [.018, -.007],
      [.018, .007], [.0175, .0085], [.016, .0095], [.013, .0095],
    ], brass, 24)
    band.rotation.y = 41 * h
  }
  // A flanged inlet at the foot and a narrow saddle below the bend.
  for (const h of [.95, 1.91]) {
    const at = y + h
    const foot = h < 1
    rod(g, [x + .017, at, z], [x + .023, at, z], .033, steel, 28)
    rod(g, [x, at, z], [x + .018, at, z], foot ? .016 : .009, steel, 20)
    if (foot) rod(g, [x, at - .014, z], [x, at - .009, z], .014, steel, 20)
    for (const sign of [-1, 1]) {
      const side = z + sign * .024
      rod(g, [x + .014, at, side], [x + .018, at, side], .004, brass, 6)
    }
  }
}

let chrome: T.Material
function riserFinish() {
  if (chrome) return chrome
  const map = canvasMap(512, 128, c => {
    const r = random(394)
    const silver = c.createLinearGradient(0, 0, 0, 128)
    for (const [i, tint] of ['#948f7f', '#bebbae', '#898376', '#d7d4c4',
      '#817c6e', '#aba596', '#aaa497', '#c2bfb2', '#948f7f'].entries())
      silver.addColorStop(i / 8, tint)
    c.fillStyle = silver
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 2 ? '#412e1d28' : '#fffbe829'
      c.fillRect(r() * 512, r() * 128, 1, 1 + r() ** 4 * 15)
    }
    // The first 1.01 m of the 1.28 m tube runs vertically.
    for (const h of [0, .108, .195, .91, .96, 1.28]) {
      const at = h * 400
      for (let i = 0; i < 105 + 130 * h; i++) {
        c.fillStyle = i % 4 ? '#78452259' : '#395e504e'
        c.fillRect(at + (r() - .5) * 18, r() * 128, 1, 1 + r() * 6)
      }
    }
  })
  chrome = new T.MeshPhongMaterial({ map, specular: '#94938a', shininess: 33 })
  return chrome
}

let brassBand: T.Material
export function tarnishedBrass() {
  if (brassBand) return brassBand
  const map = canvasMap(256, 64, c => {
    const r = random(135)
    const brass = c.createLinearGradient(0, 0, 0, 64)
    brass.addColorStop(0, '#624d32')
    brass.addColorStop(.28, '#ad9461')
    brass.addColorStop(.65, '#94815e')
    brass.addColorStop(1, '#644e35')
    c.fillStyle = brass
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 200; i++) {
      const x = r() * 256, y = r() * 64
      for (let j = 0; j < 14; j++) {
        c.fillStyle = j % 3 ? '#33493969' : '#eadcb66b'
        c.fillRect(x + r() * 9, y + r() * 6, 1 + r() * 3, 1)
      }
    }
  })
  brassBand = new T.MeshPhongMaterial({ map, shininess: 25, specular: '#a79360' })
  return brassBand
}
