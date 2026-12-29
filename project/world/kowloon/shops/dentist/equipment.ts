import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A half metre of yellowed paint. Use the same marks for colour and gloss so
// a scratch breaks the reflection as the walker moves past the unit.
function enamel(roughness: boolean) {
  const map = canvasMap(512, 512, c => {
    const r = random(1719)
    c.fillStyle = roughness ? '#505050' : '#d9cfae'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 95; i++) {
      const x = r() * 512, y = r() * 512, radius = 8 + 65 * r() ** 2
      const tone = roughness ? '#bcbcbc' : i % 3 ? '#856636' : '#fff8ea'
      c.globalAlpha = .05 + r() * .14
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        const u = x + dx, v = y + dy
        if (u < -radius || u > 512 + radius || v < -radius || v > 512 + radius) continue
        const fade = c.createRadialGradient(u, v, 0, u, v, radius)
        fade.addColorStop(0, tone)
        fade.addColorStop(1, tone + '00')
        c.fillStyle = fade
        c.fillRect(u - radius, v - radius, 2 * radius, 2 * radius)
      }
    }
    // Small groups of parallel scuffs left by wiping, with occasional nicks.
    for (let i = 0; i < 54; i++) {
      c.save()
      c.translate(44 + r() * 424, 44 + r() * 424)
      c.rotate(r() * Math.PI)
      c.strokeStyle = roughness ? '#d8d8d8' : '#735638'
      for (let j = 0; j < 4; j++) {
        const nick = i % 5 === 0 && j === 0
        c.globalAlpha = nick ? .8 : roughness ? .42 : .16
        c.lineWidth = nick ? 1.8 : .65
        c.beginPath()
        c.moveTo(-r() * 6, j * 1.4)
        c.quadraticCurveTo(3, j * 1.4, nick ? 2 : 8 + r() * 30, j * 1.4 + r() * 3)
        c.stroke()
      }
      c.restore()
    }
  })
  if (roughness) map.colorSpace = T.NoColorSpace
  return map
}

// Work only on the remaining equipment after the imported chair is removed.
// Preserve the lens transmission and leave square tray edges sharp.
export function finishEquipment(room: T.Group) {
  const toRoom = room.matrixWorld.clone().invert()
  let paint: { map: T.Texture, roughnessMap: T.Texture } | undefined
  room.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const source = o.material
    if (!(source instanceof T.MeshStandardMaterial) || !/clinic_(enamel|lens)/.test(source.name)) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    // The helper groups points in .01 unit cells. Scale its working copy to
    // distinguish thin lips, then restore the exact original coordinates.
    const position = g.getAttribute('position')
    const working = new T.BufferGeometry().setAttribute('position', position.clone())
    working.scale(100, 100, 100)
    toCreasedNormals(working, Math.PI * .29)
    g.setAttribute('normal', working.getAttribute('normal'))
    o.geometry = g
    const finish = source.clone()
    finish.flatShading = false
    o.material = finish
    if (/clinic_lens/.test(source.name)) return

    paint ??= { map: enamel(false), roughnessMap: enamel(true) }
    finish.color.set(0xffffff)
    finish.map = paint.map
    finish.roughnessMap = paint.roughnessMap
    finish.roughness = 1
    finish.vertexColors = true
    const matrix = toRoom.clone().multiply(o.matrixWorld)
    const uv = new T.BufferAttribute(new Float32Array(position.count * 2), 2)
    const tint = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    const triangle = new T.Triangle(), points = [triangle.a, triangle.b, triangle.c], n = new T.Vector3()
    for (let i = 0; i < position.count; i += 3) {
      points.forEach((p, k) => p.fromBufferAttribute(position, i + k).applyMatrix4(matrix))
      triangle.getNormal(n)
      const side = Math.abs(n.x) > Math.abs(n.z)
      const horizontal = Math.abs(n.y) > Math.max(Math.abs(n.x), Math.abs(n.z))
      points.forEach((p, k) => {
        uv.setXY(i + k, 2 * (side && !horizontal ? p.z : p.x), 2 * (horizontal ? p.z : p.y))
        const dirt = 1 - T.MathUtils.smoothstep(p.y, 0, .15)
        tint.setXYZ(i + k, 1 - .28 * dirt, 1 - .34 * dirt, 1 - .41 * dirt)
      })
    }
    g.setAttribute('uv', uv)
    g.setAttribute('color', tint)
  })
}
