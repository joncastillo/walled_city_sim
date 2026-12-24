import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import model from '../assets/double-decker-bus/passengers.glb?url'
import atlas from '../assets/double-decker-bus/passengers.webp?url'

// The seated passengers. Six of the game's own figures (clerk, porter, elder, barber, keeper, mum) were posed sitting
// with their hands in their laps, cut off at the seat and thinned to about 650 triangles each, so that forty of them
// cost less than one full figure. Their face, hand and shirt maps are packed into one atlas, so all share a material.
// Each figure is two meshes: "skin" (head, eyes, hands, lap) and "cloth" (the shirt, grey in the atlas, so that
// every passenger can be given a shirt colour). Origin: on the seat under the hips, facing -x.
// The two files in ../assets/double-decker-bus/ are baked by a script from components/characters/people; nothing in
// them is drawn by hand. The people are invented: no one is copied from a photograph.
export const FIGURES = ['clerk', 'porter', 'elder', 'barber', 'keeper', 'mum'] as const
export type Rider = { figure: number, place: T.Matrix4, shirt: T.Color, shade: number }

let skin: T.MeshStandardMaterial | undefined
function look() {
  if (skin) return skin
  const map = new T.TextureLoader().load(atlas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return skin = new T.MeshStandardMaterial({ map, roughness: .82, name: 'bus-passengers' })
}

// An empty group at once; the people take their seats when the model has loaded.
export function riders(list: Rider[]) {
  const group = new T.Group()
  group.name = 'riders'
  new GLTFLoader().load(model, file => FIGURES.forEach((name, figure) => {
    const seated = list.filter(r => r.figure === figure)
    if (!seated.length) return
    for (const part of ['skin', 'cloth'] as const) {
      const source = file.scene.getObjectByName(name + '-' + part) as T.Mesh
      const mesh = new T.InstancedMesh(source.geometry, look(), seated.length)
      seated.forEach((r, i) => {
        mesh.setMatrixAt(i, r.place)
        mesh.setColorAt(i, part === 'cloth' ? r.shirt : new T.Color().setScalar(r.shade))
      })
      mesh.name = name + '-' + part
      group.add(mesh)
    }
  }))
  return group
}
