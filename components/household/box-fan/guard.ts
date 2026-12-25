// The front guard's shape, shared by the fan and by whatever is tied to it. The fan's front faces +Z.
export const frontRim = .07
export const frontDome = .014
export const frontRings = 7
export const guardRadius = (size: number) => size * .43 + .006
// Radius of ring 1 (by the hub) to ring frontRings (the rim).
export const ringRadius = (radius: number, ring: number, rings: number) => radius * (.22 + .78 * ring / rings)

// How far forward the guard and its medallion reach at a point d from the hub.
export function guardFront(size: number, d: number) {
  if (d < size * .098) return .0895
  const radius = guardRadius(size)
  return d < radius ? frontRim + frontDome * (1 - (d / radius) ** 2) : .074
}
