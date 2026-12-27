import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { paintedMap } from '../../../../../materials/painted'
import { gateHalfWidth as half } from '../shops/plan'

// What tenants added to the passage walls: rain pipes, box coolers, washing on short poles, conduit and meter cases.
// Inferred household fittings. Tints ride on relief maps only, so the batcher keeps them.
const skin = (color: string, map: Parameters<typeof paintedMap>[0] = 'wornenamel') => new T.MeshStandardMaterial({ color, roughness: .75, metalness: .15, bumpMap: paintedMap(map, 'color'), bumpScale: 1.5 })

/** Above the lower storeys, between the window bays. */
export function upperExtras(g: T.Group, s: number, count: number, width: number, run: number) {
  const r = random(run * 31 + s + 7), x = s * half
  const pipe = skin('#6d6a5e'), cooler = skin('#a7a89e'), dark = skin('#24261f'), cloths = ['#b9b3a2', '#8a3f36', '#44607c', '#6f7d58'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide }))
  for (let i = 0; i < count; i++) {
    const gap = -i * width - .24
    // A cast rain pipe with a hopper head, clipped up the strip between two bays.
    if ((i + run) % 2 === 0) {
      rod(g, [x - s * .09, 2.7, gap], [x - s * .09, 13.4, gap], .045, pipe, 8)
      box(g, [x - s * .09, 13.45, gap], [.13, .16, .17], pipe)
      for (let y = 3.3; y < 13; y += 1.9) box(g, [x - s * .05, y, gap], [.1, .045, .13], dark)
    }
    for (let floor = 0; floor < 4; floor++) {
      const y = 3.45 + floor * 2.7, z = -(i + .5) * width
      if (r() < .28) {
        box(g, [x - s * .17, y + 1.55, z + .35], [.34, .34, .52], cooler)
        for (let k = 0; k < 5; k++) box(g, [x - s * .345, y + 1.44 + k * .055, z + .35], [.012, .022, .42], dark)
        for (const e of [-.2, .2]) wire(g, [[x - s * .02, y + 1.1, z + .35 + e], [x - s * .3, y + 1.38, z + .35 + e]], .009, dark)
      }
      if (r() < .34) {
        const py = y - .2
        for (const e of [-.55, .55]) rod(g, [x - s * .02, py, z + e], [x - s * .42, py, z + e], .012, dark, 6)
        rod(g, [x - s * .4, py, z - .62], [x - s * .4, py, z + .62], .012, pipe, 6)
        for (let u = -.5; u < .4; u += .2 + r() * .24) {
          const w = .14 + r() * .2, h = .22 + r() * .36
          const piece = new T.PlaneGeometry(w, h, 4, 3), p = piece.attributes.position
          for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 38 + u * 11) * .02 * (.5 - p.getY(k) / h))
          piece.computeVertexNormals()
          const m = new T.Mesh(piece, cloths[Math.floor(r() * 4)])
          m.position.set(x - s * (.4 + r() * .02), py - h / 2 + .012, z + u + w / 2)
          m.rotation.y = Math.PI / 2
          g.add(m)
          u += w
        }
      }
    }
  }
}

/** Along the foot storey, above door height. */
export function lowerExtras(g: T.Group, length: number, side: number) {
  const r = random(side * 17 + Math.round(length * 10)), x = side * half
  const conduit = skin('#4c4a44'), case_ = skin('#5d6b62'), brass = skin('#9a7c3a'), pale = skin('#c9c4ae')
  for (const y of [2.36, 2.45]) rod(g, [x - side * .025, y, -.4], [x - side * .025, y, .4 - length], .011, conduit, 6)
  for (let z = -1.6; z > 1 - length; z -= 2.6 + r()) {
    box(g, [x - side * .05, 2.405, z], [.08, .17, .15], case_)
    box(g, [x - side * .094, 2.405, z], [.01, .05, .05], brass)
    for (let y = 2.33; y > 1.9 + r() * .2; y -= .5) rod(g, [x - side * .02, 2.33, z + .11], [x - side * .02, 1.95, z + .11], .007, conduit, 5)
    for (let k = 0; k < 3; k++) box(g, [x - side * .022, 2.45, z + .35 + k * .28], [.035, .045, .025], pale)
    // A rubber lead slung loose from the box to the next clip.
    wire(g, [[x - side * .06, 2.33, z], [x - side * .07, 2.16 - r() * .12, z - .45], [x - side * .03, 2.36, z - .95]], .008, '#1d1b18')
  }
}

/** A traced lot's face, in its own frame: x along it, +z out into the passage. */
export function faceExtras(upper: T.Group, lower: T.Group, length: number, height: number, seed: number) {
  const r = random(seed + 5)
  const cooler = skin('#a7a89e'), dark = skin('#24261f'), pipe = skin('#6d6a5e'), conduit = skin('#4c4a44'), meter = skin('#5d6b62'), pale = skin('#c9c4ae')
  const cloths = ['#b9b3a2', '#8a3f36', '#44607c'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .95, side: T.DoubleSide }))
  const count = Math.ceil(length / 3.65), span = length / count
  for (let j = 0; j < count; j++) for (let y = 3.84; y < height - .8; y += 2.74) {
    const u = (j + .5) * span - length / 2, roll = r()
    if (roll < .24) {
      box(upper, [u + .2, y - .42, .2], [.5, .32, .34], cooler)
      for (let k = 0; k < 5; k++) box(upper, [u + .2, y - .52 + k * .052, .375], [.4, .02, .012], dark)
    } else if (roll < .52 && y < 18) {
      const w = Math.min(1.1, span * .45), py = y - .68
      for (const e of [-w / 2, w / 2]) rod(upper, [u + e, py, .02], [u + e, py, .4], .012, dark, 6)
      rod(upper, [u - w / 2 - .08, py, .38], [u + w / 2 + .08, py, .38], .012, pipe, 6)
      for (let a = -w / 2; a < w / 2 - .2; a += .26) {
        const h = .24 + r() * .36, piece = new T.PlaneGeometry(.19, h, 4, 3), p = piece.attributes.position
        for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 40 + a * 11) * .02 * (.5 - p.getY(k) / h))
        piece.computeVertexNormals()
        const m = new T.Mesh(piece, cloths[Math.floor(r() * 3)])
        m.position.set(u + a + .1, py - h / 2 + .012, .39)
        upper.add(m)
      }
    }
  }
  for (const y of [2.42, 2.52]) rod(lower, [-length / 2 + .15, y, .03], [length / 2 - .1, y, .03], .012, conduit, 6)
  for (let u = -length / 2 + .8; u < length / 2 - .5; u += 2.4 + r()) {
    box(lower, [u, 2.47, .06], [.18, .2, .09], meter)
    for (let k = 0; k < 3; k++) box(lower, [u + .4 + k * .24, 2.52, .028], [.03, .05, .03], pale)
    wire(lower, [[u, 2.38, .07], [u + .45, 2.22 - r() * .1, .1], [u + 1, 2.43, .04]], .009, '#1d1b18')
  }
}
