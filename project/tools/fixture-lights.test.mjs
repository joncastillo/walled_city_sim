import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { daySources } from '../../engine/lighting/day-sources.ts'
import { lampSwitch } from '../../engine/lighting/lamps.ts'
import { streetFixtures, buildingFixtures } from '../engine/fixture-lights.ts'
import { exposureGain, look, nightLift, viewExposure } from '../engine/lighting/look.ts'

test('the camera takes in twice the light at night, in covered and open areas', () => {
  const original = { ...look }
  assert.ok(Math.abs(Math.log2(exposureGain) + .8) < 1e-10)
  for (const open of [0, .25, .5, .75, 1]) {
    const day = T.MathUtils.lerp(2.3, .95 * original.dayExposure, open)
    const night = T.MathUtils.lerp(3.15, 1.6, open) * original.nightExposure * nightLift
    assert.ok(Math.abs(viewExposure(false, open) - day * exposureGain) < 1e-10)
    assert.ok(Math.abs(viewExposure(true, open) - night * exposureGain) < 1e-10)
  }
  assert.deepEqual(look, original)
})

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
  assert.deepEqual([door, counter, wash, store].map(l => l.userData.fixture), ['tube', 'tube', 'bulb', 'bulb'])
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
  assert.equal(light.userData.fixture, 'bulb')
})

test('a merged workshop fitting lights each tube at its own centre in world space', () => {
  const scene = new T.Scene(), study = new T.Group()
  const left = lamp(scene, 4, 1.85, -4.075)
  const right = lamp(scene, 2.9, 1.72, -2.125)
  const high = lamp(scene, 5.7, 2, -2.975)
  const other = lamp(scene, 4, 2, -6)
  study.position.set(1.7, 0, -2.675)
  study.rotation.y = -Math.PI / 2
  const tubes = glass('shop-tube-light', '#f4ffe8', [4, 1, 2], [0, 0, 0])
  tubes.material.emissiveIntensity = 2.6
  tubes.material.userData.lamp = true
  tubes.userData.docs = [
    [4, 'shop-tube-light', new T.Vector3(-1.7, 1.692, -2.2)],
    [8, 'shop-tube-light', new T.Vector3(1.62, 2.442, -2.6)],
    [12, 'shop-tube-light', new T.Vector3(1.44, 1.892, -2)],
  ]
  study.add(tubes)
  scene.add(study)
  const fit = streetFixtures(scene, shop, () => assert.fail(), [])
  fit(study)
  close(left, 3.9, 1.692, -4.375)
  close(right, 3.7, 1.892, -1.235)
  close(high, 4.3, 2.442, -1.055)
  close(other, 4, 2, -6)
  assert.equal(other.userData.fixture, undefined)
  for (const source of [left, right, high]) {
    assert.equal(source.userData.fixture, 'tube')
    assert.equal(source.color.getHex(), 0xf4ffe8)
    assert.equal(source.intensity, 1)
  }
})

test('the single phone workshop light follows the lower tube when it arrives', () => {
  const scene = new T.Scene(), source = lamp(scene, 3.6, 2.3, -2.675)
  const fit = streetFixtures(scene, shop, () => assert.fail(), [])
  const tube = glass('shop-tube-light', '#f4ffe8', [.92, .04, .04], [3.7, 1.892, -1.235])
  tube.material.userData.lamp = true
  tube.material.emissiveIntensity = 0
  fit(tube)
  close(source, 3.6, 2.3, -2.675)
  tube.material.emissiveIntensity = 2.6
  fit(tube)
  close(source, 3.7, 1.892, -1.235)
  assert.equal(scene.children.length, 1)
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
