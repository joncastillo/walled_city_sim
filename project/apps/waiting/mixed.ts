export function mixed<One>(list: One[]) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [out[i], out[other]] = [out[other], out[i]]
  }
  return out
}
