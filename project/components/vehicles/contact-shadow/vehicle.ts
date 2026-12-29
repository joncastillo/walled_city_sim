import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// Metres in the vehicle's local axes. Mirror the wheel centres across the chassis.
// A second Z on the same axle is the inner tyre of a twin pair.
type Axle = [x: number, outerZ: number, width: number, innerZ?: number]
export type RunningGear = { radius: number, front: Axle, rear: Axle }

const materials = new Map<string, T.MeshBasicMaterial>()

function fade(distance: number) {
  const t = Math.min(1, Math.max(0, distance))
  return 1 - t * t * (3 - 2 * t)
}

function wheelShade(x: number, z: number, radius: number, [axle, outer, width, inner]: Axle) {
  const along = Math.abs(x - axle) / radius
  if (along >= 1.45) return 0
  const across = Math.min(Math.abs(z - outer), inner === undefined ? Infinity : Math.abs(z - inner)) / width

  // The tread is nearly flat across its width. The curved tyre lifts away more slowly along the road.
  const tread = fade(Math.hypot(Math.max(0, along - .12) / .42, Math.max(0, across - .26) / .38))
  const shoulder = fade(Math.hypot(along / 1.45, across / 1.35))
  return .55 * tread + .36 * shoulder
}

// One sheet for the underbody and all the wheels. The canvas top faces -Z after rotation.
export function vehicleShadow(length: number, width: number, gear: RunningGear) {
  const w = length * 1.22, d = width * 1.5
  const key = JSON.stringify([length, width, gear])
  let material = materials.get(key)
  if (!material) {
    const map = canvasMap(256, 128, c => {
      const { width: cols, height: rows } = c.canvas
      const image = c.createImageData(cols, rows)
      for (let j = 0; j < rows; j++) {
        const z = Math.abs(((j + .5) / rows - .5) * d)
        for (let i = 0; i < cols; i++) {
          const x = ((i + .5) / cols - .5) * w
          // The high ends admit more light than the chassis between the axles.
          const overhang = Math.max(0, gear.rear[0] - x, x - gear.front[0])
          const end = Math.max(0, Math.abs(x) - length * .34) / (length * .26)
          const side = Math.max(0, z - width * .25 + .12 * overhang) / (width * .48)
          const body = .68 * fade(Math.hypot(end, side))
          const wheel = Math.max(wheelShade(x, z, gear.radius, gear.front), wheelShade(x, z, gear.radius, gear.rear))
          image.data[(j * cols + i) * 4 + 3] = 255 * (body + (1 - body) * wheel)
        }
      }
      c.putImageData(image, 0, 0)
    })
    material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
    materials.set(key, material)
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(w, d), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = .001 // Below the oil marks at 4 mm and 6 mm.
  mesh.userData.contact = true
  return mesh
}
