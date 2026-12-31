import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { collect } from './collect.ts'
import { lightPlacing, lookKey, lookOf, placing } from './look.ts'
import { gauzePicture, greyShade, multiplyPicture, opacityPicture, surfaceChannels } from './pictures.ts'
import { lightsOf, rainOf } from './lights.ts'
import { merge } from './merge.ts'
import { writeGlb } from './glb.ts'
import { heightNormals } from './height.ts'
import { streetFixtures, buildingFixtures } from '../../engine/fixture-lights.ts'

const whole = (geometry, matrix = new T.Matrix4()) => ({ geometry, matrix, start: 0, count: geometry.index.count })

test('Unreal multiply decals make the white border transparent while retaining the stain', () => {
  const pixels = new Uint8ClampedArray([255, 255, 255, 255, 127, 127, 127, 255, 0, 0, 0, 128])
  multiplyPicture(pixels, false)
  assert.deepEqual([...pixels], [0, 0, 0, 0, 0, 0, 0, 128, 0, 0, 0, 128])
  const material = new T.MeshBasicMaterial({ map: new T.Texture(), blending: T.MultiplyBlending, transparent: true })
  const look = lookOf(material)
  assert.equal(look.multiply, true)
  assert.equal(look.alpha, 'BLEND')
  assert.equal(look.noCollision, true)
})

test('height maps supply normals without replacing a supplied normal or a different UV layout', () => {
  const height = new T.Texture(), map = new T.Texture()
  const material = new T.MeshStandardMaterial({ bumpMap: height, bumpScale: .65, map })
  const look = lookOf(material)
  assert.equal(look.maps.bump, height)
  assert.deepEqual(look.normalScale, [.65, .65])
  material.bumpScale = -.5
  assert.notEqual(lookKey(look, () => 1), lookKey(lookOf(material), () => 1))
  material.normalMap = new T.Texture()
  assert.equal(lookOf(material).maps.bump, undefined)
  assert.equal(lookOf(material).maps.normal, material.normalMap)
  material.normalMap = null
  height.repeat.set(4, 8)
  assert.equal(lookOf(material).maps.bump, undefined)
  material.map = null
  assert.equal(placing(lookOf(material)).matrix[0], 4)
  material.bumpScale = 0
  assert.equal(lookOf(material).maps.bump, undefined)
})

test('red height differences follow glTF axes, texture edges and linear or sRGB sampling', () => {
  const from = (levels, texture = {}, flip = false) => {
    const pixels = Uint8ClampedArray.from(levels.flatMap(red => [red, 89, 7, 5]))
    heightNormals(pixels, 2, levels.length / 2, texture, flip)
    return [...pixels]
  }
  assert.deepEqual(from([255, 255]), [128, 128, 255, 255, 128, 128, 255, 255])
  assert.deepEqual(from([0, 255]).slice(0, 4), [37, 128, 218, 255])
  assert.equal(from([0, 255], { wrapS: T.RepeatWrapping })[4], 218)
  assert.equal(from([0, 255], { wrapS: T.MirroredRepeatWrapping })[4], 128)
  assert.equal(from([0, 0, 255, 255])[9], 218)
  assert.equal(from([0, 0, 255, 255], { wrapT: T.RepeatWrapping })[1], 37)
  assert.deepEqual(from([0, 0, 255, 255], {}, true), from([255, 255, 0, 0]))
  assert.ok(from([0, 128], { colorSpace: T.SRGBColorSpace })[0] > from([0, 128])[0])
})

test('gauze carries soft coverage and thread shading without changing ordinary masks', () => {
  const alphaMap = new T.Texture()
  const material = new T.MeshStandardMaterial({ alphaMap, bumpMap: alphaMap, alphaTest: .5, alphaToCoverage: true })
  assert.equal(lookOf(material).alpha, 'MASK')
  material.userData.chunkGauze = true
  material.color.setRGB(1, .5, .75)
  const net = lookOf(material)
  assert.equal(net.alpha, 'BLEND')
  assert.deepEqual(net.color, [1, .56, .84, 1])
  assert.equal(net.maps.bump, alphaMap)
  const pixels = Uint8ClampedArray.of(0, 90, 9, 255, 255, 150, 0, 255)
  gauzePicture(pixels)
  assert.deepEqual([...pixels], [188, 188, 188, 90, 255, 255, 255, 150])
  material.map = new T.Texture()
  assert.equal(lookOf(material).alpha, 'MASK')
})

test('materials sharing a normal map keep different strengths in separate groups', () => {
  const normalMap = new T.Texture()
  const soft = lookOf(new T.MeshStandardMaterial({ normalMap, normalScale: new T.Vector2(.4, .4) }))
  const directional = lookOf(new T.MeshStandardMaterial({ normalMap, normalScale: new T.Vector2(0, -.25) }))
  assert.deepEqual(soft.normalScale, [.4, .4])
  assert.deepEqual(directional.normalScale, [0, -.25])
  assert.notEqual(lookKey(soft, () => 1), lookKey(directional, () => 1))
  assert.equal(lookOf(new T.MeshStandardMaterial()).normalScale, undefined)
})

test('a shared picture can clamp, tile or mirror independently on each axis', () => {
  const keys = new Set()
  const source = new T.Texture()
  for (const wrapS of [T.ClampToEdgeWrapping, T.RepeatWrapping, T.MirroredRepeatWrapping]) {
    for (const wrapT of [T.ClampToEdgeWrapping, T.RepeatWrapping, T.MirroredRepeatWrapping]) {
      const map = Object.assign(source.clone(), { wrapS, wrapT })
      const look = lookOf(new T.MeshStandardMaterial({ map }))
      keys.add(lookKey(look, () => 7))
    }
  }
  assert.equal(keys.size, 9)
})

test('pieces are joined in world metres and share corners', () => {
  const plane = new T.PlaneGeometry(2, 2), moved = new T.Matrix4().makeTranslation(10, 0, 0)
  const shape = merge([whole(plane), whole(plane, moved)], {})
  assert.equal(shape.position.length / 3, 8)
  assert.equal(shape.index.length, 12)
  assert.deepEqual(shape.min, [-1, -1, 0])
  assert.deepEqual(shape.max, [11, 1, 0])
  assert.equal(shape.uv, undefined)
})

test('a mirrored piece is listed the other way round', () => {
  const plane = new T.PlaneGeometry(2, 2), mirror = new T.Matrix4().makeScale(-1, 1, 1)
  const plain = merge([whole(plane)], {}), turned = merge([whole(plane, mirror)], {})
  assert.deepEqual([...turned.index.slice(0, 3)], [plain.index[0], plain.index[2], plain.index[1]])
  // Its face still looks the same way: a mirror across x leaves a normal along z alone.
  assert.equal(turned.normal[2], 1)
})

test('a flipped picture has its texture coordinates turned over', () => {
  const plane = new T.PlaneGeometry(2, 2), same = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const kept = merge([whole(plane)], { uv: { matrix: same, flip: false } })
  const turned = merge([whole(plane)], { uv: { matrix: same, flip: true } })
  assert.equal(turned.uv[1], 1 - kept.uv[1])
  const twice = merge([whole(plane)], { uv: { matrix: [2, 0, 0, 0, 2, 0, 0, 0, 1], flip: false } })
  assert.equal(Math.max(...twice.uv), 2)
})

test('cement keeps its metre-based texture placement when a wall is exported', () => {
  const wall = new T.BoxGeometry(1, 2, 4), material = new T.MeshStandardMaterial({ map: new T.Texture() })
  material.userData.chunkCement = { width: 2, phase: .25, gain: 1.4 }
  const look = lookOf(material)
  const shape = merge([whole(wall)], { uv: placing(look), panel: look.cement })
  for (let at = 0; at < 4; at++) {
    const [, y, z] = shape.position.slice(at * 3, at * 3 + 3)
    assert.equal(shape.uv[at * 2], -z / 2 + .25)
    assert.equal(shape.uv[at * 2 + 1], 1 - y / 2)
  }
})

test('a chunk file is valid binary glTF', () => {
  const shape = merge([whole(new T.BoxGeometry(1, 1, 1))], {}), file = writeGlb([{ shape, material: 0 }], { materials: [{}] })
  const view = new DataView(file.buffer), words = view.getUint32(12, true)
  assert.equal(view.getUint32(0, true), 0x46546c67)
  assert.equal(view.getUint32(8, true), file.length)
  assert.equal(words % 4, 0)
  const json = JSON.parse(new TextDecoder().decode(file.subarray(20, 20 + words)))
  assert.equal(json.accessors[0].count, 24)
  assert.equal(json.buffers[0].byteLength, view.getUint32(20 + words, true))
  assert.equal(file.length, 28 + words + json.buffers[0].byteLength)
})

test('looks come out in glTF words', () => {
  const glass = lookOf(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5 }))
  assert.equal(glass.unlit, true)
  assert.equal(glass.alpha, 'BLEND')
  assert.equal(glass.color[3], .5)
  const bright = { emissive: '#ffffff', emissiveIntensity: 3 }
  const leaf = lookOf(new T.MeshStandardMaterial({ alphaTest: .4, transparent: true, side: T.DoubleSide, ...bright }))
  assert.equal(leaf.alpha, 'MASK')
  assert.equal(leaf.doubleSided, true)
  assert.deepEqual(leaf.emissive, [3, 3, 3])
  assert.equal(lookOf(new T.ShaderMaterial()), undefined)
})
test('roughness and metalness preserve their individual channels and absent factors stay unchanged', () => {
  const green = Uint8ClampedArray.of(11, 64, 5, 255, 15, 0, 7, 255)
  const blue = Uint8ClampedArray.of(20, 19, 207, 255, 18, 17, 0, 255)
  const output = new Uint8ClampedArray(green.length)
  surfaceChannels(output, green, blue)
  assert.deepEqual([...output], [255, 64, 207, 255, 255, 0, 0, 255])
  surfaceChannels(green, green)
  surfaceChannels(blue, undefined, blue)
  assert.deepEqual([...green], [255, 64, 255, 255, 255, 0, 255, 255])
  assert.deepEqual([...blue], [255, 255, 207, 255, 255, 255, 0, 255])
})

test('sharing a roughness map does not merge different metal finishes', () => {
  const roughnessMap = new T.Texture(), metalnessMap = new T.Texture()
  const keys = new Map([[roughnessMap, 1], [metalnessMap, 2]])
  const key = properties => lookKey(lookOf(new T.MeshStandardMaterial(properties)), map => keys.get(map))
  const rough = key({ roughnessMap }), both = key({ roughnessMap, metalnessMap })
  assert.notEqual(rough, both)
  assert.notEqual(rough, key({ metalnessMap: roughnessMap }))
  assert.notEqual(both, key({ roughnessMap, metalnessMap: roughnessMap }))
  metalnessMap.flipY = !metalnessMap.flipY
  assert.notEqual(both, key({ roughnessMap, metalnessMap }))
})

test('a shade kept in red comes out as grey', () => {
  const enamel = new T.MeshStandardMaterial({ map: new T.Texture() })
  enamel.userData.shadeInRed = true
  assert.deepEqual(lookOf(enamel).color, [1.7, 1.7, 1.7, 1])
  // Mid grey stands for one, whatever roughness the green holds.
  const pixels = new Uint8ClampedArray([128, 255, 128, 255])
  greyShade(pixels)
  assert.equal(pixels[0], pixels[1])
  assert.ok(Math.abs(((pixels[0] / 255 + .055) / 1.055) ** 2.4 * 1.7 - 1) < .02)
})
test('a browser mirror hidden by distance still exports a reflective pane', () => {
  const material = new T.ShaderMaterial()
  material.userData.chunkMirror = true
  const pane = new T.Mesh(new T.PlaneGeometry(2, 1), material)
  pane.visible = false
  const scene = new T.Scene().add(pane)
  const cells = [...collect(scene, 8).values()]
  assert.equal(cells.length, 1)
  const [{ look }] = [...cells[0].groups.values()]
  assert.equal(look.metalness, 1)
  assert.ok(look.roughness < .1)
  assert.equal(look.noCollision, true)
})
test('the alley puddle exports its basin mask and native reflective surface', () => {
  const mask = new T.Texture()
  const material = new T.ShaderMaterial({ uniforms: { grit: { value: mask } } })
  material.userData.chunkWaterTiles = 4
  const look = lookOf(material)
  assert.equal(look.alpha, 'BLEND')
  assert.equal(look.maps.color, mask)
  assert.equal(placing(look).matrix[4], .25)
  const pixels = new Uint8ClampedArray([130, 0, 0, 255, 170, 0, 0, 255])
  opacityPicture(pixels, true)
  assert.deepEqual([...pixels], [255, 255, 255, 0, 255, 255, 255, 255])
  const maskPixel = new Uint8ClampedArray([50, 123, 200, 255])
  opacityPicture(maskPixel, false)
  assert.deepEqual([...maskPixel], [255, 255, 255, 123])
})
test('rain areas keep their world placement while the web weather is clear', () => {
  const scene = new T.Scene(), roof = new T.Group(), rain = new T.LineSegments()
  roof.position.set(10, 5, 20)
  roof.rotation.y = Math.PI / 2
  rain.visible = false
  rain.userData.chunkRain = { west: -1, east: 1, north: -2, south: 1, height: 10, count: 12, sheltered: false }
  roof.add(rain)
  scene.add(roof)
  assert.deepEqual(rainOf(scene), [{ at: [8, 5, 21], east: [8, 5, 19], south: [11, 5, 21], height: 10, count: 12, sheltered: false }])
})
test('a leak keeps its timing, and the edge of a waterfall its place in the world', () => {
  const lane = new T.Group(), leak = new T.Object3D(), pour = new T.Object3D()
  lane.position.set(2, 0, 1)
  leak.userData.chunkRain = { west: 1, east: 1, north: 0, south: 0, height: 2, count: 1, sheltered: true, drip: { bead: 'pipe', every: 5 } }
  pour.userData.chunkRain = { west: 0, east: 0, north: 0, south: 0, height: 0, count: 0, sheltered: true, curtain: [[0, 2, 0], [0, 2, 1]] }
  const [drip, edge] = rainOf(lane.add(leak, pour))
  assert.deepEqual(drip.drip, { bead: 'pipe', every: 5 })
  assert.deepEqual(edge.curtain, [[2, 2, 1], [2, 2, 2]])
})
test('water off a sheet falls as fast as gravity pulls it, and only in heavy rain', async () => {
  const { curtainFlow, curtainPixels, curtainShape, curtain } = await import('../../components/weather/drip/curtain.ts')
  const { position, uv } = curtainShape([[0, 2, 0], [0, 2, .5], [0, 2, 1]]).attributes
  for (let i = 0; i < position.count; i++) {
    const t = -uv.getY(i) * curtain.tall
    assert.ok(Math.abs(position.getY(i) - (2 - 4.905 * t * t)) < 1e-5)
    assert.ok(position.getX(i) <= 0, 'it leaves the sheet, not under it')
  }
  assert.deepEqual(curtainFlow(.29), { threads: 0, sheet: 0 })
  assert.ok(curtainFlow(.45).threads > .5 && curtainFlow(.45).sheet < .1)
  assert.deepEqual(curtainFlow(1), { threads: 1, sheet: 1 })
  const share = cover => curtainPixels(cover).reduce((sum, v) => sum + v, 0) / 255 / 256 ** 2
  assert.ok(share(.4) > .08 && share(.4) < .5 && share(.58) > share(.4))
})
test('baked light keeps its own coordinates and strength', () => {
  const map = new T.Texture(), wall = new T.PlaneGeometry(1, 1)
  map.channel = 1
  wall.setAttribute('uv1', new T.BufferAttribute(new Float32Array([0, .25, 1, .25, 0, .75, 1, .75]), 2))
  const look = lookOf(new T.MeshStandardMaterial({ lightMap: map, lightMapIntensity: 2.5 })), light = lightPlacing(look)
  assert.equal(look.lightGain, 2.5)
  assert.deepEqual(light, { from: 'uv1', flip: true })
  const { lightUv, position } = merge([whole(wall)], { light })
  // The top edge had .25 and glTF counts from the other side.
  for (let i = 0; i < 4; i++) assert.equal(lightUv[i * 2 + 1], position[i * 3 + 1] > 0 ? .75 : .25)
})
test('a room lamp is listed at full power while the game has it off', () => {
  const root = new T.Scene(), lamp = new T.PointLight('#ffffff', 0), sky = new T.PointLight('#ffffff', 2)
  lamp.visible = false
  lamp.userData = { daylight: true, power: 1.4 }
  sky.userData.daylight = true
  root.add(lamp, sky)
  const [first, second] = lightsOf(root).lamps
  assert.deepEqual([first.strength, first.room, first.fill], [1.4, true, false])
  assert.equal(second.fill, true)
})

test('a viewer-following lamp exports its fixed fittings instead of its current position', () => {
  const root = new T.Scene(), lamp = new T.PointLight('#ffd9a8', 1.6, 7)
  const fixed = { color: [1, .7, .4], strength: 1.6, reach: 7, lit: true, room: true, fill: false }
  const mainRoom = { ...fixed, at: [-6.7, 13.24, -.6] }
  const attic = { ...fixed, at: [-7.2, 15.93, -3.1] }
  lamp.userData.chunkLights = [mainRoom, attic]
  root.add(lamp)
  lamp.position.set(30, 2, 1)
  assert.deepEqual(lightsOf(root).lamps, [mainRoom, attic])
})

test('lamps that the web game only bakes are listed for the native client', () => {
  const root = new T.Scene(), rooms = new T.Object3D()
  const lamp = { at: [1, 14, 2], color: [1, 1, 1], strength: 1.4, reach: 4, lit: true, fill: false, room: true }
  rooms.userData.fixedLamps = [lamp]
  root.add(rooms)
  assert.deepEqual(lightsOf(root).lamps, [lamp])
})

test('the two fluorescent lights follow their glass in world metres without extra bulbs', () => {
  const scene = new T.Scene(), shop = { x: 20, z: 20, width: 4 }
  const counter = new T.PointLight(0xffffff, 3.2, 3.6), door = new T.PointLight(0xffffff, 1.5, 3.5)
  counter.position.set(22, 2.3, 21.1)
  door.position.set(24.47, 2.05, 20.88)
  scene.add(counter, door)
  const glass = new T.MeshStandardMaterial({ emissive: 0xddeedd })
  const long = new T.Mesh(new T.BoxGeometry(1, .037, .037), glass)
  long.scale.x = 2.213
  long.position.set(22, 2.32, 21.25)
  const short = new T.Mesh(new T.BoxGeometry(.84, .037, .037), glass)
  short.rotation.y = Math.PI / 2
  short.position.set(24, 2.132, 21.4)
  for (const bulb of [long, short]) {
    bulb.userData.doc = 'shop-tube-light'
    scene.add(bulb)
  }
  streetFixtures(scene, shop, () => new T.Group(), [])
  const lights = lightsOf(scene).lamps
  assert.deepEqual(lights.map(l => l.tube), [[2.213, 0, 0], [0, 0, .84]])
  assert.deepEqual(lights.map(l => l.tubeRadius), [.0185, .0185])
  assert.deepEqual(lights.map(l => l.strength), [3.2, 1.5])
  assert.deepEqual(counter.position.toArray(), [22, 2.32, 21.25])
  assert.deepEqual(door.position.toArray(), [24, 2.132, 21.4])
})

test('the home lamp cannot shine in the shop from its parking place', () => {
  const scene = new T.Scene(), light = new T.PointLight(0xffffff, 2.2)
  const rest = { at: [0, 2, 0], fill: false, room: false }, flat = { at: [1, 5, 1], fill: false, room: true }
  light.userData.chunkLights = [rest, flat]
  light.position.set(...rest.at)
  scene.add(light)
  const align = buildingFixtures([light], () => true)
  assert.deepEqual(lightsOf(scene).lamps.map(l => l.fill), [true, false])
  align()
  assert.equal(light.intensity, 0)
  assert.deepEqual(flat.at, [1, 5, 1])
})

test('instance tints survive the static export and multiply enabled vertex colours', () => {
  const geometry = new T.BoxGeometry(1, 1, 1)
  const colors = new Float32Array(geometry.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) colors.set([.5, .25, .75], i)
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  for (const vertexColors of [false, true]) {
    const root = new T.Group()
    const instances = new T.InstancedMesh(geometry, new T.MeshStandardMaterial({ vertexColors }), 2)
    instances.setMatrixAt(0, new T.Matrix4().makeTranslation(1, 0, 0))
    instances.setMatrixAt(1, new T.Matrix4().makeTranslation(3, 0, 0))
    instances.setColorAt(0, new T.Color(.25, .5, 1))
    instances.setColorAt(1, new T.Color(1, .25, .5))
    root.add(instances)
    const groups = [...collect(root, 8).get('0_0_0').groups.values()]
    assert.equal(groups.length, 1)
    assert.equal(groups[0].look.vertexColors, true)
    const shape = merge(groups[0].pieces, { color: true })
    assert.deepEqual([...shape.color.slice(0, 4)], vertexColors ? [.125, .125, .75, 1] : [.25, .5, 1, 1])
    assert.deepEqual([...shape.color.slice(96, 100)], vertexColors ? [.5, .0625, .375, 1] : [1, .25, .5, 1])
  }
})

test('the scene is sorted into cubes, by look, without people or view-dependent objects', () => {
  const root = new T.Group(), paint = new T.MeshStandardMaterial({ color: '#804020' }), box = new T.BoxGeometry(1, 1, 1)
  const add = (x, more = {}) => root.add(Object.assign(new T.Mesh(box, paint), more)).children.at(-1).position.set(x, .5, 0)
  add(1)
  add(2)
  add(20)
  add(3, { visible: false })
  add(4)
  root.children.at(-1).userData.entity = { kind: 'person', name: 'someone' }
  const copies = new T.InstancedMesh(box, paint, 2)
  copies.setMatrixAt(0, new T.Matrix4().makeTranslation(5, .5, 0))
  copies.setMatrixAt(1, new T.Matrix4().makeTranslation(21, .5, 0))
  root.add(copies)
  const inFlight = new T.Group()
  inFlight.userData.movedInDraw = true
  inFlight.add(new T.Mesh(box, paint))
  root.add(inFlight)
  const cells = collect(root, 8)
  assert.deepEqual([...cells.keys()].sort(), ['0_0_0', '2_0_0'])
  const near = cells.get('0_0_0')
  assert.equal(near.groups.size, 1)
  assert.equal([...near.groups.values()][0].pieces.length, 3)
  assert.equal(near.triangles, 36)
})

test('the lane gets one level sheet of water, and none past the wet stretch', async () => {
  const { lanePools, laneWater, poolOver } = await import('./lane-pools.ts')
  // Half grey is no noise at all, so only the shape of the wet stretch is left.
  const noise = { image: { data: new Uint8Array(16).fill(128), width: 4, height: 4 } }
  assert.ok(laneWater(noise, .12, -3).film > .9)
  assert.ok(laneWater(noise, .12, 3).soak < .01)
  assert.ok(laneWater(noise, 1.5, -3).soak < .01)
  const plane = new T.PlaneGeometry(1.9, 4.2, 95, 210).rotateX(-Math.PI / 2).translate(0, 0, -3.1), at = plane.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, .01 + .008 * Math.sin(at.getX(i) * 40))
  const pool = poolOver([new T.Mesh(plane, new T.MeshStandardMaterial())], noise)
  const { position, normal } = pool.geometry.attributes, box = new T.Box3().setFromObject(pool)
  assert.ok(pool.geometry.index.count > 0)
  // The ground is found by its finish, as merging drops the marks of a mesh. An export without it must not pass.
  const wet = new T.MeshStandardMaterial()
  wet.userData.chunkDull = true
  assert.equal(lanePools(new T.Group().add(new T.Mesh(plane, wet)), noise).children.length, 1)
  assert.throws(() => lanePools(new T.Group(), noise))
  assert.ok(box.max.y < .018, 'the humps stand out of the water')
  for (let i = 0; i < position.count; i++) assert.equal(normal.getY(i), 1)
  // Its triangles face up.
  const [a, b, c] = [0, 1, 2].map(i => new T.Vector3().fromBufferAttribute(position, pool.geometry.index.getX(i)))
  assert.ok(new T.Triangle(a, b, c).getNormal(new T.Vector3()).y > .5)
  const look = lookOf(pool.material)
  assert.equal(look.alpha, 'BLEND')
  assert.equal(look.noCollision, true)
  // Dark and smooth enough for the client to take it for water.
  assert.ok(Math.max(...look.color.slice(0, 3)) < .05 && look.roughness < .06)
  const { data, width } = look.maps.color.image, wetAt = (x, z) => data[(Math.floor((z + 7.2) * 160) * width + Math.floor((x + 1.45) * 160)) * 4 + 3]
  assert.ok(wetAt(.12, -3) > 230)
  assert.ok(wetAt(.12, 1.3) < 5)
})

test('a finish painted by a patched shader keeps its measured colour', async () => {
  const { colourOnly, needsTone, toneBetween, tones } = await import('./shader-tone.ts')
  // Moving water answers clone() with itself. Measuring it must neither change it nor call its patch for ever.
  const water = new T.MeshStandardMaterial(), patch = shader => { shader.calls = (shader.calls || 0) + 1 }
  water.onBeforeCompile = patch
  water.clone = () => water
  const probe = colourOnly(water, true), shader = { fragmentShader: '' }
  probe.onBeforeCompile(shader)
  assert.notEqual(probe, water)
  assert.equal(water.onBeforeCompile, patch)
  assert.equal(shader.calls, 1)
  // A scan used only for its brightness is stored grey once its colour is measured. The lane's concrete is left dull.
  const scan = new T.MeshStandardMaterial({ map: new T.Texture(), roughnessMap: new T.Texture(), roughness: .5 })
  scan.userData.chunkGrey = true
  assert.equal(lookOf(scan).grey, undefined)
  tones.set(scan, [2, 2, 2])
  assert.equal(lookOf(scan).grey, true)
  scan.userData.chunkDull = true
  assert.equal(lookOf(scan).roughness, .6)
  assert.equal(lookOf(scan).maps.rough, undefined)
  // The tiled floor: a scan of mean .028 that the shader brings back to its colour.
  const tone = toneBetween([.36, .18, .09, 1, 9, 9, 9, 0].concat(Array(20).fill([.36, .18, .09, 1]).flat()),
    [.01, .01, .01, 1, 0, 0, 0, 1].concat(Array(20).fill([.01, .01, .01, 1]).flat()))
  assert.deepEqual(tone.map(Math.round), [36, 18, 9])
  assert.equal(toneBetween([1, 1, 1, 0], [1, 1, 1, 0]), undefined)
  const plain = new T.MeshStandardMaterial({ color: '#808080' }), patched = plain.clone()
  patched.onBeforeCompile = shader => { shader.fragmentShader += ' ' }
  assert.equal(needsTone(plain), false)
  assert.equal(needsTone(patched), true)
  tones.set(patched, [2, 3, 4])
  const [r, g, b] = lookOf(plain).color, look = lookOf(patched)
  look.color.slice(0, 3).forEach((v, i) => assert.ok(Math.abs(v - [r * 2, g * 3, b * 4][i]) < .003))
})

test('a room lamp that is switched off is exported lit, and as a lamp', () => {
  const glass = new T.MeshBasicMaterial({ color: '#4c524c' })
  glass.userData.chunkLamp = true
  glass.userData.chunkColour = new T.Color('#eef4e4')
  const look = lookOf(glass)
  assert.equal(look.lamp, true)
  assert.ok(Math.min(...look.color.slice(0, 3)) > .7)
  assert.equal(lookOf(new T.MeshBasicMaterial()).lamp, false)
})
