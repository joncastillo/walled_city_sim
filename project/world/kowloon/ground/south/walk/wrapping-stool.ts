import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { map, mesh } from './lane-goods-kit'

// Goods-8, city2. Dimensions in metres. The joinery and wear are inferred.
function timber(base: string, seed: number, roughness: number) {
  const grain = map(512, 256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 950; i++) {
      const x = r() * 640 - 128, y = r() * 256
      const length = 8 + r() ** 3 * 310
      c.strokeStyle = r() < .6 ? '#210e0640' : '#d69b6030'
      c.lineWidth = .35 + r() ** 4 * 2.2
      c.beginPath()
      for (let j = 0; j <= 16; j++) {
        const u = x + j * length / 16
        c.lineTo(u, y + 3 * Math.sin(u / 70 + y / 32) + .6 * Math.sin(u / 22))
      }
      c.stroke()
    }
    // Short chips in the finish along the two long edges.
    for (let i = 0; i < 230; i++) {
      const inset = r() ** 3 * 13
      c.fillStyle = r() < .65 ? '#f0bf8055' : '#30170860'
      c.fillRect(r() * 512, i % 2 ? inset : 255 - inset, 1 + 17 * r(), .4 + r())
    }
  }, seed)
  return new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: .16, roughness, vertexColors: true })
}

const pad = new T.MeshStandardMaterial({ color: '#302218', roughness: .93 })

export function wrappingStool(g: T.Group, x: number, z: number, h: number, turn: number,
  top: string, frame: string, seed: number, feet: T.Vector3[]) {
  const s = new T.Group()
  s.position.set(x, 0, z)
  s.rotation.y = turn
  g.add(s)
  const seat = timber(top, seed, .38), wood = timber(frame, seed + 1, .58)
  const post = .105, width = .034, underside = h - .0175
  const gap = .0004, span = 2 * post - width - 2 * gap
  const bottom = .008 + gap, height = underside - gap - bottom

  // Make every board along X so the grain follows the cut, including on the uprights.
  function board(length: number, thick: number, depth: number, radius: number, material = wood, leg = false) {
    const shape = new RoundedBoxGeometry(length, thick, depth, 2, radius)
    const { position, normal, uv } = shape.attributes
    const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i) / length + .5
      const y = position.getY(i), z = position.getZ(i)
      const v = Math.abs(normal.getY(i)) > .7 ? z / depth : y / thick
      uv.setXY(i, u, .5 + v)
      // Narrow the foot below the first stretcher. Darken the damp end grain.
      const taper = leg ? Math.max(0, 1 - u / .27) : 0
      position.setXYZ(i, position.getX(i), y * (1 - .22 * taper), z * (1 - .22 * taper))
      const edge = 1 - Math.max(Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i)))
      const tone = (1 + edge * 1.2) * (1 - .55 * taper)
      colors.setXYZ(i, tone, tone, tone)
    }
    shape.setAttribute('color', colors)
    if (leg) shape.computeVertexNormals()
    return mesh(s, shape, material)
  }

  board(.27, .035, .27, .007, seat).position.y = h
  s.updateMatrix()
  for (const dx of [-post, post]) for (const dz of [-post, post]) {
    const leg = board(height, width, width, .003, wood, true)
    leg.rotation.z = Math.PI / 2
    leg.position.set(dx, bottom + height / 2, dz)
    mesh(s, new RoundedBoxGeometry(.03, .007, .03, 1, .002), pad, dx, .0045, dz)
    feet.push(new T.Vector3(dx, 0, dz).applyMatrix4(s.matrix))
    board(.014, .0016, .014, .0005).position.set(dx, h + .0175 + gap + .0008, dz)
  }
  for (const offset of [-post, post]) {
    for (const across of [true, false]) {
      const rail = (thick: number, depth: number, y: number) => {
        const part = board(span, thick, depth, .002)
        if (across) part.position.set(0, y, offset)
        else {
          part.rotation.y = Math.PI / 2
          part.position.set(offset, y, 0)
        }
      }
      rail(.045, .016, underside - gap - .0225)
      rail(.028, .018, h * (across ? .36 : .5))
    }
  }
}
