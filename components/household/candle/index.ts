import * as T from 'three'
import { box, light, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let flameLook: T.SpriteMaterial | undefined, haloLook: T.SpriteMaterial | undefined, band: T.Material | undefined
const tallow = new T.MeshStandardMaterial({ color: '#e9e0c8', roughness: .55 })
// Wax with no flame on it does not glow.
const cold = new T.MeshStandardMaterial({ color: '#d9ceb0', roughness: .55 })
const lit = new T.MeshStandardMaterial({ color: '#f0dfb8', roughness: .5, emissive: '#b5561a', emissiveIntensity: .22 })

function looks() {
  flameLook ??= new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 256, c => {
    c.filter = 'blur(5px)'
    const body = c.createRadialGradient(64, 188, 6, 64, 150, 118)
    body.addColorStop(0, '#ffffff')
    body.addColorStop(.34, '#ffe9a8')
    body.addColorStop(.7, '#ff9a2e')
    body.addColorStop(1, '#a5320800')
    c.fillStyle = body
    c.beginPath()
    c.moveTo(64, 14)
    c.bezierCurveTo(78, 88, 108, 140, 99, 194)
    c.bezierCurveTo(92, 238, 36, 238, 29, 194)
    c.bezierCurveTo(20, 140, 50, 88, 64, 14)
    c.fill()
    c.fillStyle = '#3b6cff55'
    c.fillRect(48, 214, 32, 14)
  }) })
  haloLook ??= new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3, map: canvasMap(128, 128, c => {
    const glow = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    glow.addColorStop(0, '#ffb45a')
    glow.addColorStop(.25, '#c25f1a70')
    glow.addColorStop(1, '#00000000')
    c.fillStyle = glow
    c.fillRect(0, 0, 128, 128)
  }) })
  return [flameLook, haloLook]
}

// A lit candle in its own wax on a tin lid. Keep it out of batched groups and call flicker each frame.
export function candle(height = .13, seed = 1, power = .52) {
  const g = new T.Group(), r = random(seed * 31 + 7)
  rod(g, [0, 0, 0], [0, .006, 0], .045, '#6d675c', 24)
  const profile = [[.036, .006], [.026, .012], [.015, .022], [.0125, .05], [.0118, height - .004], [.0095, height], [.004, height - .004], [0, height - .005]]
  const wax = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 18), lit)
  g.add(wax)
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.3, drop = .02 + r() * .05
    rod(g, [Math.cos(a) * .0118, height - .003, Math.sin(a) * .0118], [Math.cos(a) * .0135, height - drop, Math.sin(a) * .0135], .0028, lit, 6)
  }
  // Spilt wax has run over the lid in an uneven skin and set, with a few fat drops beyond it.
  const spill = new T.Shape(Array.from({ length: 14 }, (_, i) => {
    const a = i / 14 * Math.PI * 2, reach = .028 + r() * r() * .03
    return new T.Vector2(Math.cos(a) * reach, Math.sin(a) * reach)
  }))
  const pool = new T.Mesh(new T.ExtrudeGeometry(spill, { depth: .002, bevelSize: .002, bevelThickness: .0015, bevelSegments: 2 }).rotateX(-Math.PI / 2), lit)
  pool.position.y = .0065
  g.add(pool)
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.3, far = .03 + r() * .025
    rod(g, [Math.cos(a) * far, .001, Math.sin(a) * far], [Math.cos(a) * far, .0035 + r() * .002, Math.sin(a) * far], .003 + r() * .004, tallow, 8)
  }
  rod(g, [0, height - .006, 0], [.0015, height + .009, 0], .0011, '#1a1310', 5)
  const [flameMap, haloMap] = looks()
  const flame = new T.Sprite(flameMap.clone()), halo = new T.Sprite(haloMap.clone())
  flame.center.set(.5, .12)
  flame.position.y = height + .004
  halo.position.y = height + .025
  const glow = light(g, [0,height+.024,0], '#ffa451', power, 2.35)
  glow.name = 'candlelight'
  g.add(flame, halo)
  const phase = r() * 40
  // 0 is out, 1 is burning. A new flame starts small and grows.
  let burn = 1
  function flicker(time: number) {
    const t = time + phase
    const breath = .86 + .13 * Math.sin(t * 7.3 + 2 * Math.sin(t * 2.1)) + .09 * Math.sin(t * 17.7 + Math.sin(t * 5.3))
    const gust = .78 + .22 * T.MathUtils.smoothstep(Math.sin(t * .61) + Math.sin(t * 1.37), -1.75, -1.2)
    const level = breath * gust
    const grown = Math.sqrt(burn)
    flame.visible = halo.visible = burn > .001
    wax.material = burn > .3 ? lit : cold
    flame.scale.set(.023 * (1.2 - level * .25) * grown, .052 * level * grown, 1)
    // Pivot the tip around the wick. Each candle has its own draft.
    const lean = .17 * Math.sin(t * 4.7) + .09 * Math.sin(t * 10.3) + .38 * (1 - gust)
    flame.material.rotation = lean
    flame.material.opacity = .7 + .28 * level
    const centre = height + .005 + .019 * level
    glow.position.set(-Math.sin(lean) * .019, centre, .003 * Math.sin(t * 6.7))
    glow.intensity = power * level ** 1.45 * burn
    halo.position.copy(glow.position)
    halo.scale.setScalar(.19 + .16 * level)
    halo.material.opacity = .31 * level * burn
    return level
  }
  flicker(0)
  return { model: g, flicker, burning(amount: number) { burn = amount } }
}

// Six plain household candles in a printed paper band, standing, front towards +Z.
export function candlePack() {
  const g = new T.Group()
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .0225, z = (i < 3 ? -.5 : .5) * .0225
    rod(g, [x, 0, z], [x, .166, z], .0108, tallow, 10)
    rod(g, [x, .166, z], [x, .176, z], .001, '#d9d0b8', 4)
  }
  band ??= new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    c.fillStyle = '#1f4f86'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#efe3c1'
    c.fillRect(12, 18, 232, 220)
    c.fillStyle = '#b32a1e'
    c.textAlign = 'center'
    c.font = 'bold 84px "KaiTi",serif'
    c.fillText('\u{6d0b}\u{71ed}', 128, 118)
    c.fillStyle = '#1f4f86'
    c.font = 'bold 30px Georgia,serif'
    c.fillText('CANDLES', 128, 168)
    c.font = '24px Georgia,serif'
    c.fillText('6 PCS', 128, 206)
  }) })
  box(g, [0, .078, 0], [.071, .098, .0485], band)
  return g
}
