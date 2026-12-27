import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Condition } from '../../../materials/condition'
import { metal } from '../fittings'

const finishes = new Map<string, T.Material>()

// Grime is deterministic and independent of the choice and order of tools.
function speckle(c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed)
  for (let i = 0; i < 330; i++) {
    const x = 128 * r(), y = 256 * r(), s = 1 + r() ** 5 * 26
    const stain = c.createRadialGradient(x, y, 0, x, y, s)
    stain.addColorStop(0, i % 3 ? '#53250ba8' : '#1f1b16d1')
    stain.addColorStop(1, '#4f2e1000')
    c.fillStyle = stain
    c.fillRect(x - s, y - s, 2 * s, 2 * s)
  }
}

export function hardware(condition: Condition, dark = false) {
  if (condition === 'used') return metal(dark ? '#35312c' : '#938e81')
  if (condition === 'clean') return metal(dark ? '#474f57' : '#d3d6d7')
  if (condition === 'repaired') return metal(dark ? '#383535' : '#97998e')
  const key = condition + (dark ? '-iron' : '-tin')
  if (!finishes.has(key)) {
    const map = canvasMap(128, 256, c => {
      c.fillStyle = dark ? '#47392a' : condition === 'dirty' ? '#927955' : '#86755f'
      c.fillRect(0, 0, 128, 256)
      speckle(c, dark ? 753 : 327)
    })
    finishes.set(key, new T.MeshPhongMaterial({ map, shininess: 6 }))
  }
  return finishes.get(key)!
}

// Crush the side opposite the hanging point. The dish stays on its handle.
// In model space the bowl axis is Y. The compact mesh is a cylinder too.
export function dent(dish: T.Mesh, radius: number) {
  const points = dish.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i), z = points.getZ(i)
    if (x > radius * .32) {
      const depth = x - radius * .32
      points.setX(i, x - depth * .85)
      points.setY(i, points.getY(i) + depth * .19 * Math.sin(z * 93))
    }
  }
  dish.geometry.computeVertexNormals()
}

export function lash(g: T.Group, x: number, y: number, z: number, detailed: boolean) {
  const radius = detailed ? .013 : .01
  for (const dy of [.047, .082])
    rod(g, [x, y - dy, z], [x, y - dy - .022, z], radius, '#d8bb84', 10).name = 'Binding'
  rod(g, [x, y - .069, z], [x, y - .082, z], radius, '#963829', 10).name = 'Twine'
}

export function clothWear(c: CanvasRenderingContext2D, condition: Condition) {
  if (condition === 'dirty' || condition === 'broken') speckle(c, 1289)
  if (condition !== 'repaired') return
  c.fillStyle = '#3d5869'
  c.fillRect(16, 17, 63, 51)
  c.strokeStyle = '#e8d9b8'
  c.lineWidth = 2
  c.setLineDash([5, 3])
  c.strokeRect(20, 21, 55, 43)
}
