import * as T from 'three'
import { squeezedPictures } from '../squeezed-picture'

// A simple street that is always there: every piece with few triangles and one picture for all, painted when the files were
// made (tools-project/make-simple.mjs). A piece is drawn from it until the real one has arrived.
export type SimpleList = { file: string, colours: string[], glow: string[], corners: number
  // By piece file: the first triangle corner and how many.
  pieces: Record<string, [number, number]> }

const folder = '/simple/'
export async function simpleStreet(files: (string | undefined)[]) {
  const answer = await fetch(folder + 'street.json').catch(() => null)
  if (!answer?.ok || !answer.headers.get('content-type')?.includes('json')) return null
  const { file, colours, glow, corners, pieces }: SimpleList = await answer.json()
  const [data, maps] = await Promise.all([fetch(folder + file).then(answer => answer.arrayBuffer()),
    squeezedPictures([colours, glow].map(names => names.map(name => folder + name)), [T.SRGBColorSpace, T.NoColorSpace])])
  if (!maps) return null
  // No smaller copies of the pictures: the patches stand close together, and those would mix them.
  const [map, light] = maps
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(new Int16Array(data, 0, corners * 4), 4))
  shape.setAttribute('uv', new T.BufferAttribute(new Uint16Array(data, corners * 8, corners * 2), 2, true))
  const all = new Uint32Array(data, corners * 12), order = new T.BufferAttribute(new Uint32Array(all.length), 1)
  shape.setIndex(order.setUsage(T.DynamicDrawUsage))
  const material = new T.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: light, flatShading: true })
  material.onBeforeCompile = shader => {
    // Its surfaces lie up to 4 cm from the real ones. Where both are drawn while a piece fades in, they would flicker in
    // a chequered pattern, so these count as this much farther away, in metres.
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 behind = projectionMatrix * vec4(mvPosition.xyz * (1. + .15 / max(.15, length(mvPosition.xyz))), 1.);
      gl_Position.z = behind.z / behind.w * gl_Position.w;`)
    // The light goes up to 4, in finer steps where it is dark.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'vec3 baked = texture2D(emissiveMap, vEmissiveMapUv).rgb; totalEmissiveRadiance = 4. * baked * baked;')
  }
  const mesh = new T.Mesh(shape, material)
  mesh.name = 'simple-street'
  // Its corners are in centimetres.
  mesh.scale.setScalar(.01)
  mesh.frustumCulled = false
  // It changes all the time, so nothing keeps a box of it, and nobody can tap it.
  mesh.userData.live = shape.userData.live = true
  mesh.raycast = () => {}
  shape.setDrawRange(0, 0)
  const places = files.map(file => file ? pieces[file] : undefined)
  return {
    mesh, has: (piece: number) => !!places[piece],
    fill(list: number[]) {
      let count = 0
      for (const piece of list) {
        const place = places[piece]
        if (!place) continue
        order.array.set(all.subarray(place[0], place[0] + place[1]), count)
        count += place[1]
      }
      shape.setDrawRange(0, count)
      order.clearUpdateRanges()
      order.addUpdateRange(0, count)
      order.needsUpdate = true
    },
  }
}
