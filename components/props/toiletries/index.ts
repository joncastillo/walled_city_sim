import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { shopFinish } from '../../../materials/shop-finish'

/** A lathed shell from [radius, height] pairs. */
export function turned(group: T.Group, material: T.Material, profile: number[][], sides = 40) {
  const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), material)
  group.add(mesh)
  return mesh
}

/** Handling grime, scuffs and fly specks over printed paper. */
export function worn(c: CanvasRenderingContext2D, width: number, height: number, seed: number) {
  const r = random(seed)
  for (let i = 0; i < 60; i++) {
    const x = r() * width, y = r() * height, size = 6 + r() * r() * height * .4
    const stain = c.createRadialGradient(x, y, 0, x, y, size)
    stain.addColorStop(0, i % 3 ? 'rgba(96,62,20,.16)' : 'rgba(255,250,232,.18)')
    stain.addColorStop(1, 'rgba(96,62,20,0)')
    c.fillStyle = stain
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  for (let i = 0; i < width * height / 90; i++) {
    c.fillStyle = i % 3 ? 'rgba(40,26,10,.14)' : 'rgba(255,248,224,.2)'
    c.fillRect(r() * width, r() * height, r() < .03 ? 9 : 1.4, 1.4)
  }
}

let creamLabel: T.MeshStandardMaterial | undefined
function hairCreamLabel() {
  if (creamLabel) return creamLabel
  const map = canvasMap(1024, 176, c => {
    c.fillStyle = '#e9b62c'
    c.fillRect(0, 0, 1024, 176)
    c.fillStyle = '#23503c'
    c.fillRect(0, 118, 1024, 40)
    c.fillStyle = '#f3e7c4'
    c.fillRect(0, 12, 1024, 5)
    c.fillRect(0, 110, 1024, 4)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const x of [256, 768]) {
      c.fillStyle = '#f7ecca'
      c.beginPath()
      c.ellipse(x, 64, 108, 44, 0, 0, Math.PI * 2)
      c.fill()
      c.strokeStyle = '#a4261c'
      c.lineWidth = 4
      c.stroke()
      c.fillStyle = '#a4261c'
      c.font = 'bold 54px "Noto Serif CJK TC", "KaiTi", serif'
      c.fillText('\u9aee \u4e73', x, 67)
      c.fillStyle = '#f3e7c4'
      c.font = 'bold 24px Georgia, serif'
      c.fillText('HAIR CREAM', x, 139)
    }
    c.fillStyle = '#7c2016'
    c.font = 'bold 26px "Noto Serif CJK TC", "KaiTi", serif'
    for (const x of [0, 512, 1024]) {
      c.fillText('\u9999\u6e2f', x, 46)
      c.fillText('\u88fd\u9020', x, 82)
    }
    worn(c, 1024, 176, 61)
  })
  creamLabel = new T.MeshStandardMaterial({ map, roughness: .42 })
  return creamLabel
}

/** A milk glass jar of hair cream with a paper band and a knurled tin screw lid, standing on y = 0. */
export function creamJar() {
  const g = new T.Group()
  const glass = shopFinish('mugenamel', .16, 0, '#f0ead6', .1).clone()
  // Only the white of the glaze is wanted, not the enamel mug's printed flower.
  glass.map = glass.bumpMap = null
  glass.color.set('#e4dfcc')
  const tin = shopFinish('tinplate', .32, .75, '#d8d2bc', .5)
  turned(g, glass, [[0, 0], [.047, 0], [.054, .004], [.055, .012]])
  turned(g, hairCreamLabel(), [[.0553, .012], [.0553, .068]])
  turned(g, glass, [[.055, .068], [.0535, .074], [.05, .077]])
  const lid = turned(g, tin, [[.05, .077], [.0565, .078], [.0565, .096], [.054, .099], [.046, .1], [.044, .098], [0, .0985]], 120)
  const p = lid.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const radius = Math.hypot(p.getX(i), p.getZ(i))
    if (radius > .056 && Math.floor(i / 7) % 2) { p.setX(i, p.getX(i) * .975); p.setZ(i, p.getZ(i) * .975) }
  }
  lid.geometry.computeVertexNormals()
  // Project the print of the tin straight down, so the top has no wedge shaped seam.
  const uv = lid.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) * 6 + .5, p.getZ(i) * 6 + .5 + p.getY(i))
  return g
}
