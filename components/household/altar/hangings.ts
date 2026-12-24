// What hangs on the walls of the hall: couplet scrolls and charms offered by worshippers, and palace lanterns.
import * as T from 'three'
import { age, bothSides, brass, cloth, flat, gilt, material, Parts, red, rosewood, tassel, texture, write } from './kit'

// Set phrases pasted and hung at home altars and temples.
const couplets = ['風調雨順', '國泰民安', '出入平安', '招財進寶', '財源廣進', '身體健康', '龍馬精神', '萬事如意', '生意興隆', '心想事成', '添丁發財', '老少平安']
const paper = ['#b02418', '#9a1a12', '#b83a1e', '#8c1d1c']

function strip(words: string, shade: number, w: number, h: number) {
  return material(`scroll${words}${shade}${w}`, () => bothSides(texture(Math.round(w * 1000), Math.round(h * 1000), words.charCodeAt(0) + shade, (c, r, cw, ch) => {
    c.fillStyle = paper[shade]; c.fillRect(0, 0, cw, ch)
    for (let x = 0; x < cw; x += 3) { c.fillStyle = `rgba(50,0,0,${.05 + r() * .1})`; c.fillRect(x, 0, 1, ch) }
    c.strokeStyle = '#d6aa46'; c.lineWidth = 5; c.strokeRect(8, 8, cw - 16, ch - 16)
    c.lineWidth = 2; c.strokeRect(17, 17, cw - 34, ch - 34)
    const step = (ch - 80) / words.length
    write(c, words, cw / 2, 40 + step / 2, Math.min(cw * .66, step * .85), step)
    // Gold leaf flecks, and the fade where the daylight reaches.
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(232,194,94,.6)'; c.fillRect(r() * cw, r() * ch, 2, 2) }
    age(c, r, cw, ch)
  }), .8))
}
function charm(word: string) {
  return material('charm' + word, () => bothSides(texture(160, 160, word.charCodeAt(0), (c, r) => {
    c.fillStyle = '#a81f14'; c.fillRect(0, 0, 160, 160)
    c.strokeStyle = '#dcb14c'; c.lineWidth = 9; c.strokeRect(7, 7, 146, 146)
    c.lineWidth = 2; c.strokeRect(19, 19, 122, 122)
    // The square hangs on its point, so the character is brushed on the slant.
    c.save(); c.translate(80, 80); c.rotate(Math.PI / 4)
    write(c, word, 0, 4, 74, 0)
    c.restore()
    age(c, r, 160, 160)
  }), .75))
}

function scroll(p: Parts, x: number, top: number, w: number, h: number, words: string, shade: number, z: number) {
  p.cord(red(), [[x - w * .4, top, z], [x, 2.14, .075], [x + w * .4, top, z]], .0025)
  p.add(strip(words, shade, w, h), cloth(w, h, 1, .007), [x, top, z])
  for (const y of [top, top - h - .006]) {
    p.bar(rosewood(), [x - w / 2 - .012, y, z + .004], [x + w / 2 + .012, y, z + .004], .009)
    for (const s of [-1, 1]) p.ball(gilt(), [.02, .022, .022], [x + s * (w / 2 + .016), y, z + .004], 8)
  }
  for (const s of [-.3, .3]) tassel(p, [x + s * w, top - h - .012, z + .008], .085, gilt())
}
function diamond(p: Parts, x: number, y: number, size: number, word: string, z: number) {
  p.bar(red(), [x, 2.14, .08], [x, y + size * .7, z], .002)
  p.add(charm(word), new T.PlaneGeometry(size, size).rotateZ(Math.PI / 4), [x, y, z])
  tassel(p, [x, y - size * .7, z], .13)
}
function pole(p: Parts, half: number) {
  p.bar(rosewood(), [-half, 2.14, .08], [half, 2.14, .08], .014)
  for (const s of [-1, 1]) {
    p.ball(gilt(), [.045, .045, .045], [s * (half + .015), 2.14, .08], 10)
    p.bar(brass(), [s * (half - .05), 2.14, 0], [s * (half - .05), 2.14, .08], .007)
    p.add(flat('#4a4640', .5, .5), new T.CircleGeometry(.022, 12), [s * (half - .05), 2.14, .003])
  }
}

// Three long scrolls with two charms between, on a pole about a metre wide.
export function banners(seed: number) {
  const p = new Parts()
  pole(p, .47)
  const pick = (i: number) => couplets[(seed * 5 + i) % couplets.length]
  scroll(p, -.34, 2.04, .17, .86, pick(0), seed % 4, .06)
  scroll(p, 0, 1.99, .19, .96, pick(1), (seed + 1) % 4, .07)
  scroll(p, .34, 2.04, .17, .82, pick(2), (seed + 2) % 4, .06)
  for (const [i, x] of [-.17, .17].entries()) {
    diamond(p, x, 1.91 - (seed + i) % 2 * .05, .11, '福壽春滿祿喜'[(seed + i * 3) % 6], .09)
    scroll(p, x, 1.64 - i * .04, .08, .42, '大吉大利吉祥如意'.slice(((seed + i) % 2) * 4, ((seed + i) % 2) * 4 + 4), (seed + i + 3) % 4, .085)
  }
  return p.group()
}

// One narrow scroll under a charm, for the strips of wall beside the shrine.
export function sideScroll(seed: number) {
  const p = new Parts()
  pole(p, .085)
  diamond(p, 0, 1.96, .085, '福壽'[seed % 2], .06)
  scroll(p, 0, 1.76, .14, .74, couplets[(seed * 3 + 6) % couplets.length], seed % 4, .05)
  return p.group()
}

// A red silk palace lantern on its cord from the ceiling, ribbed, capped in gilt and fringed.
export function lantern() {
  const p = new Parts(), y = 2.24
  const silk = material('altar-lantern', () => new T.MeshStandardMaterial({ color: '#c2291a', roughness: .6, emissive: '#6a0e06', emissiveIntensity: .45, map: texture(512, 128, 13, (c, r, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(90,0,0,${r() * .2})`; c.fillRect(x, 0, 1, h) }
    for (const x of [w * .25, w * .75]) { c.fillStyle = '#ffd36a'; c.beginPath(); c.arc(x, h / 2, 34, 0, 7); c.fill(); write(c, '福', x, h / 2 + 2, 44, 0, true, '#8a1408') }
    age(c, r, w, h, .7)
  }) }))
  p.bar(flat('#2a2620'), [0, y + .14, 0], [0, 2.72, 0], .003)
  p.turned(silk, [[.055, -.12], [.1, -.1], [.137, -.055], [.148, 0], [.137, .055], [.1, .1], [.055, .12]], [0, y, 0], 32)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    p.cord(gilt(), [[.056, -.12], [.11, -.092], [.15, 0], [.11, .092], [.056, .12]].map(([r, h]) => [Math.cos(a) * r, y + h, Math.sin(a) * r]), .0024)
  }
  for (const s of [-1, 1]) {
    p.turned(gilt(), [[.03, -.022], [.064, -.016], [.064, .012], [.04, .022], [0, .022]], [0, y + s * .135, 0])
    p.turned(red(), [[.058, -.006], [.062, .006]], [0, y + s * .135, 0])
  }
  for (let i = 0; i < 36; i++) {
    const a = i * Math.PI / 18, r = .03 + (i % 3) * .008
    p.bar(i % 2 ? gilt() : red(), [Math.cos(a) * r, y - .155, Math.sin(a) * r], [Math.cos(a) * r * 1.25, y - .3, Math.sin(a) * r * 1.25], .0022, .0016, 4)
  }
  return p.group()
}
