// The front guard's shape, shared by the fan and by whatever is tied to it. The fan's front faces +Z.
export const frontRim = .07
export const frontDome = .014
export const frontRings = 7
export const guardRadius = (size: number) => size * .43 + .006
// Radius of ring 1 (by the hub) to ring frontRings (the rim).
export const ringRadius = (radius: number, ring: number, rings: number) => radius * (.22 + .78 * ring / rings)

// The maker's plate in the middle of the guard.
export const capRadius = (size: number) => size * .122

// How far forward the guard and its medallion reach at a point d from the hub.
export function guardFront(size: number, d: number) {
  if (d < capRadius(size)) return .0912
  const radius = guardRadius(size)
  return d < radius ? frontRim + frontDome * (1 - (d / radius) ** 2) : .074
}
