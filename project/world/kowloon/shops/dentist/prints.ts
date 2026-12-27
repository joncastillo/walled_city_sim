import * as T from 'three'
import { docOf } from '../../../../../engine/tag'
import { brushing, calendar, hygiene, papers, tooth } from './print-art'

// The exported clinic's charts, calendar and framed papers carried stand-in print. They are painted here instead.
export function repaint(model: T.Object3D) {
  const sheets: [string, HTMLCanvasElement][] = [['chart0', hygiene()], ['chart1', tooth()], ['chart2', brushing()], ['calendar', calendar()]]
  stems(model)
  const found: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).isMesh) found.push(o as T.Mesh) })
  for (const mesh of found) {
    const old = mesh.material as T.MeshStandardMaterial, doc = docOf(mesh)
    const sheet = sheets.find(([name]) => old.name.startsWith('tex_clinic_' + name))
    if (sheet) mesh.material = print(old, sheet[1])
    // A conduit runs across the number plate, so the plate stands out over it.
    else if (doc === 'shop-dentist-number') {
      standOff(mesh, .03)
    } else if (doc === 'shop-dentist-certificate' || doc === 'shop-dentist-price-list') frames(mesh, old, doc.endsWith('list'))
  }
}

// The window plant's leaves stood in the air. A stalk runs from the pot to each (model frame, metres).
function stems(model: T.Object3D) {
  const green = new T.MeshStandardMaterial({ name: 'clinic_packet', color: '#3f6b3a', roughness: .8 })
  const root = new T.Vector3(1.396, 1.15, -.078)
  for (const [x, y, z] of [[1.381, 1.22, -.052], [1.382, 1.23, -.132], [1.391, 1.255, -.063], [1.396, 1.27, -.11], [1.38, 1.29, -.049], [1.385, 1.3, -.132], [1.405, 1.312, -.065]]) {
    const tip = new T.Vector3(x, y, z), bend = root.clone().lerp(tip, .5).setY(root.y + (y - root.y) * .75)
    const stalk = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(root, bend, tip), 10, .0022, 5), green)
    model.add(stalk)
  }
}

// Move the plate off the wall and close the gap behind it with an enamel box.
function standOff(mesh: T.Mesh, depth: number) {
  const normal = new T.Vector3().fromBufferAttribute(mesh.geometry.getAttribute('normal'), 0)
  mesh.geometry.computeBoundingBox()
  const box = mesh.geometry.boundingBox!, size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3())
  const back = new T.Mesh(new T.BoxGeometry(Math.hypot(size.x, size.z), size.y, depth),
    new T.MeshStandardMaterial({ name: 'clinic_number', color: '#16255c', roughness: .35, metalness: .3 }))
  back.position.copy(middle).addScaledVector(normal, depth / 2 - .001)
  back.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal)
  mesh.geometry = mesh.geometry.clone().translate(normal.x * depth, normal.y * depth, normal.z * depth)
  mesh.add(back)
  back.userData.doc = 'shop-dentist-number'
}

function print(old: T.MeshStandardMaterial, canvas: HTMLCanvasElement) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; map.flipY = false
  const mat = old.clone()
  mat.map = map
  if (mat.emissiveMap) mat.emissiveMap = map
  return mat
}

// Each framed paper is two triangles showing one cell of the shared atlas. Give each frame its own design.
function frames(mesh: T.Mesh, old: T.MeshStandardMaterial, prices: boolean) {
  const geometry = mesh.geometry.toNonIndexed(), uv = geometry.getAttribute('uv')
  const [x0, x1] = prices ? [78.5, 155.9] : [.4, 77.7]
  for (let i = 0; i < uv.count; i++) {
    const frame = Math.floor(i / 6) % 3
    uv.setXY(i, (frame + (uv.getX(i) * 400 - x0) / (x1 - x0)) / 3, (uv.getY(i) * 400 - 269.1) / 104.7)
  }
  mesh.geometry = geometry
  const mat = print(old, papers(prices))
  // The clinic is named a second time by material, when these no longer sit on the shared atlas.
  mat.name = prices ? 'clinic_pricelist' : 'clinic_certificate'
  mesh.material = mat
}
