import * as T from 'three'
import { docAt, docParts, tag } from '../../engine/tag.ts'
import { workshop } from '../world/kowloon/shops/shared/workshop-plan.ts'

import { look } from './lighting/look.ts'

type Shop = { x: number, z: number, width: number }
type Bulb = { at: T.Vector3, power: number, colour: string }
type XYZ = readonly [number, number, number]

// Older street files store the point lights separately from the fittings. Their positions
// were chosen to light a work surface, sometimes nearly a metre away from the glass.
// Use the luminous mesh itself, including the study's rotation and scale in the shop.
export function streetFixtures(scene: T.Scene, shop: Shop, bulb: () => T.Group, baked: Bulb[], glow = 1) {
  const lamps: T.PointLight[] = [], centre = new T.Vector3(), size = new T.Vector3(), box = new T.Box3()
  const tubeTint = new T.Color(look.fluorescentTint)
  const brightened = new WeakSet<T.MeshStandardMaterial>()
  function brighten(material: T.MeshStandardMaterial) {
    if (brightened.has(material)) return
    brightened.add(material)
    material.emissiveIntensity *= glow
  }
  scene.traverse(one => { if (one instanceof T.PointLight && !one.userData.pool) lamps.push(one) })
  const world = new T.Vector3()
  const find = (x: number, y: number, z: number) => {
    const at = new T.Vector3(x, y, z)
    return lamps.find(lamp => lamp.getWorldPosition(world).distanceToSquared(at) < .0001)
  }
  function move(lamp: T.PointLight | undefined, at: T.Vector3, fixture: 'tube' | 'bulb') {
    if (!lamp?.parent) return
    lamp.userData.fixture = fixture
    delete lamp.userData.tube
    lamp.position.copy(at)
    lamp.parent.worldToLocal(lamp.position)
    lamp.updateMatrix()
  }
  // The noodle workshop faces west. Its three old point lights stand over the
  // benches. A phone file has just one light, for the lower right tube.
  const { front, rear, north, south } = workshop, middle = (north + south) / 2
  const left = find(front + 2.3, 1.85, middle - 1.4)
  const lower = find(front + 1.2, 1.72, middle + .55) ?? find(front + 1.9, 2.3, middle)
  const upper = find(front + 4, 2, middle - .3)
  function workshopTube(at: T.Vector3, material: T.MeshStandardMaterial) {
    if (at.x < front || at.x > rear || at.z < north || at.z > south || at.y < 1.5 || at.y > 2.65) return
    const lamp = at.z < middle ? left : at.y < 2.2 ? lower : upper
    move(lamp, at, 'tube')
    material.emissive.copy(tubeTint)
    lamp?.color.copy(tubeTint)
  }

  const { x, z, width } = shop
  const entrance = find(x + width + .47, 2.05, z + .88)
  const counter = find(x + width / 2, 2.3, z + 1.1)
  const store = find(x + 2.9, 2.3, z + 3.7)
  const wash = find(x + 1, 2.3, z + 3.7)
  const street = lamps.filter(light => light !== entrance && light !== counter && light !== store && light !== wash)
  // The little washroom has a power source but no fitting in this release.
  if (wash) {
    const fitting = tag(bulb(), 'shop-tube-light')
    fitting.position.set(x + 1, 2.675, z + 3.7)
    scene.add(fitting)
    fitting.traverse(part => {
      if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || !part.material.emissive.getHex()) return
      part.material.userData.lamp = true
      brighten(part.material)
      move(wash, part.getWorldPosition(centre), 'bulb')
      wash.color.copy(part.material.emissive)
    })
  }

  // The covered lane has three real pendants. Their light was in the pavement bake
  // alone. Use the same colour and power on moving bodies, once per filament.
  const pendants = new Map<string, T.PointLight>()
  function fit(root: T.Object3D) {
    root.traverse(part => {
      if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) ||
          !part.material.emissiveIntensity || !part.material.emissive.getHex()) return
      const doc = docAt(part, 0)
      if (doc !== 'shop-tube-light' && doc !== 'shop-shelf-odds' && doc !== 'lane-tube-light' &&
          doc !== 'lane-bulb' && doc !== 'road-shop-tube') return
      if (doc !== 'shop-shelf-odds') brighten(part.material)
      part.updateWorldMatrix(true, false)
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox()
      box.copy(part.geometry.boundingBox!).applyMatrix4(part.matrixWorld)
      box.getCenter(centre)
      box.getSize(size)
      if (doc === 'road-shop-tube') {
        if (!part.material.userData.lamp || Math.max(size.x, size.z) < .5) return
        part.material.emissive.copy(tubeTint)
        const source = street.find(light => {
          const colour = light.color.getHex()
          return (colour === 0xffdb9e || colour === 0xe9fffa) &&
            light.getWorldPosition(world).distanceToSquared(centre) < .7 ** 2
        })
        source?.color.copy(tubeTint)
        return
      }
      if (doc === 'shop-tube-light' && part.material.userData.lamp && part.material.emissiveIntensity > 1) {
        // One material batch can hold all three tubes. Its box centre is empty air.
        const tubes = docParts(part)
        if (tubes?.length) {
          for (const [, id, at] of tubes) if (id === doc)
            workshopTube(world.copy(at).applyMatrix4(part.matrixWorld), part.material)
        } else workshopTube(centre, part.material)
      }
      if (doc === 'shop-tube-light' || doc === 'shop-shelf-odds') {
        if (centre.x < x || centre.x > x + width + .4 || centre.y > 2.7 || centre.z < z || centre.z > z + 5) return
        if (doc === 'shop-shelf-odds') {
          if (part.material.emissive.getHex() === 0xe0b35e && Math.abs(centre.z - z - 3.7) < .05) {
            brighten(part.material)
            move(store, centre, 'bulb')
            store?.color.copy(part.material.emissive)
          }
        } else if (size.x > 1.5 && counter) {
          move(counter, centre, 'tube')
          part.material.emissive.copy(tubeTint)
          counter.color.copy(tubeTint)
          // Export the luminous glass in world metres.
          if (size.y < .1 && size.z < .1) counter.userData.tube = { span: [size.x, 0, 0], radius: size.y / 2 }
        } else if (size.z > .5 && entrance) {
          move(entrance, centre, 'tube')
          part.material.emissive.copy(tubeTint)
          entrance.color.copy(tubeTint)
          if (size.y < .1 && size.x < .1) entrance.userData.tube = { span: [0, 0, size.z], radius: size.y / 2 }
        }
        return
      }
      const bulb = part.material.emissive.getHex() === 0xffbe6a
      if (bulb && size.y > .06) {
        // The coil sits 142 mm down from the socket. The glass spans 87 to 172 mm.
        centre.y = box.max.y - .055
        const source = baked.find(one => one.at.distanceToSquared(centre) < .0144)
        if (source && doc === 'lane-tube-light') {
          const id = source.at.toArray().join(',')
          if (!pendants.has(id)) {
            const lit = new T.PointLight(source.colour, source.power, 4.5, 1.65)
            lit.userData.alwaysLit = true
            lit.userData.fixture = 'bulb'
            lit.position.copy(centre)
            pendants.set(id, lit)
          }
          return
        }
      } else if (Math.max(size.x, size.y, size.z) < .4) return
      // Tubes over the west and north doors and the bulb at the standpipe.
      const tube = doc === 'lane-tube-light' && !bulb
      if (tube) part.material.emissive.copy(tubeTint)
      const nearby = street.find(one => one.getWorldPosition(world).distanceToSquared(centre) < .25)
      if (nearby) {
        move(nearby, centre, bulb ? 'bulb' : 'tube')
        if (tube) nearby.color.copy(tubeTint)
        if (doc === 'lane-tube-light' && !part.material.userData.lamp) nearby.userData.alwaysLit = true
      }
    })
    for (const light of pendants.values()) if (!light.parent) scene.add(light)
  }
  fit(scene)
  return fit
}

// The building controller updates its lamps every frame. Put the stationary ones on
// the fitting centres. Its movable home light is parked in the salon when out of use.
export function buildingFixtures(added: readonly T.Object3D[], contains: (x: number, z: number) => boolean) {
  let home: T.PointLight | undefined
  for (const light of added) {
    if (!(light instanceof T.PointLight) || !contains(light.position.x, light.position.z)) continue
    if (light.userData.chunkLights) {
      home = light
      light.userData.roomFixture = true
    }
    // The building controller hangs its fitted lights 25 cm below the glass.
    // The warm 4 m landing bulb hangs 12 cm below it. Washroom bulbs reach 3 m.
    if (!light.userData.daylight || light.userData.power === undefined) continue
    light.userData.roomFixture = true
    const landing = light.distance === 4 && light.color.getHex() === 0xffd9a8
    light.position.y += landing ? .12 : .25
  }
  const positions: T.Vector3[] = (home?.userData.chunkLights ?? []).map(({ at }: { at: XYZ }) => new T.Vector3(...at))
  // The first position is only a parking place. Export it as fill so it cannot light the shop in Unreal.
  if (home && positions.length) home.userData.chunkLights[0].fill = true
  return () => {
    if (!home) return
    for (let i = 0; i < positions.length; i++) {
      if (home.position.distanceToSquared(positions[i]) >= .0001) continue
      if (!i) home.intensity = 0
      else home.position.y += .25
      break
    }
  }
}
