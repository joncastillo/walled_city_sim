// The carcass pictures painted by pork.py, the wet under a split pig and the hooks through a hung one.
import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { bakedMap } from '../../../materials/pbr/maps'
import { scalded } from './scalded'

const files = import.meta.glob<string>('./textures/prop-pork-*.webp', { eager: true, query: '?url', import: 'default' })
const skins = new Map<string, T.Material>()

// Wet meat and scalded skin: the roughness picture tells them apart. A wet film lies over the opened meat; the
// hung pigs have only a trace of it, as a full second shine over their smooth shape read as plastic.
export function porkSkin(part: 'split' | 'hung') {
  if (!skins.has(part)) {
    // glTF texture coordinates count from the top of the picture.
    const map = (kind: string) => {
      const made = bakedMap(files, 'prop-pork-' + part + '-' + kind, kind === 'color')
      made.wrapS = made.wrapT = T.ClampToEdgeWrapping
      return made
    }
    const made = new T.MeshPhysicalMaterial({
      map: map('color'), normalMap: map('normal'), roughnessMap: map('rough'), roughness: 1,
      clearcoat: part === 'hung' ? .08 : .35, clearcoatRoughness: part === 'hung' ? .3 : .18,
    })
    // The close detail is left off the lightest graphics.
    skins.set(part, part === 'hung' && !lightGraphics ? scalded(made) : made)
  }
  return skins.get(part)!
}

// Blood and wash water creeping out from under a carcass, darkest where the meat touches the floor.
export function seep(row: 0 | 1) {
  if (!skins.has('seep')) {
    const map = bakedMap(files, 'prop-pork-seep-color', true)
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    skins.set('seep', new T.MeshStandardMaterial({
      map, transparent: true, depthWrite: false, roughness: .08, polygonOffset: true, polygonOffsetFactor: -2,
    }))
  }
  const plane = new T.PlaneGeometry(1.6, .9).rotateX(-Math.PI / 2)
  const uv = plane.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) + 1 - row) / 2)
  const wet = new T.Mesh(plane, skins.get('seep')!)
  wet.position.y = .0012
  wet.receiveShadow = true
  return wet
}

// Where the drop from a rail meets the spreader, above the carcass origin.
export const spreader = .0255

// Steel S hooks pushed behind each hind tendon, both hung from one spreader bar.
export function hocks() {
  if (!skins.has('steel')) skins.set('steel', new T.MeshStandardMaterial({ color: '#8f9290', roughness: .32, metalness: .85 }))
  const bend = [[-.018, -.05, 0], [-.004, -.068, 0], [.014, -.052, 0], [.006, -.02, 0], [0, .012, 0], [-.006, .046, 0],
    [-.014, .07, 0], [.004, .086, 0], [.018, .068, 0]]
  const geometry = new T.TubeGeometry(new T.CatmullRomCurve3(bend.map(p => new T.Vector3(...p))), 30, .0045, 6)
  const group = new T.Group()
  for (const side of [-1, 1]) {
    const hook = new T.Mesh(geometry.clone(), skins.get('steel')!)
    hook.position.set(side * .066, -.05, 0)
    hook.rotation.y = side * Math.PI / 2
    group.add(hook)
  }
  const bar = new T.Mesh(new T.CylinderGeometry(.006, .006, .17, 10).rotateZ(Math.PI / 2), skins.get('steel')!)
  bar.position.y = spreader
  group.add(bar)
  return group
}
