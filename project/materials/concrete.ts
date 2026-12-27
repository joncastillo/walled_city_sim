import * as T from 'three'
import { scan } from './scans'

// Poly Haven's Concrete Floor Worn 001 covers a 3 m square.
export function concreteFloor() {
  return new T.MeshStandardMaterial({
    ...scan('concrete_floor_worn_001'),
    color: '#bab9ad',
    normalScale: new T.Vector2(0.82, 0.82),
    roughness: 0.83,
  })
}
