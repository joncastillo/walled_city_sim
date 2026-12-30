type Spot = { x: number, y: number, z: number }
type Obstacle = { clear(x: number,z: number): boolean }
type CanStand = (x: number,z: number,radius: number,y: number) => boolean

// Keep the two collision attempts in game order, including when one axis slides.
export function takeStep(pos: Spot, step: Pick<Spot,'x'|'z'>, openAt: CanStand, drive: Obstacle, keeper: Obstacle) {
  const x = pos.x + step.x, z = pos.z + step.z
  if (openAt(x,pos.z,.21,pos.y) && drive.clear(x,pos.z) && keeper.clear(x,pos.z)) pos.x = x
  if (openAt(pos.x,z,.21,pos.y) && drive.clear(pos.x,z) && keeper.clear(pos.x,z)) pos.z = z
}
