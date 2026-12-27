import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tier } from '../../../../engine/quality'
import { fbm } from './index'

// The floor of a delivery workshop (P35): smooth steel-floated concrete, warm with grime, wet in broad
// sheets that mirror the lamps, with float arcs, hairline cracks, oil drips and black dirt along the walls.
// Metres, centred, floor at y = 0.

// What the wet sheets mirror indoors: warm bulbs overhead and a pale doorway.
let indoor: T.Texture | undefined
function lampRoom() {
  if (indoor) return indoor
  indoor = canvasMap(512, 256, c => {
    const r = random(17)
    c.fillStyle = '#17110b'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 22; i++) {
      const x = r() * 512, y = r() * 96, far = 10 + r() * 30
      const glow = c.createRadialGradient(x, y, 0, x, y, far)
      glow.addColorStop(0, i % 4 ? 'rgba(255,205,140,.95)' : 'rgba(200,225,230,.8)'); glow.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = glow; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  })
  indoor.mapping = T.EquirectangularReflectionMapping
  return indoor
}

export function workshopFloor(wide: number, long: number, seed = 4) {
  const w = tier === 'low' ? 512 : 1024, h = Math.min(2048, Math.round(w * long / wide)), k = w / wide
  const colour = new ImageData(w, h), shine = new ImageData(w, h), relief = new ImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const mx = x / k, mz = y / k, o = (y * w + x) * 4
    const cloud = fbm(mx * 1.7 + seed, mz * 1.7), mottle = fbm(mx * 9, mz * 9 + seed)
    const bits = Math.imul(x + 1013, 668265263) ^ Math.imul(y + seed, 1274126177)
    const grain = (Math.imul(bits ^ (bits >>> 13), 1103515245) >>> 16) / 65536
    const wet = T.MathUtils.smoothstep(fbm(mx * 1.15 + seed * 2, mz * 1.15) + (mottle - .5) * .12, .44, .56)
    const edge = Math.min(wide / 2 - Math.abs(mx - wide / 2), long / 2 - Math.abs(mz - long / 2))
    const foul = 1 - T.MathUtils.smoothstep(edge + (mottle - .5) * .2, .02, .28)
    const shade = (.72 + cloud * .5 + (mottle - .5) * .34 + (grain - .5) * .16) * (1 - .3 * wet) * (1 - .62 * foul)
    for (let i = 0; i < 3; i++) colour.data[o + i] = [142, 122, 98][i] * shade
    const rough = 255 * T.MathUtils.lerp(.52 + (mottle - .5) * .3, .07, wet * (1 - foul))
    shine.data.set([rough, rough, rough, 255], o)
    const high = 128 + (mottle - .5) * 40 + (grain - .5) * 22
    relief.data.set([high, high, high, 255], o)
    colour.data[o + 3] = 255
  }
  const r = random(seed + 9)
  const map = canvasMap(w, h, c => {
    c.putImageData(colour, 0, 0)
    // Float arcs left when the screed was laid.
    for (let i = 0; i < 140; i++) {
      c.strokeStyle = i % 2 ? 'rgba(214,196,164,.11)' : 'rgba(20,12,4,.15)'
      c.lineWidth = 2 + r() * 9
      const a = r() * 6.3
      c.beginPath(); c.arc(r() * w, r() * h, (.12 + r() * .34) * k, a, a + .5 + r() * 1.4); c.stroke()
    }
    c.strokeStyle = 'rgba(14,9,3,.8)'
    for (let i = 0; i < 7; i++) {
      let x = r() * w, y = r() * h, way = r() * 6.3
      c.lineWidth = .9 + r() * 1.4; c.beginPath(); c.moveTo(x, y)
      for (let s = 0; s < 18; s++) { way += (r() - .5) * 1.1; c.lineTo(x += Math.cos(way) * .035 * k, y += Math.sin(way) * .035 * k) }
      c.stroke()
    }
    // Oil gone black, rust rings where tins stood, spatters of flux and solder.
    for (let i = 0; i < 34; i++) {
      const x = r() * w, y = r() * h, far = (.015 + r() ** 3 * .14) * k
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(12,8,3,${.4 + r() * .45})`); soft.addColorStop(.7, 'rgba(12,8,3,.3)'); soft.addColorStop(1, 'rgba(12,8,3,0)')
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(128,70,28,.45)'; c.lineWidth = 4 + r() * 4; c.beginPath(); c.arc(r() * w, r() * h, (.06 + r() * .07) * k, r() * 6, r() * 6 + 4.5); c.stroke() }
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 9 ? `rgba(20,14,6,${.2 + r() * .5})` : 'rgba(178,170,150,.3)'; c.beginPath(); c.arc(r() * w, r() * h, .4 + r() ** 4 * 2.6, 0, 7); c.fill() }
  })
  const gloss = canvasMap(w, h, c => c.putImageData(shine, 0, 0))
  const bump = canvasMap(w, h, c => c.putImageData(relief, 0, 0))
  gloss.colorSpace = bump.colorSpace = T.NoColorSpace
  const floor = new T.Mesh(new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({
    map, roughness: 1, roughnessMap: gloss, metalness: .28, bumpMap: bump, bumpScale: .8, envMap: lampRoom(), envMapIntensity: .75 }))
  floor.position.y = .002
  floor.receiveShadow = true
  floor.material.userData.ownWet = true
  const g = new T.Group()
  g.add(floor)
  return g
}
