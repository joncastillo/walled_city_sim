import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { random, type Cell, type Finish } from './lot-3-kit'

// The painted finishes the Fable lots share. Each is painted once on a canvas in pale tones, and the parts tint it
// through their vertex colours. All are invented surfaces judged against public/references/study-5.jpg and city4.jpg:
// grey cement render gone dark with soot and rain, rust bleeding from every fixing.
type Pen = CanvasRenderingContext2D
const made = new Map<string, Finish>()
function once(key: string, make: () => Finish) {
  let f = made.get(key)
  if (!f) made.set(key, f = make())
  return f
}

// Fine grain over the whole canvas: each pixel pushed lighter or darker.
export function grain(c: Pen, w: number, h: number, depth: number, seed: number) {
  const image = c.getImageData(0, 0, w, h), d = image.data, r = random(seed)
  for (let i = 0; i < d.length; i += 4) {
    const k = (r() - .5) * depth * (r() < .08 ? 3 : 1)
    d[i] += k; d[i + 1] += k; d[i + 2] += k
  }
  c.putImageData(image, 0, 0)
}
// Draw something that may cross the canvas edge at each wrapped place, so the texture tiles without a seam.
function wrapped(w: number, h: number, draw: (dx: number, dy: number) => void) {
  for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) draw(dx, dy)
}
// Soft cloudy patches.
export function blotches(c: Pen, w: number, h: number, n: number, size: number, colors: string[], seed: number) {
  const r = random(seed)
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = size * (.4 + r()), col = colors[i % colors.length]
    wrapped(w, h, (dx, dy) => {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, s)
      g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(x + dx - s, y + dy - s, s * 2, s * 2)
    })
  }
}
// Runs of dirty water down a wall: thin, long, fading at the foot.
export function runs(c: Pen, w: number, h: number, n: number, long: number, colors: string[], seed: number, wrap = true) {
  const r = random(seed)
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, len = long * (.3 + r() * r() * 1.4), wide = 1 + r() * r() * 9, col = colors[i % colors.length]
    const draw = (dx: number, dy: number) => {
      const g = c.createLinearGradient(0, y + dy, 0, y + dy + len)
      g.addColorStop(0, col.slice(0, 7) + '00'); g.addColorStop(.12, col); g.addColorStop(1, col.slice(0, 7) + '00')
      c.fillStyle = g
      c.fillRect(x + dx, y + dy, wide, len)
    }
    if (wrap) wrapped(w, h, draw); else draw(0, 0)
  }
}
// Hairline cracks: short wandering lines.
function cracks(c: Pen, w: number, h: number, n: number, seed: number) {
  const r = random(seed)
  c.lineWidth = 1
  for (let i = 0; i < n; i++) {
    let x = r() * w, y = r() * h, a = r() * 6.28
    c.strokeStyle = 'rgba(40,36,30,' + (.25 + r() * .3) + ')'
    c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 14 + r() * 30; k++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 7; y += Math.sin(a) * 7 + 2; c.lineTo(x, y) }
    c.stroke()
  }
}
function standard(map: T.Texture, o: T.MeshStandardMaterialParameters = {}) {
  map.anisotropy = 8
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .9, ...o })
}
// A small tiling relief map used under several finishes.
function relief(seed: number, size = 256, coarse = 60) {
  const map = canvasMap(size, size, c => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, size, size)
    blotches(c, size, size, coarse, size / 9, ['#a0a0a070', '#60606070'], seed)
    grain(c, size, size, 70, seed + 1)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// Cement render, one tile 3.1 m wide and 5.44 m (two storeys) high.
export const render = () => once('render', () => {
  const S = 1024
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#cfcac0'; c.fillRect(0, 0, S, S)
    blotches(c, S, S, 46, 190, ['#e2ddd230', '#8f897c38', '#a39d9030', '#77726838'], 11)
    blotches(c, S, S, 160, 34, ['#5a564e22', '#ece8de22', '#6d6a5c26'], 12)
    // Patches of newer cement, trowelled square, and a few where the skin fell off to the brown coat.
    const r = random(13)
    for (let i = 0; i < 5; i++) {
      const x = r() * (S - 220), y = r() * (S - 90), w = 50 + r() * 150, h = 22 + r() * 50
      c.fillStyle = i % 3 ? 'rgba(170,166,156,.3)' : 'rgba(140,128,110,.3)'
      c.beginPath(); c.moveTo(x, y + r() * 4); c.lineTo(x + w, y + r() * 5); c.lineTo(x + w - r() * 6, y + h); c.lineTo(x + r() * 6, y + h - r() * 5); c.fill()
      c.strokeStyle = 'rgba(60,56,48,.16)'; c.stroke()
    }
    runs(c, S, S, 230, 300, ['#4a463e40', '#3a383230', '#5d594e3a', '#e8e4d82c', '#3f423830'], 14)
    runs(c, S, S, 60, 520, ['#2e2c2838', '#474a3c30'], 15)
    cracks(c, S, S, 16, 16)
    grain(c, S, S, 30, 17)
  })
  const bump = relief(21)
  bump.repeat.set(5, 9)
  return { material: standard(map, { bumpMap: bump, bumpScale: 1.4, roughness: .94 }), tile: [3.1, 5.44] }
})

// Painted iron: chipped gloss paint with rust at the chips. One tile is half a metre.
export const iron = () => once('iron', () => {
  const S = 256
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#d9d6d0'; c.fillRect(0, 0, S, S)
    blotches(c, S, S, 30, 40, ['#ffffff30', '#8a857a40'], 31)
    const r = random(32)
    blotches(c, S, S, 14, 46, ['#8a4a2430', '#5a3a2428'], 35)
    for (let i = 0; i < 70; i++) {
      const x = r() * S, y = r() * S, s = .6 + r() * r() * r() * 7
      c.fillStyle = i % 3 ? 'rgba(122,62,30,.5)' : 'rgba(64,36,22,.55)'
      c.beginPath(); c.ellipse(x, y, s, s * (.4 + r()), r() * 3, 0, 6.3); c.fill()
      c.fillStyle = 'rgba(140,78,36,.13)'; c.fillRect(x - s / 2, y, s, 8 + r() * 26)
    }
    grain(c, S, S, 26, 33)
  })
  return { material: standard(map, { roughness: .62, metalness: .25, bumpMap: relief(34, 128, 30), bumpScale: .6 }), tile: [.5, .5] }
})

// Bare and painted timber and bamboo: grain running up.
export const wood = () => once('wood', () => {
  const S = 256
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#d6cfc0'; c.fillRect(0, 0, S, S)
    const r = random(41)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 2 ? 'rgba(90,70,48,.14)' : 'rgba(255,250,236,.12)'
      c.fillRect(r() * S, 0, 1 + r() * 2, S)
    }
    blotches(c, S, S, 20, 30, ['#5a483430'], 42)
    grain(c, S, S, 18, 43)
  })
  return { material: standard(map, { roughness: .8 }), tile: [.35, .9] }
})

// Moulded plastic and enamel: smooth, a little gloss, light scuffs.
export const plastic = () => once('plastic', () => {
  const S = 128
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#e8e6e2'; c.fillRect(0, 0, S, S)
    const r = random(51)
    for (let i = 0; i < 70; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(60,50,40,.12)'; c.fillRect(r() * S, r() * S, 2 + r() * 22, 1) }
    blotches(c, S, S, 10, 30, ['#6a5a4a20'], 52)
    grain(c, S, S, 8, 53)
  })
  return { material: standard(map, { roughness: .38 }), tile: [.3, .3] }
})

// Brass and other bright metal: polished where hands reach, brown where they do not.
export const brass = () => once('brass', () => {
  const S = 256
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#e6dfd0'; c.fillRect(0, 0, S, S)
    blotches(c, S, S, 40, 46, ['#7a5a3050', '#ffffff40', '#5a4a3038'], 55)
    runs(c, S, S, 40, 120, ['#4a3a2040', '#3a5a4830'], 56)
    const r = random(57)
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(r() * S, r() * S, 10 + r() * 40, 1) }
    grain(c, S, S, 10, 58)
  })
  return { material: standard(map, { roughness: .32, metalness: .85 }), tile: [.4, .4] }
})

// Woven cotton, seen from both sides. One tile is a quarter metre of fine plain weave: threads a millimetre apart,
// no two alike, with slubs and a few pulled threads. A garment lays its own UVs over this (see garment in
// lot-3-fittings.ts): a shirt at true size, a towel much enlarged so the same threads read as terry loops, denim
// turned on the bias so they read as twill.
export const cloth = () => once('cloth', () => {
  const S = 256
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#e9e6e0'; c.fillRect(0, 0, S, S)
    const r = random(60)
    for (let i = 0; i < S; i++) {
      c.fillStyle = 'rgba(70,64,56,' + (.02 + r() * r() * .16) + ')'; c.fillRect(i, 0, 1, S)
      c.fillStyle = 'rgba(70,64,56,' + (.02 + r() * r() * .13) + ')'; c.fillRect(0, i, S, 1)
      if (r() < .12) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(i, 0, 1, S) }
    }
    // Slubs: short thick places in a thread, across and down.
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 3 ? 'rgba(255,252,244,.22)' : 'rgba(60,54,46,.14)'; i % 2 ? c.fillRect(r() * S, r() * S, 4 + r() * 12, 1) : c.fillRect(r() * S, r() * S, 1, 4 + r() * 12) }
    blotches(c, S, S, 8, 80, ['#70685814', '#ffffff14'], 61)
    grain(c, S, S, 10, 62)
  })
  return { material: standard(map, { roughness: 1, side: T.DoubleSide }), tile: [.25, .25] }
})

// Corrugated sheet: ridges 76 mm apart drawn across the tile, rust creeping from the laps and nail rows.
export const sheet = () => once('sheet', () => {
  const S = 512, ridges = 10
  const paint = (flat: boolean) => canvasMap(S, S, c => {
    c.fillStyle = flat ? '#808080' : '#d2d0c8'; c.fillRect(0, 0, S, S)
    for (let i = 0; i < ridges; i++) {
      const x = i * S / ridges, g = c.createLinearGradient(x, 0, x + S / ridges, 0)
      if (flat) { g.addColorStop(0, '#303030'); g.addColorStop(.5, '#d0d0d0'); g.addColorStop(1, '#303030') }
      else { g.addColorStop(0, 'rgba(40,36,30,.5)'); g.addColorStop(.35, 'rgba(255,255,255,.22)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,36,30,.5)') }
      c.fillStyle = g; c.fillRect(x, 0, S / ridges + 1, S)
    }
    if (flat) return
    runs(c, S, S, 150, 200, ['#7a401e70', '#4e2c1870', '#8a542a50', '#2e2a2440'], 71)
    blotches(c, S, S, 40, 50, ['#6e3a1c50', '#3a281c40', '#f0eee430'], 72)
    const r = random(73)
    c.fillStyle = '#3a2a1e'
    for (let x = 12; x < S; x += S / ridges * 2) for (const y of [20, 250, 480]) c.fillRect(x + r() * 4, y + r() * 6, 4, 4)
    grain(c, S, S, 22, 74)
  })
  const bump = paint(true)
  bump.colorSpace = T.NoColorSpace
  return { material: standard(paint(false), { roughness: .7, metalness: .3, bumpMap: bump, bumpScale: 4, side: T.DoubleSide }), tile: [.76, 2] }
})

// A flat roof and shop floor: screed with bitumen patches, puddle marks and dirt.
export const screed = () => once('screed', () => {
  const S = 512
  const map = canvasMap(S, S, c => {
    c.fillStyle = '#b9b5aa'; c.fillRect(0, 0, S, S)
    blotches(c, S, S, 50, 90, ['#6e6a6048', '#d6d2c630', '#4a483e40', '#8a846c38'], 81)
    const r = random(82)
    blotches(c, S, S, 9, 60, ['#2a282650'], 86)
    for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(40,38,36,.3)'; c.fillRect(r() * S, r() * S, 20 + r() * 90, 6 + r() * 14) }
    cracks(c, S, S, 22, 83)
    grain(c, S, S, 34, 84)
  })
  return { material: standard(map, { roughness: .95, bumpMap: relief(85), bumpScale: 1.2 }), tile: [2.4, 2.4] }
})

// Leaves: four shapes on a clear ground. Cells are quarters of the width.
export const leaf = () => once('leaf', () => {
  const S = 256
  const map = canvasMap(S, 128, c => {
    const blade = (x: number, w: number, tone: string, vein: string) => {
      c.fillStyle = tone
      c.beginPath(); c.moveTo(x, 126); c.bezierCurveTo(x - w, 90, x - w * .8, 30, x, 2); c.bezierCurveTo(x + w * .8, 30, x + w, 90, x, 126); c.fill()
      c.strokeStyle = vein; c.lineWidth = 1.5
      c.beginPath(); c.moveTo(x, 124); c.lineTo(x, 6); c.stroke()
      for (let y = 20; y < 116; y += 14) { c.beginPath(); c.moveTo(x, y + 10); c.lineTo(x - w * .6, y); c.moveTo(x, y + 10); c.lineTo(x + w * .6, y); c.stroke() }
    }
    blade(32, 24, '#ccd8b8', '#eef4dc'); blade(96, 13, '#bcd0a8', '#dfeaca'); blade(160, 28, '#d2dcb0', '#f0f2d6')
    // The fourth is a spray of small leaves on a stem.
    c.strokeStyle = '#b8b094'; c.lineWidth = 2; c.beginPath(); c.moveTo(224, 126); c.lineTo(224, 6); c.stroke()
    c.fillStyle = '#c6d6ae'
    for (let y = 10; y < 118; y += 12) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(224 + s * 13, y + (s > 0 ? 5 : 0), 12, 5, s * .5, 0, 6.3); c.fill() }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return { material: standard(map, { roughness: .7, side: T.DoubleSide, alphaTest: .5 }), tile: [0, 0] }
})
export const leafCell = (i: number): Cell => [i % 4 / 4 + .005, 0, i % 4 / 4 + .245, 1]

// Stains laid over walls as clear films: eight columns of runs (dark soot, rust and green slime by turns) in the
// upper three quarters, and four soft blobs below for the dirt and shade where a thing meets the ground.
export const stain = () => once('stain', () => {
  const S = 512
  const map = canvasMap(S, S, c => {
    const kinds = [['#2c2a2670', '#3c3a3460'], ['#6e381a80', '#4a281670'], ['#2c2a2670', '#44483a60'], ['#3a4a3060', '#2c2a2660'],
      ['#2a282480', '#4a463c50'], ['#7a421e70', '#2c2a2650'], ['#e6e2d450', '#cfcabb40'], ['#28262290', '#3a383260']]
    kinds.forEach((colors, k) => {
      c.save(); c.beginPath(); c.rect(k * 64 + 2, 0, 60, 380); c.clip()
      const r = random(90 + k)
      for (let i = 0; i < 26; i++) {
        const x = k * 64 + 4 + r() * 54, len = 380 * (.2 + r() * r() * .8), wide = 1 + r() * r() * 10
        const g = c.createLinearGradient(0, 0, 0, len)
        g.addColorStop(0, colors[i % 2]); g.addColorStop(1, colors[i % 2].slice(0, 7) + '00')
        c.fillStyle = g; c.fillRect(x, 0, wide, len)
      }
      // A dirty band where the water gathers along the top.
      const g = c.createLinearGradient(0, 0, 0, 46)
      g.addColorStop(0, colors[0]); g.addColorStop(1, colors[0].slice(0, 7) + '00')
      c.fillStyle = g; c.fillRect(k * 64, 0, 64, 46)
      c.restore()
    })
    for (let k = 0; k < 4; k++) {
      const x = k * 128 + 64, g = c.createRadialGradient(x, 448, 0, x, 448, 60)
      g.addColorStop(0, 'rgba(12,10,8,' + [.8, .6, .45, .7][k] + ')'); g.addColorStop(k === 3 ? .75 : .5, 'rgba(12,10,8,' + [.45, .3, .2, .6][k] + ')'); g.addColorStop(1, 'rgba(12,10,8,0)')
      c.fillStyle = g; c.fillRect(k * 128, 384, 128, 128)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const material = new T.MeshStandardMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  return { material, tile: [0, 0] }
})
export const stainCell = (i: number): Cell => [(i % 8) / 8 + .006, .26, (i % 8) / 8 + .119, 1]
export const blobCell = (i: number): Cell => [(i % 4) / 4 + .004, .004, (i % 4) / 4 + .246, .246]

// A lit fluorescent tube or bulb.
export const lamp = () => once('lamp', () => ({ material: new T.MeshBasicMaterial({ color: '#f4fff4', vertexColors: true, userData: { lamp: true } }), tile: [0, 0] as [number, number] }))

// An atlas painted by the caller: a lot's own signboards, labels and panes. Cells come from px().
export function atlas(key: string, size: number, draw: (c: Pen) => void, o: T.MeshStandardMaterialParameters = {}) {
  return once(key, () => {
    const map = canvasMap(size, size, draw)
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    return { material: standard(map, { roughness: .75, ...o }), tile: [0, 0] }
  })
}
// A cell from pixel corners on a square canvas of the given size, shrunk half a pixel so neighbours do not bleed.
export const px = (size: number, x: number, y: number, w: number, h: number): Cell =>
  [(x + .5) / size, 1 - (y + h - .5) / size, (x + w - .5) / size, 1 - (y + .5) / size]
