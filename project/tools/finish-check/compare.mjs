// Compare small patches before comparing individual pixels. Two renderers can put samples on opposite
// sides of a thread while giving a patch the same colour. Keep a separate score for lost texture detail.
export function difference(a, b, width) {
  if (!width || width % 4 || a.length !== b.length || a.length % (width * 16)) throw Error('Expected matching RGBA tiles')
  let colour = 0, detail = 0, raw = 0
  const height = a.length / (4 * width)
  for (let y = 0; y < height; y += 4) for (let x = 0; x < width; x += 4) {
    for (let channel = 0; channel < 3; channel++) {
      let sum = 0, edgeA = 0, edgeB = 0
      for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) {
        const i = ((y + v) * width + x + u) * 4 + channel
        sum += a[i] - b[i]
        raw += Math.abs(a[i] - b[i])
        if (u) {
          edgeA += Math.abs(a[i] - a[i - 4])
          edgeB += Math.abs(b[i] - b[i - 4])
        }
        if (v) {
          edgeA += Math.abs(a[i] - a[i - width * 4])
          edgeB += Math.abs(b[i] - b[i - width * 4])
        }
      }
      colour += Math.abs(sum)
      detail += Math.abs(edgeA - edgeB)
    }
  }
  const percent = value => +(value * 100 / (width * height * 3 * 255)).toFixed(3)
  return { colour: percent(colour), detail: percent(detail * 16 / 24), pixel: percent(raw) }
}
