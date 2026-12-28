import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { daySources } from '../../engine/lighting/day-sources.ts'
import { lampSwitch } from '../../engine/lighting/lamps.ts'
import { streetFixtures, buildingFixtures } from '../engine/fixture-lights.ts'

const shop = { x: -5.35, z: -2.03, width: 3.75 }
function lamp(parent, ...at) {
  const light = new T.PointLight('white', 1, 4)
  light.position.set(...at)
  parent.add(light)
  return light
}
function glass(doc, tint, size, at) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), new T.MeshStandardMaterial({ emissive: tint }))
  mesh.position.set(...at)
  mesh.userData.doc = doc
  return mesh
}
const close = (light, x, y, z) => assert.ok(light.getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(x, y, z)) < 1e-5)

test('salon lamps use the transformed glass centres, including later street pieces', () => {
  const scene = new T.Scene(), shopRoot = new T.Group()
  scene.add(shopRoot)
  shopRoot.position.set(shop.x, 0, shop.z)
  const door = lamp(scene, -1.13, 2.05, -1.15), counter = lamp(shopRoot, 1.875, 2.3, 1.1)
  const wash = lamp(scene, -4.35, 2.3, 1.67), store = lamp(scene, -2.45, 2.3, 1.67)
  const tube = glass('shop-tube-light', '#dfe8d8', [.037, .037, 2.11], [-1.84, 2.312, .335])
  const study = new T.Group()
  study.position.set(1.875, .008, 2.163)
  study.rotation.y = -Math.PI / 2
  study.scale.z = 3.734 / 3.56
  study.add(tube)
  shopRoot.add(study)
  const fit = streetFixtures(scene, shop, () => new T.Group().add(
    glass('', '#e0b35e', [.07, .08, .07], [0, -.494, 0])), [])
  close(counter, -3.475 - .335 * 3.734 / 3.56, 2.32, -1.707)
  close(wash, -4.35, 2.181, 1.67)
  const chunk = new T.Group()
  chunk.add(glass('shop-tube-light', '#dfe8d8', [.037, .037, .84], [-1.38, 2.132, -1.15]),
    glass('shop-tube-light', '#ff2a14', [.08, .1, .08], [-1.355, 1.84, -1.63]),
    glass('shop-shelf-odds', '#e0b35e', [.07, .08, .07], [-2.7, 2.181, 1.67]))
  fit(chunk)
  close(door, -1.38, 2.132, -1.15)
  close(store, -2.7, 2.181, 1.67)
})

test('a covered lane filament uses the baked source once and a dead tube stays off', () => {
  const scene = new T.Scene()
  const fit = streetFixtures(scene, shop, () => assert.fail(), [
    { at: new T.Vector3(-.12, 2.42, 5.3), colour: '#ffc98a', power: .8 },
  ])
  const bulb = glass('lane-tube-light', '#ffbe6a', [.062, .085, .062], [-.12, 2.4905, 5.3])
  const tube = glass('lane-tube-light', '#dfe8d8', [.037, .037, 1.1], [.5, 2.062, 5.58])
  tube.material.emissiveIntensity = 0
  fit(tube)
  fit(bulb)
  fit(bulb)
  assert.equal(scene.children.length, 1)
  const [light] = scene.children
  assert.equal(light.intensity, .8)
  const windows = daySources(scene), lamps = lampSwitch(scene)
  for (const day of [false, true, false]) {
    windows(Number(day))
    lamps(day)
    assert.equal(light.intensity, .8)
  }
  close(light, -.12, 2.478, 5.3)
})

test('the parked home light stays off while the stair tube stays on its glass', () => {
  const scene = new T.Scene()
  const home = lamp(scene, -4.5, 2.3, 0), stair = lamp(scene, -2.175, 2.29, -3.15)
  home.userData.chunkLights = [{ at: home.position.toArray() }, { at: [-4.5, 8, 0] }]
  const landing = lamp(scene, -3.28, 27.2, -1.47), wash = lamp(scene, -3, 2, 0)
  const neighbour = lamp(scene, -3, 3, -12), other = lamp(scene, -3, 5, 0)
  for (const light of [stair, landing, wash, neighbour]) Object.assign(light.userData, { daylight: true, power: 1 })
  landing.color.set(0xffd9a8)
  wash.color.copy(landing.color)
  wash.distance = 3
  const align = buildingFixtures(scene.children, (_x, z) => z > -5)
  close(landing, -3.28, 27.32, -1.47)
  close(wash, -3, 2.25, 0)
  close(neighbour, -3, 3, -12)
  close(other, -3, 5, 0)
  align()
  close(stair, -2.175, 2.54, -3.15)
  assert.equal(home.intensity, 0)
  home.position.y = 8
  home.intensity = 2
  align()
  assert.equal(home.intensity, 2)
  close(home, -4.5, 8.25, 0)
})
