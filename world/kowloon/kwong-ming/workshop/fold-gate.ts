import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'

// A pleated steel gate that folds sideways along a top rail, with a band of cut diamonds along the head
// (study-14: the gate behind the standpipe; study-4: the shuttered doors). Same frame as rollerShutter:
// the wall plane is x = side * 1.47 and the gate spans z - width / 2 to z + width / 2.
// open is 0 for shut and up to 1 for pushed back to the near jamb.
export function foldGate(g: T.Group, side: number, z: number, height: number, width: number, open = .5, tone = '#5f6c64') {
  const steel = aged(tone), dark = aged('#3f453f')
  const span = width - .12, x0 = side * 1.43
  const folded = span * (1 - open * .78), pitch = .09 - open * .03
  const count = Math.max(6, Math.round(folded / pitch))
  const swing = .02 + open * .05
  const lo = .06, hi = height - .26
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= count; i++) {
    const zz = z - span / 2 + folded * i / count
    const xx = x0 - side * (i % 2 ? swing : 0)
    pos.push(xx, lo, zz, xx, hi, zz)
    uv.push(i / count, 0, i / count, 1)
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const leaf = steel.clone()
  leaf.side = T.DoubleSide
  g.add(new T.Mesh(geo, leaf))
  // The cut band: stamped diamonds along the head, seen against the dark behind.
  const band = canvasMap(256, 32, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 256, 32)
    c.globalCompositeOperation = 'destination-out'
    for (let k = 0; k < 16; k++) {
      c.beginPath()
      c.moveTo(k * 16 + 8, 6); c.lineTo(k * 16 + 14, 16); c.lineTo(k * 16 + 8, 26); c.lineTo(k * 16 + 2, 16)
      c.closePath(); c.fill()
    }
  })
  const cut = new T.MeshStandardMaterial({ color: tone, map: band, alphaTest: .5, roughness: .7, metalness: .55, side: T.DoubleSide })
  const head = new T.Mesh(new T.PlaneGeometry(span, .2), cut)
  head.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2
  head.position.set(x0 - side * .004, height - .15, z)
  g.add(head)
  box(g, [x0 - side * .004, height - .04, z], [.05, .06, width - .04], dark)
  box(g, [x0 - side * .004, height - .255, z], [.04, .022, span + .02], dark)
  box(g, [x0, .026, z], [.046, .052, width - .04], dark)
  for (const e of [-1, 1]) box(g, [x0 + side * .012, height / 2, z + e * (width / 2 - .02)], [.072, height, .04], dark)
  // Rollers on the head rail and a latch bar at the leading edge.
  for (let k = 0; k < 4; k++) rod(g, [x0, height - .04, z - span / 2 + folded * (k + .5) / 4], [x0 + side * .01, height - .04, z - span / 2 + folded * (k + .5) / 4], .012, steel, 10)
  const edge = z - span / 2 + folded
  box(g, [x0 - side * .02, height * .5, edge], [.022, height * .62, .03], dark)
  rod(g, [x0 - side * .04, height * .5 - .08, edge], [x0 - side * .04, height * .5 + .08, edge], .008, aged('#8a7a52'), 8)
}
