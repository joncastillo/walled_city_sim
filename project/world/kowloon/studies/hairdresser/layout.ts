// Local origin at the middle of the frontage. Negative X leads into the shop.
export const layout = {
  width: 3.56,
  depth: 2.155,
  ceiling: 2.675,
  shelfDepth: 0.33,
  cupboard: { left: -1.71, right: -.73, depth: .295 },
  seats: [.8, -.74],
  waiting: [-1.3, -.62],
  waitingX: -.25,
  chairX: -1.235,
  chairRadius: 0.37,
  entryStart: 0.43,
  entryEnd: 1.54,
  // The curler tray beside the barber and the pedestal fan inside the doorway.
  stand: { x: -.95, z: .36, r: .17 },
  // In the ground floor shop the tray stands where the barber can reach it without walking through it.
  fittedStand: { x: -1.363, z: -.138 },
  fan: { x: -.45, z: 1.48, r: .16 },
}

export function walkable(x: number, z: number, r: number, advance=0) {
  const l = layout
  if (x > advance-0.09-r && x < advance+.58 && z > l.entryStart + r && z < l.entryEnd - r) return true
  if (x >= advance-0.09-r || x <= -l.depth + l.shelfDepth + r || Math.abs(z) >= l.width / 2 - r) return false
  if (x < -1.33+r && z < -1.54+r) return false
  if (x > l.waitingX - .27 - r && z > l.waiting[0] - .25 - r && z < l.waiting[1] + .25 + r) return false
  if ([l.stand, l.fan].some(p => Math.hypot(x - p.x, z - p.z) < p.r + r)) return false
  const c = l.cupboard
  if (z > l.width/2-c.depth-r && x > c.left-r && x < c.right+r) return false
  return l.seats.every((seat) => {
    const reach = x - l.chairX
    const offset = z - seat
    const footrest = reach > -0.51 - r && reach < -0.33 + r && Math.abs(offset) < 0.2 + r
    return Math.hypot(reach, offset) > l.chairRadius + r && !footrest
  })
}
