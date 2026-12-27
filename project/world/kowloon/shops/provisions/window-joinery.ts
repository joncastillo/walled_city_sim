import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { stoneFinish } from '../../../../components/props/worn-stone'

// The made parts of the provisions window: a worn sill nosing on its mortar bed and iron brackets, flats that hold
// the bars, the timber sash behind them and years of dirt on the tiles below. In the front's frame, street toward -X.
// Construction and wear are inferred. Keung's baked light counts the room's boxes (engine/lighting/surface-bake.ts),
// so anything large added here is either not a box or is left out of the bake.

// The sill's nosing runs along z between these.
const from = 1.1452, to = 2.3848

export function windowJoinery(g: T.Group) {
  nosing(g)
  bedding(g)
  brackets(g)
  barFlats(g)
  sash(g)
  wallDirt(g)
}

// Rounded front edge over the sill slab, with a drip lip below and knocks along it.
function nosing(g: T.Group) {
  const r = random(2207)
  const profile = [[1.354, .8065], [1.346, .8065], [1.341, .809], [1.338, .816], [1.338, .836], [1.341, .844], [1.347, .8475], [1.354, .8475]]
  const shape = new T.Shape(profile.map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ExtrudeGeometry(shape, { depth: to - from, steps: 96, bevelEnabled: false })
  geometry.translate(0, 0, from)
  const at = geometry.attributes.position, uv = geometry.attributes.uv
  const knocks = Array.from({ length: 7 }, () => [from + r() * (to - from), .012 + r() * .03, .002 + r() * .004])
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    if (x < 1.344) for (const [where, wide, deep] of knocks)
      at.setX(i, at.getX(i) + Math.max(0, 1 - Math.abs(z - where) / wide) * deep * (y > .826 ? 1 : .3))
    uv.setXY(i, (z - from) / (to - from), (y - .8065) / .041)
  }
  geometry.computeVertexNormals()

  const paintwork = canvasMap(1024, 64, c => {
    c.fillStyle = '#526758'
    c.fillRect(0, 0, 1024, 64)
    // Picture top is the sill's top edge, rubbed pale by hands and baskets; dirt gathers under the lip.
    const shade = c.createLinearGradient(0, 0, 0, 64)
    shade.addColorStop(0, '#c9c3a060'); shade.addColorStop(.25, '#c9c3a000'); shade.addColorStop(.6, '#1a160e00'); shade.addColorStop(1, '#1a160ec0')
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 64)
    const blot = (x: number, y: number, size: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, far = size * (.5 + r() * .8)
        c.lineTo(x + Math.cos(a) * far * 1.8, y + Math.sin(a) * far)
      }
      c.fill()
    }
    // Chips down through pale primer to rusted iron, most of them on the top edge and by the counter end.
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = r() ** 2 * 64, size = 1.5 + r() ** 3 * 11
      blot(x, y, size * 1.35, '#a9a58c')
      blot(x, y, size, i % 3 ? '#5a3320' : '#2e2219')
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = i % 3 ? '#14110a55' : '#ddd6b845'
      c.fillRect(r() * 1024, r() * 64, 1 + r() * 2.5, 1 + r())
    }
  })
  g.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ map: paintwork, bumpMap: paintwork, bumpScale: .6, roughness: .62, metalness: .1 })))
}

// The mortar the sill was bedded on, squeezed out unevenly and broken off short of the two brackets.
function bedding(g: T.Group) {
  const r = random(881), mortar = stoneFinish('#8d877a', .94)
  for (const [a, b] of [[1.178, 1.29], [1.31, 2.21], [2.23, 2.36]]) {
    const geometry = new T.BoxGeometry(.044, .03, b - a, 3, 2, Math.ceil((b - a) / .02))
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    // One drop per place along the run, so the box's separate faces stay joined.
    const drops = new Map<number, number>()
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i), key = Math.round(z * 1000)
      if (!drops.has(key)) drops.set(key, r() * .013)
      if (y < -.014) at.setY(i, y + drops.get(key)!)
      // Sloped back to the tile: full depth under the sill, thin at the foot.
      at.setX(i, .022 - (.022 - x) * (1 - (.015 - y) * 22))
      uv.setXY(i, (z + a) / .3, (y + x) / .3)
    }
    geometry.computeVertexNormals()
    const bed = new T.Mesh(geometry, mortar)
    bed.position.set(1.4775, .7928, (a + b) / 2)
    g.add(bed)
  }
}

// Two flat iron brackets take the sill's overhang.
function brackets(g: T.Group) {
  const iron = aged('#3f443c'), rust = aged('#6d4a30')
  for (const z of [1.3, 2.22]) {
    box(g, [1.4407, .804, z], [.111, .006, .016], iron)
    box(g, [1.49335, .7393, z], [.0057, .123, .016], iron)
    rod(g, [1.392, .802, z], [1.492, .702, z], .0042, iron, 8)
    for (const y of [.692, .76]) rod(g, [1.491, y, z], [1.4868, y, z], .0055, rust, 8)
  }
}

// The bars pass through two flats with a swollen eye at each, screwed back to the frame, and sit in rusted feet.
function barFlats(g: T.Group) {
  const frame = aged('#526758'), rust = aged('#6d4a30')
  for (const y of [1.25, 1.88]) {
    box(g, [1.391, y, 1.769], [.012, .022, 1.186], frame)
    for (let j = 0; j < 7; j++) rod(g, [1.391, y - .016, 1.194 + j * .19], [1.391, y + .016, 1.194 + j * .19], .0145, frame, 12)
    for (const [end, out] of [[1.176, -1], [2.362, 1]]) {
      box(g, [1.406, y, end - out * .006], [.018, .018, .012], frame)
      box(g, [1.417, y, end + out * .016], [.0046, .04, .056], frame)
      rod(g, [1.4147, y, end + out * .026], [1.4118, y, end + out * .026], .006, rust, 8)
    }
  }
  for (let j = 0; j < 7; j++) {
    const foot = new T.Mesh(new T.CylinderGeometry(.0122, .0145, .008, 14), rust)
    foot.position.set(1.391, .8522, 1.194 + j * .19)
    g.add(foot)
  }
}

// A thin painted timber sash holds the glass: two lights and a top rail.
function sash(g: T.Group) {
  const paintwork = new T.MeshStandardMaterial({ color: '#6b5a42', roughness: .7 })
  const part = (y0: number, y1: number, z0: number, z1: number) => {
    box(g, [1.49975, (y0 + y1) / 2, (z0 + z1) / 2], [.0035, y1 - y0, z1 - z0], paintwork).userData.excludeFromBake = true
  }
  for (const [a, b] of [[1.1755, 1.204], [1.75, 1.78], [2.334, 2.3625]]) part(.8485, 2.2985, a, b)
  for (const [a, b] of [[1.2043, 1.7497], [1.7803, 2.3337]]) {
    part(.8485, .876, a, b)
    part(1.858, 1.884, a, b)
    part(2.27, 2.2985, a, b)
  }
}

// Under the sill: a shadow line of soot, drips off the lip's low points, rust below the brackets and the grey
// splash thrown up from the lane floor.
function wallDirt(g: T.Group) {
  const wide = 1.184, high = .762, y0 = .014, z0 = 1.177
  const r = random(5519)
  const map = canvasMap(1024, 660, c => {
    const px = (z: number) => (z - z0) / wide * 1024
    const blot = (x: number, y: number, size: number, tone: string, alpha: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, size)
      soft.addColorStop(0, `rgba(${tone},${alpha})`)
      soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    // A drip wanders, swells where it pooled and thins away.
    const drip = (x: number, top: number, long: number, size: number, tone: string, alpha: number) => {
      for (let d = 0; d < long; d += size * .45) {
        const left = 1 - d / long
        x += (r() - .5) * size * .35
        blot(x, top + d, size * (.45 + .55 * left) * (.8 + r() * .4), tone, alpha * (.3 + .7 * left))
      }
      blot(x, top + long, size * .8, tone, alpha * .45)
    }
    const soot = c.createLinearGradient(0, 0, 0, 110)
    soot.addColorStop(0, 'rgba(30,24,16,.62)')
    soot.addColorStop(1, 'rgba(30,24,16,0)')
    c.fillStyle = soot
    c.fillRect(0, 0, 1024, 110)
    for (let i = 0; i < 38; i++) drip(r() * 1024, r() * 24, 40 + r() ** 2.2 * 420, 3 + r() * 8, i % 5 ? '48,38,24' : '120,104,74', .2 + r() * .25)
    for (const z of [1.3, 2.22]) {
      for (let i = 0; i < 4; i++) drip(px(z) + (r() - .5) * 18, 105 + r() * 20, 90 + r() * 230, 3 + r() * 5, '116,58,22', .5)
      blot(px(z), 75, 34, '105,55,24', .5)
    }
    // Splash and mop water from the lane: thickest at the foot, with a ragged tide line.
    const foot = c.createLinearGradient(0, 660, 0, 450)
    foot.addColorStop(0, 'rgba(34,30,20,.8)')
    foot.addColorStop(.45, 'rgba(58,50,32,.36)')
    foot.addColorStop(1, 'rgba(58,50,32,0)')
    c.fillStyle = foot
    c.fillRect(0, 450, 1024, 210)
    for (let i = 0; i < 1500; i++) {
      const up = r() ** 2.4
      blot(r() * 1024, 660 - up * 260, 1.5 + r() * 4 * (1 - up), '36,30,20', .3 + r() * .4)
    }
    for (let i = 0; i < 46; i++) blot(r() * 1024, 585 + r() * 75, 14 + r() * 42, i % 4 ? '40,34,20' : '52,62,38', .25 + r() * .25)
    // Hand and trouser grease where people lean, and fine grit all over.
    for (let i = 0; i < 16; i++) blot(px(1.5) + (r() - .5) * 260, 150 + r() * 190, 20 + r() * 50, '62,48,30', .08 + r() * .09)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = 'rgba(32,26,16,' + (.12 + r() * .3) + ')'
      c.fillRect(r() * 1024, r() * 660, 1 + r() * 1.6, 1 + r() * 1.6)
    }
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(wide, high), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }))
  sheet.position.set(1.4965, y0 + high / 2, z0 + wide / 2)
  sheet.rotation.y = -Math.PI / 2
  sheet.userData.excludeFromBake = true
  g.add(sheet)
}
