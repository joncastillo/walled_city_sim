// The room's limp, water-stained cotton: the screen's leaves, towels and curtains.
import * as T from 'three'
import { age, material, texture } from '../../props/parts'

// Unbleached cotton, limp and water stained, gathered on a rod at head and foot.
export const cotton = (colour: string) => material('or-cotton' + colour, () => new T.MeshStandardMaterial({ color: colour, roughness: .96, side: T.DoubleSide, map: texture(512, 512, 83, (c, r, w, h) => {
  c.fillStyle = '#f4f2ea'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 3) { c.fillStyle = `rgba(70,60,40,${r() * .12})`; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
  const foot = c.createLinearGradient(0, h * .7, 0, h)
  foot.addColorStop(0, 'rgba(110,84,44,0)'); foot.addColorStop(1, 'rgba(110,84,44,.42)')
  c.fillStyle = foot; c.fillRect(0, h * .7, w, h * .3)
  // Water stains: a faint wash, darkest where the edge dried.
  for (let i = 0; i < 5; i++) {
    const x = r() * w, y = h * (.45 + r() * .55), d = 14 + r() * 34, stain = c.createRadialGradient(x, y, 0, x, y, d)
    stain.addColorStop(0, 'rgba(130,96,50,.03)'); stain.addColorStop(.82, 'rgba(130,96,50,.05)'); stain.addColorStop(.92, 'rgba(120,86,40,.09)'); stain.addColorStop(1, 'rgba(130,96,50,0)')
    c.fillStyle = stain; c.fillRect(x - d, y - d, d * 2, d * 2)
  }
  age(c, r, w, h, .45)
}) }))
