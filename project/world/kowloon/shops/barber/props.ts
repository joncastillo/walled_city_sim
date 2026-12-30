// The barber's fittings modelled by tools/blender/barber.py.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './barber-props.glb?url'
import { painted } from '../../../../materials/painted'

const props = new Map<string, T.Object3D>()

export async function loadBarberProps() {
  if (props.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const made of [...scene.children]) props.set(made.name, made)
  // The door leaves take the game's chipped paint, with its relief: green frames and cream fields.
  const chipped: Record<string, () => T.Material> = {
    'barber-door-paint': () => painted('teal', '#cfe0d4'),
    'barber-door-panel': () => painted('grimycream', '#e6dcb8'),
  }
  const salonTimber: Record<string, T.Material> = {
    'barber-door-paint': painted('grimycream', '#c4ae80'),
    'barber-door-panel': painted('grimycream', '#d4c39c'),
    'barber-salon-glass': new T.MeshStandardMaterial({
      color: '#a4946f', roughness: .38, opacity: .55, transparent: true, depthWrite: false,
    }),
  }
  for (const made of props.values()) made.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const name = (o.material as T.Material).name
    if (made.name === 'salon-entrance' && salonTimber[name]) {
      o.material = salonTimber[name]
      return
    }
    const paint = chipped[name]
    if (paint) o.material = paint()
  })
  // The pole's glass tube is lit from inside, so its stripes read in the dark lane.
  props.get('pole')?.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material as T.MeshStandardMaterial
    if (!['barber-white', 'barber-red', 'barber-blue'].includes(m.name)) return
    m.emissive.copy(m.color)
    m.emissiveIntensity = m.name === 'barber-white' ? .55 : .8
  })
}

// One prop at (x, y, z), turned to yaw. An empty group where the models are not loaded (offline bakes).
export function prop(g: T.Object3D, name: string, x: number, y: number, z: number, yaw = 0, doc?: string) {
  const made = props.get(name)?.clone() ?? new T.Group()
  made.position.set(x, y, z)
  made.rotation.y = yaw
  if (doc) made.userData.doc = doc
  g.add(made)
  return made
}
