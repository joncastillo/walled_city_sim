import * as T from 'three'

// Mends to the exported store model, applied after its meshes are named (shared/lane-docs.ts).

// The model's plug sits on the bottom row of switches. It is moved down the flex, clear of the switch plate.
function plug(store: T.Group) {
  const toStore = store.matrixWorld.clone().invert(), at = new T.Vector3(), done = new Set<T.BufferAttribute>()
  store.updateWorldMatrix(true, true)
  toStore.copy(store.matrixWorld).invert()
  store.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || (mesh.material as T.Material).name !== 'shop_vcol') return
    const place = mesh.geometry.getAttribute('position') as T.BufferAttribute
    if (done.has(place)) return
    done.add(place)
    const toRoom = toStore.clone().multiply(mesh.matrixWorld), back = toRoom.clone().invert()
    for (let i = 0; i < place.count; i++) {
      at.fromBufferAttribute(place, i).applyMatrix4(toRoom)
      if (Math.hypot(at.x + .52, at.y - 1.37) > .04 || at.z < 3.66 || at.z > 3.74) continue
      at.y -= .13
      at.applyMatrix4(back)
      place.setXYZ(i, at.x, at.y, at.z)
    }
    place.needsUpdate = true
    mesh.geometry.computeBoundingSphere()
  })
}

// The atlas pastes the wall scroll over the left of the carton label, so the label is painted again here.
function cartonLabel(store: T.Group) {
  const c = document.createElement('canvas')
  c.width = 512; c.height = 100
  const g = c.getContext('2d')!
  g.fillStyle = '#d9cdac'; g.fillRect(0, 0, 512, 100)
  g.strokeStyle = '#6d2a18'; g.lineWidth = 4; g.strokeRect(7, 7, 498, 86)
  g.fillStyle = '#6d2a18'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = '700 42px "PMingLiU", "Noto Serif TC", serif'; g.fillText('\u{5609}\u{83ef}\u{724c}\u{68b3}\u{6253}\u{9905}  24\u{5305}', 256, 38)
  g.font = '700 22px Arial, sans-serif'; g.fillText('SODA CRACKERS - KOWLOON', 256, 74)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.flipY = false
  const label = new T.MeshStandardMaterial({ map, roughness: .75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .08 })
  for (const mesh of named(store, 'shop-cracker-carton')) {
    const geometry = mesh.geometry.clone(), uv = geometry.getAttribute('uv').clone()
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * 2048 - 420) / 512, (uv.getY(i) * 2048 - 1940) / 100)
    geometry.setAttribute('uv', uv)
    mesh.geometry = geometry
    mesh.material = label
  }
}

function named(store: T.Group, id: string) {
  const found: T.Mesh[] = []
  store.traverse(o => { if ((o as T.Mesh).isMesh && o.userData.doc === id) found.push(o as T.Mesh) })
  return found
}

// One Golden Cup carton was modelled inside the Royal stack. Take out any that overlaps a Royal carton.
function strayCarton(store: T.Group) {
  const royals = named(store, 'shop-royal-joss').map(mesh => boxes(mesh)).flat()
  for (const mesh of named(store, 'shop-golden-cup')) {
    const index = mesh.geometry.index!.array, kept: number[] = []
    boxes(mesh).forEach(({ box, faces }) => {
      if (royals.some(r => box.intersectsBox(r.box) && overlap(box, r.box) > 2e-5)) return
      for (const f of faces) kept.push(index[f], index[f + 1], index[f + 2])
    })
    mesh.geometry.setIndex(kept)
  }
}

const overlap = (a: T.Box3, b: T.Box3) => {
  const s = a.clone().intersect(b).getSize(new T.Vector3())
  return s.x * s.y * s.z
}

// The separate solids in an indexed mesh, by shared corner positions.
function boxes(mesh: T.Mesh) {
  const index = mesh.geometry.index!.array, place = mesh.geometry.getAttribute('position')
  const parent = new Map<string, string>(), p = new T.Vector3()
  const key = (i: number) => p.fromBufferAttribute(place, i).toArray().map(v => Math.round(v * 2000)).join()
  const find = (k: string): string => {
    const up = parent.get(k) ?? k
    if (up === k) return k
    const top = find(up)
    parent.set(k, top)
    return top
  }
  for (let f = 0; f < index.length; f += 3)
    for (const n of [1, 2]) {
      const a = find(key(index[f + n])), b = find(key(index[f]))
      if (a !== b) parent.set(a, b)
    }
  const parts = new Map<string, { box: T.Box3, faces: number[] }>()
  for (let f = 0; f < index.length; f += 3) {
    const root = find(key(index[f])), part = parts.get(root) ?? { box: new T.Box3(), faces: [] }
    parts.set(root, part)
    part.faces.push(f)
    for (let n = 0; n < 3; n++) part.box.expandByPoint(p.fromBufferAttribute(place, index[f + n]).applyMatrix4(mesh.matrixWorld))
  }
  return [...parts.values()]
}

export function mendStore(store: T.Group) {
  plug(store)
  store.updateWorldMatrix(true, true)
  cartonLabel(store)
  strayCarton(store)
}
