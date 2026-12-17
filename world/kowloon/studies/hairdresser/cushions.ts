import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './cushions.glb?url'

const pads: T.BufferGeometry[] = []

export async function loadCushions() {
  if (pads.length) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  scene.updateMatrixWorld()
  scene.traverse((obj: T.Object3D) => {
    if (!(obj as T.Mesh).isMesh) return
    const geo = (obj as T.Mesh).geometry.applyMatrix4(obj.matrixWorld)
    const p = geo.attributes.position
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, 2 * (p.getZ(i) + p.getX(i) * .37), 2 * (p.getY(i) + p.getX(i) * .68))
    }
    geo.setAttribute('uv', uv)
    pads.push(geo)
  })
  if (pads.length !== 5) throw Error("Incomplete chair upholstery")
}

export function cushions(group: T.Group, leather: T.Material) {
  for (const geo of pads) group.add(new T.Mesh(geo.clone(), leather))
}
