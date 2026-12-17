import { wallFinish } from '../../../../materials/wall-finish'
import * as T from 'three'
import { box, rod, glow, random } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { layout } from './layout'
import { styling } from './styling'
import { dryer, station } from './fittings'
import { chair, chairLeather } from './chair'

function frontageTile(width: number, height: number) {
  const rng = random(74)
  const pixelsPerMetre = 384
  const map = canvasMap(Math.round(width * pixelsPerMetre), Math.round(height * pixelsPerMetre), c => {
    c.scale(pixelsPerMetre, pixelsPerMetre)
    c.fillStyle = '#71675d'
    c.fillRect(0, 0, width, height)
    const pitch = .155
    for (let row = 0; row * pitch < height; row++) {
      for (let col = 0; col * pitch < width; col++) {
        const x = col * pitch + .002 + rng() * .003
        const y = row * pitch + .002 + rng() * .003
        const edge = pitch - .006
        const chip = .002 + rng() ** 4 * .012
        const tone = Math.round(201 + rng() * 24)
        const glaze = c.createLinearGradient(x, y, x + edge * .4, y + edge)
        glaze.addColorStop(0, `rgb(${tone + 10}, ${tone + 3}, ${tone - 4})`)
        glaze.addColorStop(.18, `rgb(${tone + 4}, ${tone}, ${tone - 6})`)
        glaze.addColorStop(1, `rgb(${tone - 8}, ${tone - 12}, ${tone - 16})`)
        c.fillStyle = glaze
        c.beginPath()
        c.moveTo(x + chip, y)
        c.lineTo(x + edge - .003, y + .001)
        c.lineTo(x + edge, y + .006)
        c.lineTo(x + edge - .001, y + edge - chip)
        c.lineTo(x + edge - chip, y + edge)
        c.lineTo(x + .004, y + edge - .001)
        c.lineTo(x, y + edge - .005)
        c.lineTo(x + .001, y + chip * .65)
        c.closePath()
        c.fill()
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, height)
    shade.addColorStop(0, 'rgba(66,39,25,.35)')
    shade.addColorStop(.13, 'rgba(66,39,25,0)')
    shade.addColorStop(.72, 'rgba(61,49,39,0)')
    shade.addColorStop(1, 'rgba(61,49,39,.43)')
    c.fillStyle = shade
    c.fillRect(0, 0, width, height)
  })
  return new T.MeshStandardMaterial({ map, roughness: .48 })
}

export function hairdresser() {
  const g = new T.Group()
  const { depth, width, ceiling, entryStart, entryEnd } = layout
  const wall = wallFinish('paint', 41, '#e3c387', .26),
    tile = wallFinish('ceramic', 74, '#e3dbd4', .19),
    steel = aged('#78634a')
  const span = width + 0.44
  box(g, [-depth / 2, -0.055, 0], [depth, 0.11, span], tile)
  box(g, [-depth / 2, ceiling + 0.095, 0], [depth, 0.19, span], wall)
  box(g, [-0.084, (3.4 + ceiling + 0.19) / 2, 0], [0.168, 3.4 - ceiling - 0.19, span], wall)
  box(g, [-depth - 0.08, ceiling / 2, 0], [0.16, ceiling, span], wall)
  for (const s of [-1, 1]) {
    const z = s * (width / 2 + 0.11)
    box(g, [-depth / 2, 0.455, z], [depth, 0.91, 0.22], tile)
    box(g, [-depth / 2, (ceiling + 0.91) / 2, z], [depth, ceiling - 0.91, 0.22], wall)
  }
  const half = width / 2
  const frontWidth = half + entryStart
  const front = box(g, [-0.045, 0.45, (entryStart - half) / 2], [0.09, 0.9, frontWidth], frontageTile(frontWidth, .9))
  const uvs = front.geometry.getAttribute('uv')
  const normals = front.geometry.getAttribute('normal')
  for (let i = 0; i < uvs.count; i++) {
    if (normals.getX(i) === 0 && normals.getZ(i) !== 0) uvs.setX(i, uvs.getX(i) * .09 / frontWidth)
  }
  box(g, [-0.045, 0.929, (entryStart - half) / 2], [0.142, 0.058, half + entryStart], steel)
  const pier = (half + entryEnd) / 2
  box(g, [-0.045, .455, pier], [.09, .91, half - entryEnd], tile)
  box(g, [-0.045, (ceiling + .91) / 2, pier], [.09, ceiling - .91, half - entryEnd], wall)
  for (const z of [entryStart, entryEnd]) box(g, [0, 1.12, z], [0.12, 2.24, 0.055], steel)
  box(g, [0, 2.27, 0], [0.159, 0.06, width], steel)
  box(g, [-depth + 0.025, 1.43, 0], [0.05, 1.046, 3.22], steel)
  box(g, [-depth + 0.055, 1.43, 0], [0.01, 0.986, 3.16], '#68726c')
  box(g, [-1.84, 2.365, .335], [.085, .055, 2.19], steel)
  for (const z of [-.69, 1.36])
    rod(g, [-1.84, 2.385, z], [-1.84, ceiling, z], .009, steel)
  rod(g, [-1.84, 2.31, -0.73], [-1.84, 2.31, 1.4], 0.024, glow('#fff2c4', 2))
  station(g)
  dryer(g)
  styling(g)
  const leather = chairLeather()
  for (const z of layout.seats) chair(g, layout.chairX, z, leather)
  return g
}
