// What every room declares. Positions are local: x east and z south from the room's north-west inside corner.
export type Side = 'north' | 'south' | 'east' | 'west'
export type Opening = { side: Side, from: number, to: number }
export type Window = Opening & { sill: number, head: number }
export type Room = {
  name: string
  width: number
  depth: number
  door?: Opening
  // A whole side left open to the street.
  open?: Side
  windows: Window[]
  // A toilet cubicle in one corner. Its door runs from 'from' to 'to' along the named side of the cubicle.
  toilet?: { x: number, z: number, width: number, depth: number, door: Opening }
}

export const doorHead = 2.05
export const wallThickness = .1
