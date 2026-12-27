import * as T from 'three'
import { box, light, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let flameLook: T.SpriteMaterial | undefined, haloLook: T.SpriteMaterial | undefined, band: T.Material | undefined
const tallow = new T.MeshStandardMaterial({ color: '#e9e0c8', roughness: .55 })
// Wax with no flame on it does not glow.
const cold = new T.MeshStandardMaterial({ color: '#d9ceb0', roughness: .48 })
let lit: T.MeshStandardMaterial | undefined, tin: T.Material | undefined, soot: T.Material | undefined

// Light soaks into the wax under the flame and fades down the stick.
function glowing() {
  return lit ??= new T.MeshStandardMaterial({ color: '#ecdcb6', roughness: .46, emissive: '#c4661f', emissiveIntensity: .5,
    emissiveMap: canvasMap(4, 128, c => {
      const fade = c.createLinearGradient(0, 0, 0, 128)
      fade.addColorStop(0, '#ffffff')
      fade.addColorStop(.12, '#a8a8a8')
      fade.addColorStop(.4, '#383838')
      fade.addColorStop(1, '#0c0c0c')
      c.fillStyle = fade
      c.fillRect(0, 0, 4, 128)
    }) })
}

// The lid of an old tin: dull plate with rust freckles and the black ring of earlier candles.
function plate() {
  return tin ??= new T.MeshStandardMaterial({ metalness: .65, roughness: .48, map: canvasMap(128, 128, c => {
    const r = random(617)
    c.fillStyle = '#8d877a'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .6 ? '#7a421a60' : r() < .5 ? '#2a201870' : '#c9c4b440'
      c.beginPath()
      c.arc(r() * 128, r() * 128, .5 + r() * r() * 6, 0, 7)
      c.fill()
    }
  }) })
}

// One stick of wax: a melted cup at the top with an uneven lip, and runs that have set down its sides.
function stick(height: number, r: () => number) {
  const around = 48, runs = Array.from({ length: 5 }, () => ({ a: r() * Math.PI * 2, long: .018 + r() * Math.min(.07, height * .6), fat: .0018 + r() * .0016 }))
  const lean = r() * Math.PI * 2
  // [radius, height, how much the lip and the runs shape this ring]
  const rings: [number, number, number][] = [[.0158, .004, 0], [.0136, .012, 0], [.0125, .022, .5]]
  for (let i = 0; i <= 34; i++) rings.push([.0119, T.MathUtils.lerp(.03, height - .002, i / 34), 1])
  rings.push([.0113, height + .0006, 1], [.0096, height + .0006, .8], [.0078, height - .0028, .3], [.0035, height - .0046, 0], [0, height - .0048, 0])
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (const [radius, y, shaped] of rings) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    let out = radius, up = y
    if (shaped) {
      for (const run of runs) {
        const off = Math.atan2(Math.sin(a - run.a), Math.cos(a - run.a)) * .0119, start = height - run.long
        if (y < start - .006) continue
        // A narrow rib that swells into a rounded bead where the wax stopped.
        const bead = Math.exp(-((y - start) ** 2) / .000012), rib = y > start ? .55 : 0
        out += run.fat * shaped * Math.exp(-(off ** 2) / (.000006 + bead * .000008)) * Math.min(1, rib + bead)
      }
      // The lip stands higher on the side away from the draught.
      if (y > height - .012) up += (Math.cos(a - lean) * .0028 + Math.sin(a * 5 + lean) * .0007) * (y - height + .012) / .012 * shaped
    }
    at.push(Math.cos(a) * out, up, Math.sin(a) * out)
    uv.push(i / around, Math.min(1, y / height))
  }
  const row = around + 1
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < around; i++) {
    const p = j * row + i
    index.push(p, p + row, p + 1, p + 1, p + row, p + row + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// Spilt wax: a soft-edged skin, thick at the stick and rounded at its rim.
function puddle(r: () => number) {
  const around = 56, across = 7, phase = [r() * 7, r() * 7, r() * 7]
  const reach = (a: number) => .031 + .006 * Math.sin(a * 2 + phase[0]) + .004 * Math.sin(a * 3 + phase[1]) + .0025 * Math.sin(a * 7 + phase[2])
    // Where one run went over the edge of the lid's middle.
    + .013 * Math.exp(-(Math.atan2(Math.sin(a - phase[0]), Math.cos(a - phase[0])) ** 2) / .05)
  const at: number[] = [], index: number[] = []
  for (let j = 0; j <= across; j++) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2, t = [0, .3, .55, .75, .88, .95, .99, 1][j], far = reach(a) * t
    const y = j === across ? -.0004 : .0024 * Math.sqrt(1 - t ** 8) + .0024 * Math.max(0, 1 - t * 1.9)
    at.push(Math.cos(a) * far, y, Math.sin(a) * far)
  }
  const row = around + 1
  for (let j = 0; j < across; j++) for (let i = 0; i < around; i++) {
    const p = j * row + i
    index.push(p, p + 1, p + row, p + 1, p + row + 1, p + row)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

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
  // A tin lid with a rolled rim, and the shade where it meets the counter.
  const lid = [[0, .0038], [.04, .0038], [.0425, .0045], [.0445, .0082], [.0462, .0088], [.0475, .0072], [.0468, .0008], [.044, .0002]]
  g.add(new T.Mesh(new T.LatheGeometry(lid.reverse().map(([x, y]) => new T.Vector2(x, y)), 40), plate()))
  soot ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const shade = c.createRadialGradient(32, 32, 16, 32, 32, 32)
    shade.addColorStop(0, '#000000a0')
    shade.addColorStop(1, '#00000000')
    c.fillStyle = shade
    c.fillRect(0, 0, 64, 64)
  }) })
  const shade = new T.Mesh(new T.PlaneGeometry(.135, .135).rotateX(-Math.PI / 2), soot)
  shade.position.y = .0006
  g.add(shade)
  const wax = new T.Mesh(stick(height, r), glowing())
  g.add(wax)
  const pool = new T.Mesh(puddle(r), cold)
  pool.position.y = .0036
  g.add(pool)
  // Fat drops that fell beyond the pool and set as flat buttons.
  for (let i = 0; i < 5; i++) {
    const a = r() * 6.3, far = .032 + r() * .022, size = .0022 + r() * .003
    const drop = new T.Mesh(new T.SphereGeometry(size, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), cold)
    drop.position.set(Math.cos(a) * far, far > .044 ? 0 : .0037, Math.sin(a) * far)
    drop.scale.set(1, .5, .75 + r() * .4)
    drop.rotation.y = r() * 3
    g.add(drop)
  }
  // The wick curls over, black, with its foot still waxed.
  const wick = new T.CatmullRomCurve3([[0, height - .005, 0], [0, height + .002, 0], [.0008, height + .007, 0], [.0032, height + .0095, 0]].map(([x, y, z]) => new T.Vector3(x, y, z)))
  g.add(new T.Mesh(new T.TubeGeometry(wick, 10, .00085, 6), new T.MeshStandardMaterial({ color: '#1a1310', roughness: .95 })))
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
    wax.material = burn > .3 ? glowing() : cold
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
