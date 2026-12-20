import * as T from 'three'
import { random } from '../../../engine/objects'

// Procedural skins for the service run: painted grime textures (multiplied by the vertex tint) and, per vertex,
// dust on top faces, soot underneath and rust bleeding from the joints.
function canvas(seed: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void) {
  const el = document.createElement('canvas')
  el.width = el.height = 256
  const c = el.getContext('2d')!
  c.fillStyle = '#e6e4de'
  c.fillRect(0, 0, 256, 256)
  draw(c, random(seed))
  const map = new T.CanvasTexture(el)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
// Soft round stains, drawn again across the edges so the tile repeats.
function blots(c: CanvasRenderingContext2D, r: () => number, n: number, rgb: string, alpha: number, size: number) {
  for (let k = 0; k < n; k++) {
    const x = r() * 256, y = r() * 256, w = 2 + r() * r() * size, a = alpha * (.4 + r() * .6)
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, w)
      g.addColorStop(0, `rgba(${rgb},${a})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g
      c.fillRect(x + dx - w, y + dy - w, w * 2, w * 2)
    }
  }
}
const specks = (c: CanvasRenderingContext2D, r: () => number, n: number, colors: string[]) => {
  for (let k = 0; k < n; k++) {
    c.fillStyle = colors[Math.floor(r() * colors.length)]
    c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
  }
}

export function skins() {
  // Old paint: blistered rust, lime runs and dark grime. u runs along the pipe (one tile per half metre), v round it.
  const metal = canvas(41, (c, r) => {
    blots(c, r, 60, '40,32,24', .5, 40)
    blots(c, r, 26, '128,58,18', .85, 22)
    blots(c, r, 40, '210,200,176', .5, 14)
    for (let k = 0; k < 70; k++) { c.fillStyle = `rgba(${r() < .6 ? '45,30,18' : '120,62,24'},${.15 + r() * .35})`; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 10 + r() * 60) }
    specks(c, r, 1400, ['#3a2416', '#7a4a26', '#1d1a16', '#f4efe2'])
  })
  // Rubber and plastic hose: ribbed, crazed and caked with pale dust.
  const rubber = canvas(77, (c, r) => {
    for (let x = 0; x < 256; x += 8) { c.fillStyle = 'rgba(20,18,16,.35)'; c.fillRect(x, 0, 2, 256) }
    blots(c, r, 70, '35,30,24', .6, 30)
    blots(c, r, 55, '250,240,214', .55, 24)
    c.strokeStyle = 'rgba(25,20,15,.55)'
    for (let k = 0; k < 160; k++) { let x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 3; i++) c.lineTo(x += (r() - .5) * 8, y += r() * 9); c.stroke() }
    specks(c, r, 1800, ['#f2ead6', '#cfc6b0', '#3a332a'])
  })
  // Galvanised sheet gone brown: spangle, rust that runs down the slope (v) and settles at the low edge.
  const zinc = canvas(93, (c, r) => {
    for (let k = 0; k < 500; k++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,.14)' : 'rgba(60,66,66,.16)'; c.fillRect(r() * 256, r() * 256, 4 + r() * 10, 4 + r() * 10) }
    blots(c, r, 22, '120,54,16', .75, 24)
    for (let k = 0; k < 90; k++) { const y = r() * 200, g = c.createLinearGradient(0, y, 0, 256); g.addColorStop(0, 'rgba(110,50,16,0)'); g.addColorStop(1, `rgba(110,50,16,${.2 + r() * .5})`); c.fillStyle = g; c.fillRect(r() * 256, y, 1 + r() * 5, 256 - y) }
    const low = c.createLinearGradient(0, 190, 0, 256); low.addColorStop(0, 'rgba(80,38,14,0)'); low.addColorStop(1, 'rgba(80,38,14,.85)'); c.fillStyle = low; c.fillRect(0, 190, 256, 66)
    blots(c, r, 30, '30,26,20', .55, 26)
    specks(c, r, 900, ['#5a2c10', '#221a12', '#e9e6da'])
  })
  // Seen from below, these would be lit only by the dark half of the sky light. The walls either side throw some of it
  // back, so each skin takes a share of the sky light from every side. It dims with the sky, as the walls do.
  const bounce = <M extends T.MeshStandardMaterial>(m: M) => {
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_maps>', '#if NUM_HEMI_LIGHTS > 0\n\tirradiance += hemisphereLights[ 0 ].skyColor * .34;\n#endif\n#include <lights_fragment_maps>')
    }
    m.customProgramCacheKey = () => 'lane-bounce'
    return m
  }
  return {
    metal: bounce(new T.MeshStandardMaterial({ map: metal, bumpMap: metal, bumpScale: .8, vertexColors: true, roughness: .78, metalness: .08 })),
    rubber: bounce(new T.MeshStandardMaterial({ map: rubber, bumpMap: rubber, bumpScale: 1.2, vertexColors: true, roughness: .9 })),
    zinc: bounce(new T.MeshStandardMaterial({ map: zinc, vertexColors: true, roughness: .62, metalness: .12, side: T.DoubleSide })),
  }
}

const hash = (x: number, y: number, z: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n) }
const noise = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - i), v = ease(y - j), w = ease(z - k)
  const mix = T.MathUtils.lerp, row = (b: number, c: number) => mix(hash(i, j + b, k + c), hash(i + 1, j + b, k + c), u)
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w)
}
const dust = new T.Color('#a2967c'), rust = new T.Color('#70320f'), soot = new T.Color('#14110d')

// Tints a placed geometry. joints are the places water sits and rust starts.
export function age(g: T.BufferGeometry, color: string, joints: T.Vector3[], dusty = .75) {
  const at = g.getAttribute('position'), n = g.getAttribute('normal'), tint = new Float32Array(at.count * 3)
  const base = new T.Color(color), c = new T.Color(), p = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const grain = noise(p.x * 13, p.y * 13, p.z * 13), patch = noise(p.x * 3.1 + 5, p.y * 3.1, p.z * 3.1)
    c.copy(base).multiplyScalar(.72 + .5 * patch)
    let near = 1
    for (const j of joints) near = Math.min(near, j.distanceTo(p))
    c.lerp(rust, (1 - T.MathUtils.smoothstep(near, .03, .11 + grain * .1)) * .6)
    c.lerp(soot, Math.max(0, -n.getY(i)) * .45 * patch)
    c.lerp(dust, T.MathUtils.smoothstep(n.getY(i), .15, .85) * dusty * (.45 + .55 * grain))
    tint.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(tint, 3))
  return g
}
