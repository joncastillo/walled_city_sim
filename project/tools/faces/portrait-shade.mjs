// Run from project/ after changing the two fitted adults or their hair.
// The colour attribute travels with the face at every texture tier.
import { readFileSync, writeFileSync } from 'node:fs'
import { stage } from '../motion/open.mjs'
import { occlusion } from '../../../tools/occlusion.mjs'

const files = {
  mum: 'components/characters/people/mum-head.glb',
  barber: 'world/kowloon/shops/barber/hairdresser.glb',
}

function colour(name, { face, hair, eyes, centre }) {
  const mask = occlusion(face, [hair, eyes], centre, .18)
  const bytes = Buffer.alloc(mask.length * 4, 255)
  for (let i = 0; i < mask.length; i++) {
    const x = Math.abs(face.positions[3 * i]), y = face.positions[3 * i + 1] - centre[1]
    const z = face.positions[3 * i + 2] - centre[2]
    const ear = x > (name === 'mum' ? .057 : .067) && Math.abs(z) < .05 && Math.abs(y) < .055
    // The lower rim receives light through the cornea, unlike the hairline.
    const rim = Math.abs(y) < .013 && x > .014 && x < .054 && z < -.045
    const shade = Math.min(194, mask[i]) * (rim ? .57 : .91)
    bytes[i * 4] = Math.round(255 - shade * .72)
    bytes[i * 4 + 1] = Math.round(255 - shade * .87 - (ear ? 15 : 0))
    bytes[i * 4 + 2] = Math.round(255 - shade * .91 - (ear ? 11 : 0))
  }
  return bytes
}

function bake(name, bytes, check) {
  const file = files[name], raw = readFileSync(file)
  const end = 20 + raw.readUInt32LE(12)
  const gltf = JSON.parse(raw.subarray(20, end))
  const head = gltf.nodes.find(node => node.name === name + 'Head')
  const attrs = gltf.meshes[head.mesh].primitives[0].attributes
  let data = raw.subarray(end + 8)
  if (gltf.accessors[attrs.POSITION].count * 4 !== bytes.length) throw Error('Stale portrait ' + file)
  if (attrs.COLOR_0 !== undefined) {
    const acc = gltf.accessors[attrs.COLOR_0], view = gltf.bufferViews[acc.bufferView]
    if (acc.type !== 'VEC4' || acc.componentType !== 5121 || !acc.normalized || acc.byteOffset || view.byteLength !== bytes.length)
      throw Error('Unexpected colour attribute ' + file)
    const current = data.subarray(view.byteOffset, view.byteOffset + view.byteLength)
    if (current.equals(bytes)) return
    bytes.copy(current)
  } else {
    attrs.COLOR_0 = gltf.accessors.length
    gltf.accessors.push({
      bufferView: gltf.bufferViews.length, type: 'VEC4', componentType: 5121, normalized: true, count: bytes.length / 4,
    })
    gltf.bufferViews.push({ buffer: 0, byteOffset: data.length, byteLength: bytes.length, target: 34962 })
    data = Buffer.concat([data, bytes])
    gltf.buffers[0].byteLength = data.length
  }
  if (check) throw Error('Rebuild vertex shading in ' + file)
  const json = Buffer.from(JSON.stringify(gltf))
  const length = (json.length + 3) & ~3
  const header = Buffer.alloc(28 + length, 32)
  raw.copy(header, 0, 0, 20)
  header.writeUInt32LE(header.length + data.length, 8)
  header.writeUInt32LE(length, 12)
  json.copy(header, 20)
  header.writeUInt32LE(data.length, length + 20)
  header.writeUInt32LE(0x004e4942, length + 24)
  writeFileSync(file, Buffer.concat([header, data]))
}

const { page, close, errors } = await stage('?textures=high', 'mei-stage.html')
try {
  for (const name of Object.keys(files)) {
    const result = await page.evaluate(async name => {
      const { T } = window.stage
      const { person, loadPeople, ownHeads } = await import('/components/characters/people/index.ts')
      const { hairdresser, loadHairdresser } = await import('/world/kowloon/shops/barber/hairdresser.ts')
      const mum = name === 'mum'
      if (mum) await loadPeople(true)
      else await loadHairdresser()
      const { model } = person(name, { face: mum ? 'mei-mum' : 'salon-barber' }, mum ? ownHeads.mum : hairdresser.head)
      const head = model.getObjectByName(name + 'Head')
      const hair = model.getObjectByName(mum ? 'pinnedWaves' : 'sidePart')
      const bone = head.skeleton.bones.indexOf(hair.parent)
      const origin = new T.Vector3().setFromMatrixPosition(head.skeleton.boneInverses[bone])
      const offset = hair.position.clone().sub(origin)
      function collect({ geometry }, at = new T.Vector3()) {
        const count = geometry.userData.lockIndices?.[0] ?? geometry.index.count
        const p = geometry.attributes.position.clone()
        for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + at.x, p.getY(i) + at.y, p.getZ(i) + at.z)
        return { positions: Array.from(p.array), triangles: Array.from(geometry.index.array.slice(0, count)) }
      }
      return {
        face: { ...collect(head), normals: Array.from(head.geometry.attributes.normal.array) },
        eyes: collect(model.getObjectByName(name + 'Eyes')),
        hair: collect(hair, offset),
        centre: offset.add(new T.Vector3(0, 0, mum ? .073 : .083)).toArray(),
      }
    }, name)
    const bytes = colour(name, result)
    bake(name, bytes, process.argv.includes('--check'))
    console.log(name, bytes.length / 4, 'vertices')
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await close()
}
