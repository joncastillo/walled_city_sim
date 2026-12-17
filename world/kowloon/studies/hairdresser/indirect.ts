import { scan } from '../../../../materials/scans'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import url from './salon.hdr?url'

let probe: T.Texture | undefined
export async function loadSalonLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  probe = await new HDRLoader().loadAsync(url)
  probe.mapping = T.EquirectangularReflectionMapping
}

export function salonFinishes(room: T.Group, vinyl: T.Material, nickel: T.Material) {
  if (!probe) return
  const cache = new Map<T.Material,T.Material>()
  room.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material
    if (m.transparent || m.isMeshBasicMaterial) return
    if (!cache.has(m)) {
      const mat = m.isMeshStandardMaterial ? m.clone() : new T.MeshStandardMaterial({
        color: m.color, map: m.map, side: m.side, bumpMap: m.bumpMap || null,
        bumpScale: m.bumpScale ?? 1, vertexColors: m.vertexColors,
        metalness: m === nickel ? .91 : 0,
        roughness: m === nickel ? .19 : m === vinyl ? .32 : m.shininess > 20 ? .38 : .74,
      })
      mat.envMap = probe
      mat.envMapIntensity = m === nickel ? 1.45 : .52
      if (m === nickel) mat.color.set('#d4d1c8')
      if (m.name === 'salon oak') {
        Object.assign(mat,scan('wood_table_001'))
        mat.color.set('#b0856c')
        mat.roughness=.82
      }
      if (m === vinyl) {
        Object.assign(mat,scan('brown_leather',m.map))
        mat.normalScale.set(.39,.39)
        mat.roughness=.63
        mat.color.set('#e6c4b6')
      }
      cache.set(m,mat)
    }
    o.material = cache.get(m)
  })
}

export function salonKey(scene: T.Scene) {
  const lamp = new T.SpotLight('#fff1d2', 5.6, 4, 1.24, .65, 1.65)
  lamp.position.set(-3.29,2.26,2.33)
  lamp.target.position.set(-2.96,.58,2.05)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(1024,1024)
  lamp.shadow.normalBias = .005
  lamp.shadow.bias = -.00022
  lamp.shadow.radius = 3
  lamp.shadow.autoUpdate = false
  lamp.shadow.needsUpdate = true
  scene.add(lamp, lamp.target)
}
