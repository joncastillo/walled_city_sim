import * as T from 'three'
import { random } from '../../../../engine/objects'

type Surface = (ray: T.Raycaster) => T.Intersection | undefined
type Drop = { point: T.Vector3, normal: T.Vector3, angle: number, age: number }
type Bead = { point: T.Vector3, normal: T.Vector3, mass: number, speed: number }

const up = new T.Vector3(0, 1, 0)
const maxBeads = 48, maxSplashes = 12, splashLife = .115, flight = .037

export function surfaceWater(scene: T.Scene, surface: Surface, exposed: (x: number, z: number, y: number) => boolean) {
  // Let the dry surface show through. Only the grazing highlights should read as a colour of their own.
  const water = new T.MeshPhysicalMaterial({ color: '#0c0e10', roughness: .095, ior: 1.33,
    clearcoat: 1, clearcoatRoughness: .085, transparent: true, opacity: .34, depthWrite: false })
  const droplet = new T.MeshPhysicalMaterial({ color: '#24282a', roughness: .105, ior: 1.33,
    clearcoat: .8, transparent: true, opacity: .43, depthWrite: false })
  const shape = new T.SphereGeometry(1, 8, 5)
  const wet = new T.InstancedMesh(shape, water, maxBeads)
  const spray = new T.InstancedMesh(shape, droplet, maxSplashes * 3)
  for (const mesh of [wet, spray]) {
    mesh.name = 'rain-surface-water'
    mesh.userData.rainWater = true
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  const beads: Bead[] = [], splashes: Drop[] = [], rand = random(61429)
  const ray = new T.Raycaster(), normalMatrix = new T.Matrix3(), matrix = new T.Matrix4(), rotation = new T.Quaternion()
  const scale = new T.Vector3(), point = new T.Vector3(), normal = new T.Vector3(), downhill = new T.Vector3()
  ray.ray.direction.set(0, -1, 0)
  let untilDrop = 0, nextSlide = 0

  function hitAt(x: number, y: number, z: number, reach: number) {
    ray.ray.origin.set(x, y, z)
    ray.far = reach
    const hit = surface(ray)
    if (!hit?.face) return
    normal.copy(hit.face.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(hit.object.matrixWorld))
    if (normal.y < .12) return
    return hit.point
  }

  function land(drop: Drop) {
    const at = drop.point
    const near = beads.find(bead => bead.point.distanceToSquared(at) < .014 && bead.normal.dot(drop.normal) > .96)
    if (near) near.mass = Math.min(1.8, near.mass + .14)
    else if (beads.length < maxBeads) beads.push({ point: at.clone(), normal: drop.normal.clone(), mass: .14, speed: 0 })
  }

  function draw(mesh: T.InstancedMesh, index: number, width: number, height: number, depth: number, along: T.Vector3) {
    rotation.setFromUnitVectors(up, along)
    matrix.compose(point, rotation, scale.set(width, height, depth))
    mesh.setMatrixAt(index, matrix)
  }

  return (dt: number, amount: number, feet: T.Vector3) => {
    if (!dt) return
    untilDrop -= dt
    if (amount > 0 && untilDrop <= 0) {
      untilDrop = .075 / Math.max(.2, amount)
      const angle = rand() * Math.PI * 2, distance = Math.sqrt(rand()) * 3
      const x = feet.x + Math.cos(angle) * distance, z = feet.z + Math.sin(angle) * distance
      const at = exposed(x, z, feet.y) ? hitAt(x, feet.y + 5, z, 5.4) : undefined
      if (at && splashes.length < maxSplashes) {
        splashes.push({ point: at.clone(), normal: normal.clone(), angle: rand() * Math.PI * 2, age: -flight })
      }
    }

    nextSlide += dt
    const slide = nextSlide >= .07
    for (let i = beads.length - 1; i >= 0; i--) {
      const bead = beads[i]
      bead.mass -= dt * (amount > 0 ? .009 : .08)
      if (bead.mass <= .025 || bead.point.distanceToSquared(feet) > 42) { beads.splice(i, 1); continue }
      if (!slide || bead.normal.y >= .985 || bead.mass < .24) continue
      downhill.copy(bead.normal).multiplyScalar(bead.normal.y).sub(up)
      bead.speed = Math.min(.65, bead.speed + nextSlide * downhill.length() * 2.6)
      point.copy(bead.point).addScaledVector(downhill.normalize(), bead.speed * nextSlide)
      const at = hitAt(point.x, point.y + .065, point.z, .16)
      if (!at || bead.normal.dot(normal) < .75) { beads.splice(i, 1); continue }
      const other = beads.find(other => other !== bead && other.point.distanceToSquared(at) < .004 && other.normal.dot(normal) > .94)
      if (other) { other.mass = Math.min(1.8, other.mass + bead.mass); beads.splice(i, 1); continue }
      bead.point.copy(at)
      bead.normal.copy(normal)
    }
    if (slide) nextSlide = 0
    for (const [i, bead] of beads.entries()) {
      point.copy(bead.point).addScaledVector(bead.normal, .0017)
      const spread = .006 + .032 * Math.sqrt(bead.mass), pool = bead.normal.y >= .985
      draw(wet, i, spread, pool ? .0012 : .0025, spread * (pool ? .78 : 1), bead.normal)
    }
    wet.count = beads.length

    let sprites = 0
    for (let i = splashes.length - 1; i >= 0; i--) {
      const drop = splashes[i]
      const falling = drop.age < 0
      drop.age += dt
      if (drop.age < 0) {
        point.copy(drop.point).addScaledVector(up, -drop.age * 7)
        draw(spray, sprites++, .0011, .011, .0011, up)
        continue
      }
      if (falling) land(drop)
      if (drop.age >= splashLife) { splashes.splice(i, 1); continue }
      const age = drop.age
      for (let j = 0; j < 3; j++) {
        const angle = drop.angle + j * 2.27
        point.set(Math.cos(angle), 0, Math.sin(angle))
        const speed = .34 + j * .17, height = Math.max(0, age * (.40 + j * .06 - 4.9 * age))
        point.addScaledVector(drop.normal, -point.dot(drop.normal)).normalize().multiplyScalar(age * speed)
        point.add(drop.point).addScaledVector(drop.normal, .0015 + height)
        const size = (.0014 - j * .0002) * (1 - age / splashLife)
        draw(spray, sprites++, size, size * 1.3, size, up)
      }
    }
    spray.count = sprites
    wet.instanceMatrix.needsUpdate = wet.count > 0
    spray.instanceMatrix.needsUpdate = sprites > 0
  }
}
