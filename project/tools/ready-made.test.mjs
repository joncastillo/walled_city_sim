import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import * as T from 'three'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, define: { __TEXTURE_PREVIEWS__: '{}' },
  server: { middlewareMode: true, watch: null, hmr: false }, logLevel: 'error', appType: 'custom' })
after(() => server.close())
const load = name => server.ssrLoadModule('../engine/ready-made/' + name + '.ts')
const { stillsOf } = await load('still'), { partsOf } = await load('parts'), { divide } = await load('divide')
const { reachable } = await load('spots'), { pack } = await load('pack'), { forget, isWorn, unpack } = await load('unpack')
const { leaveShaders, limitShaders } = await server.ssrLoadModule('../engine/old-shaders.ts')
const { nearest, trimmer } = await load('trim')
const { liveUniform } = await load('live-uniforms'), { roughOf, writeBoxes } = await load('rough'), { plainBlocks } = await load('blocks')
const { readyWorld, streetAhead, toBox } = await load('index')
const { spatialGroups } = await load('pieces')
const { describe, drawsTogether, people } = await server.ssrLoadModule('../engine/entities.ts')
const { letGo } = await server.ssrLoadModule('../engine/let-go.ts')
const { structureIndex } = await load('structure')

test('desktop tiers select their own finished street and reject a phone manifest', async t => {
  const urls = []
  const oldLocation = globalThis.location
  globalThis.location = new URL('http://127.0.0.1/?simple=off')
  t.after(() => { globalThis.location = oldLocation })
  t.mock.method(globalThis, 'fetch', async address => {
    urls.push(address)
    const tier = address === '/ready/mid.json' ? 'mid' : undefined
    const pieces = tier ? [{ file: 'mid-0123456789abcdef', mb: 1, box: [0, 0, 0, 2, 3, 2], meshes: 1, seen: [] }] : []
    return Response.json({ tier, notes: {}, spots: [], lamps: 'lamps', kept: 'kept', alive: [], pieces, walls: [] })
  })
  assert.ok(await readyWorld('low'))
  let distance = 70
  const mid = await readyWorld('mid', () => distance)
  assert.equal(mid.areas[0].away(1, 1, 0), 0)
  assert.ok(mid.areas[0].away(50, 1, 0) < mid.areas[0].near)
  assert.ok(mid.areas[0].away(80, 1, 0) > mid.areas[0].near)
  distance = 100
  assert.ok(mid.areas[0].away(80, 1, 0) < mid.areas[0].near)
  distance = 50
  assert.ok(mid.areas[0].away(80, 1, 0) > mid.areas[0].near)
  assert.equal(await readyWorld('high'), null)
  assert.deepEqual(urls, ['/ready/phone.json', '/ready/mid.json', '/ready/high.json'])
})

test('detail radius measures a sphere from eye height to the nearest point of each piece', () => {
  const at = { x: 0, y: 10, z: 0 }
  assert.equal(toBox([0, 16.4, 0, 1, 17, 1], at).toFixed(2), '5.00')
  assert.equal(toBox([0, 5, 0, 1, 6.4, 1], at), 5)
  assert.equal(toBox([3, 15.4, 0, 8, 20, 1], at), 5)
  assert.ok(toBox([3, 15.4, 1, 8, 20, 2], at) > 5)
})

test('phones and desktops show boxes for missing nearby geometry unless explicitly disabled', async t => {
  const urls = []
  const pieces = [0, 20].map((x, i) => ({
    file: 'piece-' + i, box: [x, 0, 0, x + 1, 2, .1], boxes: 1, seen: [], mb: 1, meshes: 1,
  }))
  const bounds = writeBoxes(pieces.map(({ box }) => ({
    low: box.slice(0, 3), high: box.slice(3), colour: [1, 1, 1], light: 0, area: 2,
  })))
  const oldLocation = globalThis.location
  const at = query => { globalThis.location = new URL('http://127.0.0.1/?simple=off' + query) }
  t.after(() => { globalThis.location = oldLocation })
  t.mock.method(globalThis, 'fetch', async address => {
    urls.push(address)
    if (address.endsWith('.bin')) return new Response(bounds)
    return Response.json({ tier: address === '/ready/phone.json' ? 'low' : 'mid', notes: {}, spots: [],
      lamps: 'lamps', kept: 'kept', alive: [], pieces, walls: [], blocks: 'blocks' })
  })
  at('')
  const close = await readyWorld('mid')
  close.fillGaps({ x: 0, y: 0, z: 0 }, 0, () => false)
  assert.equal(close.boxes.count, 1)
  assert.deepEqual(urls, ['/ready/mid.json', '/ready/blocks.bin'])
  assert.ok((await readyWorld('low')).boxes)
  at('&boxes=on')
  const broad = await readyWorld('mid')
  broad.fillGaps({ x: 0, y: 0, z: 0 }, 0, () => false)
  assert.equal(broad.boxes.count, 2)
  at('&boxes=off')
  assert.equal((await readyWorld('low')).boxes, undefined)
  assert.equal((await readyWorld('mid')).boxes, undefined)
  assert.equal(urls.filter(url => url === '/ready/blocks.bin').length, 4)
})

test('nearby supports come from the original floor and wall chunks', () => {
  const slab = (low, high) => ({ low, high, area: 1, colour: [0, 0, 0], light: 0 })
  const boxes = [slab([-1, -.2, -1], [1, 0, 1]), slab([1, 0, -.35], [1.1, 2.3, .35]),
    slab([-1, -3, -1], [1, -2.8, 1]), slab([-1, 2.3, -1], [1, 2.5, 1]),
    slab([1, 0, .35], [1.1, 2.3, 1]), slab([1, 0, -1], [1.1, 2.3, -.35]),
    slab([.4, .8, -.2], [.9, .85, .2]), slab([.4, 3.8, -.2], [.9, 3.85, .2]),
    slab([1, 0, 1.6], [1.1, 2.3, 2.4])]
  const lookup = structureIndex(writeBoxes(boxes).buffer, boxes.map(() => ({ boxes: 1 })))
  for (const z of [-.2, 0, .2]) {
    const at = { x: 0, y: .01, z, ceiling: 2.3 }
    const used = lookup(at)
    assert.deepEqual([...lookup(at, true)].sort(), [0, 1, 3])
    assert.equal(lookup(at), used)
    assert.deepEqual([...used].sort(), [0, 1, 3, 4, 5, 6, 8])
  }
})

test('desktop streaming gives the street ahead priority over nearby rooms beside or behind the player', () => {
  const view = { x: 0, z: 0, y: 0, faceX: 0, faceZ: -1 }
  const street = [-1, 0, -20, 1, 3, -15]
  const sideRoom = [5, 0, -2, 8, 3, 2]
  const behind = [-1, 0, 5, 1, 3, 8]
  assert.ok(streetAhead(street, view) < streetAhead(sideRoom, view))
  assert.ok(streetAhead(street, view) < streetAhead(behind, view))
  assert.ok(streetAhead(behind, { ...view, faceZ: 1 }) < streetAhead(street, { ...view, faceZ: 1 }))
})

test('looking up gives upper facade chunks priority over the ground floor', () => {
  const level = { x: 0, z: 0, y: 0, faceX: 0, faceZ: -1 }
  const lookingUp = { ...level, faceY: .89 }
  const lower = [-3, 0, -8, 3, 3, -7], upper = [-3, 16, -8, 3, 20, -7]
  assert.ok(streetAhead(lower, level) < streetAhead(upper, level))
  assert.ok(streetAhead(upper, lookingUp) < streetAhead(lower, lookingUp))
})

test('a wall is cut into parts that hold every triangle once', () => {
  const wall = new T.Mesh(new T.PlaneGeometry(10, 3, 40, 12), new T.MeshStandardMaterial())
  wall.position.set(3, 1, 2)
  const [still] = [...stillsOf(wall, () => {})], parts = partsOf(still)
  assert.ok(parts.length > 2)
  const faces = parts.flatMap(part => [...part.faces]).sort((a, b) => a - b)
  assert.deepEqual(faces, Array.from({ length: 40 * 12 * 2 }, (_, i) => i))
  // It is held in metres of the world.
  still.shape.computeBoundingBox()
  assert.equal(still.shape.boundingBox.max.x, 8)
})

test('detail too fine to see goes, and the outline, the names and the picture on it stay', async () => {
  const trim = await trimmer(), flat = new T.Mesh(new T.PlaneGeometry(1, 1, 20, 20), new T.MeshStandardMaterial())
  const [still] = [...stillsOf(flat, () => {})]
  still.names = [{ id: 'left', end: 400 }, { id: 'right', end: 800 }]
  const [part] = partsOf(still), { shape, ends } = trim(part, 0)
  assert.ok(ends[1] < 200 && ends[0] > 0 && ends[0] < ends[1])
  assert.equal(shape.index.count, ends[1] * 3)
  shape.computeBoundingBox()
  assert.deepEqual(shape.boundingBox.getSize(new T.Vector3()).toArray(), [1, 1, 0])
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) assert.ok(Math.abs(position.getX(i) + .5 - uv.getX(i)) < 1e-6)
})

test('a desktop export retains even small triangles in a distant part', async () => {
  const keep = await trimmer(true)
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 40, 40), new T.MeshStandardMaterial())
  const [part] = partsOf([...stillsOf(mesh, () => {})][0])
  assert.equal(keep(part, 50).shape.index.count, part.faces.length * 3)
})

test('desktop chunks assign all parts to cells without a visibility scan', () => {
  const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial())
  const [part] = partsOf([...stillsOf(mesh, () => {})][0])
  const moved = x => ({ ...part, middle: new T.Vector3(x, 0, 0) })
  assert.deepEqual(spatialGroups([moved(-.1), moved(.1), moved(5.9), moved(6.1)]), [[0], [1, 2], [3]])
})

test('a surface without a picture, shading or a proper place for them is trimmed too', async () => {
  const trim = await trimmer()
  for (const change of [
    shape => { shape.deleteAttribute('uv'); shape.deleteAttribute('normal') },
    shape => shape.attributes.uv.array.fill(NaN),
    shape => shape.attributes.uv.array.fill(.5),
  ]) {
    const flat = new T.Mesh(new T.PlaneGeometry(1, 1, 20, 20), new T.MeshStandardMaterial())
    change(flat.geometry)
    const [part] = partsOf([...stillsOf(flat, () => {})][0])
    assert.ok(trim(part, 0).ends[0] >= 2)
  }
})

test('a ball keeps more triangles near by than far away, and never strays by more than a point', async () => {
  const trim = await trimmer(), ball = new T.Mesh(new T.SphereGeometry(.2, 200, 100), new T.MeshStandardMaterial())
  const [part] = partsOf([...stillsOf(ball, () => {})][0])
  const near = trim(part, 0), far = trim(part, 20)
  assert.ok(near.ends[0] < part.faces.length / 2 && far.ends[0] < near.ends[0] * .7)
  const at = new T.Vector3(), { shape } = near, corner = k => new T.Vector3().fromBufferAttribute(shape.attributes.position, shape.index.getX(k))
  for (let i = 0; i < shape.index.count; i += 3) {
    const middle = at.set(0, 0, 0).add(corner(i)).add(corner(i + 1)).add(corner(i + 2)).divideScalar(3)
    assert.ok(middle.length() > .2 - .0015)
  }
  const spot = { x: -5, y: -1.5, z: 0, around: [] }
  assert.ok(Math.abs(nearest({ parts: [part], seen: [Uint32Array.of(1)] }, [spot])[0] - 4.8) < .01)
})

test('a part that is seen goes into one piece, and one that is not seen is left out', () => {
  const wall = new T.Mesh(new T.PlaneGeometry(40, 3, 160, 40), new T.MeshStandardMaterial())
  const parts = partsOf([...stillsOf(wall, () => {})][0])
  const seen = parts.map((_, i) => i ? Uint32Array.of(1 << i % 2) : new Uint32Array())
  const placed = divide({ parts, seen, words: 1, share: new Float64Array(parts.length) }, 2).flat().sort((a, b) => a - b)
  assert.deepEqual(placed, parts.map((_, i) => i).slice(1))
})

test('she reaches the room beyond the door and nothing behind the wall', () => {
  const open = (x, z) => Math.abs(z) < 4 && (x > -4 && x < -.2 || x > .2 && x < 4 || Math.abs(x) <= .2 && Math.abs(z) < .6)
  const spots = reachable([{ x: -3, y: 0, z: 0 }], { open, height: () => 0 })
  assert.ok(spots.some(({ x }) => x > 3))
  assert.ok(spots.every(({ x, z }) => open(x, z)))
})

test('a piece comes back from its file as it was, with the uniforms that the game changes', async () => {
  const wet = liveUniform('test-wet', .5), root = new T.Group()
  const finish = new T.MeshStandardMaterial({ color: '#804020', roughness: .3 })
  finish.onBeforeCompile = shader => {
    shader.uniforms.wet = wet
    shader.fragmentShader = 'uniform float wet;\n' + shader.fragmentShader
  }
  const box = new T.Mesh(new T.BoxGeometry(1, 2, 3), finish), lamp = new T.PointLight('#ff8800', 2, 5)
  box.name = 'can'
  box.position.set(1, 2, 3)
  box.renderOrder = 4
  root.add(box, lamp)
  const back = await unpack(await (await pack(root)).file.arrayBuffer()), [mesh, light] = back.children
  assert.equal(mesh.name, 'can')
  assert.equal(mesh.renderOrder, 4)
  assert.deepEqual(mesh.position.toArray(), [1, 2, 3])
  assert.deepEqual([...mesh.geometry.attributes.position.array], [...box.geometry.attributes.position.array])
  assert.equal(mesh.material.color.getHexString(), '804020')
  assert.equal(mesh.material.roughness, .3)
  assert.equal(light.distance, 5)
  const shader = { vertexShader: '', fragmentShader: '', uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.wet, wet)
})

test('a wall becomes a thin slab in its colour, a wire becomes nothing, and the boxes go once the piece shows', () => {
  const wall = new T.Mesh(new T.BoxGeometry(2, 3, .1), new T.MeshStandardMaterial({ color: '#804020' }))
  wall.position.set(1, 1.5, .2)
  const wire = new T.Mesh(new T.CylinderGeometry(.005, .005, 3, 6), new T.MeshStandardMaterial())
  wire.position.set(5, 1, 0)
  wire.rotation.z = .7
  const boxes = roughOf([wall, wire].flatMap(mesh => [...stillsOf(mesh, () => {})]).flatMap(partsOf))
  assert.ok(boxes.length > 0 && boxes.length < 6, boxes.length + ' boxes')
  for (const { low, high } of boxes) assert.ok(high[2] - low[2] < .11 && high[0] < 2.01)
  const covered = boxes.reduce((sum, { low, high }) => sum + (high[0] - low[0]) * (high[1] - low[1]), 0)
  assert.ok(Math.abs(covered - 6) < .1)
  const blocks = plainBlocks(writeBoxes(boxes).buffer, [{ boxes: boxes.length }]), colour = new T.Color()
  blocks.update(0, () => 1, 4, () => false)
  assert.equal(blocks.mesh.count, boxes.length)
  blocks.mesh.getColorAt(0, colour)
  assert.equal(colour.getHexString(), '804020')
  blocks.update(1000, () => 1, 4, () => true)
  assert.equal(blocks.mesh.count, boxes.length, 'they stay while the piece fades in')
  blocks.update(2100, () => 1, 4, () => true)
  assert.equal(blocks.mesh.count, 0)
})

test('a piece that leaves does not take the pictures off another that wears the same finish', async () => {
  const map = new T.DataTexture(new Uint8Array(16).fill(90), 2, 2)
  const box = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map }))
  const file = await (await pack(new T.Group().add(box))).file.arrayBuffer()
  const one = await unpack(file.slice(0)), two = await unpack(file.slice(0)), { material } = two.children[0]
  limitShaders({ info: { programs: [] } }, 100)
  const leave = root => { forget(root); leaveShaders(root, isWorn) }
  leave(one)
  assert.ok(material.map)
  leave(two)
  assert.equal(material.map, null)
})

test('WebGPU disposes a released finish after its last chunk leaves', async () => {
  const box = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  const file = await (await pack(new T.Group().add(box))).file.arrayBuffer()
  const one = await unpack(file.slice(0)), two = await unpack(file.slice(0)), { material } = two.children[0]
  let disposed = 0
  material.addEventListener('dispose', () => { disposed++ })
  forget(one, true)
  assert.equal(disposed, 0)
  forget(two, true)
  assert.equal(disposed, 1)
})

test('a streamed person draws with their props and leaves the people list when unloaded', () => {
  const person = new T.Group(), prop = new T.Mesh(new T.BoxGeometry())
  const chunk = new T.Group().add(person)
  new T.Scene().add(chunk)
  person.add(prop)
  describe(person, 'person', 'Test person')
  assert.equal(drawsTogether(prop), true)
  assert.equal(people.has(person), true)
  letGo(chunk)
  assert.equal(people.has(person), false)
})

test('entering box range with finished scenery never starts a placeholder fade', () => {
  const wall = { low: [0, 0, 0], high: [1, 2, .1], area: 2, colour: [1, 1, 1], light: 0 }
  const { mesh, update } = plainBlocks(writeBoxes([wall]).buffer, [{ boxes: 1 }])
  const step = (time, distance, visible) => update(time, () => distance, 6, () => visible)
  step(0, 8.1, true)
  step(350, 7.9, true)
  assert.equal(mesh.count, 0, 'no new boxes under a ready wall')
  step(700, 7.9, false)
  assert.equal(mesh.count, 1, 'an unloaded wall still gets cover')
  step(1050, 7.9, true)
  assert.equal(mesh.count, 1, 'existing cover stays through the fade')
  step(1400, 8.1, true)
  step(1750, 7.9, true)
  assert.equal(mesh.count, 0, 'backtracking cannot restart discarded cover')
})

test('distant wall boxes split into their real smaller shapes as the player comes closer', () => {
  const slab = (from, to, z) => ({ low: [from, 0, z], high: [to, 2, z + .05], area: 2, colour: [1, 1, 1], light: 0 })
  const boxes = [slab(.1, .55, 0), slab(.7, 1.1, 0), slab(.1, .55, .4)]
  const { mesh, update } = plainBlocks(writeBoxes(boxes).buffer, [{ boxes: boxes.length }])
  update(0, () => 5, 6, () => false, undefined, 3)
  assert.equal(mesh.count, 2, 'walls on different planes stay separate')
  update(350, () => 2, 6, () => false, undefined, 3)
  assert.equal(mesh.count, 3, 'the nearer placeholder shows the gap between the wall sections')
  update(850, () => 2, 6, () => true, undefined, 3)
  update(1900, () => 2, 6, () => true, undefined, 3)
  assert.equal(mesh.count, 0)
})

test('where more plain boxes are wanted than fit, the floor comes before small things', () => {
  const box = (low, high) => ({ low, high, area: 1, colour: [.5, .5, .5], light: 0 })
  const crumb = box([0, 0, 0], [.1, .1, .1]), floor = box([0, -.1, 0], [4, 0, 4])
  const many = [...Array(13000).fill(crumb), floor]
  const { mesh, update } = plainBlocks(writeBoxes(many).buffer, [{ boxes: many.length }]), place = new T.Matrix4()
  update(0, () => 1, 4, () => false)
  assert.ok(mesh.count < many.length)
  mesh.getMatrixAt(0, place)
  assert.deepEqual(new T.Vector3().setFromMatrixScale(place).toArray().map(Math.round), [4, 0, 4])
  assert.deepEqual(new T.Vector3().setFromMatrixPosition(place).toArray().map(v => Math.round(v * 100) / 100), [2, -.05, 2])
})

test('a piece in the scene does not keep its file in memory', async () => {
  setFlagsFromString('--expose-gc')
  const clean = runInNewContext('gc'), finish = new T.MeshStandardMaterial()
  finish.onBeforeCompile = shader => { shader.fragmentShader += '\n// its own' }
  const packed = await (await pack(new T.Group().add(new T.Mesh(new T.BoxGeometry(), finish)))).file.arrayBuffer()
  // In a function of its own, so that the test itself does not hold the file either.
  const read = async () => { const file = packed.slice(0); return [new WeakRef(file), await unpack(file)] }
  const [file, back] = await read()
  for (let i = 0; i < 5 && file.deref(); i++) { await new Promise(resolve => setTimeout(resolve, 20)); clean() }
  assert.equal(file.deref(), undefined)
  assert.ok(back.children[0].material.customProgramCacheKey())
})

test('the same finish in two pieces is one material, until both are gone', async () => {
  const file = async color => {
    const box = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ color, roughness: .4 }))
    return (await pack(new T.Group().add(box))).file.arrayBuffer()
  }
  const [red, blue] = [await file('#aa2010'), await file('#1020aa')], look = root => root.children[0].material
  const one = await unpack(red.slice(0)), two = await unpack(red.slice(0)), other = await unpack(blue.slice(0)), first = look(one)
  assert.equal(look(two), first)
  assert.notEqual(look(other), first)
  forget(one)
  const three = await unpack(red.slice(0))
  assert.equal(look(three), first)
  forget(two)
  forget(three)
  assert.notEqual(look(await unpack(red.slice(0))), first)
})

test('exported bounds match packed positions even with stale source bounds, and legacy files still load', async () => {
  const shape = new T.BoxGeometry(1, 2, 3).translate(12, -5, 2)
  shape.boundingBox = new T.Box3()
  shape.boundingSphere = new T.Sphere()
  const root = new T.Group().add(new T.Mesh(shape, new T.MeshStandardMaterial()))
  const { file } = await pack(root)
  const data = await file.arrayBuffer()
  const back = (await unpack(data.slice(0))).children[0].geometry
  assert.ok(shape.boundingBox.isEmpty())
  shape.computeBoundingBox()
  shape.computeBoundingSphere()
  assert.ok(shape.boundingBox.equals(back.boundingBox))
  assert.ok(shape.boundingSphere.equals(back.boundingSphere))

  const [, size] = new Uint32Array(data, 0, 2)
  const words = new Uint8Array(data, 8, size)
  const contents = JSON.parse(new TextDecoder().decode(words))
  delete contents.shapes[0].bounds
  words.fill(32)
  words.set(new TextEncoder().encode(JSON.stringify(contents)))
  const old = (await unpack(data)).children[0].geometry
  assert.equal(old.boundingSphere, null)
  old.computeBoundingSphere()
  assert.ok(shape.boundingSphere.equals(old.boundingSphere))
})

test('worker transfers positions, indices, instance data and texture bytes intact', async () => {
  const { readPiece, pieceBuffers } = await load('read-piece')
  const bytes = new Uint8Array(16).fill(123)
  const map = new T.DataTexture(bytes, 2, 2)
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ map }), 2)
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(7, 8, 9))
  mesh.setColorAt(1, new T.Color('#805520'))
  const { file } = await pack(new T.Group().add(mesh))
  const original = readPiece(await file.arrayBuffer())
  const transfer = pieceBuffers(original)
  const { contents, arrays } = structuredClone(original, { transfer })
  assert.ok(transfer.length > 0 && transfer.every(buffer => !buffer.byteLength))
  const shape = contents.shapes[0], node = contents.nodes[1]
  assert.deepEqual(arrays.get(shape.corners.position.numbers), mesh.geometry.attributes.position.array)
  assert.deepEqual(arrays.get(shape.order), mesh.geometry.index.array)
  assert.deepEqual(arrays.get(node.copies.numbers), mesh.instanceMatrix.array)
  assert.deepEqual(arrays.get(node.tints.numbers), mesh.instanceColor.array)
  assert.deepEqual(arrays.get(contents.pictures[0].numbers), bytes)
})

test('a preload fetches the full ready picture first, with preview fallback and ordinary streaming preserved', async t => {
  const { letters } = await load('format')
  const name = 'high-0123456789abcdef.png', preview = 'high-fedcba9876543210.png'
  const contents = {
    shapes: [], nodes: [{ type: 'Group' }], shaders: [], finishes: [],
    pictures: [{ hash: 'test-image', ready: name, size: [2048, 1024] }], textures: [{ picture: 0, values: {} }],
  }
  const data = new TextEncoder().encode(JSON.stringify(contents))
  const file = new Uint8Array(8 + data.byteLength)
  new Uint32Array(file.buffer, 0, 2).set([letters, data.byteLength])
  file.set(data, 8)
  const read = [], old = globalThis.createImageBitmap
  t.after(() => { globalThis.createImageBitmap = old })
  globalThis.createImageBitmap = async blob => {
    assert.equal(blob.type, 'image/png')
    return { width: 1, height: 1, close() {} }
  }
  let fail = false
  t.mock.method(globalThis, 'fetch', async url => {
    read.push(url.slice('/ready/'.length))
    return fail && url.endsWith(name) ? new Response('', { status: 503 }) : new Response(new Uint8Array([42]))
  })
  const fetchPiece = async full => {
    const group = await unpack(file.buffer.slice(0), Infinity, { [name]: preview }, full)
    forget(group)
    return read.splice(0)
  }
  assert.deepEqual(await fetchPiece(true), [name])
  assert.deepEqual(await fetchPiece(false), [preview])
  fail = true
  assert.deepEqual(await fetchPiece(true), [name, preview])
})

test('WebGPU can release a full preload bitmap once across owners and decode it again on return', async t => {
  const { letters } = await load('format')
  const { releaseUploadedPicture } = await load('unpack')
  const contents = {
    shapes: [{ corners: {} }], nodes: [{ type: 'Group' }, { type: 'Mesh', parent: 0, shape: 0, finish: 0 }],
    shaders: [], finishes: [{ type: 'MeshBasicMaterial', values: { map: { texture: 0 } } }],
    pictures: [{ hash: 'static', ready: 'high-0123456789abcdea.png', size: [2048, 1024] }],
    textures: [{ picture: 0, values: {} }],
  }
  const text = new TextEncoder().encode(JSON.stringify(contents)), file = new Uint8Array(8 + text.length)
  new Uint32Array(file.buffer, 0, 2).set([letters, text.length])
  file.set(text, 8)
  const original = globalThis.ImageBitmap, decode = globalThis.createImageBitmap
  t.after(() => { globalThis.ImageBitmap = original; globalThis.createImageBitmap = decode })
  let closed = 0
  globalThis.ImageBitmap = class {
    width = 2048
    height = 1024
    close() { closed++ }
  }
  globalThis.createImageBitmap = async () => new ImageBitmap()
  t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array([42])))
  const read = full => unpack(file.buffer.slice(0), Infinity, undefined, full)
  const first = await read(true), second = await read(true)
  const map = first.children[0].material.map
  assert.equal(map, second.children[0].material.map)
  const version = map.version
  releaseUploadedPicture(map)
  releaseUploadedPicture(map)
  assert.equal(map.version, version)
  assert.deepEqual(map.image, { width: 2048, height: 1024 })
  forget(first)
  forget(second)
  assert.equal(closed, 1)
  const again = await read(false)
  const next = again.children[0].material.map
  releaseUploadedPicture(next)
  assert.ok(next.image instanceof ImageBitmap)
  forget(again)
})

test('failed pieces release successful pictures without disposing another resident owner', async t => {
  const { letters } = await load('format')
  const name = 'high-aaaabbbbcccc0123.png', absent = 'high-aaaabbbbcccc0124.png'
  function data(files) {
    const contents = {
      shapes: [], nodes: [{ type: 'Group' }], shaders: [], finishes: [],
      pictures: files.map(ready => ({ hash: ready, ready, size: [64, 64] })),
      textures: files.map((_, picture) => ({ picture, values: {} })),
    }
    const text = new TextEncoder().encode(JSON.stringify(contents)), file = new Uint8Array(8 + text.length)
    new Uint32Array(file.buffer, 0, 2).set([letters, text.length])
    file.set(text, 8)
    return file.buffer
  }
  const old = globalThis.createImageBitmap
  t.after(() => { globalThis.createImageBitmap = old })
  let decoded = 0
  globalThis.createImageBitmap = async () => {
    decoded++
    return { width: 64, height: 64, close() {} }
  }
  t.mock.method(globalThis, 'fetch', async url =>
    url.endsWith(absent) ? new Response('', { status: 503 }) : new Response(new Uint8Array([1])))
  const before = await unpack(data([name]), Infinity)
  await assert.rejects(unpack(data([name, name, absent]), Infinity))
  const after = await unpack(data([name]), Infinity)
  assert.equal(decoded, 1)
  forget(before)
  forget(after)
  const again = await unpack(data([name]), Infinity)
  assert.equal(decoded, 2)
  forget(again)
})
