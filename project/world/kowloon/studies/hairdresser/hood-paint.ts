import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

// The finishes of the hood dryer, made once and shared by every dryer. All wear here is inferred.

// Old cream enamel, faded unevenly, with dust, scratches and chips through to the primer and rust.
// Replay the same seed for a linear map with height in red and roughness in green.
function enamelPaint(surface = false) {
  return canvasMap(1024, 512, c => {
    const r = random(1958)
    c.fillStyle = surface ? '#cd7600' : '#deded5'; c.fillRect(0, 0, 1024, 512)
    // Soft patches of nicotine and hairspray film.
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = r() * 512, s = 20 + r() * 90
      const film = surface ? '205,210,0' : i % 3 ? '151,131,96' : '245,245,235'
      // Wrap the film around the back seam of the shell.
      for (const cx of [x, x < 512 ? x + 1024 : x - 1024]) {
        if (cx + s < 0 || cx - s > 1024) continue
        const g = c.createRadialGradient(cx, y, 0, cx, y, s)
        g.addColorStop(0, `rgba(${film},.16)`)
        g.addColorStop(1, `rgba(${film},0)`)
        c.fillStyle = g
        c.fillRect(cx - s, y - s, s * 2, s * 2)
      }
    }
    c.fillStyle = surface ? 'rgba(245,245,0,.35)' : 'rgba(74,62,42,.2)'
    for (let i = 0; i < 5000; i++) c.fillRect(r() * 1024, r() * 512, 1, 1)
    c.lineWidth = .8
    for (let i = 0; i < 160; i++) {
      const x = r() * 1024, y = r() * 512
      c.strokeStyle = surface ? 'rgba(90,225,0,.65)' : i % 2 ? 'rgba(96,84,60,.3)' : 'rgba(250,248,236,.4)'
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 46, y + (r() - .5) * 12); c.stroke()
    }
    // Chips: a yellowed halo, grey primer, then a rusty heart.
    for (let i = 0; i < 46; i++) {
      // Most sit low on the profile, round the mouth and the crown, where the hood gets knocked.
      const x = r() * 1024, y = i < 20 ? r() * 40 : i < 34 ? 470 + r() * 42 : r() * 512, s = 1.5 + r() * r() * 7
      const layers = [
        [1.6, 'rgba(150,112,58,.24)', '#c59b00'],
        [1, '#77756c', '#72d400'],
        [.55, '#5c3a26', '#30ed00'],
      ] as const
      for (const [grow, fill, relief] of layers) {
        c.fillStyle = surface ? relief : fill; c.beginPath()
        for (let k = 0; k < 9; k++) {
          const a = k / 9 * Math.PI * 2, d = s * grow * (.55 + r() * .7)
          c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d)
        }
        c.fill()
      }
    }
  })
}

// The diffuser: spun aluminium punched with rings of holes, with lint and lacquer browning the middle.
function diffuserPaint() {
  return canvasMap(512, 512, c => {
    const r = random(77)
    c.fillStyle = '#a9a79c'; c.fillRect(0, 0, 512, 512)
    for (let d = 8; d < 256; d += 3) { c.strokeStyle = r() < .5 ? 'rgba(60,58,50,.14)' : 'rgba(255,255,248,.12)'; c.beginPath(); c.arc(256, 256, d, 0, Math.PI * 2); c.stroke() }
    for (let ring = 1; ring <= 9; ring++) {
      const d = ring * 25, holes = ring * 7
      for (let k = 0; k < holes; k++) {
        const a = (k + ring * .37) / holes * Math.PI * 2, x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d
        c.fillStyle = '#dedcd0'; c.beginPath(); c.arc(x, y + 1.5, 7.5, 0, Math.PI * 2); c.fill()
        c.fillStyle = '#1b1915'; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill()
      }
    }
    const g = c.createRadialGradient(256, 256, 10, 256, 256, 180)
    g.addColorStop(0, 'rgba(92,64,32,.5)'); g.addColorStop(1, 'rgba(92,64,32,0)')
    c.fillStyle = g; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) { c.strokeStyle = 'rgba(36,26,18,.35)'; const x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 12 - 6, y + r() * 12 - 6, x + r() * 20 - 10, y + r() * 20 - 10); c.stroke() }
  })
}

// Each diagonal bundle passes over one crossing and under the next.
// The tile covers one circumference of the 11 mm flex.
function braidPaint(height = false) {
  const size = 128
  const map = canvasMap(size, size, c => {
    const image = c.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const a = (x + y) / 16, b = (x - y) / 16
      const left = Math.sin(Math.PI * a), right = Math.sin(Math.PI * b)
      const lift = left * right
      const first = Math.abs(left) * (.65 + .35 * lift + .08 * Math.cos(6 * Math.PI * a))
      const second = Math.abs(right) * (.65 - .35 * lift + .08 * Math.cos(6 * Math.PI * b))
      const ridge = Math.max(first, second)
      const tone = 36 + ridge * (55 + 5 * lift)
      const i = (y * size + x) * 4
      image.data[i] = height ? 190 * ridge : tone
      image.data[i + 1] = tone * .83
      image.data[i + 2] = tone * .66
      image.data[i + 3] = 255
    }
    c.putImageData(image, 0, 0)
  })
  if (height) map.colorSpace = T.NoColorSpace
  return map
}

// Rust that has crept down the wall from the bracket's screws, on a clear ground.
function runsPaint() {
  return canvasMap(256, 256, c => {
    const r = random(311)
    for (const [x, long, wide] of [[27, 150, 9], [229, 235, 12], [148, 90, 6], [44, 70, 4], [214, 120, 4]]) {
      for (let y = 0; y < long; y += 2) {
        const t = y / long
        c.fillStyle = `rgba(112,66,30,${(.5 * (1 - t) * (.6 + r() * .4)).toFixed(3)})`
        c.beginPath(); c.ellipse(x + Math.sin(y * .07 + x) * 2 + r() * 1.5, y, wide * (1 - t * .7) / 2, 2.4, 0, 0, Math.PI * 2); c.fill()
      }
    }
  })
}

let made: ReturnType<typeof build> | undefined
function build() {
  const surface = enamelPaint(true)
  surface.colorSpace = T.NoColorSpace
  return {
    enamel: new T.MeshStandardMaterial({
      map: enamelPaint(), roughness: 1, roughnessMap: surface,
      bumpMap: surface, bumpScale: .00036, metalness: 0, envMapIntensity: .5,
    }),
    // Tinted acrylic, clear enough to see the diffuser through it.
    visor: new T.MeshPhongMaterial({
      color: '#6b4526', transparent: true, opacity: .42, depthWrite: false, side: T.DoubleSide, specular: 0xb8b0a0, shininess: 110,
    }),
    diffuser: new T.MeshStandardMaterial({ map: diffuserPaint(), roughness: .42, metalness: .45 }),
    liner: new T.MeshStandardMaterial({ color: '#9b998f', roughness: .45, metalness: .5, side: T.DoubleSide }),
    vinyl: new T.MeshStandardMaterial({ color: '#4a3024', roughness: .48 }),
    bakelite: new T.MeshStandardMaterial({ color: '#211813', roughness: .28 }),
    braid: new T.MeshStandardMaterial({ map: braidPaint(), bumpMap: braidPaint(true), bumpScale: .00042, roughness: .83 }),
    runs: new T.MeshStandardMaterial({ map: runsPaint(), roughness: .9, transparent: true, depthWrite: false }),
  }
}
export const hoodFinishes = () => made ??= build()
