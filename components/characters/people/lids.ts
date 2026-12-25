import * as T from 'three'

// The head atlases were projected with the eyes open, so the skin that folds down in a blink carries a picture
// of the eye. Paint that skin over, with a lash line along its lower edge. One repaint for each head atlas.
const painted = new WeakMap<T.Texture, T.Texture>()

// Fill the lid's part of a photo picture from the skin right round it, so that it takes the same light and shade
// as its neighbours and has no edge, then lay a little of the cheek's grain back on.
function blendLid(c: CanvasRenderingContext2D, triangles: (readonly [number, number])[][], down: number) {
  const all = triangles.flat(), grow = c.canvas.width / 160
  const x0 = Math.floor(Math.min(...all.map(p => p[0])) - grow * 3), y0 = Math.floor(Math.min(...all.map(p => p[1])) - grow * 3)
  const w = Math.ceil(Math.max(...all.map(p => p[0])) + grow * 3) - x0, h = Math.ceil(Math.max(...all.map(p => p[1])) + grow * 3) - y0
  // Worked small: the fill only has to be smooth.
  const k = Math.min(1, 72 / w), sw = Math.ceil(w * k), sh = Math.ceil(h * k)
  const layer = (width: number, height: number) => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return [canvas, canvas.getContext('2d', { willReadFrequently: true })!] as const
  }
  const [mask, m] = layer(w, h)
  m.lineWidth = grow
  m.lineJoin = 'round'
  for (const t of triangles) {
    m.beginPath()
    for (const [x, y] of t) m.lineTo(x - x0, y - y0)
    m.closePath()
    m.fill()
    m.stroke()
  }
  const [, sm] = layer(sw, sh)
  sm.drawImage(mask, 0, 0, sw, sh)
  const inside = sm.getImageData(0, 0, sw, sh).data
  const [small, s] = layer(sw, sh)
  s.drawImage(c.canvas, x0, y0, w, h, 0, 0, sw, sh)
  const picture = s.getImageData(0, 0, sw, sh), d = picture.data
  const holes: number[] = []
  for (let y = 1; y < sh - 1; y++) for (let x = 1; x < sw - 1; x++) if (inside[(y * sw + x) * 4 + 3] > 0) holes.push((y * sw + x) * 4)
  for (let pass = 0; pass < 300; pass++) for (const i of holes) for (let n = 0; n < 3; n++)
    d[i + n] = (d[i + n - 4] + d[i + n + 4] + d[i + n - sw * 4] + d[i + n + sw * 4] + 2) >> 2
  s.putImageData(picture, 0, 0)
  const [patch, p] = layer(w, h)
  p.drawImage(small, 0, 0, w, h)
  p.globalAlpha = .28
  p.drawImage(c.canvas, x0, y0 + down, w, h, 0, 0, w, h)
  p.globalAlpha = 1
  p.globalCompositeOperation = 'destination-in'
  p.filter = `blur(${grow / 3}px)`
  p.drawImage(mask, 0, 0)
  c.drawImage(patch, x0, y0)
}

// photo is for a head painted from a photo (own_head.py): one flat tone reads as a grey disc on it.
export function closableLids(map: T.Texture, geometry: T.BufferGeometry, blink: number, photo = false) {
  const done = painted.get(map)
  if (done) return done
  const image = map.image as CanvasImageSource & { width: number, height: number }
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0)
  const at = geometry.getAttribute('position'), uv = geometry.getAttribute('uv'), shut = geometry.morphAttributes.position![blink]
  const index = geometry.index!
  const moves = (i: number) => Math.hypot(shut.getX(i), shut.getY(i), shut.getZ(i)) > .0008
  const point = (i: number) => [uv.getX(i) * canvas.width, (map.flipY ? 1 - uv.getY(i) : uv.getY(i)) * canvas.height] as const
  // Vertices are split along seams, so edges are matched by where they are.
  const place = (i: number) => [at.getX(i), at.getY(i), at.getZ(i)].map(x => x.toFixed(5)).join()
  const edge = (a: number, b: number) => [place(a), place(b)].sort().join('|')
  for (const side of [-1, 1]) {
    const lid: number[][] = [], fold: number[][] = [], margin = new Map<string, [number, number]>(), around: number[] = []
    for (let i = 0; i < index.count; i += 3) {
      const t = [0, 1, 2].map(k => index.getX(i + k))
      if (Math.sign(at.getX(t[0])) !== side) continue
      const moving = t.filter(moves)
      if (moving.length === 3) lid.push(t)
      else if (moving.length) {
        fold.push(t)
        around.push(...t.filter(v => !moves(v)))
      }
    }
    if (!lid.length) continue
    const height = lid.flat().reduce((sum, i) => sum + at.getY(i), 0) / (lid.length * 3)
    // The skin colour is the middle tone of the still skin above the eye, clear of the painted crease.
    const above = around.filter(i => at.getY(i) > height + .003)
    if (!above.length) continue
    const samples = above.map(i => {
      const [x, y] = point(i)
      return c.getImageData(x, y - canvas.height / 160, 1, 1).data
    }).sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2])
    const tone = Array.from(samples[Math.floor(samples.length * .6)].slice(0, 3))
    const colour = (dim: number) => `rgb(${tone.map(x => Math.round(x * dim)).join()})`
    if (photo) {
      const rows = lid.flat().map(i => point(i)[1])
      const shape = [...lid, ...fold.filter(t => t.reduce((sum, i) => sum + at.getY(i), 0) / 3 >= height + .002)]
      blendLid(c, shape.map(t => t.map(point)), (Math.max(...rows) - Math.min(...rows)) * 2.5)
    }
    c.fillStyle = c.strokeStyle = colour(.88)
    c.lineWidth = canvas.width / 700
    c.lineJoin = c.lineCap = 'round'
    // The skin between the lid and the brow stretches in a blink, so its painted crease is softened.
    c.globalAlpha = .75
    for (const t of photo ? [] : fold) {
      if (t.reduce((sum, i) => sum + at.getY(i), 0) / 3 < height + .002) continue
      c.beginPath()
      for (const i of t) c.lineTo(...point(i))
      c.fill()
    }
    c.globalAlpha = 1
    for (const t of lid) {
      c.beginPath()
      for (const i of t) c.lineTo(...point(i))
      c.closePath()
      if (!photo) {
        c.fill()
        c.stroke()
      }
      for (let k = 0; k < 3; k++) {
        const a = t[k], b = t[(k + 1) % 3], key = edge(a, b)
        if (margin.has(key)) margin.delete(key)
        else margin.set(key, [a, b])
      }
    }
    // The lashes: the lower part of the lid's outline.
    c.strokeStyle = colour(.42)
    c.lineWidth = canvas.width / 800
    // A photo head has its own lash line; a drawn one shows as a jagged edge at the corners.
    const across = lid.flat().map(i => at.getX(i))
    const middle = (Math.min(...across) + Math.max(...across)) / 2, half = (Math.max(...across) - Math.min(...across)) / 2
    // On a photo head the line is softened, so that it does not show as a jagged edge at the corners.
    c.filter = photo ? `blur(${canvas.width / 2000}px)` : 'none'
    for (const [a, b] of margin.values()) {
      if ((at.getY(a) + at.getY(b)) / 2 > height) continue
      // Not at the corners, where the outline turns up and draws a black hook.
      if (photo && Math.max(Math.abs(at.getX(a) - middle), Math.abs(at.getX(b) - middle)) > half * .72) continue
      c.beginPath()
      c.moveTo(...point(a))
      c.lineTo(...point(b))
      c.stroke()
    }
    c.filter = 'none'
  }
  const out = new T.CanvasTexture(canvas)
  out.colorSpace = map.colorSpace
  out.flipY = map.flipY
  out.anisotropy = map.anisotropy
  out.wrapS = map.wrapS
  out.wrapT = map.wrapT
  out.channel = map.channel
  out.name = map.name
  painted.set(map, out)
  return out
}
