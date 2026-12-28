import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

const glazes = new Map<string, T.Material>()
type Brush = CanvasRenderingContext2D

function blossom(c: Brush, x: number, y: number, size: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.rotate(x)
  for (let i = 0; i < 5; i++) {
    c.rotate(Math.PI * .4)
    c.fillStyle = ink
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-11, -8, -5, -18, 0, -14)
    c.bezierCurveTo(7, -17, 9, -6, 0, 0)
    c.fill()
    c.strokeStyle = '#f6d2a2'
    c.lineWidth = .85
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(1, -6)
    c.stroke()
    c.fillStyle = '#e3bc69'
    c.beginPath()
    c.arc(1, -6, 1.2, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

function transfer(c: Brush, ink: string, flower: string) {
  c.translate(128, 128)
  c.strokeStyle = ink
  for (const r of [82, 86, 113, 119]) {
    c.lineWidth = r === 113 ? 2.8 : 1.1
    c.beginPath()
    c.arc(0, 0, r, 0, 2 * Math.PI)
    c.stroke()
  }
  c.fillStyle = ink
  for (let i = 0; i < 32; i++) {
    c.rotate(Math.PI / 16)
    c.beginPath()
    c.moveTo(-6, 108)
    c.quadraticCurveTo(-7, 96, 6, 91)
    c.quadraticCurveTo(7, 101, -6, 108)
    c.fill()
  }
  c.beginPath()
  c.moveTo(-72, 37)
  c.bezierCurveTo(-10, 32, -36, -26, 57, -54)
  c.bezierCurveTo(-29, -21, -4, 33, -69, 43)
  c.fill()
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(-25, 10)
  c.bezierCurveTo(-7, 20, 16, -4, 54, 27)
  c.moveTo(-9, -12)
  c.quadraticCurveTo(-31, -17, -40, -49)
  c.moveTo(19, -36)
  c.lineTo(11, -60)
  c.stroke()
  for (const [x, y, scale] of [[-32, 22, 1], [-41, -46, .72], [-24, -25, .92], [10, -59, .52],
    [35, -45, 1], [17, 11, 1.1], [43, 19, .64], [-5, -16, .54]])
    blossom(c, x, y, scale, flower)
}

function outside(c: Brush, ink: string, bowl: boolean) {
  // Distance along the turned profile, from lip to foot.
  c.fillStyle = ink
  for (const y of [9, 14, bowl ? 76 : 43, bowl ? 80 : 47]) c.fillRect(0, y, 256, y === 14 ? 4 : 1.5)
  if (bowl) {
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(32 + 64 * i, 49)
      c.scale(.52, 1.4)
      c.strokeStyle = ink
      c.lineWidth = 2.5
      c.beginPath()
      c.moveTo(-49, 13)
      c.quadraticCurveTo(-12, 9, 44, -13)
      c.stroke()
      blossom(c, -15, 3, 1, ink)
      blossom(c, 17, -5, .75, ink)
      c.restore()
    }
  }
  c.fillStyle = '#89664255'
  c.fillRect(0, bowl ? 169 : 122, 256, 10)
}

export function plumGlaze(style: number, bowl: boolean, inside: boolean) {
  const key = [style, bowl, inside].join('/')
  const cached = glazes.get(key)
  if (cached) return cached
  const ink = ['#244b73', '#8d392e', '#31534a'][style]
  const map = canvasMap(512, 512, c => {
    const r = random(809 + style)
    c.scale(2, 2)
    c.fillStyle = '#e4e1cc'
    c.fillRect(0, 0, 256, 256)
    c.save()
    if (inside) transfer(c, ink, style === 2 ? '#9a4134' : ink)
    else outside(c, ink, bowl)
    c.restore()
    // Faint utensil marks in the well and skips in the printed bands.
    if (inside) {
      c.strokeStyle = '#75583c22'
      for (let i = 0; i < 36; i++) {
        const start = r() * Math.PI * 2
        c.lineWidth = .25 + r() * .4
        c.beginPath()
        c.arc(98 + r() * 60, 98 + r() * 60, 15 + r() * 40, start, start + r() * 1.1)
        c.stroke()
      }
    }
    for (let i = 0; i < 3500; i++) {
      c.fillStyle = i % 3 ? '#fff9da38' : '#5f412619'
      c.fillRect(r() * 256, r() * 256, .35 + r(), .3 + r() * .6)
    }
  })
  const finish = new T.MeshPhongMaterial({ map, shininess: 82, specular: '#686863' })
  glazes.set(key, finish)
  return finish
}
