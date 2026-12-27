import * as T from 'three'
import { textureURL } from '../../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './goods.glb?url'
import { paint } from '../../../../engine/objects'
import { loadArt } from './labels'
import { glossy } from '../../../materials/shop-reflection'
import { shapeCan } from './can'

export type Good = 'sauce' | 'soda' | 'jar' | 'can' | 'tin' | 'carton' | 'packet' | 'cashbox' | 'choi' | 'shrimps' | 'sack'
export type Slot = 'Glass' | 'Print' | 'Metal' | 'Cap' | 'Trim' | 'Fill' | 'Leaf' | 'Stalk' | 'Shrimp' | 'Cloth' | 'Grain'
export type Finishes = Partial<Record<Slot, T.Material>>

let shapes: T.Group | undefined
let defaults: Record<Slot, T.Material>
const dressed = new Map<string, T.Material>()

// Lay a finish over the folds, dents or weave modeled into a shape.
function dress(finish: T.Material, baked: T.MeshStandardMaterial) {
  // A finish with its own normal and roughness maps replaces the baked relief.
  if (finish instanceof T.MeshStandardMaterial) return finish
  if (!baked.normalMap) return finish
  const key = finish.uuid + baked.name
  if (!dressed.has(key)) {
    const plain = finish as T.MeshLambertMaterial
    const film = baked.name === 'PrintFilm'
    const made = film ? glossy({ color: plain.color, map: plain.map, shininess: 55 }, .07) : plain.clone()
    made.map ??= baked.map
    made.normalMap = baked.normalMap
    made.normalScale.set(1, -1)
    dressed.set(key, made)
  }
  return dressed.get(key)!
}

export async function loadGoods() {
  if (shapes) return
  const [model] = await Promise.all([new GLTFLoader().loadAsync(textureURL('goods.glb', url)), loadArt()])
  shapes = model.scene
  // glTF puts the image origin at the top; canvas textures put it at the bottom.
  shapes.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const uv = part.geometry.attributes.uv
    if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
    // The can label was modeled to repeat three times. Wrap it once, seam at the back.
    if (uv && part.parent?.name === 'can' && part.material.name === 'PrintPlate') for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + 1) / 3)
  })
  defaults = {
    Glass: glossy({ color: '#2b1a10' }, .22), Print: paint('#93402b'),
    Metal: glossy({ color: '#a9a595' }, .5), Cap: glossy({ color: '#b28a3c' }, .14),
    Trim: paint('#cdbd97'), Fill: glossy({ color: '#8c3f22' }, .1),
    Leaf: paint('#3f6a30'),
    Stalk: paint('#cfd8ac'), Shrimp: new T.MeshLambertMaterial({ vertexColors: true }),
    Cloth: new T.MeshLambertMaterial(), Grain: new T.MeshLambertMaterial(),
  }
}

// Origin at base center in metres, front towards +Z. Geometry is safe to batch.
export function good(parent: T.Object3D, kind: Good, position: [number, number, number],
  yaw = 0, finishes: Finishes = {}, size: [number, number, number] = [1, 1, 1]) {
  if (!shapes) throw Error('Call loadGoods before placing shop goods')
  const g = shapes.getObjectByName(kind)!.clone()
  g.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const baked = part.material
    const slot = (baked.name.startsWith('Print') ? 'Print' : baked.name) as Slot
    part.geometry = part.geometry.clone()
    if (kind === 'can') shapeCan(part, slot, size[1])
    part.material = dress(finishes[slot] ?? defaults[slot], baked)
  })
  g.position.set(...position)
  g.rotation.y = yaw
  g.scale.set(...size)
  parent.add(g)
  return g
}
