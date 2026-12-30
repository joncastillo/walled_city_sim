// Keep the original in-place order and rounding. Once an entire pass leaves every byte
// unchanged, all remaining passes would repeat the same result.
export function smoothLid(data: Uint8ClampedArray, holes: number[], width: number) {
  const stride = width * 4
  for (let pass = 0; pass < 300; pass++) {
    let changed = false
    for (let i = 0; i < holes.length; i++) {
      const start = holes[i]
      for (let offset = start; offset < start + 3; offset++) {
        const next = (data[offset - 4] + data[offset + 4] + data[offset - stride] + data[offset + stride] + 2) >> 2
        if (next !== data[offset]) {
          data[offset] = next
          changed = true
        }
      }
    }
    if (!changed) return
  }
}
