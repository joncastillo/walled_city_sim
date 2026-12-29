import { T, random, canvasMap } from './kit'

// Limewash over render, width by height in metres: damp climbing from the floor, hand grime, flakes lifted off the
// worst patches and cracks. The height map gives the flakes and cracks their relief.
// flake sets the lifted edge of a flaked patch (its colour and relief) and the render bared inside it.
const paleFlake = { lip: '#e8e2d0b0', rise: '#d8d8d8', core: '#6e685a' }
export function limewash(width: number, tone: string, seed: number, height = 2.6, flake = paleFlake) {
  return wash(width, tone, seed, height, flake)
}

// Keep other shop studies on their original finish.
export function roomWash(width: number, tone: string, seed: number, surface: 'wall' | 'damp' | 'lintel' = 'wall') {
  return wash(width, tone, seed, surface === 'lintel' ? .5 : 2.6, paleFlake, surface)
}

function wash(width: number, tone: string, seed: number, height: number, flake: typeof paleFlake,
  surface?: 'wall' | 'damp' | 'lintel') {
  const lintel = surface === 'lintel'
  const S = 384, W = Math.round(width * S), H = Math.round(height * S)
  const paint = (relief: boolean) => canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = relief ? '#9a9a9a' : tone
    c.fillRect(0, 0, W, H)
    const soft = (color: string, x: number, y: number, reach: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, reach)
      fade.addColorStop(0, color)
      fade.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Brush mottling in the wash.
    for (let i = 0; i < 260; i++) {
      const color = i % 2 ? (relief ? '#b0b0b018' : '#f0ead81c') : (relief ? '#80808018' : '#5a50401c')
      soft(color, r() * W, r() * H, 20 + r() * 90)
    }
    // Runs from the floor above.
    for (let i = 0; i < 26; i++) {
      const x = r() * W, long = H * (.15 + r() * .55), wide = 3 + r() * 16
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#4a32184c')
      run.addColorStop(1, '#4a321800')
      if (!relief) { c.fillStyle = run; c.fillRect(x, 0, wide, long) }
    }
    // Rising damp: a brown tide line, darker and mouldy below it.
    const stride = surface ? 2 : 9
    for (let x = 0; !lintel && x < W; x += stride) {
      const top = H - S * (.34 + .09 * Math.sin(x / 83 + seed) + .05 * Math.sin(x / 31) + r() * .04)
      if (!relief) {
        const damp = c.createLinearGradient(0, top, 0, H)
        damp.addColorStop(0, '#5a432880')
        damp.addColorStop(.08, '#3c32222c')
        damp.addColorStop(1, '#14100ac8')
        c.fillStyle = damp
        c.fillRect(x, top, stride, H - top)
      }
    }
    // Only the colour pass paints dirt. Give it its own sequence so each crack lines up with its groove.
    if (!relief && !lintel) {
      const dirt = surface ? random(seed + 791) : r
      for (let i = 0; i < 700; i++) soft('#10120a58', dirt() * W, H - dirt() ** 3 * S * .55, 2 + dirt() * 9)
      for (let i = 0; i < 90; i++) soft('#3a2a1822', dirt() * W, H - S * (.75 + dirt() * .5), 14 + dirt() * 44)
      // Black damp on the pale wall belongs under the flaking edges and the switch plate.
      if (surface === 'damp') {
        for (let i = 0; i < 1400; i++) {
          soft(i % 9 ? '#15130f36' : '#b7b0a038', dirt() * W, H - dirt() * dirt() * H, 6 + dirt() * 52)
        }
      }
    }
    // Flaked patches, thickest low down: grey render inside a pale lifted edge.
    for (let i = 0; i < (lintel ? 2 : 16); i++) {
      const cx = r() * W, cy = !lintel && i < 10 ? H - r() * S * .8 : r() * H, size = 8 + r() ** 2 * 62
      const points: [number, number][] = []
      let reach = 1
      for (let j = 0; j < 46; j++) {
        // The edge wanders, with small bites out of it.
        reach = Math.max(.5, Math.min(1.15, reach + (r() - .5) * .32))
        const a = j / 46 * Math.PI * 2, d = size * reach * (.9 + r() * .2)
        points.push([cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * .75])
      }
      const trace = (dy: number) => {
        c.beginPath()
        points.forEach(([x, y], j) => j ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))
        c.closePath()
      }
      trace(2.5)
      c.fillStyle = relief ? flake.rise : flake.lip
      c.fill()
      trace(0)
      c.fillStyle = relief ? '#404040' : flake.core
      c.fill()
      c.save()
      c.clip()
      for (let j = 0; j < size * 5; j++) {
        c.fillStyle = j % 2 ? (relief ? '#202020' : '#3a342866') : (relief ? '#707070' : '#a29a8666')
        c.fillRect(cx + (r() - .5) * size * 2.6, cy + (r() - .5) * size * 1.6, 1 + r() * 3, 1 + r() * 3)
      }
      c.restore()
    }
    // Cracks wander down from the ceiling and out of the patches.
    for (let i = 0; i < (lintel ? 1 : 9); i++) {
      let x = r() * W, y = i % 2 ? 0 : r() * H
      c.strokeStyle = relief ? '#202020' : '#2a241a90'
      c.lineWidth = .7 + r() * 1.3
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 14; j++) c.lineTo(x += (r() - .5) * 34, y += r() * 24)
      c.stroke()
    }
    for (let i = 0; i < W * H / 90; i++) {
      c.fillStyle = i % 2 ? (relief ? '#c0c0c030' : '#fff8e41c') : (relief ? '#60606030' : '#1c140c24')
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  const map = paint(false)
  if (surface) {
    // Keep the dark foot of the wall out of the ceiling edge at lower mip levels.
    for (const texture of [map, bumpMap]) texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  }
  return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: surface ? .42 : 1.4, roughness: .94 })
}
