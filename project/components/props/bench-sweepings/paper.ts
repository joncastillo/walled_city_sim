import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Scraps of paper off a repairer's floor, on one shared sheet of four kinds: a ruled slip, newsprint, brown
// wrapping and thin white paper. The marks are unreadable strokes, so no name or number is claimed.
let material: T.Material | undefined
export function paperMaterial() {
  return material ??= new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, flatShading: true, map: canvasMap(512, 512, c => {
    const r = random(8803)
    for (const [kind, tone] of ['#a99c7c', '#9d9580', '#806238', '#b0aa99'].entries()) {
      c.save()
      c.translate(kind % 2 * 256, (kind >> 1) * 256)
      c.beginPath(); c.rect(0, 0, 256, 256); c.clip()
      c.fillStyle = tone
      c.fillRect(0, 0, 256, 256)
      if (kind === 0) {
        c.fillStyle = 'rgba(70,88,110,.45)'
        for (let y = 34; y < 256; y += 30) c.fillRect(0, y, 256, 2)
        c.fillStyle = 'rgba(150,40,30,.5)'
        c.fillRect(46, 0, 3, 256)
        // A few lines of quick ballpoint, run together and uneven in length.
        c.strokeStyle = 'rgba(24,28,52,.6)'
        c.lineWidth = 1.8
        for (let y = 56; y < 200; y += 30) {
          const end = 90 + r() * 140
          for (let x = 58 + r() * 14; x < end; x += 9 + r() * 14) {
            c.beginPath()
            c.moveTo(x, y - r() * 8)
            for (let k = 0; k < 3; k++) c.quadraticCurveTo(x + r() * 14, y - r() * 18, x + r() * 12, y - r() * 6)
            c.stroke()
          }
        }
      } else if (kind === 1) {
        for (let column = 6; column < 256; column += 64) for (let y = 8; y < 256; y += 9) {
          c.fillStyle = `rgba(30,27,22,${.3 + r() * .4})`
          for (let x = column; x < column + 54; x += 6) if (r() < .86) c.fillRect(x, y, 4.5, 4.5)
        }
      }
      // Foxing, damp and the grey prints of shoes.
      for (let i = 0; i < 90; i++) {
        const x = r() * 256, y = r() * 256, size = 3 + r() * r() * 46
        const soft = c.createRadialGradient(x, y, 0, x, y, size)
        soft.addColorStop(0, `rgba(52,38,22,${.08 + r() * .24})`)
        soft.addColorStop(1, 'rgba(52,38,22,0)')
        c.fillStyle = soft
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      for (let i = 0; i < 1400; i++) {
        c.fillStyle = `rgba(30,22,12,${r() * .35})`
        c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1)
      }
      c.restore()
    }
  }) })
}

// One torn scrap, wide x deep, lying just above y = 0 with its own creases and one corner lifting.
export function paperScrap(wide: number, deep: number, kind: number, r: () => number) {
  const sheet = new T.PlaneGeometry(wide, deep, 9, 7).rotateX(-Math.PI / 2)
  const at = sheet.attributes.position, uv = sheet.attributes.uv
  const fold = r() * 3.1, other = fold + 1 + r(), shift = (r() - .5) * .3, lift = r() * .006
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / wide, v = at.getZ(i) / deep
    const edge = Math.abs(u) > .49 || Math.abs(v) > .49
    // A torn edge wanders in and out; the inside stays whole.
    const torn = edge ? .84 + r() * .18 : 1
    const crease = Math.max(0, .1 - Math.abs(u * Math.cos(fold) + v * Math.sin(fold) + shift)) * .022 +
      Math.max(0, .07 - Math.abs(u * Math.cos(other) + v * Math.sin(other))) * .016
    at.setXYZ(i, u * wide * torn, crease + Math.max(0, u + v - .45) ** 2 * lift * 6 + r() * .00035, v * deep * torn)
    uv.setXY(i, (kind % 2 + .08 + (u + .5) * .84) / 2, (1 - (kind >> 1) + .08 + (.5 - v) * .84) / 2)
  }
  sheet.computeVertexNormals()
  return sheet
}
