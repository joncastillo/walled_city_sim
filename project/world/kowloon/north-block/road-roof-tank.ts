import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from './road-roof-kit'

// Frontage tanks after the blue2 notes in road-roof-huts. The folded rims and weathering are inferred.
// Unroll the whole perimeter into one strip. The join is at the back, opposite the main runs of rust.
function tankPaint(paint: string, round: boolean, low: boolean, r: () => number) {
  // Keep the same four samples per run as the old solid streaks so the next aerial stays in place.
  const runs = Array.from({ length: low ? 2 : 7 }, () => ({
    length: 45 + r() * 165, x: 410 + r() * 204, strength: .22 + r() * .45, width: 2 + r() * 7,
  }))
  const noise = random(Math.floor(runs[0].length * 1000))
  const scale = low ? .25 : 1
  const map = canvasMap(1024 * scale, 384 * scale, c => {
    c.scale(scale, scale)
    c.fillStyle = paint
    c.fillRect(0, 0, 1024, 384)
    for (let i = 0; i < 440; i++) {
      const x = 48 + noise() * 928, y = noise() * 384, radius = 4 + noise() * 42
      const stain = c.createRadialGradient(x, y, 0, x, y, radius)
      stain.addColorStop(0, i % 2 ? 'rgba(51,40,24,.14)' : 'rgba(248,243,212,.15)')
      stain.addColorStop(1, i % 2 ? 'rgba(51,40,24,0)' : 'rgba(248,243,212,0)')
      c.fillStyle = stain
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    for (let i = 0; i < 65; i++) {
      runs.push({ length: 12 + noise() ** 2 * 130, x: 12 + noise() * 1000, strength: .1 + noise() * .36, width: 1 + noise() * 5 })
    }
    for (const { x, length, strength, width } of runs) {
      const y = round && noise() < .33 ? 194 : 3
      for (let j = 0; j < 9; j++) {
        const end = y + length * (.35 + noise() * .65)
        const trail = c.createLinearGradient(0, y, 0, end)
        trail.addColorStop(0, '#542e1c')
        trail.addColorStop(.35, '#9e5026')
        trail.addColorStop(1, 'rgba(158,80,38,0)')
        c.fillStyle = trail
        c.globalAlpha = strength * noise()
        c.fillRect(x + (noise() - .5) * width * 2, y, .6 + noise() * width, end - y)
      }
    }
    c.globalAlpha = 1
    for (const y of round ? [3, 192, 380] : [3, 380]) {
      for (const width of [28, 12, 5]) {
        c.fillStyle = 'rgba(45,32,19,.16)'
        c.fillRect(0, y - width / 2, 1024, width)
      }
      for (let i = 0; i < 630; i++) {
        c.fillStyle = i % 3 ? 'rgba(95,41,18,.48)' : 'rgba(198,118,60,.38)'
        c.fillRect(noise() * 1024, y + (noise() - .5) * 13, 1 + noise() * 5, 1 + noise() * 3)
      }
    }
    const pixels = c.getImageData(0, 0, c.canvas.width, c.canvas.height)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = (noise() - .5) * 25
      for (let k = 0; k < 3; k++) pixels.data[i + k] += grain
    }
    c.putImageData(pixels, 0, 0)
  })
  map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, roughness: .73, metalness: .18, vertexColors: round })
}

// One continuous skin from the underside to the raised inspection cover. No nested solid drums.
function spunTank(radius: number, h: number, low: boolean) {
  const profile = [
    [0, 0], [radius - .02, 0], [radius + .012, .008], [radius + .012, .027], [radius, .036],
    [radius, h / 2 - .02], [radius + .013, h / 2 - .012], [radius + .013, h / 2 + .012], [radius, h / 2 + .02],
    [radius, h - .035], [radius + .018, h - .027], [radius + .018, h - .006], [radius, h],
    [radius * .38, h + .055], [radius * .38, h + .087], [radius * .42, h + .087],
    [radius * .42, h + .11], [radius * .39, h + .119], [0, h + .124],
  ]
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), low ? 16 : 48)
  const { uv } = geometry.attributes
  const colors = new T.BufferAttribute(new Float32Array(uv.count * 3), 3)
  for (let i = 0; i < uv.count; i++) {
    const [x, y] = profile[i % profile.length]
    const shade = x > radius || y > h + .055 ? .46 : 1
    colors.setXYZ(i, shade, shade, shade)
    uv.setY(i, y > h ? .88 - (y - h) : y / h)
  }
  return geometry.setAttribute('color', colors)
}

function squareTank(radius: number, h: number) {
  const geometry = new T.BoxGeometry(radius * 1.7, h, radius * 1.6).translate(0, h / 2, 0)
  const { uv, normal } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i)) continue
    const side = normal.getZ(i) ? 1 - normal.getZ(i) : 2 - normal.getX(i)
    uv.setX(i, (uv.getX(i) + side - .5) / 4)
  }
  return geometry
}

export function vessel(g: T.Group, kit: Parts, x: number, base: number, z: number, radius: number, h: number,
  paint: string, round: boolean, low: boolean, r: () => number) {
  const geometry = round ? spunTank(radius, h, low) : squareTank(radius, h)
  const shell = new T.Mesh(geometry, tankPaint(paint, round, low, r))
  shell.position.set(x, base, z)
  g.add(shell)
  if (round) return
  const doc = 'road-walled-city-block'
  for (let k = -1; k <= 1; k++) {
    kit.solid('cube', doc, [x + k * radius * .55, base + h / 2, z - radius * .8 - .012], [.035, h, .02], '#55524a')
  }
  kit.solid('cube', doc, [x, base + h + .021, z], [radius * 1.8, .04, radius * 1.74], '#64625a')
  kit.solid('cube', doc, [x, base + h + .068, z], [.4, .052, .4], '#4c4940')
  kit.solid('cube', doc, [x, base + h + .107, z], [.44, .024, .44], '#77766b')
}
