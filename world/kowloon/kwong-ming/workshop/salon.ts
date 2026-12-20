import { walkable } from '../../studies/hairdresser/layout'

// An illustrative placement only. No address has been verified for this room.
export const salon = {
  x: -1.5,
  advance: .53,
  z: 2,
  closed: new URLSearchParams(location.search).get('gate') === 'closed',
  // The salon is demolished with the old building.
  enabled: false as boolean,
}

export const barberSpot = {x:-2.63,z:2.018,radius:.185}

export function insideSalon(x: number, z: number, r: number) {
  if(Math.hypot(x-barberSpot.x,z-barberSpot.z)<barberSpot.radius+r)return false
  return salon.enabled && !salon.closed && walkable(x - salon.x, z - salon.z, r, salon.advance)
}
