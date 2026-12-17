import * as T from 'three'
import { box, glow, light, rod, wire } from '../../../../engine/objects'
import { worn } from '../../../../materials/surfaces'
import { homeSide, homeWall, washroomPlan } from './home-plan'

export function washroom(g: T.Group, scene: T.Scene, plaster: T.Material, frame: string) {
  const { front, back, far, opening, pan, bucket } = washroomPlan
  const sharedWall = homeSide + homeWall / 2
  const mid = (front + back) / 2
  const tile = worn('tile', 53)
  const metal = '#6d6654'
  const ceramic = '#aea88d'
  const porcelain = new T.MeshLambertMaterial({ color: ceramic })
  box(g, [(homeSide + far) / 2, -0.05, mid], [far - homeSide, 0.1, back - front], tile)
  box(g, [(homeSide + far) / 2, 3.14, mid], [far - homeSide, 0.1, back - front], frame)
  box(g, [far + homeWall / 2, 1.55, mid], [homeWall, 3.1, back - front], plaster)
  for (const z of [front - homeWall / 2, back + homeWall / 2])
    box(g, [(sharedWall + far + homeWall) / 2, 1.55, z], [far + homeWall - sharedWall, 3.1, homeWall], plaster)

  const [a, b] = opening
  const trimUnder = 2.035
  for (const z of [a - 0.019, b + 0.019])
    box(g, [homeSide, trimUnder / 2, z], [0.17, trimUnder, 0.045], frame)
  box(g, [homeSide, trimUnder + 0.027, (a + b) / 2], [0.17, 0.054, b - a + 0.083], frame)
  const doorX = sharedWall + 0.44
  const doorZ = a + .003
  box(g, [doorX, 1.015, doorZ], [0.88, 1.97, 0.045], '#534c3c')
  for (const y of [.29,1.74]) rod(g, [sharedWall,y,a], [sharedWall,y+.08,a], .014, metal)
  for (const y of [0.535, 1.488])
    box(g, [doorX, y, doorZ + 0.029], [0.68, 0.8, 0.016], '#6f654c')
  rod(g, [doorX + 0.32, 0.97, doorZ + 0.02], [doorX + 0.32, 0.97, doorZ + 0.079], 0.025, metal)

  const x = (pan.left + pan.right) / 2
  const z = (pan.front + pan.back) / 2
  box(g, [x, 0.034, z], [pan.right - pan.left, 0.068, pan.back - pan.front], ceramic)
  const rim = new T.Mesh(new T.TorusGeometry(0.158, 0.019, 10, 32), porcelain)
  rim.position.set(x, 0.082, z)
  rim.scale.set(1.28, 0.7, 1)
  rim.rotation.x = -Math.PI / 2
  g.add(rim)
  const drain = new T.Mesh(new T.CircleGeometry(0.153, 32), new T.MeshLambertMaterial({ color: '#383a32' }))
  drain.position.set(x, 0.071, z)
  drain.rotation.x = -Math.PI / 2
  drain.scale.set(1.27, 0.69, 1)
  g.add(drain)
  for (const dz of [-0.205, 0.205])
    for (let i = -5; i <= 5; i++)
      box(g, [x + i * 0.035, 0.073, z + dz], [0.014, 0.01, 0.101], '#8c856f')

  const bx = (bucket.left + bucket.right) / 2
  const bz = (bucket.front + bucket.back) / 2
  const pail = new T.Mesh(new T.CylinderGeometry(0.121, 0.085, 0.225, 18, 1, true),
    new T.MeshLambertMaterial({ color: '#51685b', side: T.DoubleSide }))
  pail.position.set(bx, 0.1175, bz)
  g.add(pail)
  rod(g, [bx, 0.151, bz], [bx, 0.155, bz], 0.104, '#5c695c', 18)
  wire(g, [[bx - 0.11, 0.212, bz], [bx, 0.33, bz + 0.025], [bx + 0.11, 0.212, bz]], 0.008, metal)

  const lampX = 2.69
  rod(g, [lampX, 3.09, mid], [lampX, 2.59, mid], 0.009, metal)
  rod(g, [lampX, 2.59, mid], [lampX, 2.53, mid], 0.085, metal, 16)
  rod(g, [lampX, 2.53, mid], [lampX, 2.49, mid], 0.061, glow('#ffe3b8', 1.65), 16)
  light(scene, [lampX, 2.39, mid], '#f4c8a5', 3, 2.65)
}
