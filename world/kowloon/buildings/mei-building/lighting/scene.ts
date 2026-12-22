import * as T from 'three'
import { meiBuilding } from '../build'
import { floorY, inner, stair, toilets, top } from '../plan'
import { floorPlan, street } from '../layout'
import { lamps } from '../lamps'
import { meiFloor } from '../mei-finish'
import { surfaces } from './index'

// Include the neighbouring floors as occluders: the slab underside belongs
// to the room below, and the stair void admits light from the next landing.
export function floorScene(n: number) {
  const shell = meiBuilding(new T.Group()), room = new T.Group()
  shell.updateMatrixWorld(true)
  const glass = new T.MeshBasicMaterial()
  function tube(x: number, y: number, z: number, length: number) {
    const light = new T.Mesh(new T.CylinderGeometry(.045, .045, length, 10), glass)
    light.rotation.z = Math.PI / 2
    light.position.set(x, y, z)
    room.add(light)
  }
  for (let level = Math.max(0, n - 1); level <= Math.min(top, n + 1); level++) {
    for (const part of surfaces(shell, level)) {
      const finish = part.material as T.MeshStandardMaterial
      const color = finish.color.clone().multiplyScalar(finish.map ? .58 : 1)
      const copy = new T.Mesh(part.geometry, new T.MeshStandardMaterial({ color }))
      copy.applyMatrix4(part.matrixWorld)
      if (level !== n) copy.userData.liveLight = true
      else if (part.geometry.type === 'PlaneGeometry') copy.userData.bakeQuads = 'rows'
      room.add(copy)
    }
    const y = level === top ? floorY(level) + 2.16 : floorY(level + 1) - .34
    tube((stair.entry + inner.east) / 2, y, stair.mid, .68)
    if (level === top) continue
    tube((stair.turn + stair.west) / 2, y + 1.25, stair.mid, .55)
    // A ceiling source for each enclosed bay, and the small washroom bulbs.
    for (const p of level ? floorPlan(level) : street) {
      if (level === meiFloor && p.name === "Mei's home") continue
      if (level === meiFloor + 1 && p.name === "Mei's attic") continue
      tube(p.x + p.room.width / 2, y, p.z + p.room.depth * .44, Math.min(1, p.room.width / 3))
    }
    for (const [i, t] of toilets.entries()) {
      if (i === 0 && (!level || level === meiFloor)) continue
      tube((t.west + t.east) / 2, y, (t.north + t.south) / 2, .2)
    }
    if (level === meiFloor) {
      tube(...lamps.room, .9)
      tube(...lamps.toilet, .2)
    }
    if (level === meiFloor + 1) tube(...lamps.attic, .2)
  }
  return { room, size: 1024, samples: 128, lamp: 24, lampColor: [1, .91, .76], sky: [.32, .4, .48] }
}
