import { walkable } from '../../studies/hairdresser/layout'

// An illustrative placement only. No address has been verified for this room.
export const salon = {
  x: -1.5,
  z: 2,
  enabled: new URLSearchParams(location.search).get('salon') !== 'off',
}

export function insideSalon(x: number, z: number, r: number) {
  return salon.enabled && walkable(x - salon.x, z - salon.z, r)
}
