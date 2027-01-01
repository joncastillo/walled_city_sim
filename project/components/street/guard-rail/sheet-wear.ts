import { random } from '../../../../engine/objects'

// Coordinates on the 512 by 256 sheet, measured from its top left.
export const boltInset = { side: 26, top: 30, bottom: 34 }

export function sheetWear(c: CanvasRenderingContext2D, variant: number) {
  const r = random(3021 + variant * 113)
  c.save()
  function stain(x: number, y: number, radius: number, colour: string) {
    const tint = c.createRadialGradient(x, y, 0, x, y, radius)
    tint.addColorStop(0, colour)
    tint.addColorStop(1, colour.slice(0, 7) + '00')
    c.fillStyle = tint
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }

  // Overlapping drops follow the same path. Fine deposits break up the edges as the water dries.
  function run(x: number, y: number, length: number, width: number, rusty: boolean) {
    let drift = 0
    for (let i = 0; i < length; i += 2) {
      drift = drift * .86 + (r() - .5) * .48
      x += drift
      const w = width * (1 - i / length) ** .65 * (.7 + r() * .6)
      stain(x, y + i, 1 + w * 1.6, rusty ? '#a44d1815' : '#45352409')
      stain(x, y + i, .5 + w * .52, rusty ? '#64290850' : '#493a2620')
      if (r() < .45) {
        c.fillStyle = rusty ? '#63280759' : '#4d392422'
        c.fillRect(x + (r() - .5) * w * 2, y + i, .6 + r(), 1 + r())
      }
    }
  }

  // Dust held under the angle frame, heaviest in the bottom channel.
  for (let i = 0; i < 460; i++) {
    const x = r() * 512
    stain(x, 0, 4 + r() * 24, '#30261809')
    stain(x, 256 - r() ** 3 * 18, 3 + r() * 22, '#291d100e')
    stain(i % 2 ? 0 : 512, r() * 256, 2 + r() * 12, '#422c1612')
  }
  for (let i = 0; i < 38; i++) run(r() * 512, 0, 12 + r() ** 2 * 155, 1 + r() * 5, false)
  for (const x of [boltInset.side, 512 - boltInset.side]) {
    for (const y of [boltInset.top, 256 - boltInset.bottom]) {
      stain(x, y + 3, 17, '#4d2208de')
      const length = 18 + r() ** 2 * 104
      run(x, y + 5, length, 3 + r() * 5, true)
      run(x + r() * 10 - 5, y + 4, length * r(), 2, true)
      for (let i = 0; i < 68; i++) {
        const angle = r() * Math.PI * 2, radius = 6 + r() ** 3 * 6
        stain(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1 + r() * 3, '#79310865')
      }
    }
  }

  // Broken scuffs where the finish has been scraped through.
  for (let i = 0; i < 12; i++) {
    const x = r() * 512, y = 60 + r() * 184, slope = (r() - .5) * .55
    const length = 4 + r() ** 2 * 62
    for (let j = 0; j < length; j++) {
      if (r() < .22) continue
      const at = y + j * slope + r()
      c.fillStyle = '#fff5dc80'
      c.fillRect(x + j, at + 1, 1.4, 1)
      c.fillStyle = i % 3 ? '#302b2480' : '#802f0caa'
      c.fillRect(x + j, at, 1.4, .5 + r())
    }
  }
  c.restore()
}
