import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { teaPaper } from '../../../../components/retail/tea-brick'
import { canvasMap } from '../../../../materials/canvas-map'

// Inferred tears clustered by the opened brick. Metres, yaw and lift of the loose end.
// Stay inside the clear patch left by the neighbouring shrimp spill.
const scraps = [
  [2.855, .578, .046, .018, .31, .006],
  [2.895, .59, .018, .009, -.42, .002],
  [2.79, .58, .027, .012, -.83, .004],
  [2.817, .593, .011, .006, .24, .001],
  [2.615, .572, .035, .012, .56, .003],
  [2.56, .591, .016, .008, -.3, .002],
]

export function teaFloor(group: T.Group, feet: number[]) {
  const paper = teaPaper(), r = random(3371)
  paper.vertexColors = true
  const segments = 10
  const pieces = scraps.map(([x, z, length, width, yaw, lift]) => {
    const strip = new T.PlaneGeometry(length, width, segments, 2)
    const { position, uv } = strip.attributes
    const colors: number[] = []
    const u = r() * .6, v = r() * .8, tone = .65 + r() * .32
    // Leave a low spine and curl one lip. The torn fibres catch more light.
    for (let i = 0; i < position.count; i++) {
      const along = uv.getX(i), across = uv.getY(i) * 2 - 1
      const tear = across ? r() : 0
      const taper = 1 - .46 * along ** 3 - .32 * tear
      const curl = lift * along ** 3 * (1 + .45 * across)
      position.setXYZ(i, position.getX(i), position.getY(i) * taper, .00055 + curl + .001 * tear)
      uv.setXY(i, u + position.getX(i) / .15 + .16, v + position.getY(i) / .1 + .1)
      colors.push(tone + .34 * tear, tone + .29 * tear, tone + .22 * tear)
    }
    strip.rotateX(-Math.PI / 2).rotateY(yaw)
    strip.computeVertexNormals()
    strip.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const scrap = new T.Mesh(strip, paper)
    scrap.position.set(x, 0, z)
    group.add(scrap)
    return scrap
  })

  // One millimetre per pixel. Use the same outline for the paper and its shadow.
  const map = canvasMap(600, 240, c => {
    c.translate(-2390, -380)
    c.fillStyle = '#130e09'
    c.globalAlpha = .45
    c.filter = 'blur(12px)'
    c.fillRect(2430, 426, 520, 148)
    c.globalAlpha = .74
    c.filter = 'blur(4px)'
    for (const x of feet) c.fillRect(x * 1000 - 12.5, 425, 25, 150)

    c.filter = 'blur(1.4px)'
    c.globalAlpha = .54
    for (const { geometry, position: { x, z } } of pieces) {
      const { position } = geometry.attributes
      const last = position.count - 1
      const outline = (i: number) => c.lineTo((x + position.getX(i)) * 1000, (z + position.getZ(i)) * 1000)
      c.beginPath()
      for (let i = 0; i <= segments; i++) outline(i)
      for (let i = last; i >= last - segments; i--) outline(i)
      c.closePath()
      c.fill()
    }
  })
  const shade = new T.Mesh(new T.PlaneGeometry(.6, .24), new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }))
  shade.rotation.x = -Math.PI / 2
  shade.position.set(2.69, .0002, .5)
  shade.userData.contact = true
  shade.userData.excludeFromBake = true
  group.add(shade)
}
