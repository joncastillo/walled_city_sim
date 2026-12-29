// Finishes of an old treadle machine: japanned black with gold transfers, painted cast iron, oiled table wood and
// the printed cottons going through it.
import * as T from 'three'
import { age, material, texture, write } from '../../props/parts'

const tiled = (map: T.Texture) => { map.wrapS = map.wrapT = T.RepeatWrapping; return map }

// Polished enamel with grey scuffs through the finish on the shoulders of the casting.
export const japan = (arm?: T.Shape) => material(arm ? 'sm-arm' : 'sm-japan', () => {
  const map = texture(512, 256, 7, (c, r, w, h) => {
    c.fillStyle = '#292824'
    c.fillRect(0, 0, w, h)
    if (arm) {
      c.beginPath()
      for (const { x, y } of arm.getPoints(32)) c.lineTo((x + .25) * 1024, h - (y - .76) * 1024)
      c.closePath()
      c.strokeStyle = 'rgba(131,124,108,.24)'
      c.lineWidth = 6
      c.stroke()
      c.strokeStyle = 'rgba(195,177,137,.48)'
      c.lineWidth = 1.5
      c.setLineDash(Array.from({ length: 80 }, (_, i) => i % 2 ? r() * 24 : 1 + r() * 5))
      c.stroke()
    }
    age(c, r, w, h, .55)
  })
  return new T.MeshStandardMaterial({ roughness: .29, metalness: .18, map })
})
export const iron = () => material('sm-iron', () => new T.MeshStandardMaterial({ color: '#2b2925', roughness: .52, metalness: .55, map: tiled(texture(256, 256, 11, (c, r, w, h) => {
  c.fillStyle = '#e8e4da'; c.fillRect(0, 0, w, h)
  // Rust coming through where feet and knees have taken the paint off.
  for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(190,100,40,${.15 + r() * .5})`; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 7, 1 + r() * 4, r() * 3, 0, 7); c.fill() }
  age(c, r, w, h)
})) }))
// The table top, one picture across it: straight grain, varnish rubbed pale in front of the needle, scissor nicks.
export const bench = (colour: string) => material('sm-bench' + colour, () => new T.MeshStandardMaterial({ color: colour, roughness: .36, map: tiled(texture(512, 256, 13, (c, r, w, h) => {
  c.fillStyle = '#e6ddcf'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 110; i++) {
    const y = r() * h
    c.strokeStyle = r() < .72 ? `rgba(46,20,6,${.05 + r() * .18})` : 'rgba(255,236,200,.25)'
    c.lineWidth = .5 + r() * 2.2
    c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + r() * 12 - 6, w * .7, y + r() * 12 - 6, w, y); c.stroke()
  }
  const rubbed = c.createRadialGradient(w * .3, h * .85, 0, w * .3, h * .85, w * .22)
  rubbed.addColorStop(0, 'rgba(255,244,218,.6)'); rubbed.addColorStop(1, 'rgba(255,244,218,0)')
  c.fillStyle = rubbed; c.fillRect(0, 0, w, h)
  c.strokeStyle = 'rgba(255,240,210,.55)'; c.lineWidth = 1
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 22 - 11, y + r() * 8 - 4); c.stroke() }
  age(c, r, w, h, .7)
})) }))

// The maker's transfer along the arm: the Butterfly mark of Shanghai, sold all over Hong Kong, in worn gold scrolls.
export const transfer = () => material('sm-transfer', () => new T.MeshStandardMaterial({ roughness: .3, metalness: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: texture(512, 96, 17, (c, r, w, h) => {
  c.clearRect(0, 0, w, h)
  c.strokeStyle = '#c9a24a'; c.lineWidth = 3
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = w / 2 + side * (108 + i * 46)
    c.beginPath(); c.arc(x, h / 2 + (i % 2 ? -10 : 10), 18 - i * 3, i, i + 4.6); c.stroke()
    c.beginPath(); c.arc(x + side * 22, h / 2 + (i % 2 ? 9 : -9), 8, 1, 5.4); c.stroke()
  }
  // Gold lining either side of the name.
  for (const y of [h * .14, h * .86]) { c.lineWidth = 2; c.beginPath(); c.moveTo(20, y); c.lineTo(w - 20, y); c.stroke() }
  write(c, '蝴蝶牌', w / 2 - 46, h / 2, 40, 46, false, '#d9b45a')
  for (let i = 0; i < 500; i++) c.clearRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2)
}) }))

// A small-flowered or checked cotton.
export function print(kind: 'flower' | 'check' | 'stripe' | 'plain', ground: string, ink: string) {
  return material('sm-print' + kind + ground + ink, () => new T.MeshStandardMaterial({ roughness: .93, side: T.DoubleSide, map: tiled(texture(256, 256, ground.charCodeAt(1) + ink.charCodeAt(2), (c, r, w, h) => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    c.fillStyle = ink
    if (kind === 'flower') for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const px = x * 32 + (y % 2) * 16 + r() * 5, py = y * 32 + r() * 5
      for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(px + Math.cos(k * 1.256) * 6, py + Math.sin(k * 1.256) * 6, 4.5, 0, 7); c.fill() }
      c.fillStyle = '#e8c35a'; c.beginPath(); c.arc(px, py, 3.5, 0, 7); c.fill(); c.fillStyle = ink
    }
    c.globalAlpha = .45
    if (kind === 'check' || kind === 'stripe') for (let x = 0; x < w; x += 32) { c.fillRect(x, 0, 14, h); if (kind === 'check') c.fillRect(0, x, w, 14) }
    c.globalAlpha = 1
    for (let i = 0; i < w; i += 2) { c.fillStyle = `rgba(30,20,10,${r() * .14})`; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
    age(c, r, w, h, .35)
  })) }))
}
