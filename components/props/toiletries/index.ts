import * as T from 'three'
import { random, rod } from '../../../engine/objects'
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

/** A ribbed drinking glass of tea, standing on y = 0. */
export function teaGlass(fill = .65) {
  const g = new T.Group()
  const glass = new T.MeshPhysicalMaterial({ color: '#e4eee8', transparent: true, opacity: .24, roughness: .03, envMapIntensity: 1.4, side: T.DoubleSide, depthWrite: false })
  const tea = new T.MeshStandardMaterial({ color: '#7a3c0c', transparent: true, opacity: .94, roughness: .05 })
  const shell = turned(g, glass, [[0, 0], [.027, 0], [.029, .003], [.035, .09], [.0355, .0915], [.0343, .0925], [.033, .091], [.027, .012], [.022, .009], [0, .009]], 64)
  // Pressed flutes round the lower part.
  const at = shell.geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), radius = Math.hypot(at.getX(i), at.getZ(i))
    if (y < .06 && radius > .028 && Math.round(Math.atan2(at.getZ(i), at.getX(i)) / (Math.PI / 32)) % 4 === 0) at.setXYZ(i, at.getX(i) * .965, y, at.getZ(i) * .965)
  }
  shell.geometry.computeVertexNormals()
  const level = .0095 + .078 * fill, top = .0268 + (.0328 - .0268) * fill
  turned(g, tea, [[0, .0095], [.0267, .0125], [top, level], [0, level]], 48)
  const rim = new T.Mesh(new T.TorusGeometry(.0345, .0011, 6, 48), new T.MeshStandardMaterial({ color: '#dfe9e4', roughness: .05, metalness: .4 }))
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
  return g
}
