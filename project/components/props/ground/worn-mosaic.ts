import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears } from '.'

// A wet, blackened floor worn through to small square mosaic tiles. One flat sheet, so nothing lies on anything else:
// the grime, its ragged edge and the bare patches are all painted into the same maps. Tiles are 2 cm.
// x runs east and z south from the sheet's middle; patches are [x, z, half width, half length] in metres.
export type Patch = [number, number, number, number]
const TILE = .02

export function wornMosaic(wide: number, long: number, patches: Patch[], seed: number, scale = 768) {
  const w = Math.round(wide * scale), h = Math.round(long * scale), tile = TILE * scale
  // A ragged rim around a centre: how far out the edge is at each angle.
  const ragged = (r: () => number) => {
    const rim = Array.from({ length: 48 }, () => .72 + r() * .45)
    for (let pass = 0; pass < 2; pass++) rim.forEach((v, i) => rim[i] = (v * 2 + rim[(i + 47) % 48] + rim[(i + 1) % 48]) / 4)
    return (a: number) => rim[((Math.round(a / (Math.PI * 2) * 48) % 48) + 48) % 48]
  }
  const shapes = patches.map(([x, z, rx, rz], i) => ({ x: (x + wide / 2) * scale, y: (z + long / 2) * scale, rx: rx * scale, ry: rz * scale, edge: ragged(random(seed + 31 * i)) }))
  // Inside a patch by whole tiles, so its edge breaks along the grout as lifted tiles do.
  const bare = (x: number, y: number, chip = 0) => shapes.some(p => {
    const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry
    return Math.hypot(dx, dy) + chip < p.edge(Math.atan2(dy, dx))
  })
  const colour = document.createElement('canvas'), rough = document.createElement('canvas')
  colour.width = rough.width = w
  colour.height = rough.height = h
  const c = colour.getContext('2d')!, q = rough.getContext('2d')!, r = random(seed)
  // Black wet grime: nearly flat black, mottled with brown silt, mirror smooth where water stands.
  c.fillStyle = '#0d0c0a'; c.fillRect(0, 0, w, h)
  q.fillStyle = '#5c5c5c'; q.fillRect(0, 0, w, h)
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, reach = 10 + r() ** 2 * w * .11, wet = i % 3 === 0
    for (const [ctx, inner, outer] of [[c, wet ? '#02030399' : ['#2a241a66', '#3a342a44'][i % 2], '#0d0c0a00'], [q, wet ? '#1c1c1ccc' : '#8a8a8a66', '#60606000']] as const) {
      const fade = ctx.createRadialGradient(x, y, 0, x, y, reach)
      fade.addColorStop(0, inner); fade.addColorStop(1, outer)
      ctx.fillStyle = fade; ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  }
  // The tiles, row by row. Each bare one has its own tone; grout is black with dirt.
  for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) {
    const ghost = r(), here = bare(x + tile / 2, y + tile / 2, (r() - .5) * .34)
    if (!here) {
      // Under the grime a few tiles still ghost through.
      if (ghost < .16 && bare(x + tile * 4, y - tile * 3) || ghost < .018) { c.fillStyle = `rgba(150,146,130,${.1 + r() * .2})`; c.fillRect(x + 1.5, y + 1.5, tile - 3, tile - 3) }
      continue
    }
    c.fillStyle = '#211e18'; c.fillRect(x, y, tile + .5, tile + .5)
    const tone = 174 + Math.round((r() - .5) * 62), lost = r()
    if (lost > .035) {
      c.fillStyle = `rgb(${tone},${tone - 3},${tone - 15})`
      c.fillRect(x + 1.3, y + 1.3, tile - 2.6, tile - 2.6)
      if (lost < .2) { c.fillStyle = `rgba(62,46,26,${.25 + r() * .5})`; c.fillRect(x + 1.3, y + 1.3, tile - 2.6, tile - 2.6) }
    }
    q.fillStyle = '#6e6e6e'; q.fillRect(x + 1.3, y + 1.3, tile - 2.6, tile - 2.6)
  }
  // Silt dragged by feet across tiles and grime alike.
  for (let i = 0; i < 150; i++) {
    const x = r() * w, y = r() * h, reach = 6 + r() ** 2 * 70
    const smear = c.createRadialGradient(x, y, 0, x, y, reach)
    smear.addColorStop(0, i % 4 ? '#0b0906b0' : '#4a3c2466'); smear.addColorStop(1, '#0b090600')
    c.fillStyle = smear; c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  // Black water has crept back over the edges of the bare patches and pooled in places on them.
  for (const p of shapes) for (let i = 0; i < 24; i++) {
    const a = r() * 6.3, out = .25 + r() * .95, x = p.x + Math.cos(a) * p.rx * out, y = p.y + Math.sin(a) * p.ry * out
    const reach = tile * (.6 + r() ** 2 * 3) * out
    const creep = c.createRadialGradient(x, y, 0, x, y, reach)
    creep.addColorStop(0, i % 5 ? '#0c0a07c0' : '#53432880'); creep.addColorStop(1, '#0c0a0700')
    c.fillStyle = creep; c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  // The sheet dies away unevenly into the paving.
  const image = c.getImageData(0, 0, w, h), edge = ragged(random(seed + 5))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = x / w * 2 - 1, dy = y / h * 2 - 1
    const far = Math.hypot(dx, dy) / edge(Math.atan2(dy, dx)) + .05 * Math.sin(x * .061 + Math.sin(y * .043) * 3) * Math.sin(y * .057)
    const a = Math.min(1, Math.max(0, (.93 - far) / .28)), border = Math.min(1, (1 - Math.max(Math.abs(dx), Math.abs(dy))) * 14)
    image.data[(y * w + x) * 4 + 3] = 250 * a * border
  }
  c.putImageData(image, 0, 0)
  const map = canvasMap(w, h, to => to.drawImage(colour, 0, 0))
  const roughnessMap = canvasMap(w, h, to => to.drawImage(rough, 0, 0))
  roughnessMap.colorSpace = T.NoColorSpace
  const sheet = new T.Mesh(new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({
    map, roughnessMap, roughness: .75, metalness: .08, envMap: lampSmears(), envMapIntensity: .3, bumpMap: map, bumpScale: .7, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }))
  sheet.receiveShadow = true
  return sheet
}
