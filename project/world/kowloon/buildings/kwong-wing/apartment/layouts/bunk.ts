// The source groups the furniture by material. Keep the cases, decks
// and shoes. Take out the flat bedding layers before fitting the sewn ones.
import * as T from 'three'
import { bedding, cotton } from './bedding'
import { rod, wire } from '../../../../../../../engine/objects'
import { bedside, flannel } from './bedside'
import { scan } from '../../../../../../materials/scans'

const finishes = new Map<string, T.Material>()
export function finish(key: 'tube' | 'wood' | 'dark' | 'hide' | 'brass') {
  if (!finishes.has(key)) {
    const mat = new T.MeshStandardMaterial({
      ...scan(key === 'tube' ? 'green_metal_rust' : key === 'hide' ? 'brown_leather' : 'wood_table_001',
        key === 'hide' ? scan('wood_table_001').map : undefined),
      color: { tube: '#c5caba', wood: '#bf9978', dark: '#866b57', hide: '#c59d7e', brass: '#eca95f' }[key],
      roughness: key === 'brass' ? .51 : .93, metalness: key === 'tube' || key === 'brass' ? .33 : .02,
      normalScale: new T.Vector2(.38, .38),
    })
    mat.color.multiplyScalar(key === 'tube' ? 1.85 : 2.3)
    mat.userData.grain = key === 'tube' ? 1.2 : .88
    finishes.set(key, mat)
  }
  return finishes.get(key)!
}

function trim(o: T.Mesh, name: string) {
  const geo = o.geometry, p = geo.attributes.position
  const keep: number[] = []
  for (let i = 0; i < (geo.index?.count ?? p.count); i += 3) {
    let x = 0, y = 0, z = 0
    const face = []
    for (let j = i; j < i + 3; j++) {
      const v = geo.index?.getX(j) ?? j
      face.push(v)
      x += p.getX(v) / 3
      y += p.getY(v) / 3
      z += p.getZ(v) / 3
    }
    if (name === 'home-white' && x > -.9 && z < .39 && (y > 1.27 || y < .53)) continue
    if (name === 'home-pink' && x > -.9) continue
    if (x > 0 && z < .37 && (y > .431 && y < .55 || y > 1.415)) continue
    keep.push(...face)
  }
  if (keep.length) geo.setIndex(keep)
  else o.removeFromParent()
}

const plated = new T.MeshStandardMaterial({
  color: '#a8987d', roughness: .48, metalness: .39,
})

function frame(g: T.Object3D, seed: number, detail: boolean) {
  const enamel = finish('tube').clone() as T.MeshStandardMaterial
  if (detail) enamel.color.set(seed === 13 ? '#a64139' : seed === 20 ? '#537485' : '#7e876e').multiplyScalar(4.4)
  if (detail) {
    enamel.roughness = .55
    // The scan includes rust pits. Let exposed steel show through
    // the tinted enamel instead of darkening every chip with it.
    enamel.customProgramCacheKey = () => 'wing-bunk-enamel'
    enamel.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        #ifdef USE_ROUGHNESSMAP
        float pit = smoothstep(.49, .66, texelRoughness.g);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.29,.186,.112), .83 * pit);
        #endif
      `)
    }
  }
  const fastener = finish('brass')
  for (const x of [-.9, .9]) {
    for (const z of [-.38, .38]) {
      rod(g, [x, 0, z], [x, 1.74, z], .019, enamel, 12)
      // Slip coupling over the open end of the bent section. Its few
      // millimetres of relief sit below the lightmap resolution.
      const collar = rod(g, [x, 1.721, z], [x, 1.754, z], .024, enamel, 16)
      collar.userData.excludeFromBake = true
      if (detail) {
        rod(g, [x, 1.721, z], [x, 1.726, z], .0247, plated, 14)
        rod(g, [x, 1.736, z], [x, 1.736, z + Math.sign(z) * .027], .005, plated, 6)
      }
      rod(g, [x, 0, z], [x, .048, z], .022, '#362d28')
      for (const y of [.3, 1.28]) {
        rod(g, [x, y - .034, z], [x, y + .034, z], .022, enamel)
        rod(g, [x, y, z], [x, y, z * 1.069], .007, fastener, 6)
      }
    }
    wire(g, [[x, 1.74, -.38], [x, 1.79, -.35], [x, 1.82, -.24],
      [x, 1.82, .24], [x, 1.79, .35], [x, 1.74, .38]], .019, enamel)
    for (const y of [.3, .72, .98, 1.3, 1.62]) rod(g, [x, y, -.38], [x, y, .38], .012, enamel)
  }
  for (const y of [.3, 1.28]) for (const z of [-.38, .38]) rod(g, [-.9, y, z], [.9, y, z], .02, enamel)
  for (const y of [1.55, 1.68]) rod(g, [-.34, y, .38], [.9, y, .38], .011, enamel)
  for (const x of [-.34, .1, .52]) rod(g, [x, 1.3, .38], [x, 1.68, .38], .011, enamel)
  for (const x of [.56, .8]) {
    if (detail) {
      rod(g, [x, 0, .47], [x, .034, .4685], .0155, '#362d28')
      rod(g, [x, 1.581, .4008], [x, 1.605, .3998], .0145, '#362d28')
      rod(g, [x, 1.55, .402], [x, 1.55, .42], .007, plated, 6)
    }
    rod(g, [x, 0, .47], [x, 1.6, .4], .013, enamel)
    rod(g, [x, 1.55, .38], [x, 1.55, .402], .014, enamel)
  }
  for (let i = 0; i < 5; i++) {
    const y = .24 + i * .27, z = .47 - y * .044
    rod(g, [.56, y, z], [.8, y, z], .01, enamel)
  }
}

export function finishBunk(prop: T.Object3D, seed: number, detail: boolean) {
  for (const mesh of prop.children.slice()) {
    if (!(mesh instanceof T.Mesh)) continue
    const key: string = mesh.material.name
    // Preserve only the stored items below the bunk and both plywood decks.
    // Discard the old folded cloth, geometric bundles and their rails.
    if (detail && key !== 'home-darkwood') {
      const geo = mesh.geometry, p = geo.attributes.position, keep = []
      for (let i = 0; i < (geo.index?.count ?? p.count); i += 3) {
        const tri = [i, i + 1, i + 2].map(j => geo.index?.getX(j) ?? j)
        if (tri.every(j => p.getY(j) <= .28)) keep.push(...tri)
      }
      if (!keep.length) { mesh.removeFromParent(); continue }
      geo.setIndex(keep)
    }
    if (key === 'home-tube' || key === 'home-sheet') mesh.removeFromParent()
    else if (key === 'home-darkwood') mesh.material = finish('dark')
    else if (key === 'home-brown') mesh.material = finish('hide')
    else if (/home-(white|pink|red|slate|olive|plum|cream)/.test(key)) {
      if (!detail) trim(mesh, key)
      if (key === 'home-white') mesh.material = cotton('calico')
      if (key === 'home-slate') mesh.material = cotton('indigo')
    }
  }
  frame(prop, seed, detail)
  if (detail) bedside(prop, seed)
  if (detail) flannel(prop, seed)
  for (const y of [.3325, 1.3125]) {
    const top = y > 1, rose = (seed % 2 === 1) === top
    bedding(prop, [0, y, 0], [1.74, .11, .73], 'ticking', 'mattress')
    bedding(prop, [-.635, y + .107, -.012], [.33, .115, .56], rose ? 'checks' : 'calico', 'pillow')
    const x = top ? .4 : .35, w = top ? .75 : .86
    bedding(prop, [x, y + .107, 0], [w, .059, .66], rose ? 'rose' : 'indigo', 'bolt')
    const print = detail && top ? seed === 20 ? 'jade' : 'checkBlue' : rose ? 'rose' : 'indigo'
    bedding(prop, [x + .016, y + .166, -.012], [w - .05, .053, .62], print, 'quilt')
  }
}
