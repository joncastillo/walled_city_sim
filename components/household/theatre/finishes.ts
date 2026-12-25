// The finishes of a backstreet operating room: chipped enamel, dulled steel, stained porcelain, rubber and glass.
import * as T from 'three'
import { age, flat, material, texture } from '../../props/parts'

// White enamel paint over iron, browned in places and chipped to the metal with a rust lip.
export const enamel = (colour = '#dfded2') => material('or-enamel' + colour, () => {
  const map = texture(512, 512, 61, (c, r, w, h) => {
    c.fillStyle = '#f6f5ee'; c.fillRect(0, 0, w, h)
    age(c, r, w, h, .5)
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, size = 1 + r() * r() * 7
      for (const [grow, ink] of [[2.2, 'rgba(150,86,34,.7)'], [0, '#26201a']] as const) {
        c.fillStyle = ink
        c.beginPath(); c.ellipse(x, y, size + grow, size * .6 + grow, r() * 3, 0, 7); c.fill()
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ color: colour, map, roughness: .28, metalness: .05 })
})
export const porcelain = () => material('or-porcelain', () => new T.MeshStandardMaterial({ color: '#e4e3d8', roughness: .12, side: T.DoubleSide, map: texture(512, 512, 67, (c, r, w, h) => {
  c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, w, h)
  // Crazed glaze and the yellow brown that hard water leaves.
  c.strokeStyle = 'rgba(110,86,50,.22)'; c.lineWidth = 1
  for (let i = 0; i < 26; i++) {
    let x = r() * w, y = r() * h
    c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 6; k++) c.lineTo(x += r() * 30 - 15, y += r() * 26 - 8)
    c.stroke()
  }
  age(c, r, w, h, .45)
}) }))
export const steel = () => flat('#d2d4cc', .26, .45)
export const dull = () => flat('#7e807a', .48, .7)
export const rubber = () => flat('#1c1b19', .75)
export const rust = () => flat('#6e4326', .85, .2)
export const glass = (colour: string, opacity: number) => material('or-glass' + colour + opacity, () =>
  new T.MeshStandardMaterial({ color: colour, transparent: true, opacity, roughness: .05, metalness: .1, depthWrite: false }))

// A paper label with its printed name, pasted on a bottle or box.
export function label(words: string, ink: string, paper = '#ded6bc') {
  return material('or-label' + words + paper, () => new T.MeshStandardMaterial({ roughness: .8, side: T.DoubleSide, map: texture(256, 128, words.length + words.charCodeAt(0), (c, r, w, h) => {
    c.fillStyle = paper; c.fillRect(0, 0, w, h)
    c.strokeStyle = ink; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = `bold ${Math.min(58, (w - 30) / words.length)}px "Noto Serif CJK TC", serif`
    c.fillText(words, w / 2, h * .46)
    for (let x = 40; x < w - 40; x += 9) c.fillRect(x, h * .78, 6, 3)
    age(c, r, w, h, .8)
  }) }))
}

// Upright faces that look away from the lamps get almost no light and read as black holes. A little of their own
// colour given back keeps them in step with the tiles beside them.
export function lifted(source: T.Material, share = .16) {
  return material('or-lifted' + source.uuid + share, () => {
    const m = (source as T.MeshStandardMaterial).clone()
    m.emissive.copy(m.color).multiplyScalar(share)
    m.emissiveMap = m.map
    return m
  })
}
