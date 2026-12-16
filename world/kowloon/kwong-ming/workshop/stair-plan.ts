export const steps = 16
export const rise = 0.18
export const tread = 0.255
export const start = 1.78
export const top = start + steps * tread
export const landing = top + 1.56
export const center = -1.1

export function inStair(x: number, z: number, r: number) {
  return x < -0.95 && x > -landing + r && Math.abs(z - center) < 0.87 - r
}

export function elevation(x: number, z: number) {
  if (!inStair(x, z, 0)) return 0
  // Smooth the path over the middle of each tread for the follow camera.
  return rise * Math.min(steps, Math.max(0, (-x - start) / tread + 0.5))
}
