import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/surfaces'

// The wet the washstand leaves: splashes on the tiles, water standing under the trap and drops hung from the rim.

type Paint = CanvasRenderingContext2D
const S = 512

// A closed ragged outline. Water and damp end in a broken but sharp edge, not a soft glow.
function outline(r: () => number, x: number, y: number, rx: number, ry: number, ragged: number) {
  const waves = [2, 3, 5, 9, 17, 29].map((n, i) => [n, r() * 7, ragged / (1 + i * .55)])
  const path = new Path2D()
  for (let i = 0; i < 200; i++) {
    const a = i / 200 * Math.PI * 2
    const d = 1 + waves.reduce((sum, [n, phase, size]) => sum + Math.sin(a * n + phase) * size, 0)
    path.lineTo(x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d)
  }
  path.closePath()
  return path
}
function fill(c: Paint, path: Path2D, style: string) {
  c.fillStyle = style
  c.fill(path)
}
function spot(c: Paint, x: number, y: number, rx: number, ry: number, style: string) {
  c.fillStyle = style
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, 7)
  c.fill()
}

function material(map: T.Texture, settings: T.MeshStandardMaterialParameters) {
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, ...settings })
}

// The top of the picture is under the rim: dirty splashes, a ragged damp patch with its tide mark, and thin trails.
function tiles() {
  const map = canvasMap(S, S, c => {
    const r = random(23)
    for (const [wide, deep, alpha] of [[.43, .48, .13], [.34, .36, .12], [.22, .22, .12]]) {
      const patch = outline(r, S * .5, S * .2, S * wide, S * deep, .11)
      fill(c, patch, `rgba(46,42,26,${alpha})`)
      c.strokeStyle = 'rgba(88,74,42,.2)'
      c.lineWidth = 2
      c.stroke(patch)
    }
    c.lineCap = 'round'
    for (let i = 0; i < 24; i++) {
      let x = S * (.12 + r() * .76), y = S * (.04 + r() * .2)
      const long = S * (.14 + r() ** 2 * .55), wide = 1.5 + r() * 4
      for (let j = 0; j < 10; j++) {
        c.strokeStyle = `rgba(62,52,30,${.3 * (1 - j / 11)})`
        c.lineWidth = wide * (1 - j / 16)
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x += (r() - .5) * 5, y += long / 10)
        c.stroke()
      }
    }
    for (let i = 0; i < 520; i++) {
      const x = S * (.5 + (r() - .5) * .86), y = S * (.04 + r() ** 1.7 * .62), size = .6 + r() ** 3 * 4
      spot(c, x, y, size, size * (1 + r()), i % 5 ? 'rgba(54,46,28,.34)' : 'rgba(214,208,188,.3)')
    }
    // Moss takes hold where the splashes never dry.
    for (let i = 0; i < 700; i++) spot(c, S * (.5 + (r() - .5) * .7 * r()), S * (.66 - r() ** 2 * .2), .8 + r() * 2.6, .8 + r() * 2, 'rgba(50,62,30,.22)')
  })
  return material(map, { roughness: .55 })
}

// Water standing on the paving: a damp margin that is matt, and pools in the middle that mirror.
function puddle() {
  // The same ragged shapes go into the colour and into the gloss.
  const shapes = () => {
    const r = random(31)
    const margin = outline(r, S * .5, S * .5, S * .34, S * .35, .12)
    const pools = [outline(r, S * .52, S * .48, S * .19, S * .23, .15), outline(r, S * .34, S * .63, S * .1, S * .07, .2),
      outline(r, S * .64, S * .72, S * .055, S * .06, .16)]
    const splashes = Array.from({ length: 190 }, () => {
      const a = r() * 7, d = S * (.27 + r() * .2)
      return [S * .5 + Math.cos(a) * d, S * .5 + Math.sin(a) * d, .8 + r() ** 3 * 5] as const
    })
    return { margin, pools, splashes }
  }
  const map = canvasMap(S, S, c => {
    const { margin, pools, splashes } = shapes()
    fill(c, margin, 'rgba(34,32,24,.26)')
    c.strokeStyle = 'rgba(112,100,70,.3)'
    c.lineWidth = 3
    c.stroke(margin)
    for (const pool of pools) {
      fill(c, pool, 'rgba(22,26,22,.38)')
      c.strokeStyle = 'rgba(196,196,176,.24)'
      c.lineWidth = 1.5
      c.stroke(pool)
    }
    for (const [x, y, size] of splashes) spot(c, x, y, size, size, 'rgba(28,28,20,.34)')
    // Suds, grit and a few black hairs left by the last wash.
    const r = random(37)
    for (let i = 0; i < 260; i++) spot(c, S * (.5 + (r() - .5) * .44), S * (.5 + (r() - .5) * .5), .5 + r() * 1.8, .5 + r() * 1.5, i % 4 ? 'rgba(92,82,52,.5)' : 'rgba(226,228,214,.45)')
  })
  const gloss = canvasMap(S, S, c => {
    const { margin, pools, splashes } = shapes()
    c.fillStyle = 'rgb(0,230,0)'
    c.fillRect(0, 0, S, S)
    fill(c, margin, 'rgb(0,128,0)')
    for (const pool of pools) fill(c, pool, 'rgb(0,10,0)')
    for (const [x, y, size] of splashes) spot(c, x, y, size, size, 'rgb(0,30,0)')
  })
  gloss.colorSpace = T.NoColorSpace
  return material(map, { roughnessMap: gloss, roughness: 1 })
}

export function washstandWet(g: T.Group, wall: number) {
  // Narrow enough to pass between the stand's wall plates.
  const splash = new T.Mesh(new T.PlaneGeometry(.56, .5), tiles())
  splash.rotation.y = -Math.PI / 2
  splash.position.set(wall - .002, .55, 3.52)
  g.add(splash)
  // Kept between the foot plates of the stand.
  const pool = new T.Mesh(new T.PlaneGeometry(.56, .5), puddle())
  pool.rotation.x = -Math.PI / 2
  pool.position.set(1.19, .004, 3.52)
  g.add(pool)
  // Drops gathered on the underside of the rolled rim, along the lane front.
  const water = new T.MeshStandardMaterial({ color: '#c4d0cc', roughness: .03, metalness: .1, transparent: true, opacity: .55, depthWrite: false })
  const bead = new T.SphereGeometry(.0042, 10, 8)
  for (const [z, size] of [[3.33, .8], [3.47, 1.15], [3.515, .65], [3.66, 1]]) {
    const drop = new T.Mesh(bead, water)
    drop.scale.set(size, size * 1.35, size)
    drop.position.set(1.24 - .2375, .764 - size * .001, z)
    g.add(drop)
  }
}
