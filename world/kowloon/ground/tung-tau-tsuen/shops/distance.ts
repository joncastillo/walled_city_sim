import { sceneImage } from '../../../../../engine/scene-image'
import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { textureURL } from '../../../../../engine/quality'
import { serviceCourt } from './service-court'
import { hold } from '../../../../../materials/painted'

// Past the walking boundary, one painted facade per block limits geometry on phones.
const files = import.meta.glob<string>('../../../../../materials/facades/*.webp', { eager: true, query: '?url', import: 'default' })
const paintings = new Map<number, T.Texture>()

// Each painting shows eight storeys. Shorter blocks keep its lower floors and ground shops.
function tenement(seed: number, floors: number) {
  const kind = Math.abs(seed) % 4
  if (!paintings.has(kind)) {
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const key = 'tenement-'+kind+'.webp'
    const url = textureURL(key,files['../../../../../materials/facades/'+key])
    hold(sceneImage(url).then(image => { map.image = image; map.needsUpdate = true }))
    paintings.set(kind, map)
  }
  const shared = paintings.get(kind)!
  const map = floors < 8 ? shared.clone() : shared
  if (floors < 8) {
    map.repeat.y = floors / 8
    hold(new Promise<void>(done => {
      const wait = () => { if (shared.image) { map.needsUpdate = true; done() } else setTimeout(wait, 30) }
      wait()
    }))
  }
  return new T.MeshLambertMaterial({ map, emissiveMap:map, emissive:0x604338 })
}

export function distantStreet(g: T.Group) {
  serviceCourt(g)
  for (const side of [-1, 1]) {
    for (const [i, floors] of [8, 6, 9, 5].entries()) {
      if (side<0 && i===0) continue
      const h = floors * 2.78
      const block = new T.Mesh(new T.BoxGeometry(12.4, h, 11), tenement(40 + side * 5 + i, floors))
      block.position.set(side * (23.46 + 12.4 * i), h / 2, 5.8 + i * 0.63)
      g.add(tag(block, 'road-tenement-' + (40 + side * 5 + i) % 4))
    }
    const corner = new T.Mesh(new T.BoxGeometry(21,16.8,12),tenement(85+side,6))
    corner.position.set(side*37.6,8.4,-19.6)
    g.add(tag(corner, 'road-tenement-' + (85 + side) % 4))
    const end = new T.Mesh(new T.BoxGeometry(13, 20.8, 26), tenement(68 + side, 7))
    end.position.set(side * 52, 10.4, -11)
    end.rotation.y = side * 0.31
    // The street recedes around a bend in the dusk view on p. 172.
    // Turn the scenic end block towards the camera beyond moving traffic.
    if (side < 0) {
      end.position.set(-52, 15.6, -7)
      end.scale.set(.87,1.5,.76)
      end.rotation.y = -.12
    }
    g.add(tag(end, 'road-tenement-' + (68 + side) % 4))
    const road = new T.Mesh(new T.PlaneGeometry(28, 25), new T.MeshLambertMaterial({ color: '#585650' }))
    road.rotation.x = -Math.PI / 2
    road.position.set(43 * side, 0, -12.5)
    g.add(tag(road, 'road-far-road'))
  }
}
