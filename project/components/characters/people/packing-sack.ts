// Metres relative to the hand track in packers.ts. Preview with the packing motion stage.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// Alternate which strand crosses on top. Broken fibres catch more light on the crowns.
const jute = canvasMap(512, 256, c => {
  c.fillStyle = '#705131'
  c.fillRect(0, 0, 512, 256)
  for (let y = 0; y < 256; y += 4) for (let x = 0; x < 512; x += 4) {
    const across = (x + y) % 8
    const slub = Math.sin(x * 13 + y * 5) + Math.sin((across ? y : x) * 1.3)
    c.fillStyle = slub > .9 ? '#c2a375' : slub < -.9 ? '#957246' : '#ad8b5c'
    c.fillRect(x, y, across ? 4 : 3, across ? 3 : 4)
    c.fillStyle = '#ffe1a958'
    c.fillRect(x + 1, y + 1, across ? 3 : 1, across ? 1 : 3)
  }
})
jute.repeat.set(3, 3)
const cloth = new T.MeshStandardMaterial({
  map: jute, bumpMap: jute, bumpScale: .22, vertexColors: true, roughness: .96, side: T.DoubleSide,
})
export const twine = new T.MeshStandardMaterial({ color: '#c7ab78', roughness: .94 })

// Radius and height. Keep the underside flat and the band cylindrical so the cord sits snugly.
const profile = [
  [0, -.096], [.065, -.096], [.089, -.09], [.103, -.079], [.115, -.058], [.122, -.03],
  [.121, .003], [.113, .03], [.095, .061], [.072, .081], [.045, .097], [.026, .11],
  [.021, .115], [.021, .132], [.024, .138], [.029, .146], [.03, .15], [.028, .152],
].map(([r, y]) => new T.Vector2(r, y))
const depth = .86

export function fromSack(p: T.Vector3) {
  let i = 2
  while (i < profile.length - 1 && profile[i].y < p.y) i++
  const low = profile[i - 1], high = profile[i]
  const k = T.MathUtils.clamp((p.y - low.y) / (high.y - low.y), 0, 1)
  const beside = Math.hypot(p.x, p.z / depth) - T.MathUtils.lerp(low.x, high.x, k)
  return Math.max(beside, -.096 - p.y, p.y - .152)
}

function cut(seed: number) {
  const shape = new T.LatheGeometry(profile, 64)
  const { position, uv } = shape.attributes
  const colors = []
  const lengths = [0]
  for (let i = 1; i < profile.length; i++) lengths.push(lengths[i - 1] + profile[i].distanceTo(profile[i - 1]))
  for (let i = 0; i < position.count; i++) {
    const row = i % profile.length, { x: r, y } = profile[row]
    const a = uv.getX(i) * Math.PI * 2, phase = a + seed * 2.1
    const gathered = T.MathUtils.smoothstep(y, .005, .089) * (1 - T.MathUtils.smoothstep(y, .097, .115))
    const lip = T.MathUtils.smoothstep(y, .132, .152)
    const fold = (.5 + .5 * Math.sin(9 * phase + 1.7 * Math.sin(3 * a) + y * 24)) ** 3
    const sag = Math.sin(phase * 4 + y * 38) * Math.sin(phase * 3 - y * 61)
    const belly = T.MathUtils.smoothstep(y, -.096, -.058) * (1 - T.MathUtils.smoothstep(y, .03, .081))
    const radius = r - (.005 + .004 * sag) * belly - fold * (.012 * gathered + .008 * lip)
    const edge = lip * (.004 * Math.sin(phase * 3) + .002 * Math.cos(phase * 5))
    position.setXYZ(i, Math.sin(a) * radius, y + edge, Math.cos(a) * radius * depth)
    uv.setY(i, lengths[row] / .35)
    const dirt = (1 - T.MathUtils.smoothstep(y, -.096, -.025)) * (.38 + .12 * Math.sin(phase * 5))
    const tone = 1 - dirt - .32 * fold * (gathered + lip) + .09 * sag - .035 * seed
    colors.push(tone, tone, tone)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  // Join the lighting across the texture seam.
  const normals = shape.attributes.normal
  for (let i = 0; i < profile.length; i++) {
    const end = i + position.count - profile.length
    const n = new T.Vector3().fromBufferAttribute(normals, i).add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(end, n.x, n.y, n.z)
  }
  return shape
}

const loop = new T.TorusGeometry(.0236, .0025, 7, 40)
export function sack(seed: number) {
  const g = new T.Group()
  const ties = [0, 1, 2].map(i => {
    const ring = new T.Mesh(loop, twine)
    ring.rotation.x = Math.PI / 2
    ring.scale.y = depth
    ring.position.y = .118 + i * .0054
    return ring
  })
  g.add(new T.Mesh(cut(seed), cloth), ...ties)
  return { g, ties }
}
