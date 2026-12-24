// The carcass pictures painted by pork.py, the wet under a split pig and the hooks through a hung one.
import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'

const files = import.meta.glob<string>('./textures/prop-pork-*.webp', { eager: true, query: '?url', import: 'default' })
const skins = new Map<string, T.Material>()

// Wet meat and scalded skin: the roughness picture tells them apart and a thin film lies over both.
export function porkSkin(part: 'split' | 'hung') {
  if (!skins.has(part)) {
    // glTF texture coordinates count from the top of the picture.
    const map = (kind: string) => {
      const made = bakedMap(files, 'prop-pork-' + part + '-' + kind, kind === 'color')
      made.wrapS = made.wrapT = T.ClampToEdgeWrapping
      return made
    }
    skins.set(part, new T.MeshPhysicalMaterial({
      map: map('color'), normalMap: map('normal'), roughnessMap: map('rough'), roughness: 1,
      clearcoat: .35, clearcoatRoughness: .18,
    }))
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

// Steel S hooks pushed behind each hind tendon.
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
  return group
}
