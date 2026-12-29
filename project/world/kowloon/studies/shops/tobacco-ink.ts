import { random } from './kit'
import { artImage } from './art'

// A stroke the picture's edge cuts through leaves a stub against that edge. Small stubs are rubbed out whole.
function dropStubs(px: Uint8ClampedArray, width: number, height: number) {
  const original = px.slice()
  const seen = new Uint8Array(width * height)
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || px[start * 4 + 3] < 24) continue
    const found = [start]
    seen[start] = 1
    let left = width, right = 0, top = height, bottom = 0
    for (let k = 0; k < found.length; k++) {
      const x = found[k] % width, y = Math.floor(found[k] / width)
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = x + dx, b = y + dy, n = b * width + a
        if (a < 0 || b < 0 || a >= width || b >= height || seen[n] || px[n * 4 + 3] < 24) continue
        seen[n] = 1
        found.push(n)
      }
    }
    const cut = found.some(n => clearance(n % width, Math.floor(n / width), width, height) < 2)
    if (!cut) continue
    const stub = right - left < width * .08 && bottom - top < height * .45
    for (const n of found) {
      const gap = clearance(n % width, Math.floor(n / width), width, height)
      // Erode from both sides towards a narrower tip instead of fading a square end.
      const radius = Math.ceil((width * .014 - gap) / 3)
      if (stub || gap < 2 || (radius > 0 && !inside(original, n, width, radius))) px[n * 4 + 3] = 0
    }
  }
}

// Include the cut around the dark arc at the lower right of the P15 redraw.
function clearance(x: number, y: number, w: number, h: number) {
  const arc = Math.max(.6 * w - x, h * Math.max(.5, 1.18 - x / w * .82) - y)
  return Math.min(x, w - 1 - x, y, h - 1 - y, arc)
}

function inside(px: Uint8ClampedArray, n: number, width: number, radius: number) {
  if (n % width < radius || n % width >= width - radius || n < width * radius || n >= px.length / 4 - width * radius) return false
  for (let d = 1; d <= radius; d++) {
    if (px[(n - d) * 4 + 3] < 24 || px[(n + d) * 4 + 3] < 24 ||
        px[(n - d * width) * 4 + 3] < 24 || px[(n + d * width) * 4 + 3] < 24) return false
  }
  return true
}

// Only the dark strokes of the picture: a pixel is ink where it is well below its blurred surroundings.
export function ink(width: number, height: number) {
  const sheet = () => {
    const c = document.createElement('canvas')
    c.width = width
    c.height = height
    return c.getContext('2d', { willReadFrequently: true })!
  }
  const sharp = sheet(), soft = sheet()
  sharp.imageSmoothingQuality = 'high'
  sharp.drawImage(artImage('scrawl'), 0, 0, width, height)
  soft.filter = `blur(${width / 45}px)`
  soft.drawImage(sharp.canvas, 0, 0)
  const out = sharp.getImageData(0, 0, width, height), around = soft.getImageData(0, 0, width, height).data, px = out.data
  const flow = random(4021)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4
    const drop = 1 - (px[i] + px[i + 1] + px[i + 2] + 3) / (around[i] + around[i + 1] + around[i + 2] + 3)
    // A short transition keeps the centre solid while retaining subpixel coverage.
    const t = Math.max(0, Math.min(1, (drop - .18) / .045))
    px[i] = 24; px[i + 1] = 18; px[i + 2] = 17
    px[i + 3] = clearance(x, y, width, height) < 0 || t < .21 ? 0 : t * t * (3 - 2 * t) * (218 + flow() * 34)
  }
  dropStubs(px, width, height)
  sharp.putImageData(out, 0, 0)
  return sharp.canvas
}
