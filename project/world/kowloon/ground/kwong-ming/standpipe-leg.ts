import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The pale edge is old scale. A narrower, smoother track stays wet inside it.
function streakedIron(seed: number) {
  const rand = random(seed)
  const tracks: { path: Path2D, width: number }[] = []
  for (const start of [38, 89, 126, 153, 208]) {
    const length = Math.floor(140 + rand() * 850)
    const path = new Path2D()
    let x = start
    path.moveTo(x, 0)
    for (let y = 0; y < length; y += 5) {
      x += (rand() - .5) * 1.8
      path.lineTo(x, y)
    }
    tracks.push({ path, width: 3 + rand() * 7 })
  }
  const finish = (rough: boolean) => canvasMap(256, 1024, c => {
    c.fillStyle = rough ? '#aaaaaa' : '#837f71'
    c.fillRect(0, 0, 256, 1024)
    c.lineCap = 'round'
    for (const { path, width } of tracks) {
      c.strokeStyle = rough ? '#cccccc' : '#633d2580'
      c.lineWidth = width * 2
      c.stroke(path)
      c.strokeStyle = rough ? '#ededed' : '#ded5b898'
      c.lineWidth = width + 3
      c.stroke(path)
      c.strokeStyle = rough ? '#343434' : '#393e39cb'
      c.lineWidth = width
      c.stroke(path)
    }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = i % 3 ? '#29252135' : '#faf4dd42'
      c.fillRect(rand() * 256, rand() * 1024, 1 + rand() ** 4 * 5, 1 + rand() ** 3 * 9)
    }
  })
  const map = finish(false)
  const roughnessMap = finish(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap, metalness: .36, bumpMap: map, bumpScale: .18 })
}

// Cut the top to the underside of the 24-sided horizontal rail.
export function standpipeLeg(g: T.Group, x: number) {
  const shape = new T.CylinderGeometry(.023, .023, .764, 24, 1, true)
  const p = shape.attributes.position
  const step = Math.PI / 12
  for (let i = 0; i < 25; i++) {
    const z = Math.abs(p.getZ(i))
    const angle = (Math.floor(Math.asin(z / .028) / step) + .5) * step
    const depth = (.028 * Math.cos(step / 2) - z * Math.sin(angle)) / Math.cos(angle)
    p.setY(i, .382 - depth)
  }
  const leg = new T.Mesh(shape, streakedIron(x < 0 ? 83 : 94))
  leg.position.set(x, .383, -.26)
  g.add(leg)
}
