import * as T from 'three'

// The head atlases were projected with the eyes open, so the skin that folds down in a blink carries a picture
// of the eye. Paint that skin over, with a lash line along its lower edge. One repaint for each head atlas.
const painted = new WeakMap<T.Texture, T.Texture>()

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
      // Copy the cheek under the eye over the lid and the fold above it, so both keep this face's colour and grain.
      const rows = lid.flat().map(i => point(i)[1])
      const down = (Math.max(...rows) - Math.min(...rows)) * 2.5
      const patch = document.createElement('canvas')
      patch.width = canvas.width
      patch.height = canvas.height
      const p = patch.getContext('2d')!
      // A soft mask, so the copy has no edge.
      p.filter = `blur(${canvas.width / 600}px)`
      p.lineWidth = canvas.width / 300
      for (const t of [...lid, ...fold.filter(t => t.reduce((sum, i) => sum + at.getY(i), 0) / 3 >= height + .002)]) {
        p.beginPath()
        for (const i of t) p.lineTo(...point(i))
        p.closePath()
        p.fill()
        p.stroke()
      }
      p.filter = 'none'
      p.globalCompositeOperation = 'source-in'
      p.drawImage(canvas, 0, -down)
      // Lids sit a little in the shade of the brow.
      p.globalCompositeOperation = 'source-atop'
      p.fillStyle = 'rgba(70, 35, 20, .22)'
      p.fillRect(0, 0, patch.width, patch.height)
      c.drawImage(patch, 0, 0)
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
    for (const [a, b] of photo ? [] : margin.values()) {
      if ((at.getY(a) + at.getY(b)) / 2 > height) continue
      c.beginPath()
      c.moveTo(...point(a))
      c.lineTo(...point(b))
      c.stroke()
    }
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
