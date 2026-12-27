import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../engine/objects'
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

let sprayPrint: T.MeshStandardMaterial | undefined
function sprayLabel() {
  if (sprayPrint) return sprayPrint
  const map = canvasMap(768, 624, c => {
    const blue = c.createLinearGradient(0, 0, 0, 624)
    blue.addColorStop(0, '#163d8c')
    blue.addColorStop(1, '#2a62b4')
    c.fillStyle = blue
    c.fillRect(0, 0, 768, 624)
    c.fillStyle = '#d9c27a'
    for (const y of [22, 40, 560, 578]) c.fillRect(0, y, 768, 6)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // The front of the can, printed twice round so one face always shows.
    for (const x of [192, 576]) {
      c.strokeStyle = '#d7e6f0'
      c.lineWidth = 9
      c.beginPath()
      c.ellipse(x, 176, 96, 110, .32, 0, Math.PI * 2)
      c.stroke()
      // A profile of waved hair inside the oval.
      c.lineWidth = 5
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.moveTo(x - 62 + i * 9, 118 + i * 6)
        c.bezierCurveTo(x + 70 - i * 4, 80 + i * 18, x - 40 + i * 6, 190 + i * 12, x + 46 - i * 8, 250 + i * 3)
        c.stroke()
      }
      c.fillStyle = '#f4efdc'
      c.font = 'bold 116px "Noto Serif CJK TC", "KaiTi", serif'
      c.fillText('\u9aee \u81a0', x, 372)
      c.font = 'bold 44px Georgia, serif'
      c.fillText('HAIR SPRAY', x, 462)
      c.font = '30px Georgia, serif'
      c.fillStyle = '#d9c27a'
      c.fillText('NET 250 g', x, 522)
    }
    worn(c, 768, 624, 29)
  })
  sprayPrint = new T.MeshStandardMaterial({ map, roughness: .34, metalness: .25 })
  return sprayPrint
}

/** An aerosol of hair lacquer with a printed body, domed tin shoulder and nozzle. It stands on y = 0. */
export function hairSpray() {
  const g = new T.Group(), tin = shopFinish('tinplate', .26, .85, '#dcd8ca', .3)
  const button = new T.MeshStandardMaterial({ color: '#e9e2cd', roughness: .35 })
  turned(g, sprayLabel(), [[.041, .006], [.041, .214]])
  turned(g, tin, [[0, .004], [.036, .002], [.041, 0], [.043, .003], [.042, .007], [.041, .006]])
  turned(g, tin, [[.041, .214], [.043, .216], [.043, .22], [.0405, .222], [.036, .229], [.026, .235], [.016, .236], [.015, .24], [.006, .24]])
  turned(g, button, [[.006, .238], [.006, .246], [.011, .247], [.0115, .256], [.009, .259], [0, .259]], 20)
  const nozzle = new T.Mesh(new T.CylinderGeometry(.0022, .0022, .004, 8), tin)
  nozzle.rotation.x = Math.PI / 2
  nozzle.position.set(0, .253, .0118)
  g.add(nozzle)
  return g
}

/** A moulded water spray with a trigger head, the nozzle toward +Z. It stands on y = 0. */
export function sprayBottle(tint = '#77a84c') {
  const g = new T.Group(), plastic = shopFinish('mouldplastic', .26, 0, tint, .15)
  const head = shopFinish('mouldplastic', .34, 0, '#2e2c28', .15)
  const outline = new T.SplineCurve([[.046, 0], [.058, .008], [.063, .028], [.058, .05], [.044, .074], [.031, .102], [.025, .128], [.0235, .15], [.0235, .162]]
    .map(([r, y]) => new T.Vector2(r, y))).getPoints(48).map(p => [p.x, p.y])
  const shell = turned(g, plastic, [[0, .006], [.038, .004], ...outline, [.019, .168], [.019, .176], [0, .177]], 56)
  const uv = shell.geometry.attributes.uv, at = shell.geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, (at.getY(i) + Math.hypot(at.getX(i), at.getZ(i))) / .2)
  // Screw collar with its grip ribs.
  turned(g, head, [[.0215, .167], [.023, .17], [.023, .192], [.02, .196], [.012, .197], [0, .197]], 32)
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12
    rod(g, [Math.cos(a) * .023, .171, Math.sin(a) * .023], [Math.cos(a) * .023, .191, Math.sin(a) * .023], .0014, head, 5)
  }
  // Pump housing and trigger, drawn in side view and given a rounded thickness.
  const side = (points: number[][], width: number) => {
    const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(z, y)))
    const geometry = new T.ExtrudeGeometry(shape, { depth: width - .006, bevelSize: .0025, bevelThickness: .003, bevelSegments: 3 })
    geometry.translate(0, 0, -(width - .006) / 2)
    geometry.rotateY(-Math.PI / 2)
    g.add(new T.Mesh(geometry, head))
  }
  side([[-.012, .195], [.012, .195], [.015, .208], [.058, .215], [.058, .229], [.02, .236], [-.012, .233], [-.03, .222], [-.028, .212], [-.014, .208]], .024)
  side([[.024, .21], [.034, .21], [.033, .19], [.037, .17], [.049, .153], [.042, .15], [.029, .167], [.023, .19]], .012)
  const cap = shopFinish('mouldplastic', .34, 0, '#d8562c', .15)
  rod(g, [0, .222, .058], [0, .222, .07], .0105, cap, 16)
  rod(g, [0, .222, .07], [0, .222, .0715], .003, head, 10)
  return g
}

// Loose leaves as the water opens them: a heap on the bottom, a few adrift and a few still floating.
function teaLeaves(level: number) {
  const r = random(207), parts: T.BufferGeometry[] = []
  for (let i = 0; i < 46; i++) {
    const long = .0028 + r() * .0035, wide = long * (.3 + r() * .2)
    const leaf = new T.SphereGeometry(1, 6, 4).scale(long, .00045, wide)
    const at = leaf.attributes.position
    // Curled along its length.
    for (let k = 0; k < at.count; k++) at.setY(k, at.getY(k) + (at.getX(k) / long) ** 2 * .0011)
    const settled = i < 34, floating = i > 40
    const a = r() * 6.28, out = Math.sqrt(r()) * .0215
    const y = settled ? .0128 + r() * r() * .006 : floating ? level - .0006 : .02 + r() * (level - .028)
    leaf.rotateZ((r() - .5) * (settled || floating ? .3 : 2)).rotateY(r() * 6.28).translate(Math.cos(a) * out, y, Math.sin(a) * out)
    leaf.computeVertexNormals()
    parts.push(leaf)
  }
  const merged = mergeGeometries(parts)!
  parts.forEach(part => part.dispose())
  return new T.Mesh(merged, new T.MeshStandardMaterial({ color: '#181a08', roughness: .8, envMapIntensity: .4 }))
}

/** A fluted drinking glass of leaf tea, standing on y = 0. */
export function teaGlass(fill = .65) {
  const g = new T.Group()
  const glass = new T.MeshPhysicalMaterial({ color: '#8ea79a', transparent: true, opacity: .11, roughness: .02, envMapIntensity: 1.4, side: T.DoubleSide, depthWrite: false })
  // The wall is given points all the way up, or the flutes have nothing to press into.
  const wall = Array.from({ length: 15 }, (_, i) => [.029 + .006 * i / 14, .003 + .087 * i / 14])
  const profile = [[0, 0], [.027, 0], ...wall, [.0355, .0915], [.0343, .0925], [.033, .091], [.027, .012], [.022, .009], [0, .009]]
  const shell = turned(g, glass, profile, 96)
  shell.renderOrder = 1
  const at = shell.geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const j = i % profile.length, x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    if (j < 2 || j >= 2 + wall.length || y > .058) continue
    // Twelve shallow scoops with sharp ridges between them, running out under the lip.
    const scoop = Math.abs(Math.sin(Math.atan2(z, x) * 6))
    const press = 1 - .075 * scoop * Math.min(1, (.058 - y) / .012) * Math.min(1, y / .008)
    at.setXYZ(i, x * press, y, z * press)
  }
  shell.geometry.computeVertexNormals()
  // Tea just inside the wall, darker over the leaves and clearer to the top, climbing the glass at its edge.
  const inside = (y: number) => .027 + (y - .012) * .006 / .079 - .0028
  const level = .0095 + .078 * fill, top = inside(level)
  const tea = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .86, roughness: .08, envMapIntensity: .25, emissive: '#4a1c00', depthWrite: false })
  const liquid = turned(g, tea, [[0, .0096], [.0215, .0096], [inside(.015), .015], [inside(level * .55), level * .55], [top, level], [top + .0005, level + .0009], [top - .0012, level], [0, level]], 64)
  const where = liquid.geometry.attributes.position, deep = new T.Color('#6a2400'), pale = new T.Color('#c96a05'), mix = new T.Color()
  const tones: number[] = []
  for (let i = 0; i < where.count; i++) tones.push(...mix.copy(deep).lerp(pale, (where.getY(i) - .009) / (level - .009)).toArray())
  liquid.geometry.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  g.add(teaLeaves(level))
  // The brown line left where an earlier fill stood.
  const tide = new T.Mesh(new T.TorusGeometry(inside(level + .011) + .0022, .00035, 4, 64), new T.MeshStandardMaterial({ color: '#6b3d12', transparent: true, opacity: .3, roughness: .5 }))
  tide.rotation.x = Math.PI / 2
  tide.position.y = level + .011
  g.add(tide)
  const rim = new T.Mesh(new T.TorusGeometry(.0345, .0011, 6, 64), new T.MeshStandardMaterial({ color: '#dfe9e4', roughness: .05, metalness: .4 }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = .0915
  g.add(rim)
  return g
}

/** A small glazed saucer for the glass. It stands on y = 0; set the glass .004 up. */
export function saucer() {
  const g = new T.Group()
  turned(g, shopFinish('mouldplastic', .14, 0, '#e8e4d4', .1), [[0, .002], [.034, .002], [.036, 0], [.04, .001], [.056, .009], [.057, .011], [.054, .011], [.039, .0042], [0, .0038]], 48)
  const line = new T.Mesh(new T.TorusGeometry(.053, .0009, 6, 56), shopFinish('mouldplastic', .2, 0, '#2a4c8c', .1))
  line.rotation.x = Math.PI / 2
  line.position.y = .0105
  g.add(line)
  // Part of a dried ring in the well, where a wet glass has stood.
  const spill = new T.Mesh(new T.TorusGeometry(.0325, .00045, 4, 48, 4.4), new T.MeshStandardMaterial({ color: '#8a5a24', transparent: true, opacity: .26, roughness: .3 }))
  spill.rotation.x = Math.PI / 2
  spill.position.y = .0043
  g.add(spill)
  return g
}
