import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './goods.glb?url'
import { paint } from '../../../engine/objects'
import { glossy } from '../../../materials/shop-reflection'

export type Good = 'sauce' | 'soda' | 'jar' | 'can' | 'tin' | 'carton' | 'packet' | 'cashbox' | 'fruit' | 'choi'
export type Slot = 'Glass' | 'Print' | 'Metal' | 'Cap' | 'Trim' | 'Fill' | 'Peel' | 'Leaf' | 'Stalk' | 'Stem'
export type Finishes = Partial<Record<Slot, T.Material>>

let shapes: T.Group | undefined
let defaults: Record<Slot, T.Material>

export async function loadGoods() {
  if (shapes) return
  shapes = (await new GLTFLoader().loadAsync(url)).scene
  // glTF puts the image origin at the top; canvas textures put it at the bottom.
  shapes.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const uv = part.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  })
  defaults = {
    Glass: glossy({ color: '#2b1a10' }, .22), Print: paint('#93402b'),
    Metal: glossy({ color: '#a9a595' }, .5), Cap: glossy({ color: '#b28a3c' }, .14),
    Trim: paint('#cdbd97'), Fill: glossy({ color: '#8c3f22' }, .1),
    Peel: glossy({ color: '#d97c1e', shininess: 24 }, .05), Leaf: paint('#3f6a30'),
    Stalk: paint('#cfd8ac'), Stem: paint('#514a26'),
  }
}

// Origin at base center in metres, front towards +Z. Geometry is safe to batch.
export function good(parent: T.Object3D, kind: Good, position: [number, number, number],
  yaw = 0, finishes: Finishes = {}, size: [number, number, number] = [1, 1, 1]) {
  if (!shapes) throw Error('Call loadGoods before placing shop goods')
  const g = shapes.getObjectByName(kind)!.clone()
  g.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const slot = part.material.name as Slot
    part.geometry = part.geometry.clone()
    part.material = finishes[slot] ?? defaults[slot]
  })
  g.position.set(...position)
  g.rotation.y = yaw
  g.scale.set(...size)
  parent.add(g)
  return g
}
