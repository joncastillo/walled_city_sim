import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// Sun fading, rain runs, lime tide marks and rust bleeding from the bands. Multiplies the tank's own colour.
function weathered(seed: number) {
  const r = random(seed + 71)
  return canvasMap(512, 256, c => {
    c.fillStyle = '#e4e2da'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? 'rgba(70,62,48,.16)' : 'rgba(255,255,250,.3)'; c.fillRect(r() * 512, r() * 256, 1 + r() * 5, 1 + r() * 4) }
    for (let i = 0; i < 120; i++) {
      const x = r() * 512, y = [0, 56, 140, 215][i % 4], long = 20 + r() * r() * 150, fall = c.createLinearGradient(0, y, 0, y + long)
      fall.addColorStop(0, i % 3 ? 'rgba(48,44,30,.6)' : 'rgba(128,62,24,.7)'); fall.addColorStop(1, 'rgba(60,44,30,0)')
      c.fillStyle = fall; c.fillRect(x, y, 1 + r() * r() * 11, long)
    }
    const foot = c.createLinearGradient(0, 256, 0, 190)
    foot.addColorStop(0, 'rgba(36,44,24,.75)'); foot.addColorStop(1, 'rgba(36,44,24,0)')
    c.fillStyle = foot; c.fillRect(0, 190, 512, 66)
  })
}

const sheets = ['#6b6f6a', '#8a5b3a', '#a99d7e', '#5a6a70', '#7d4a34', '#9a9486', '#4f5e50']

// A plastic or steel water tank on a welded stand, as crowd Hong Kong roofs. Origin at the deck centre.
export function waterTank(seed: number) {
  const g = new T.Group(), r = random(seed), steel = aged('#4a463e')
  const radius = .62 + r() * .28, height = 1 + r() * .45
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(g, [sx * radius * .7, 0, sz * radius * .7], [sx * radius * .7, .85, sz * radius * .7], .03, steel, 8)
  for (const y of [.25, .6]) {
    box(g, [0, y, radius * .7], [radius * 1.4, .04, .04], steel)
    box(g, [0, y, -radius * .7], [radius * 1.4, .04, .04], steel)
  }
  const tone = ['#2f5c8a', '#a8402f', '#6f6a5c', '#3d6b4d'][Math.floor(r() * 4)]
  const body = new T.MeshStandardMaterial({ color: tone, map: weathered(seed), roughness: .62 })
  const tank = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 28), body)
  tank.position.y = .85 + height / 2
  g.add(tank)
  for (const t of [.22, .55, .85]) {
    const band = new T.Mesh(new T.TorusGeometry(radius + .006, .012, 5, 30), steel)
    band.rotation.x = Math.PI / 2
    band.position.y = .85 + height * t
    g.add(band)
  }
  const lid = new T.Mesh(new T.CylinderGeometry(radius * .96, radius, .08, 28), new T.MeshStandardMaterial({ color: tone, map: weathered(seed + 3), roughness: .75 }))
  lid.position.y = .85 + height + .04
  g.add(lid)
  rod(g, [radius * .6, .85, 0], [radius * 1.05, .3, 0], .025, '#5a5b55', 8)
  rod(g, [radius * 1.05, .3, 0], [radius * 1.05, 0, 0], .025, '#5a5b55', 8)
  return g
}

// A rooftop shanty of mismatched sheets, plywood and a sloping corrugated roof. Origin at the floor centre.
export function shanty(seed: number, width = 2.2, depth = 1.8) {
  const g = new T.Group(), r = random(seed), h = 1.7 + r() * .5
  const pick = () => sheets[Math.floor(r() * sheets.length)]
  const panels = 4
  for (let i = 0; i < panels; i++) {
    const w = width / panels
    for (const z of [-depth / 2, depth / 2]) box(g, [-width / 2 + w * (i + .5), h / 2 + (r() - .5) * .08, z], [w + .02, h + (r() - .5) * .25, .04], pick())
  }
  for (const x of [-width / 2, width / 2]) for (let i = 0; i < 3; i++)
    box(g, [x, h / 2, -depth / 2 + depth / 6 + i * depth / 3], [.04, h, depth / 3 + .02], pick())
  const roof = box(g, [0, h + .06, 0], [width + .4, .05, depth + .5], aged(r() > .5 ? '#7a5a40' : '#6a6f68'))
  roof.rotation.x = (r() - .5) * .22
  for (let i = 0; i < 5; i++) box(g, [(r() - .5) * width, h + .11, (r() - .5) * depth], [.5, .035, .35], pick()).rotation.y = r()
  for (const [i, x] of [-.7, .1, .8].entries()) {
    const stone = new T.Mesh(new T.TorusGeometry(.22, .06, 6, 16), new T.MeshLambertMaterial({ color: '#1f201e' }))
    stone.rotation.x = Math.PI / 2
    stone.position.set(x * width / 2, h + .18, (i - 1) * depth * .25)
    g.add(stone)
  }
  box(g, [width * .1, .9, -depth / 2 - .025], [.6, .5, .02], '#1d201f')
  return g
}
