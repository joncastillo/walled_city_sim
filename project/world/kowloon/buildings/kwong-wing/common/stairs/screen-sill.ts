import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { tier } from '../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../materials/canvas-map'

// Inferred cement ledge. Unroll the top and nose into one strip so runoff
// from the three steel uprights follows the broken edge down the face.
export function screenSill(g: T.Group, sill: number, half: number, split: number) {
  const width = 2 * half + .048, depth = .076, height = .042
  const scale = tier === 'low' ? .5 : 1
  const map = canvasMap(1024 * scale, 160 * scale, c => {
    const rand = random(3837)
    c.scale(scale, scale)
    const shade = c.createLinearGradient(0, 0, 0, 160)
    shade.addColorStop(0, '#524d3e')
    shade.addColorStop(.36, '#68604b')
    shade.addColorStop(.45, '#998e74')
    shade.addColorStop(.54, '#c2b79f')
    shade.addColorStop(.72, '#b5ac97')
    shade.addColorStop(1, '#857c6a')
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 160)
    for (let i = 0; i < 460; i++) {
      const x = rand() * 1024, y = rand() * 160, r = 2 + rand() ** 3 * 49
      const stain = c.createRadialGradient(x, y, 0, x, y, r)
      stain.addColorStop(0, i % 2 ? '#43362158' : '#fff9dd62')
      stain.addColorStop(1, '#73675100')
      c.fillStyle = stain
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (const post of [-half, split, half]) {
      for (let i = 0; i < 48; i++) {
        const x = 512 + 1024 * post / width + (rand() - rand()) * 28
        const y = 56 + rand() * 13, run = 5 + rand() ** 2 * 79
        const rust = c.createLinearGradient(x, y, x, y + run)
        rust.addColorStop(0, '#57280672')
        rust.addColorStop(1, '#87451900')
        c.fillStyle = rust
        c.fillRect(x, y, 1 + rand() * 5, run)
      }
    }
    for (let i = 0; i < 14000; i++) {
      const y = i % 4 ? rand() * 160 : 62 + rand() ** 3 * 21
      c.fillStyle = i % 3 ? '#3b301953' : '#fff7db94'
      c.beginPath()
      c.ellipse(rand() * 1024, y, .4 + rand() ** 4 * 2, .3 + rand(), i, 0, Math.PI * 2)
      c.fill()
    }
  })
  const geo = new T.BoxGeometry(width, height, depth, 144, 3, 3)
  const { position, normal, uv } = geo.attributes
  // Keep the bearing surface level. Vary only the exposed arris.
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const chip = (at: number, span: number) => Math.max(0, 1 - Math.abs(x - at) / span)
    const loss = .002 + .0006 * Math.sin(x * 381) + .006 * chip(-.288, .024)
      + .003 * chip(-.26, .01) + .004 * chip(.113, .013) + .005 * chip(.438, .023)
    const top = y > height * .4, front = z > depth * .4
    let down = height / 2 - y, back = depth / 2 - z
    if (top && front) down = back = loss * .29
    else if (top && z > 0) back = loss
    else if (front && y > 0) down = loss
    else if (front && y < -height * .4) down -= .0015
    else if (y < -height * .4 && z > 0) back = .0015
    position.setXYZ(i, x, sill - down - .0002, depth - back * .997)
    uv.setXY(i, .5 + (x - normal.getX(i) * back * down / height) / width, 1 - (depth - back + down) / .14)
  }
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .032, roughness: .91 })))
}
