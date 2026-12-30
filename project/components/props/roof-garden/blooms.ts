import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const petals = new Map<string, T.MeshStandardMaterial>()
const stem = new T.MeshStandardMaterial({ color: '#647637', roughness: .74 })
const pollen = new T.MeshStandardMaterial({ color: '#f7b843', roughness: .86 })

function petalSkin(tone: string) {
  const cached = petals.get(tone)
  if (cached) return cached
  const r = random(614)
  const map = canvasMap(128, 128, c => {
    const wash = c.createLinearGradient(0, 128, 0, 0)
    wash.addColorStop(0, '#65172a')
    wash.addColorStop(.38, tone)
    wash.addColorStop(.92, new T.Color(tone).lerp(new T.Color('#ffcfad'), .22).getStyle())
    wash.addColorStop(1, '#ffcca2')
    c.fillStyle = wash
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 44; i++) {
      const x = r() * 128
      c.strokeStyle = i % 3 ? 'rgba(255,215,173,.23)' : 'rgba(102,18,30,.24)'
      c.lineWidth = .5 + r() * 1.4
      c.beginPath()
      c.moveTo(64 + (x - 64) * .6, 128)
      c.quadraticCurveTo(x + r() * 18 - 9, 65, x, r() * 36)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const skin = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: .54, vertexColors: true })
  petals.set(tone, skin)
  return skin
}

// One whorl in units of flower radius. Keep each petal inside its own fifth of a turn.
function corolla(seed: number) {
  const r = random(seed), cup = .26 + r() * .49
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  for (let k = 0; k < 5; k++) {
    const reach = .84 + .16 * r(), curl = .12 + .22 * r(), tint = .8 + .2 * r()
    for (let row = 0; row <= 5; row++) {
      const t = row / 5
      for (let col = 0; col <= 6; col++) {
        const u = col / 3 - 1
        const angle = k * Math.PI * .4 + u * (.44 + .18 * Math.sin(t * 2.4))
        const radius = .075 + t * (reach - .18 * u ** 4 * t ** 2 + .035 * Math.sin(7 * u + k) * t)
        const height = cup * t - curl * t ** 3 + t * (.11 * u * u + .05 * u + .036 * Math.sin(8 * u + k))
        const i = positions.length / 3
        positions.push(radius * Math.cos(angle), radius * Math.sin(angle), height)
        uv.push(.5 + .49 * u, t)
        colors.push(tint, tint, tint)
        if (row && col) indices.push(i - 8, i - 1, i, i - 8, i, i - 7)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const forms = Array.from({ length: 7 }, (_, i) => corolla(173 + i))
const column = new T.LatheGeometry([
  [0, -.15], [.075, -.12], [.075, 0], [.035, .09], [.03, .35], [.087, .39], [.072, .47], [0, .49],
].map(([x, y]) => new T.Vector2(x, y)), 9).rotateX(Math.PI / 2)

// Both crown and broadClump build their twigs with rod, whose local +Y end is the growing tip.
// Read them before the garden joins its meshes, in the garden's own coordinates.
function nearbyParts(p: T.Object3D, centre: T.Vector3, range: number) {
  const tips: T.Vector3[] = [], boxes: T.Box3[] = [], parts: T.Mesh[] = []
  let currentPlant = true
  for (const mesh of [...p.children].reverse()) {
    // Each planted pot is a group, followed by the loose meshes of its plant.
    if (!(mesh instanceof T.Mesh)) {
      currentPlant = false
      continue
    }
    if (mesh.material.transparent) continue
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    mesh.updateMatrix()
    const box = g.boundingBox.clone().applyMatrix4(mesh.matrix)
    if (box.distanceToPoint(centre) > range) continue
    boxes.push(box)
    parts.push(mesh)
    if (currentPlant && g instanceof T.CylinderGeometry && g.parameters.radiusTop <= .006) {
      tips.push(new T.Vector3(0, g.parameters.height / 2, 0).applyMatrix4(mesh.matrix))
    }
  }
  return { tips, boxes, parts }
}

// Test in parent space without changing the scene's world matrices.
function clearStem(site: T.Vector3, tip: T.Vector3, parts: T.Mesh[], boxes: T.Box3[]) {
  const direction = tip.clone().sub(site)
  const ray = new T.Raycaster(site, direction.clone().normalize(), 0, direction.length() - .003)
  const segment = new T.Box3().setFromPoints([site, tip])
  const probe = new T.Mesh(parts[0].geometry, parts[0].material)
  for (let i = 0; i < boxes.length; i++) {
    if (!segment.intersectsBox(boxes[i]) || !ray.ray.intersectsBox(boxes[i])) continue
    if (i >= parts.length) return false
    probe.geometry = parts[i].geometry
    probe.material = parts[i].material
    probe.matrixWorld.copy(parts[i].matrix)
    if (ray.intersectObject(probe, false).length) return false
  }
  return true
}

// Place heads just outside the foliage, skipping crowded sites. Dimensions are metres.
export function blooms(p: T.Object3D, at: XYZ, wide: number, high: number, count: number, tone: string, seed: number, size = .022) {
  const centre = new T.Vector3(...at), r = random(seed), skin = petalSkin(tone)
  const { tips, boxes, parts } = nearbyParts(p, centre, Math.max(wide, high) + .14)
  const forward = new T.Vector3(0, 0, 1)
  let placed = 0
  for (let i = 0; i < count * 10 && placed < count; i++) {
    const a = r() * Math.PI * 2, y = r() * 1.65 - .65, ring = Math.sqrt(1 - y * y)
    const out = new T.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring)
    const site = new T.Vector3(out.x * wide, out.y * high, out.z * wide).add(centre)
    const radius = size * (.82 + r() * .39), clearance = radius * 1.35
    for (let step = 0; step < 10; step++) {
      if (site.x > clearance + .03 && boxes.every(b => b.distanceToPoint(site) > clearance)) break
      site.addScaledVector(out, .009)
    }
    if (site.x <= clearance + .03 || boxes.some(b => b.distanceToPoint(site) <= clearance)) continue
    const candidates = tips.filter(v => v.distanceToSquared(site) < .115 ** 2)
    candidates.sort((a, b) => a.distanceToSquared(site) - b.distanceToSquared(site))
    const tip = candidates.find(v => clearStem(site, v, parts, boxes))
    if (!tip) continue
    tips.splice(tips.indexOf(tip), 1)
    const axis = site.clone().sub(tip).normalize()
    const base = site.clone().addScaledVector(axis, -.15 * radius)
    rod(p, tip.toArray(), base.toArray(), radius * .065, stem, 5)
    boxes.push(new T.Box3().setFromPoints([tip, base]).expandByScalar(radius * .065))
    const head = new T.Group()
    head.position.copy(site)
    head.quaternion.setFromUnitVectors(forward, axis)
    head.rotateZ(a)
    head.scale.setScalar(radius)
    head.add(new T.Mesh(forms[i % forms.length], skin), new T.Mesh(column, pollen))
    p.add(head)
    boxes.push(new T.Box3().setFromCenterAndSize(site, new T.Vector3().setScalar(2 * clearance)))
    placed++
  }
}
